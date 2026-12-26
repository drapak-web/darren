<?php
// Локальний перегляд PHP-версії: npm run php:serve. На хостингу адреси обробляє .htaccess
$path = trim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
$file = $_SERVER['DOCUMENT_ROOT'] . '/' . $path . '.php';
if (preg_match('/^[a-z0-9-]+$/', $path) && is_file($file)) {
	require $file;
	return true;
}
return false;
