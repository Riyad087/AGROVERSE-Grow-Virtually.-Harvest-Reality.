<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$uriPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$path = preg_replace('#^/api#', '', $uriPath);
$path = rtrim($path, '/') ?: '/';

try {
    if ($method === 'GET' && $path === '/health') {
        $row = db()->query("SELECT DATABASE() AS db, 1 AS ok")->fetch();
        jsonOut(['status' => 'ok', 'database' => $row['db'], 'runtime' => 'php-8.3-mariadb', 'timestamp' => gmdate('c')]);
    }

    require_once __DIR__ . '/routes_core.php';
    if (handleCoreRoutes($method, $path)) exit;

    require_once __DIR__ . '/routes_ops.php';
    if (handleOpsRoutes($method, $path)) exit;

    fail("Route not found: $method /api$path", 404);
} catch (PDOException $e) {
    if (($e->errorInfo[1] ?? null) === 1062) {
        fail('Duplicate record conflict', 409);
    }
    fail('Database error: ' . $e->getMessage(), 500);
} catch (Throwable $e) {
    fail($e->getMessage(), 500);
}
