<?php
/* [REVAMP:ADDED] Treatment Finder lead endpoint.
   The browser posts the form here instead of straight to GoHighLevel, so the GHL webhook
   address and the email content never appear in the public page code. This script:
     1. accepts only POSTs from the site itself (Origin/Referer check)
     2. drops bots: hidden honeypot field filled in, or the form sent in under 3 seconds
     3. limits each visitor to 5 submissions an hour and 10 a day
     4. checks name, email and phone, strips HTML, and forwards only the known fields
     5. fills in the follow-up emails on the server (api/tf-emails.json), so nobody can
        send their own email content through the clinic's GHL
     6. adds tf_key, a shared secret the GHL workflow trigger checks
   Settings come from api/config.php, written at deploy from GitHub secrets (never in git).
   WordPress port: keep this file (any PHP host works) and add the new domain to $ALLOWED. */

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
$WEBHOOK = (is_array($cfg) && !empty($cfg['webhook'])) ? $cfg['webhook'] : '';
$KEY     = (is_array($cfg) && !empty($cfg['key'])) ? $cfg['key'] : '';
$ALLOWED = ['wellnessrva.com', 'www.wellnessrva.com', 'vitapureinfusions.com', 'www.vitapureinfusions.com'];

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, 'Method not allowed');
if ($WEBHOOK === '') reply(503, 'Not configured');

/* 1. Only from our own pages */
$from = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = strtolower((string) parse_url($from, PHP_URL_HOST));
if (!in_array($host, $ALLOWED, true)) reply(403, 'Forbidden');

/* Read at most 32 KB of JSON */
$raw = file_get_contents('php://input', false, null, 0, 32769);
if ($raw === false || strlen($raw) > 32768) reply(413, 'Too large');
$d = json_decode($raw, true);
if (!is_array($d)) reply(400, 'Bad request');

/* 2. Bots: pretend it worked, send nothing */
if (!empty($d['company']) || (int) ($d['fill_ms'] ?? 0) < 3000) reply(200, 'ok');

/* 3. Rate limit per visitor (IP is hashed, not stored) */
$dir = __DIR__ . '/_data';
if (!is_dir($dir)) @mkdir($dir, 0700);
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$file = $dir . '/rl-' . hash('sha256', $ip . '|' . $KEY . '|vp-tf') . '.json';
$now = time();
$fh = @fopen($file, 'c+');
if ($fh) {
  flock($fh, LOCK_EX);
  $hits = json_decode((string) stream_get_contents($fh), true);
  $hits = array_values(array_filter(is_array($hits) ? $hits : [], function ($t) use ($now) { return is_int($t) && $t > $now - 86400; }));
  $lastHour = count(array_filter($hits, function ($t) use ($now) { return $t > $now - 3600; }));
  if ($lastHour >= 5 || count($hits) >= 10) { flock($fh, LOCK_UN); fclose($fh); reply(429, 'Too many requests'); }
  $hits[] = $now;
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($hits));
  flock($fh, LOCK_UN); fclose($fh);
}
/* Tidy old rate-limit files now and then */
if (mt_rand(1, 50) === 1) {
  foreach ((array) glob($dir . '/rl-*.json') as $f) { if (is_file($f) && filemtime($f) < $now - 86400) @unlink($f); }
}

/* 4. Check and clean the fields */
function clean_text($v, int $max): string {
  $v = is_scalar($v) ? (string) $v : '';
  $v = trim(preg_replace('/\s+/u', ' ', strip_tags($v)) ?? '');
  return mb_substr($v, 0, $max);
}
function clean_multiline($v, int $max): string {
  $v = is_scalar($v) ? (string) $v : '';
  $v = strip_tags(str_replace("\r", '', $v));
  return mb_substr($v, 0, $max);
}
$noLinks = '/(https?:|www\.|\.[a-z]{2,6}\/)/i';

$first = clean_text($d['first_name'] ?? '', 60);
$last  = clean_text($d['last_name'] ?? '', 60);
$email = clean_text($d['email'] ?? '', 120);
$phone = clean_text($d['phone'] ?? '', 30);
if ($first === '' || $last === '' || preg_match($noLinks, $first . ' ' . $last)) reply(422, 'Please check your name');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) reply(422, 'Please check your email');
$digits = preg_replace('/\D/', '', $phone) ?? '';
if (strlen($digits) < 10 || strlen($digits) > 15) reply(422, 'Please check your phone number');

/* Recommendations as simple HTML: only <p>, <strong>, <br>, no attributes, no links */
$recHtml = is_string($d['recommendations_html'] ?? null) ? $d['recommendations_html'] : '';
$recHtml = mb_substr(strip_tags($recHtml, '<p><strong><br>'), 0, 6000);
$recHtml = preg_replace('/<(p|strong|br)\b[^>]*>/i', '<$1>', $recHtml) ?? '';
if (preg_match($noLinks, $recHtml)) $recHtml = '';

$tags = array_values(array_filter(array_map('trim', explode(',', clean_text($d['tags'] ?? '', 400))), function ($t) {
  return (bool) preg_match('/^tf-[a-z-]{2,30}$/', $t);
}));

/* 5. Follow-up emails come from the server, picked by nurture_tag */
$nurture = clean_text($d['nurture_tag'] ?? '', 40);
$emails = json_decode((string) @file_get_contents(__DIR__ . '/tf-emails.json'), true);
$series = (is_array($emails) && isset($emails[$nurture]) && is_array($emails[$nurture])) ? $emails[$nurture] : [];
if (!$series) $nurture = '';

$out = [
  'first_name' => $first,
  'last_name' => $last,
  'email' => $email,
  'phone' => $phone,
  'newsletter_opt_in' => !empty($d['newsletter_opt_in']),
  'sms_opt_in' => !empty($d['sms_opt_in']),
  'model_selected' => clean_text($d['model_selected'] ?? '', 20),
  'total_concerns' => max(0, min(200, (int) ($d['total_concerns'] ?? 0))),
  'areas' => clean_text($d['areas'] ?? '', 400),
  'concerns_summary' => clean_multiline($d['concerns_summary'] ?? '', 4000),
  'recommendations_summary' => clean_multiline($d['recommendations_summary'] ?? '', 4000),
  'recommendations_html' => $recHtml,
  'tags' => implode(',', $tags),
  'nurture_tag' => $nurture,
  'source' => 'Website Treatment Finder',
  'page_url' => clean_text($d['page_url'] ?? '', 300),
  'submitted_at' => gmdate('c'),
];
foreach ([1, 2, 3] as $n) {
  $e = $series[$n - 1] ?? [];
  $out["tf_followup_{$n}_subject"] = is_array($e) ? (string) ($e['subject'] ?? '') : '';
  $out["tf_followup_{$n}_text"] = is_array($e) ? (string) ($e['html'] ?? '') : '';
}
if (is_array($d['selections_raw'] ?? null)) $out['selections_raw'] = array_slice($d['selections_raw'], 0, 20);
/* 6. Shared secret: the GHL trigger only accepts requests carrying it */
if ($KEY !== '') $out['tf_key'] = $KEY;

/* Forward to GoHighLevel */
$ch = curl_init($WEBHOOK);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => json_encode($out),
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 8,
  CURLOPT_CONNECTTIMEOUT => 4,
]);
curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($status >= 200 && $status < 300) reply(200, 'ok');
reply(502, 'Could not reach the CRM');
