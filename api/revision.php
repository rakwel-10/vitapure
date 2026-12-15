<?php
/* Client review questionnaire endpoint (client-revision/). Stores each submission as a
   JSON file in api/_data/revisions/ (folder is closed to browsers). Read them back with
   api/revisions.php and the deploy key. Same protections as lead.php: own-site origin only,
   honeypot, rate limit, size limit. Not part of the WordPress port. */

declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $code, string $msg): void {
  http_response_code($code);
  echo json_encode(['ok' => $code < 300, 'message' => $msg]);
  exit;
}

$cfg = is_file(__DIR__ . '/config.php') ? (include __DIR__ . '/config.php') : [];
$KEY = (is_array($cfg) && !empty($cfg['key'])) ? $cfg['key'] : 'no-key';
$ALLOWED = ['wellnessrva.com', 'www.wellnessrva.com'];

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, 'Method not allowed');

$from = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = strtolower((string) parse_url($from, PHP_URL_HOST));
if (!in_array($host, $ALLOWED, true)) reply(403, 'Forbidden');

$MAX = 400000;
$raw = file_get_contents('php://input', false, null, 0, $MAX + 1);
if ($raw === false || strlen($raw) > $MAX) reply(413, 'Too large');
$d = json_decode($raw, true);
if (!is_array($d)) reply(400, 'Bad request');

if (!empty($d['company']) || (int) ($d['fill_ms'] ?? 0) < 3000) reply(200, 'ok');

function clean($v, int $max): string {
  $s = is_scalar($v) ? (string) $v : '';
  $s = str_replace("\0", '', $s);
  return mb_substr(trim($s), 0, $max);
}

$name = clean($d['name'] ?? '', 120);
if ($name === '' || preg_match('~https?://|www\.~i', $name)) reply(422, 'Name required');
$email = clean($d['email'] ?? '', 200);
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $email = '';

$answers = [];
foreach ((is_array($d['answers'] ?? null) ? $d['answers'] : []) as $a) {
  if (!is_array($a) || count($answers) >= 300) continue;
  $status = clean($a['status'] ?? '', 20);
  if (!in_array($status, ['approved', 'changed', 'not answered'], true)) $status = 'not answered';
  $changes = [];
  foreach ((is_array($a['changes'] ?? null) ? $a['changes'] : []) as $c) {
    if (!is_array($c) || count($changes) >= 60) continue;
    $changes[] = [
      'key'   => clean($c['key'] ?? '', 80),
      'label' => clean($c['label'] ?? '', 200),
      'from'  => clean($c['from'] ?? '', 20000),
      'to'    => clean($c['to'] ?? '', 20000),
    ];
  }
  $answers[] = [
    'section'  => clean($a['section'] ?? '', 200),
    'id'       => preg_replace('~[^a-z0-9_-]~i', '', clean($a['id'] ?? '', 80)),
    'question' => clean($a['question'] ?? '', 300),
    'status'   => $status,
    'changes'  => $changes,
  ];
}
if (!$answers) reply(422, 'No answers');

/* Rate limit: 20 an hour per visitor (IP hashed, not stored) */
$dir = __DIR__ . '/_data';
if (!is_dir($dir)) @mkdir($dir, 0700);
$now = time();
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rl = $dir . '/rl-' . hash('sha256', $ip . '|' . $KEY . '|vp-rev') . '.json';
$fh = @fopen($rl, 'c+');
if ($fh) {
  flock($fh, LOCK_EX);
  $hits = json_decode((string) stream_get_contents($fh), true);
  $hits = array_values(array_filter(is_array($hits) ? $hits : [], function ($t) use ($now) { return is_int($t) && $t > $now - 3600; }));
  if (count($hits) >= 20) { flock($fh, LOCK_UN); fclose($fh); reply(429, 'Too many requests'); }
  $hits[] = $now;
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($hits));
  flock($fh, LOCK_UN); fclose($fh);
}

$out = $dir . '/revisions';
if (!is_dir($out)) @mkdir($out, 0700);
$record = [
  'received' => gmdate('c'),
  'name'     => $name,
  'email'    => $email,
  'version'  => clean($d['version'] ?? '', 40),
  'answers'  => $answers,
];
$file = $out . '/rev-' . gmdate('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.json';
if (@file_put_contents($file, json_encode($record, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) === false) {
  reply(500, 'Could not save');
}
reply(200, 'ok');
