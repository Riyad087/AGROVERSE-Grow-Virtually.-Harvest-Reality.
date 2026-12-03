<?php
declare(strict_types=1);

function handleOpsRoutes(string $method, string $path): bool {
    $pdo = db();

    // ==================== FARMER DASHBOARD & TASKS ====================
    if ($method === 'GET' && $path === '/farmer/dashboard') {
        $u = requireAuth(); requireRole($u, ['farmer', 'admin', 'super_admin']);
        $fid = $u['role'] === 'farmer' ? (int)$u['id'] : (int)($_GET['farmer_id'] ?? $u['id']);
        $farms = $pdo->prepare("SELECT f.id,f.name,f.location,f.division,f.address,f.latitude,f.longitude,f.soil_info FROM farm_farmers ff JOIN farms f ON f.id=ff.farm_id WHERE ff.farmer_id=?");
        $farms->execute([$fid]);
        $tasks = $pdo->prepare("SELECT ft.*, fc.cycle_code, c.name AS crop_name, fp.plot_code, fp.name AS plot_name, f.name AS farm_name, f.location AS farm_location FROM farming_tasks ft JOIN farming_cycles fc ON fc.id=ft.cycle_id JOIN crops c ON c.id=fc.crop_id JOIN farm_plots fp ON fp.id=ft.plot_id JOIN farms f ON f.id=ft.farm_id WHERE ft.assigned_farmer_id=? ORDER BY FIELD(ft.status,'in_progress','pending','rejected','needs_review','completed'), ft.scheduled_date ASC");
        $tasks->execute([$fid]); $tList = $tasks->fetchAll();
        $cycles = $pdo->prepare("SELECT fc.*, c.name AS crop_name, fp.plot_code, f.name AS farm_name, u.full_name AS customer_name FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id JOIN farm_plots fp ON fp.id=fc.plot_id JOIN farms f ON f.id=fc.farm_id JOIN users u ON u.id=fc.customer_id WHERE fc.assigned_farmer_id=? AND fc.status NOT IN ('completed','failed','cancelled')");
        $cycles->execute([$fid]); $cList = $cycles->fetchAll();
        $today = date('Y-m-d');
        $stats = [
            'today_tasks' => count(array_filter($tList, fn($t) => substr((string)$t['scheduled_date'], 0, 10) <= $today && in_array($t['status'], ['pending','in_progress','rejected'], true))),
            'pending_tasks' => count(array_filter($tList, fn($t) => in_array($t['status'], ['pending','in_progress','rejected'], true))),
            'awaiting_review' => count(array_filter($tList, fn($t) => $t['status'] === 'needs_review')),
            'completed_tasks' => count(array_filter($tList, fn($t) => $t['status'] === 'completed')),
            'assigned_cycles' => count($cList),
        ];
        jsonOut(['success' => true, 'stats' => $stats, 'farms' => $farms->fetchAll(), 'cycles' => $cList, 'tasks' => $tList]);
    }

    if ($method === 'PUT' && preg_match('#^/farmer/tasks/(\d+)/status$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['farmer', 'admin', 'super_admin']);
        $b = bodyJson();
        $status = (string)($b['status'] ?? '');
        if (!in_array($status, ['pending','in_progress','needs_review'], true)) fail('Invalid status', 400);
        $st = $pdo->prepare('SELECT * FROM farming_tasks WHERE id=?'); $st->execute([$m[1]]);
        $task = $st->fetch(); if (!$task) fail('Task not found', 404);
        if ($u['role'] === 'farmer' && (int)$task['assigned_farmer_id'] !== (int)$u['id']) fail('Forbidden', 403);
        $pdo->prepare('UPDATE farming_tasks SET status=? WHERE id=?')->execute([$status, $task['id']]);
        jsonOut(['success' => true, 'task_id' => (int)$task['id'], 'status' => $status]);
    }

    if ($method === 'POST' && preg_match('#^/farmer/tasks/(\d+)/evidence$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['farmer', 'admin', 'super_admin']);
        $st = $pdo->prepare("SELECT ft.*, fc.cycle_code, fp.plot_code FROM farming_tasks ft JOIN farming_cycles fc ON fc.id=ft.cycle_id JOIN farm_plots fp ON fp.id=ft.plot_id WHERE ft.id=?");
        $st->execute([$m[1]]); $task = $st->fetch();
        if (!$task) fail('Task not found', 404);
        if ($u['role'] === 'farmer' && (int)$task['assigned_farmer_id'] !== (int)$u['id']) fail('Forbidden', 403);

        $b = !empty($_POST) ? $_POST : bodyJson();
        $desc = trim((string)($b['description'] ?? ''));
        if (strlen($desc) < 5) fail('Please provide field completion description (at least 5 characters)', 400);

        $mediaUrls = [];
        if (!empty($_FILES['media']['name'])) {
            if (!is_dir(UPLOAD_DIR)) @mkdir(UPLOAD_DIR, 0755, true);
            $names = is_array($_FILES['media']['name']) ? $_FILES['media']['name'] : [$_FILES['media']['name']];
            $tmps = is_array($_FILES['media']['tmp_name']) ? $_FILES['media']['tmp_name'] : [$_FILES['media']['tmp_name']];
            $allowedExt = ['jpg','jpeg','png','webp','mp4','webm'];
            foreach ($names as $i => $origName) {
                if (empty($tmps[$i]) || !is_uploaded_file($tmps[$i])) continue;
                $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
                if (!in_array($ext, $allowedExt, true)) continue;
                $fname = time() . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
                if (move_uploaded_file($tmps[$i], UPLOAD_DIR . '/' . $fname)) {
                    $mediaUrls[] = '/uploads/' . $fname;
                }
            }
        }
        if (!empty($b['media_urls'])) {
            $extra = is_array($b['media_urls']) ? $b['media_urls'] : array_filter(array_map('trim', explode(',', (string)$b['media_urls'])));
            $mediaUrls = array_merge($mediaUrls, $extra);
        }
        $mats = !empty($b['used_materials']) ? array_filter(array_map('trim', explode(',', (string)$b['used_materials']))) : [];
        $hasIssue = in_array($b['has_issue'] ?? false, [true, 'true', '1', 1], true);

        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare("INSERT INTO task_evidence (task_id,farmer_id,description,media_urls_json,used_materials_json,input_quantity,notes,has_issue,issue_type,issue_severity,offline_draft_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
            $ins->execute([$task['id'], $u['id'], $desc, json_encode($mediaUrls), json_encode($mats), $b['input_quantity'] ?? null, $b['notes'] ?? null, $hasIssue ? 1 : 0, $hasIssue ? ($b['issue_type'] ?? 'Field Issue') : null, $hasIssue ? ($b['issue_severity'] ?? 'medium') : 'none', $b['offline_draft_id'] ?? null]);
            $evId = (int)$pdo->lastInsertId();
            $pdo->prepare("UPDATE farming_tasks SET status='needs_review', verification_status='pending_review', completed_at=NOW(), rejection_reason=NULL WHERE id=?")->execute([$task['id']]);
            notifyAdmins('evidence_submitted', "Verify Field Evidence: {$task['cycle_code']}", "{$u['full_name']} submitted proof for \"{$task['title']}\" on {$task['plot_code']}.");
            logAudit((int)$u['id'], $u['role'], 'TASK_EVIDENCE_SUBMITTED', 'farming_task', $task['id']);
            $pdo->commit();
            jsonOut(['success' => true, 'evidence_id' => $evId, 'media_urls' => $mediaUrls], 201);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'POST' && preg_match('#^/admin/tasks/(\d+)/verify$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['admin', 'super_admin']);
        $b = bodyJson();
        $decision = ($b['decision'] ?? '') === 'rejected' ? 'rejected' : 'approved';
        $stageStatusMap = [1=>'land_preparation',2=>'planting',3=>'growing',4=>'growing',5=>'growing',6=>'flowering',7=>'fruiting',8=>'harvest_ready',9=>'harvesting'];

        $pdo->beginTransaction();
        try {
            $st = $pdo->prepare("SELECT ft.*, fc.customer_id, fc.cycle_code, fc.crop_id, fc.current_stage_order, c.name AS crop_name FROM farming_tasks ft JOIN farming_cycles fc ON fc.id=ft.cycle_id JOIN crops c ON c.id=fc.crop_id WHERE ft.id=? FOR UPDATE");
            $st->execute([$m[1]]); $task = $st->fetch();
            if (!$task) fail('Task not found', 404);

            if ($decision === 'rejected') {
                $reason = $b['rejection_reason'] ?? 'Please upload a clearer daylight photo.';
                $pdo->prepare("UPDATE farming_tasks SET status='rejected', verification_status='rejected', verified_by=?, verified_at=NOW(), rejection_reason=? WHERE id=?")->execute([$u['id'], $reason, $task['id']]);
                if ($task['assigned_farmer_id']) createNotification((int)$task['assigned_farmer_id'], 'task_rejected', "Re-submission Needed: {$task['title']}", $reason, '/farmer');
                logAudit((int)$u['id'], $u['role'], 'TASK_REJECTED', 'farming_task', $task['id']);
                $pdo->commit();
                jsonOut(['success' => true, 'verification' => ['task_id' => (int)$task['id'], 'status' => 'rejected']]);
            }

            $pdo->prepare("UPDATE farming_tasks SET status='completed', verification_status='approved', verified_by=?, verified_at=NOW(), rejection_reason=NULL WHERE id=?")->execute([$u['id'], $task['id']]);
            $newOrder = max((int)$task['current_stage_order'], (int)$task['stage_order']);
            $sst = $pdo->prepare('SELECT name FROM crop_stages WHERE crop_id=? AND stage_order=?'); $sst->execute([$task['crop_id'], $newOrder]);
            $stageName = $sst->fetch()['name'] ?? "Stage $newOrder";
            $newProg = min(98, (int)round(($newOrder / 9) * 100));
            $cycStatus = $stageStatusMap[$newOrder] ?? 'growing';

            $pdo->prepare("UPDATE farming_cycles SET current_stage_order=?, current_stage_name=?, status=?, progress_percent=? WHERE id=?")->execute([$newOrder, $stageName, $cycStatus, $newProg, $task['cycle_id']]);
            $pdo->prepare("INSERT INTO crop_growth_logs (cycle_id,task_id,stage_order,stage_name,observation_type,title,summary,recorded_by) VALUES (?,?,?,?,'verified_activity',?,?,?)")
                ->execute([$task['cycle_id'], $task['id'], $newOrder, $stageName, "Verified: {$task['title']}", "Verified real-world task completed and synced to Virtual Farm.", $u['id']]);
            awardXp((int)$task['customer_id'], (int)($task['xp_reward'] ?: 60));
            createNotification((int)$task['customer_id'], 'stage_update', "{$task['crop_name']} Updated: $stageName", "Verified field task \"{$task['title']}\" approved! Virtual farm updated.", '/virtual-farm');
            logAudit((int)$u['id'], $u['role'], 'TASK_VERIFIED_APPROVED', 'farming_task', $task['id'], ['stage' => $stageName]);
            $pdo->commit();
            jsonOut(['success' => true, 'verification' => ['task_id' => (int)$task['id'], 'status' => 'completed', 'cycle_stage' => $stageName, 'cycle_progress' => $newProg]]);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    // ==================== HARVESTS & DELIVERIES ====================
    if ($method === 'GET' && $path === '/harvests') {
        $u = requireAuth();
        $where = $u['role'] === 'customer' ? 'WHERE h.customer_id=?' : ($u['role'] === 'farmer' ? 'WHERE h.farmer_id=?' : '');
        $st = $pdo->prepare(
            "SELECT h.*, fc.cycle_code, c.name AS crop_name, c.category AS crop_category, c.estimated_market_price_bdt,
                    c.buyback_price_bdt AS default_buyback_price, c.buyback_quality_notes, c.image_url AS crop_image,
                    f.name AS farm_name, f.location AS farm_location, f.division AS farm_division, fp.plot_code,
                    uc.full_name AS customer_name, uf.full_name AS farmer_name
             FROM harvests h JOIN farming_cycles fc ON fc.id=h.cycle_id JOIN crops c ON c.id=h.crop_id
             JOIN farms f ON f.id=fc.farm_id JOIN farm_plots fp ON fp.id=fc.plot_id
             JOIN users uc ON uc.id=h.customer_id JOIN users uf ON uf.id=h.farmer_id $where ORDER BY h.created_at DESC"
        );
        $st->execute($where ? [$u['id']] : []);
        $mult = ['A+' => 1.05, 'A' => 1.0, 'B' => 0.85, 'C' => 0.7];
        $rows = $st->fetchAll();
        foreach ($rows as &$h) {
            $h['product_images'] = parseJson($h['product_images_json'], []);
            $h['estimated_buyback_total'] = round((float)$h['harvested_quantity_kg'] * (float)($h['buyback_price_per_kg'] ?: $h['default_buyback_price']) * ($mult[$h['quality_grade']] ?? 1), 2);
        }
        jsonOut(['success' => true, 'harvests' => $rows]);
    }

    if ($method === 'POST' && $path === '/harvests') {
        $u = requireAuth(); requireRole($u, ['farmer', 'admin', 'super_admin']);
        $b = !empty($_POST) ? $_POST : bodyJson();
        $cid = (int)($b['cycle_id'] ?? 0);
        $qty = (float)($b['harvested_quantity_kg'] ?? 0);
        $grade = in_array($b['quality_grade'] ?? 'A', ['A+','A','B','C'], true) ? $b['quality_grade'] : 'A';
        if ($cid <= 0 || $qty <= 0) fail('Valid cycle_id and positive harvested_quantity_kg are required', 400);

        $pdo->beginTransaction();
        try {
            $cs = $pdo->prepare("SELECT fc.*, c.name AS crop_name, c.buyback_price_bdt, c.image_url FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id WHERE fc.id=? FOR UPDATE");
            $cs->execute([$cid]); $cyc = $cs->fetch();
            if (!$cyc) fail('Farming cycle not found', 404);
            $code = 'HRV-' . date('Y') . '-' . random_int(1000, 9999);
            $ins = $pdo->prepare("INSERT INTO harvests (harvest_code,cycle_id,crop_id,customer_id,farmer_id,actual_harvest_date,harvested_quantity_kg,quality_grade,product_images_json,farmer_notes,verification_status,buyback_price_per_kg) VALUES (?,?,?,?,?,CURDATE(),?,?,?,?,'pending',?)");
            $ins->execute([$code, $cyc['id'], $cyc['crop_id'], $cyc['customer_id'], $u['id'], $qty, $grade, json_encode([$cyc['image_url']]), $b['farmer_notes'] ?? '', $cyc['buyback_price_bdt']]);
            $hid = (int)$pdo->lastInsertId();
            $pdo->prepare("UPDATE farming_cycles SET status='harvesting', actual_yield_kg=? WHERE id=?")->execute([$qty, $cyc['id']]);
            notifyAdmins('harvest_pending', "Verify Harvest $code: {$qty}kg {$cyc['crop_name']}", "{$u['full_name']} recorded Grade $grade harvest.");
            logAudit((int)$u['id'], $u['role'], 'HARVEST_SUBMITTED', 'harvest', $hid);
            $pdo->commit();
            jsonOut(['success' => true, 'harvest' => ['id' => $hid, 'harvest_code' => $code]], 201);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'POST' && preg_match('#^/admin/harvests/(\d+)/verify$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['admin', 'super_admin']);
        $b = bodyJson();
        $dec = ($b['decision'] ?? 'approved') === 'rejected' ? 'rejected' : 'approved';
        $pdo->beginTransaction();
        try {
            $st = $pdo->prepare("SELECT h.*, c.name AS crop_name FROM harvests h JOIN crops c ON c.id=h.crop_id WHERE h.id=? FOR UPDATE");
            $st->execute([$m[1]]); $h = $st->fetch(); if (!$h) fail('Harvest not found', 404);
            $pdo->prepare("UPDATE harvests SET verification_status=?, verified_by=?, verified_at=NOW() WHERE id=?")->execute([$dec, $u['id'], $h['id']]);
            if ($dec === 'approved') {
                $pdo->prepare("UPDATE farming_cycles SET status='harvest_ready', current_stage_order=8, current_stage_name='Harvest Ready', progress_percent=95, actual_yield_kg=?, actual_harvest_date=? WHERE id=?")->execute([$h['harvested_quantity_kg'], $h['actual_harvest_date'], $h['cycle_id']]);
                awardXp((int)$h['customer_id'], 250, ['cyclesCompleted' => 1, 'harvestedKg' => $h['harvested_quantity_kg']]);
                createNotification((int)$h['customer_id'], 'harvest_approved', "Harvest Verified: {$h['harvested_quantity_kg']} kg {$h['crop_name']}!", 'Choose Delivery, Farm Pickup, Buyback, or Marketplace Listing.', '/harvests');
            }
            logAudit((int)$u['id'], $u['role'], 'HARVEST_' . strtoupper($dec), 'harvest', $h['id']);
            $pdo->commit();
            jsonOut(['success' => true, 'harvest' => ['id' => (int)$h['id'], 'verification_status' => $dec]]);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'POST' && preg_match('#^/harvests/(\d+)/decision$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['customer', 'admin', 'super_admin']);
        $b = bodyJson();
        $dec = (string)($b['decision'] ?? '');
        if (!in_array($dec, ['delivery_requested','farm_pickup','sold_to_agroverse','listed_on_marketplace'], true)) fail('Invalid harvest decision', 400);
        $mult = ['A+' => 1.05, 'A' => 1.0, 'B' => 0.85, 'C' => 0.7];

        $pdo->beginTransaction();
        try {
            $st = $pdo->prepare("SELECT h.*, c.name AS crop_name, c.category AS crop_category, c.estimated_market_price_bdt, c.image_url, fc.plot_id, f.name AS farm_name, f.location AS farm_location, f.division AS farm_division FROM harvests h JOIN crops c ON c.id=h.crop_id JOIN farming_cycles fc ON fc.id=h.cycle_id JOIN farms f ON f.id=fc.farm_id WHERE h.id=? FOR UPDATE");
            $st->execute([$m[1]]); $h = $st->fetch();
            if (!$h) fail('Harvest not found', 404);
            if ($u['role'] === 'customer' && (int)$h['customer_id'] !== (int)$u['id']) fail('Forbidden', 403);
            if ($h['verification_status'] !== 'approved') fail('Harvest must be verified first', 400);
            if ($h['decision_status'] !== 'pending') fail('Decision already executed for this harvest', 409);

            $qty = (float)$h['harvested_quantity_kg'];
            $summary = [];
            if ($dec === 'delivery_requested' || $dec === 'farm_pickup') {
                $trk = 'TRK-' . date('Y') . '-' . random_int(10000, 99999);
                $dtype = $dec === 'farm_pickup' ? 'farm_pickup' : 'home_delivery';
                $addr = $dtype === 'farm_pickup' ? "{$h['farm_name']}, {$h['farm_location']}" : ($b['address'] ?: ($u['address'] ?: 'Dhaka'));
                $pdo->prepare("INSERT INTO delivery_records (tracking_code,harvest_id,customer_id,delivery_type,recipient_name,recipient_phone,address,status,notes) VALUES (?,?,?,?,?,?,?,'requested',?)")
                    ->execute([$trk, $h['id'], $h['customer_id'], $dtype, $b['recipient_name'] ?? $u['full_name'], $b['recipient_phone'] ?? $u['phone'], $addr, "{$qty}kg {$h['crop_name']}"]);
                $summary = ['tracking_code' => $trk, 'delivery_type' => $dtype];
            } elseif ($dec === 'sold_to_agroverse') {
                $unit = round((float)$h['buyback_price_per_kg'] * ($mult[$h['quality_grade']] ?? 1), 2);
                $payout = round($qty * $unit, 2);
                $ws = $pdo->prepare("SELECT * FROM wallets WHERE user_id=? FOR UPDATE"); $ws->execute([$h['customer_id']]); $w = $ws->fetch();
                $before = (float)$w['available_balance_bdt']; $after = round($before + $payout, 2);
                $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, total_earned_bdt=total_earned_bdt+? WHERE id=?")->execute([$after, $payout, $w['id']]);
                $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'buyback_payout','credit',?,?,?,'completed',?)")
                    ->execute([$w['id'], $h['customer_id'], 'WTX-BB-' . time() . random_int(10,99), "buyback-{$h['id']}", $payout, $before, $after, "AgroVerse buyback payout for {$qty}kg {$h['crop_name']}"]);
                $adm = $pdo->query("SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name IN ('admin','super_admin') LIMIT 1")->fetch();
                $ownerId = (int)($adm['id'] ?? $u['id']);
                $retail = (float)$h['estimated_market_price_bdt'] ?: round($unit * 1.25, 2);
                $pdo->prepare("INSERT INTO inventory (harvest_id,owner_id,crop_id,owner_type,quality_grade,total_quantity_kg,available_quantity_kg,unit_price_bdt,pickup_location) VALUES (?,?,?,'agroverse',?,?,?,?,?)")->execute([$h['id'], $ownerId, $h['crop_id'], $h['quality_grade'], $qty, $qty, $retail, $h['farm_location']]);
                $invId = (int)$pdo->lastInsertId();
                $pdo->prepare("INSERT INTO marketplace_listings (inventory_id,seller_id,crop_id,title,description,category,quality_grade,price_per_kg,available_quantity_kg,images_json,pickup_location,division,is_agroverse_owned) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)")
                    ->execute([$invId, $ownerId, $h['crop_id'], "AgroVerse Verified {$h['crop_name']} ({$h['farm_name']})", "Grade {$h['quality_grade']} buyback harvest.", $h['crop_category'], $h['quality_grade'], $retail, $qty, $h['product_images_json'] ?: json_encode([$h['image_url']]), $h['farm_location'], $h['farm_division']]);
                $summary = ['payout_bdt' => $payout, 'wallet_balance_after' => $after];
            } else {
                $price = (float)($b['listing_price_per_kg'] ?? $h['estimated_market_price_bdt'] ?: 65);
                $pdo->prepare("INSERT INTO inventory (harvest_id,owner_id,crop_id,owner_type,quality_grade,total_quantity_kg,available_quantity_kg,unit_price_bdt,pickup_location) VALUES (?,?,?,'customer',?,?,?,?,?)")->execute([$h['id'], $h['customer_id'], $h['crop_id'], $h['quality_grade'], $qty, $qty, $price, $h['farm_location']]);
                $invId = (int)$pdo->lastInsertId();
                $pdo->prepare("INSERT INTO marketplace_listings (inventory_id,seller_id,crop_id,title,description,category,quality_grade,price_per_kg,available_quantity_kg,images_json,pickup_location,division,is_agroverse_owned) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0)")
                    ->execute([$invId, $h['customer_id'], $h['crop_id'], $b['listing_title'] ?: "Fresh {$h['crop_name']} — {$h['farm_name']}", "Verified {$qty}kg farm harvest.", $h['crop_category'], $h['quality_grade'], $price, $qty, $h['product_images_json'] ?: json_encode([$h['image_url']]), $h['farm_location'], $h['farm_division']]);
                $pdo->prepare("UPDATE users SET is_verified_seller=1 WHERE id=?")->execute([$h['customer_id']]);
                awardXp((int)$h['customer_id'], 100, ['marketplaceTrade' => true]);
                $summary = ['listing_id' => (int)$pdo->lastInsertId(), 'price_per_kg' => $price];
            }

            $pdo->prepare("UPDATE harvests SET decision_status=?, decided_at=NOW() WHERE id=?")->execute([$dec, $h['id']]);
            $pdo->prepare("UPDATE farming_cycles SET status='completed', current_stage_order=9, current_stage_name='Harvest Completed', progress_percent=100 WHERE id=?")->execute([$h['cycle_id']]);
            $pdo->prepare("UPDATE farm_plots SET availability_status='available', current_customer_id=NULL WHERE id=?")->execute([$h['plot_id']]);
            logAudit((int)$u['id'], $u['role'], 'HARVEST_DECISION_EXECUTED', 'harvest', $h['id'], array_merge(['decision' => $dec], $summary));
            $pdo->commit();
            jsonOut(['success' => true, 'result' => array_merge(['harvest_id' => (int)$h['id'], 'decision' => $dec], $summary)]);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'GET' && $path === '/deliveries') {
        $u = requireAuth();
        $isAdmin = in_array($u['role'], ['admin','super_admin'], true);
        $st = $pdo->prepare("SELECT dr.*, u.full_name AS customer_name, h.harvest_code, o.order_code FROM delivery_records dr JOIN users u ON u.id=dr.customer_id LEFT JOIN harvests h ON h.id=dr.harvest_id LEFT JOIN orders o ON o.id=dr.order_id " . ($isAdmin ? '' : 'WHERE dr.customer_id=? ') . "ORDER BY dr.created_at DESC");
        $st->execute($isAdmin ? [] : [$u['id']]);
        jsonOut(['success' => true, 'deliveries' => $st->fetchAll()]);
    }

    // ==================== MARKETPLACE & ORDERS ====================
    if ($method === 'GET' && $path === '/marketplace') {
        $conds = ["ml.status='active'", 'ml.available_quantity_kg > 0']; $params = [];
        if (!empty($_GET['search'])) { $q = '%' . $_GET['search'] . '%'; $conds[] = '(ml.title LIKE ? OR ml.description LIKE ? OR c.name LIKE ?)'; array_push($params, $q, $q, $q); }
        if (!empty($_GET['category'])) { $conds[] = 'ml.category=?'; $params[] = $_GET['category']; }
        if (($_GET['owner_type'] ?? '') === 'agroverse') $conds[] = 'ml.is_agroverse_owned=1';
        if (($_GET['owner_type'] ?? '') === 'customer') $conds[] = 'ml.is_agroverse_owned=0';
        $st = $pdo->prepare("SELECT ml.*, c.name AS crop_name, u.full_name AS seller_name, u.is_verified_seller, COALESCE(AVG(r.rating),5) AS avg_rating, COUNT(r.id) AS review_count FROM marketplace_listings ml JOIN crops c ON c.id=ml.crop_id JOIN users u ON u.id=ml.seller_id LEFT JOIN reviews r ON r.listing_id=ml.id WHERE " . implode(' AND ', $conds) . " GROUP BY ml.id ORDER BY ml.created_at DESC");
        $st->execute($params);
        $rows = $st->fetchAll();
        foreach ($rows as &$l) { $l['images'] = parseJson($l['images_json'], []); $l['avg_rating'] = round((float)$l['avg_rating'], 1); }
        jsonOut(['success' => true, 'listings' => $rows]);
    }

    if ($method === 'POST' && $path === '/orders') {
        $u = requireAuth();
        $b = bodyJson();
        $items = $b['items'] ?? [];
        if (empty($items)) fail('Cart cannot be empty', 400);
        $fulfill = ($b['fulfillment_type'] ?? 'delivery') === 'farm_pickup' ? 'farm_pickup' : 'delivery';
        $payMethod = in_array($b['payment_method'] ?? 'wallet', ['wallet','bkash','nagad','sslcommerz','manual'], true) ? $b['payment_method'] : 'wallet';

        $pdo->beginTransaction();
        try {
            $sRows = $pdo->query("SELECT setting_key, setting_value FROM system_settings WHERE setting_key IN ('platform_commission_percent','delivery_base_fee_bdt')")->fetchAll();
            $cfg = array_column($sRows, 'setting_value', 'setting_key');
            $commPct = (float)($cfg['platform_commission_percent'] ?? 5);
            $delFee = $fulfill === 'delivery' ? (float)($cfg['delivery_base_fee_bdt'] ?? 80) : 0.0;

            $subtotal = 0.0; $resolved = [];
            foreach ($items as $it) {
                $qty = (float)($it['quantity_kg'] ?? 0);
                $ls = $pdo->prepare("SELECT ml.*, c.name AS crop_name, i.available_quantity_kg AS inv_avail FROM marketplace_listings ml JOIN crops c ON c.id=ml.crop_id JOIN inventory i ON i.id=ml.inventory_id WHERE ml.id=? FOR UPDATE");
                $ls->execute([(int)$it['listing_id']]); $listing = $ls->fetch();
                if (!$listing || $listing['status'] !== 'active') fail("Listing #{$it['listing_id']} unavailable", 400);
                $avail = min((float)$listing['available_quantity_kg'], (float)$listing['inv_avail']);
                if ($qty <= 0 || $qty > $avail) fail("Only {$avail} kg available for \"{$listing['title']}\"", 409);
                $line = round($qty * (float)$listing['price_per_kg'], 2);
                $subtotal = round($subtotal + $line, 2);
                $resolved[] = [$listing, $qty, $line];
            }
            $comm = round($subtotal * ($commPct / 100), 2);
            $total = round($subtotal + $delFee, 2);
            $orderCode = 'ORD-' . date('Y') . '-' . random_int(10000, 99999);

            if ($payMethod === 'wallet') {
                $ws = $pdo->prepare("SELECT * FROM wallets WHERE user_id=? FOR UPDATE"); $ws->execute([$u['id']]); $bw = $ws->fetch();
                if (!$bw || (float)$bw['available_balance_bdt'] < $total) fail("Insufficient wallet balance. Required: ৳$total", 400);
                $bb = (float)$bw['available_balance_bdt']; $ba = round($bb - $total, 2);
                $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, total_spent_bdt=total_spent_bdt+? WHERE id=?")->execute([$ba, $total, $bw['id']]);
                $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'marketplace_purchase','debit',?,?,?,'completed',?)")
                    ->execute([$bw['id'], $u['id'], 'WTX-' . time() . random_int(10,99), "ord-$orderCode", $total, $bb, $ba, "Marketplace order $orderCode"]);
            }

            $pdo->prepare("INSERT INTO orders (order_code,buyer_id,subtotal_bdt,delivery_fee_bdt,commission_bdt,total_amount_bdt,payment_method,payment_status,fulfillment_type,delivery_address,status) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
                ->execute([$orderCode, $u['id'], $subtotal, $delFee, $comm, $total, $payMethod, $payMethod === 'wallet' ? 'paid' : 'pending', $fulfill, $b['delivery_address'] ?? ($u['address'] ?: 'Dhaka'), $payMethod === 'wallet' ? 'confirmed' : 'pending']);
            $oid = (int)$pdo->lastInsertId();

            foreach ($resolved as [$listing, $qty, $line]) {
                $pdo->prepare("INSERT INTO order_items (order_id,listing_id,inventory_id,seller_id,crop_name,quantity_kg,unit_price_bdt,subtotal_bdt) VALUES (?,?,?,?,?,?,?,?)")
                    ->execute([$oid, $listing['id'], $listing['inventory_id'], $listing['seller_id'], $listing['crop_name'], $qty, $listing['price_per_kg'], $line]);
                $newQty = max(0, round((float)$listing['available_quantity_kg'] - $qty, 2));
                $pdo->prepare("UPDATE marketplace_listings SET available_quantity_kg=?, status=IF(?<=0,'sold_out','active') WHERE id=?")->execute([$newQty, $newQty, $listing['id']]);
                $pdo->prepare("UPDATE inventory SET available_quantity_kg=GREATEST(0, available_quantity_kg-?), status=IF(available_quantity_kg-?<=0,'depleted','active') WHERE id=?")->execute([$qty, $qty, $listing['inventory_id']]);

                if ($payMethod === 'wallet' && !(int)$listing['is_agroverse_owned'] && (int)$listing['seller_id'] !== (int)$u['id']) {
                    $net = round($line * (1 - $commPct / 100), 2);
                    $sws = $pdo->prepare("SELECT * FROM wallets WHERE user_id=? FOR UPDATE"); $sws->execute([$listing['seller_id']]);
                    if ($sw = $sws->fetch()) {
                        $sb = (float)$sw['available_balance_bdt']; $sa = round($sb + $net, 2);
                        $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, total_earned_bdt=total_earned_bdt+? WHERE id=?")->execute([$sa, $net, $sw['id']]);
                        $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'marketplace_sale','credit',?,?,?,'completed',?)")
                            ->execute([$sw['id'], $listing['seller_id'], 'WTX-SL-' . time() . random_int(10,99), "sale-$orderCode-{$listing['id']}", $net, $sb, $sa, "Marketplace sale $orderCode"]);
                    }
                }
            }
            $trk = 'TRK-' . date('Y') . '-' . random_int(10000, 99999);
            $pdo->prepare("INSERT INTO delivery_records (tracking_code,order_id,customer_id,delivery_type,recipient_name,recipient_phone,address,status) VALUES (?,?,?,?,?,?,?,'requested')")
                ->execute([$trk, $oid, $u['id'], $fulfill === 'farm_pickup' ? 'farm_pickup' : 'home_delivery', $u['full_name'], $u['phone'], $b['delivery_address'] ?? ($u['address'] ?: 'Farm Pickup')]);
            awardXp((int)$u['id'], 80, ['marketplaceTrade' => true]);
            logAudit((int)$u['id'], $u['role'], 'ORDER_PLACED', 'order', $oid, ['orderCode' => $orderCode, 'total' => $total]);
            $pdo->commit();
            jsonOut(['success' => true, 'order' => ['id' => $oid, 'order_code' => $orderCode, 'total_amount_bdt' => $total, 'tracking_code' => $trk]], 201);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'GET' && $path === '/orders') {
        $u = requireAuth();
        $isAdmin = in_array($u['role'], ['admin','super_admin'], true);
        $st = $pdo->prepare("SELECT o.*, u.full_name AS buyer_name, dr.tracking_code, dr.status AS delivery_status FROM orders o JOIN users u ON u.id=o.buyer_id LEFT JOIN delivery_records dr ON dr.order_id=o.id " . ($isAdmin ? '' : 'WHERE o.buyer_id=? ') . "ORDER BY o.created_at DESC");
        $st->execute($isAdmin ? [] : [$u['id']]);
        $orders = $st->fetchAll();
        if ($orders) {
            $ids = array_column($orders, 'id');
            $in = implode(',', array_fill(0, count($ids), '?'));
            $ist = $pdo->prepare("SELECT * FROM order_items WHERE order_id IN ($in)"); $ist->execute($ids);
            $map = []; foreach ($ist->fetchAll() as $it) $map[$it['order_id']][] = $it;
            foreach ($orders as &$o) $o['items'] = $map[$o['id']] ?? [];
        }
        jsonOut(['success' => true, 'orders' => $orders]);
    }

    if ($method === 'PUT' && preg_match('#^/admin/orders/(\d+)/status$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $b = bodyJson(); $status = (string)($b['status'] ?? '');
        $pdo->prepare('UPDATE orders SET status=? WHERE id=?')->execute([$status, $m[1]]);
        jsonOut(['success' => true, 'id' => (int)$m[1], 'status' => $status]);
    }

    // ==================== WALLET & PAYMENTS ====================
    if ($method === 'GET' && $path === '/wallet') {
        $u = requireAuth();
        $w = $pdo->prepare('SELECT * FROM wallets WHERE user_id=?'); $w->execute([$u['id']]);
        $p = $pdo->prepare('SELECT * FROM payment_records WHERE user_id=? ORDER BY created_at DESC LIMIT 15'); $p->execute([$u['id']]);
        $s = $pdo->query("SELECT setting_key, setting_value FROM system_settings WHERE category='payments'")->fetchAll();
        jsonOut(['success' => true, 'wallet' => $w->fetch() ?: ['available_balance_bdt' => 0, 'pending_balance_bdt' => 0], 'payments' => $p->fetchAll(), 'paymentConfig' => array_column($s, 'setting_value', 'setting_key')]);
    }

    if ($method === 'GET' && $path === '/wallet/transactions') {
        $u = requireAuth();
        $st = $pdo->prepare('SELECT * FROM wallet_transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 50'); $st->execute([$u['id']]);
        jsonOut(['success' => true, 'transactions' => $st->fetchAll()]);
    }

    if ($method === 'POST' && $path === '/wallet/deposit') {
        $u = requireAuth();
        $b = bodyJson();
        $amt = round((float)($b['amount_bdt'] ?? 0), 2);
        $gw = (string)($b['gateway'] ?? 'manual');
        if ($amt < 100 || !in_array($gw, ['bkash','nagad','sslcommerz','manual'], true)) fail('Valid amount (>= 100) and gateway required', 400);
        $idem = (string)($b['idempotency_key'] ?? "dep-{$u['id']}-$gw-" . time() . '-' . random_int(100,999));

        $pdo->beginTransaction();
        try {
            $ws = $pdo->prepare('SELECT * FROM wallets WHERE user_id=? FOR UPDATE'); $ws->execute([$u['id']]); $w = $ws->fetch();
            if ($gw === 'sslcommerz') {
                $before = (float)$w['available_balance_bdt']; $after = round($before + $amt, 2);
                $ext = $b['external_tx_id'] ?: ('SSL-' . time());
                $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, total_deposited_bdt=total_deposited_bdt+? WHERE id=?")->execute([$after, $amt, $w['id']]);
                $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'deposit','credit',?,?,?,'completed',?)")
                    ->execute([$w['id'], $u['id'], 'WTX-SSL-' . time() . random_int(10,99), $idem, $amt, $before, $after, "SSLCommerz Sandbox Deposit ($ext)"]);
                $wtxId = (int)$pdo->lastInsertId();
                $pdo->prepare("INSERT INTO payment_records (user_id,wallet_transaction_id,gateway,external_tx_id,idempotency_key,amount_bdt,purpose,sender_account,status,verified_at) VALUES (?,?,?,?,?,?,'wallet_deposit','SSLCommerz Sandbox','completed',NOW())")
                    ->execute([$u['id'], $wtxId, $gw, $ext, $idem, $amt]);
                createNotification((int)$u['id'], 'payment_confirmed', "Wallet Credited: ৳$amt", "SSLCommerz deposit confirmed. Balance: ৳$after.", '/wallet');
                logAudit((int)$u['id'], $u['role'], 'WALLET_DEPOSIT_COMPLETED', 'payment_record', $pdo->lastInsertId(), ['amount' => $amt]);
                $pdo->commit();
                jsonOut(['success' => true, 'payment' => ['status' => 'completed', 'amount_bdt' => $amt, 'gateway' => $gw]], 201);
            }

            $ext = $b['external_tx_id'] ?: (strtoupper($gw) . '-' . random_int(100000,999999));
            $pdo->prepare("UPDATE wallets SET pending_balance_bdt=pending_balance_bdt+? WHERE id=?")->execute([$amt, $w['id']]);
            $pdo->prepare("INSERT INTO payment_records (user_id,gateway,external_tx_id,idempotency_key,amount_bdt,purpose,sender_account,status) VALUES (?,?,?,?,?,'wallet_deposit',?,'pending')")
                ->execute([$u['id'], $gw, $ext, $idem, $amt, $b['sender_account'] ?? $u['phone']]);
            $pid = (int)$pdo->lastInsertId();
            notifyAdmins('payment_pending', "Verify " . strtoupper($gw) . " Deposit: ৳$amt", "{$u['full_name']} submitted TrxID $ext.");
            logAudit((int)$u['id'], $u['role'], 'WALLET_DEPOSIT_PENDING', 'payment_record', $pid, ['amount' => $amt, 'gateway' => $gw]);
            $pdo->commit();
            jsonOut(['success' => true, 'payment' => ['id' => $pid, 'status' => 'pending', 'amount_bdt' => $amt, 'gateway' => $gw]], 201);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'POST' && preg_match('#^/admin/payments/(\d+)/verify$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $b = bodyJson(); $dec = ($b['decision'] ?? 'verified') === 'rejected' ? 'rejected' : 'verified';
        $pdo->beginTransaction();
        try {
            $ps = $pdo->prepare('SELECT * FROM payment_records WHERE id=? FOR UPDATE'); $ps->execute([$m[1]]); $pay = $ps->fetch();
            if (!$pay || $pay['status'] !== 'pending') fail('Payment not pending', 409);
            $ws = $pdo->prepare('SELECT * FROM wallets WHERE user_id=? FOR UPDATE'); $ws->execute([$pay['user_id']]); $w = $ws->fetch();
            $amt = (float)$pay['amount_bdt'];
            if ($dec === 'rejected') {
                $pdo->prepare("UPDATE payment_records SET status='rejected', verified_by=?, verified_at=NOW() WHERE id=?")->execute([$u['id'], $pay['id']]);
                $pdo->prepare("UPDATE wallets SET pending_balance_bdt=GREATEST(0, pending_balance_bdt-?) WHERE id=?")->execute([$amt, $w['id']]);
                $pdo->commit();
                jsonOut(['success' => true, 'payment' => ['id' => (int)$pay['id'], 'status' => 'rejected']]);
            }
            $before = (float)$w['available_balance_bdt']; $after = round($before + $amt, 2);
            $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, pending_balance_bdt=GREATEST(0, pending_balance_bdt-?), total_deposited_bdt=total_deposited_bdt+? WHERE id=?")->execute([$after, $amt, $amt, $w['id']]);
            $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'deposit','credit',?,?,?,'completed',?)")
                ->execute([$w['id'], $pay['user_id'], 'WTX-VER-' . time() . random_int(10,99), "verify-pay-{$pay['id']}", $amt, $before, $after, "Verified " . strtoupper($pay['gateway']) . " deposit ({$pay['external_tx_id']})"]);
            $wtxId = (int)$pdo->lastInsertId();
            $pdo->prepare("UPDATE payment_records SET status='completed', wallet_transaction_id=?, verified_by=?, verified_at=NOW() WHERE id=?")->execute([$wtxId, $u['id'], $pay['id']]);
            createNotification((int)$pay['user_id'], 'payment_confirmed', "Deposit Verified: ৳$amt Credited!", "Your manual deposit was verified. New balance: ৳$after.", '/wallet');
            logAudit((int)$u['id'], $u['role'], 'PAYMENT_VERIFIED', 'payment_record', $pay['id'], ['amount' => $amt]);
            $pdo->commit();
            jsonOut(['success' => true, 'payment' => ['id' => (int)$pay['id'], 'status' => 'completed', 'wallet_balance_after' => $after]]);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    // ==================== GAME & NOTIFICATIONS ====================
    if ($method === 'GET' && $path === '/game/profile') {
        $u = requireAuth();
        $pdo->prepare("INSERT IGNORE INTO game_profiles (user_id, xp, level, level_title) VALUES (?, 0, 1, 'Beginner Farmer')")->execute([$u['id']]);
        $gp = $pdo->prepare('SELECT * FROM game_profiles WHERE user_id=?'); $gp->execute([$u['id']]); $profile = $gp->fetch();
        $ach = $pdo->prepare("SELECT ga.*, ua.unlocked_at, IF(ua.user_id IS NULL,0,1) AS unlocked FROM game_achievements ga LEFT JOIN user_achievements ua ON ua.achievement_id=ga.id AND ua.user_id=? ORDER BY unlocked DESC, ga.xp_reward ASC");
        $ach->execute([$u['id']]);
        $lb = $pdo->query("SELECT gp.user_id, u.full_name, u.division, gp.xp, gp.level, gp.level_title, gp.total_harvested_kg, gp.seasonal_points FROM game_profiles gp JOIN users u ON u.id=gp.user_id ORDER BY gp.xp DESC LIMIT 10")->fetchAll();
        $vp = $pdo->prepare("SELECT fc.id,fc.cycle_code,fc.status,fc.current_stage_order,fc.current_stage_name,fc.progress_percent,fc.health_status,fc.expected_yield_kg,fc.actual_yield_kg,c.name AS crop_name,c.slug AS crop_slug,fp.plot_code,fp.size_sqft,f.name AS farm_name,f.location AS farm_location,uf.full_name AS farmer_name FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id JOIN farm_plots fp ON fp.id=fc.plot_id JOIN farms f ON f.id=fc.farm_id LEFT JOIN users uf ON uf.id=fc.assigned_farmer_id WHERE fc.customer_id=? ORDER BY fc.status='completed' ASC, fc.updated_at DESC");
        $vp->execute([$u['id']]); $plots = $vp->fetchAll();
        $nextLv = null; foreach (gameLevels() as $lv) { if ($lv['minXp'] > (int)$profile['xp']) { $nextLv = $lv; break; } }
        jsonOut(['success' => true, 'profile' => $profile, 'nextLevel' => $nextLv, 'levels' => gameLevels(), 'achievements' => $ach->fetchAll(), 'leaderboard' => $lb, 'virtualPlots' => $plots, 'seasonalChallenges' => [
            ['id' => 'rabi-2026', 'title' => 'Rabi Winter Harvest Challenge', 'description' => 'Complete 1 verified Rabi crop cycle with Grade A/A+ quality.', 'reward' => '+400 Seasonal Points', 'progress' => min(100, (int)$profile['total_cycles_completed'] * 100)],
            ['id' => 'diversify-bd', 'title' => 'Bangladesh Crop Diversity Quest', 'description' => 'Cultivate crops across 2 different divisions.', 'reward' => '+300 XP', 'progress' => min(100, (int)round((count(array_unique(array_column($plots, 'farm_location'))) / 2) * 100))],
        ]]);
    }

    if ($method === 'GET' && $path === '/notifications') {
        $u = requireAuth();
        $st = $pdo->prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 40'); $st->execute([$u['id']]);
        jsonOut(['success' => true, 'notifications' => $st->fetchAll()]);
    }
    if ($method === 'PUT' && $path === '/notifications/read-all') {
        $u = requireAuth(); $pdo->prepare('UPDATE notifications SET is_read=1 WHERE user_id=?')->execute([$u['id']]);
        jsonOut(['success' => true]);
    }
    if ($method === 'PUT' && preg_match('#^/notifications/(\d+)/read$#', $path, $m)) {
        $u = requireAuth(); $pdo->prepare('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?')->execute([$m[1], $u['id']]);
        jsonOut(['success' => true]);
    }

    // ==================== ADMIN & SUPER ADMIN ====================
    if ($method === 'GET' && $path === '/admin/dashboard') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $counts = $pdo->query(
            "SELECT
              (SELECT COUNT(*) FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='customer') AS total_customers,
              (SELECT COUNT(*) FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='farmer') AS total_farmers,
              (SELECT COUNT(*) FROM farms) AS total_farms,
              (SELECT COUNT(*) FROM farm_plots) AS total_plots,
              (SELECT COUNT(*) FROM farm_plots WHERE availability_status='available') AS available_plots,
              (SELECT COUNT(*) FROM farming_cycles WHERE status NOT IN ('completed','failed','cancelled')) AS active_cycles,
              (SELECT COUNT(*) FROM farming_cycles WHERE status='harvest_ready') AS harvest_ready_cycles,
              (SELECT COALESCE(SUM(harvested_quantity_kg),0) FROM harvests WHERE verification_status='approved') AS total_harvested_kg,
              (SELECT COUNT(*) FROM orders) AS total_orders,
              (SELECT COALESCE(SUM(total_amount_bdt),0) FROM plot_bookings WHERE payment_status='paid')
                + (SELECT COALESCE(SUM(cultivation_cost_bdt),0) FROM farming_cycles)
                + (SELECT COALESCE(SUM(total_amount_bdt),0) FROM orders WHERE payment_status='paid') AS total_revenue_bdt,
              (SELECT COALESCE(SUM(amount_bdt),0) FROM farming_expenses) AS total_expenses_bdt,
              (SELECT COUNT(*) FROM payment_records WHERE status='pending') AS pending_payments,
              (SELECT COUNT(*) FROM farming_tasks WHERE verification_status='pending_review')
                + (SELECT COUNT(*) FROM harvests WHERE verification_status='pending')
                + (SELECT COUNT(*) FROM farming_cycles WHERE status='pending') AS pending_verifications"
        )->fetch();
        $farmUtil = $pdo->query("SELECT f.name AS farm, COUNT(fp.id) AS total_plots, SUM(CASE WHEN fp.availability_status IN ('occupied','reserved') THEN 1 ELSE 0 END) AS used_plots, SUM(CASE WHEN fp.availability_status='available' THEN 1 ELSE 0 END) AS free_plots FROM farms f LEFT JOIN farm_plots fp ON fp.farm_id=f.id GROUP BY f.id")->fetchAll();
        $farmerPerf = $pdo->query("SELECT u.id, u.full_name AS farmer, COUNT(ft.id) AS total_tasks, SUM(CASE WHEN ft.status='completed' THEN 1 ELSE 0 END) AS completed_tasks, SUM(CASE WHEN ft.status='needs_review' THEN 1 ELSE 0 END) AS awaiting_review FROM users u JOIN roles r ON r.id=u.role_id LEFT JOIN farming_tasks ft ON ft.assigned_farmer_id=u.id WHERE r.name='farmer' GROUP BY u.id")->fetchAll();
        $monthly = [
            ['month'=>'Jul','revenue'=>42000,'expenses'=>18500],
            ['month'=>'Aug','revenue'=>58500,'expenses'=>24000],
            ['month'=>'Sep','revenue'=>69000,'expenses'=>28200],
            ['month'=>'Oct','revenue'=>84200,'expenses'=>33100],
            ['month'=>'Nov','revenue'=>max(95000,(int)round((float)$counts['total_revenue_bdt'])),'expenses'=>max(36000,(int)round((float)$counts['total_expenses_bdt']))],
        ];
        jsonOut(['success' => true, 'overview' => $counts, 'charts' => ['monthlyTrend' => $monthly, 'farmUtilization' => $farmUtil, 'farmerPerformance' => $farmerPerf]]);
    }

    if ($method === 'GET' && $path === '/admin/verification-requests') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $pCycles = $pdo->query("SELECT fc.*, c.name AS crop_name, f.name AS farm_name, fp.plot_code, uc.full_name AS customer_name FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id JOIN farms f ON f.id=fc.farm_id JOIN farm_plots fp ON fp.id=fc.plot_id JOIN users uc ON uc.id=fc.customer_id WHERE fc.status='pending' ORDER BY fc.created_at ASC")->fetchAll();
        $pTasks = $pdo->query("SELECT ft.*, fc.cycle_code, c.name AS crop_name, fp.plot_code, f.name AS farm_name, u.full_name AS farmer_name, te.description AS evidence_description, te.media_urls_json, te.input_quantity FROM farming_tasks ft JOIN farming_cycles fc ON fc.id=ft.cycle_id JOIN crops c ON c.id=fc.crop_id JOIN farm_plots fp ON fp.id=ft.plot_id JOIN farms f ON f.id=ft.farm_id LEFT JOIN users u ON u.id=ft.assigned_farmer_id LEFT JOIN task_evidence te ON te.id=(SELECT id FROM task_evidence WHERE task_id=ft.id ORDER BY submitted_at DESC LIMIT 1) WHERE ft.verification_status='pending_review' ORDER BY ft.completed_at ASC")->fetchAll();
        foreach ($pTasks as &$t) $t['media_urls'] = parseJson($t['media_urls_json'], []);
        $pHarv = $pdo->query("SELECT h.*, fc.cycle_code, c.name AS crop_name, fp.plot_code, f.name AS farm_name, uc.full_name AS customer_name, uf.full_name AS farmer_name FROM harvests h JOIN farming_cycles fc ON fc.id=h.cycle_id JOIN crops c ON c.id=h.crop_id JOIN farm_plots fp ON fp.id=fc.plot_id JOIN farms f ON f.id=fc.farm_id JOIN users uc ON uc.id=h.customer_id JOIN users uf ON uf.id=h.farmer_id WHERE h.verification_status='pending'")->fetchAll();
        $pPay = $pdo->query("SELECT pr.*, u.full_name AS customer_name, u.email AS customer_email FROM payment_records pr JOIN users u ON u.id=pr.user_id WHERE pr.status='pending'")->fetchAll();
        jsonOut(['success' => true, 'pendingCycles' => $pCycles, 'pendingTasks' => $pTasks, 'pendingHarvests' => $pHarv, 'pendingPayments' => $pPay]);
    }

    if ($method === 'GET' && $path === '/admin/farming-cycles') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $rows = $pdo->query("SELECT fc.*, c.name AS crop_name, f.name AS farm_name, fp.plot_code, uc.full_name AS customer_name, uf.full_name AS farmer_name FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id JOIN farms f ON f.id=fc.farm_id JOIN farm_plots fp ON fp.id=fc.plot_id JOIN users uc ON uc.id=fc.customer_id LEFT JOIN users uf ON uf.id=fc.assigned_farmer_id ORDER BY fc.created_at DESC")->fetchAll();
        jsonOut(['success' => true, 'cycles' => $rows]);
    }

    if ($method === 'GET' && $path === '/admin/users') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $rows = $pdo->query("SELECT u.id,u.full_name,u.email,u.phone,u.division,u.status,u.is_verified_seller,u.created_at,r.name AS role,r.display_name AS role_display,w.available_balance_bdt FROM users u JOIN roles r ON r.id=u.role_id LEFT JOIN wallets w ON w.user_id=u.id ORDER BY u.created_at DESC")->fetchAll();
        jsonOut(['success' => true, 'users' => $rows]);
    }

    if ($method === 'POST' && $path === '/admin/users') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $b = bodyJson(); $role = (string)($b['role'] ?? 'farmer');
        if (in_array($role, ['admin','super_admin'], true) && $u['role'] !== 'super_admin') fail('Only Super Admin can create admin accounts', 403);
        $rs = $pdo->prepare('SELECT id FROM roles WHERE name=?'); $rs->execute([$role]); $rr = $rs->fetch();
        $pdo->prepare("INSERT INTO users (role_id,full_name,email,phone,password_hash,division) VALUES (?,?,?,?,?,?)")->execute([$rr['id'], $b['full_name'], strtolower($b['email']), $b['phone'] ?? null, password_hash($b['password'] ?? 'Password123!', PASSWORD_BCRYPT), $b['division'] ?? 'Dhaka']);
        $nid = (int)$pdo->lastInsertId();
        $pdo->prepare('INSERT INTO wallets (user_id) VALUES (?)')->execute([$nid]);
        if ($role === 'farmer' && !empty($b['farm_id'])) $pdo->prepare('INSERT IGNORE INTO farm_farmers (farm_id,farmer_id) VALUES (?,?)')->execute([(int)$b['farm_id'], $nid]);
        logAudit((int)$u['id'], $u['role'], 'USER_CREATED_BY_ADMIN', 'user', $nid, ['role' => $role]);
        jsonOut(['success' => true, 'id' => $nid], 201);
    }

    if ($method === 'GET' && $path === '/admin/reports') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $txs = $pdo->query("SELECT wt.reference_code, u.full_name AS user_name, wt.tx_type, wt.direction, wt.amount_bdt, wt.status, wt.description, wt.created_at FROM wallet_transactions wt JOIN users u ON u.id=wt.user_id ORDER BY wt.created_at DESC LIMIT 200")->fetchAll();
        if (($_GET['format'] ?? '') === 'csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="agroverse-financial-report.csv"');
            echo "Reference,User,Type,Direction,Amount_BDT,Status,Description,Date\n";
            foreach ($txs as $t) echo '"' . implode('","', [$t['reference_code'],$t['user_name'],$t['tx_type'],$t['direction'],$t['amount_bdt'],$t['status'],str_replace('"','""',$t['description']),$t['created_at']]) . "\"\n";
            exit;
        }
        jsonOut(['success' => true, 'transactions' => $txs]);
    }

    if ($method === 'GET' && $path === '/admin/audit-logs') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        $logs = $pdo->query("SELECT al.*, u.full_name AS actor_name FROM audit_logs al LEFT JOIN users u ON u.id=al.actor_id ORDER BY al.created_at DESC LIMIT 100")->fetchAll();
        jsonOut(['success' => true, 'logs' => $logs]);
    }

    if ($method === 'GET' && $path === '/admin/settings') {
        $u = requireAuth(); requireRole($u, ['admin','super_admin']);
        jsonOut(['success' => true, 'settings' => $pdo->query('SELECT * FROM system_settings ORDER BY category ASC, setting_key ASC')->fetchAll()]);
    }

    if ($method === 'PUT' && $path === '/admin/settings') {
        $u = requireAuth(); requireRole($u, ['super_admin']);
        $b = bodyJson();
        $st = $pdo->prepare('UPDATE system_settings SET setting_value=?, updated_by=? WHERE setting_key=?');
        foreach ($b['settings'] ?? [] as $item) $st->execute([(string)$item['setting_value'], $u['id'], $item['setting_key']]);
        logAudit((int)$u['id'], $u['role'], 'SYSTEM_SETTINGS_UPDATED', 'system_settings');
        jsonOut(['success' => true, 'settings' => $pdo->query('SELECT * FROM system_settings ORDER BY category ASC, setting_key ASC')->fetchAll()]);
    }

    return false;
}
