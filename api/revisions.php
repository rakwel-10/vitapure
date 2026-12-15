<?php
/* Read the client's questionnaire submissions (saved by revision.php).
   Needs the deploy key (GitHub secret TF_PROXY_KEY) in the X-Review-Key header:
     curl -H "X-Review-Key: <key>" https://wellnessrva.com/api/revisions.php
   Returns every submission, newest first. Not part of the WordPress port. */

declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

$cfg = is_file(__DIR__ . '/config.php') ? (include __DIR__ . '/config.php') : [];
$KEY = (is_array($cfg) && !empty($cfg['key'])) ? (string) $cfg['key'] : '';
$given = (string) ($_SERVER['HTTP_X_REVIEW_KEY'] ?? '');
if ($KEY === '' || $given === '' || !hash_equals($KEY, $given)) {
  usleep(500000);
  http_response_code(404);
  echo json_encode(['ok' => false]);
  exit;
}

$files = glob(__DIR__ . '/_data/revisions/rev-*.json') ?: [];
rsort($files);
$list = [];
foreach ($files as $f) {
  $r = json_decode((string) file_get_contents($f), true);
  if (is_array($r)) { $r['file'] = basename($f); $list[] = $r; }
}
echo json_encode(['ok' => true, 'count' => count($list), 'submissions' => $list], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
