<?php
declare(strict_types=1);

// Copy this file to config.php and fill in your hosting database credentials & JWT secret.
define('DB_HOST', 'localhost');
define('DB_NAME', 'your_database_name');
define('DB_USER', 'your_database_user');
define('DB_PASS', 'your_database_password');
define('JWT_SECRET', 'replace_with_a_long_random_secret_key');
define('UPLOAD_DIR', dirname(__DIR__) . '/uploads');

// Helper functions (db, jsonOut, fail, jwtSign, jwtVerify, requireAuth, requireRole, etc.)
// match the production config.php deployed on shared PHP 8.3 + MariaDB hosting.
