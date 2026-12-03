<?php
declare(strict_types=1);

function handleCoreRoutes(string $method, string $path): bool {
    $pdo = db();

    // ==================== AUTH ====================
    if ($method === 'POST' && $path === '/auth/register') {
        $b = bodyJson();
        $name = trim((string)($b['full_name'] ?? ''));
        $email = strtolower(trim((string)($b['email'] ?? '')));
        $pass = (string)($b['password'] ?? '');
        if (strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 6) {
            fail('Valid full name, email, and password (min 6 chars) are required', 400);
        }
        $chk = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $chk->execute([$email]);
        if ($chk->fetch()) fail('An account with this email already exists', 409);

        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $pdo->beginTransaction();
        try {
            $role = $pdo->query("SELECT id, name, display_name FROM roles WHERE name = 'customer'")->fetch();
            $st = $pdo->prepare("INSERT INTO users (role_id, full_name, email, phone, password_hash, address, division) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $st->execute([$role['id'], $name, $email, $b['phone'] ?? null, $hash, $b['address'] ?? null, $b['division'] ?? 'Dhaka']);
            $uid = (int)$pdo->lastInsertId();
            $pdo->prepare("INSERT INTO wallets (user_id, available_balance_bdt) VALUES (?, 0.00)")->execute([$uid]);
            $pdo->prepare("INSERT INTO game_profiles (user_id, xp, level, level_title) VALUES (?, 50, 1, 'Beginner Farmer')")->execute([$uid]);
            createNotification($uid, 'welcome', 'Welcome to AgroVerse!', 'Your account is active. Browse farms, reserve a real plot, and start growing virtually & physically.', '/farms');
            logAudit($uid, 'customer', 'USER_REGISTERED', 'user', $uid, ['email' => $email]);
            $pdo->commit();
            $user = ['id' => $uid, 'full_name' => $name, 'email' => $email, 'phone' => $b['phone'] ?? null, 'address' => $b['address'] ?? null, 'division' => $b['division'] ?? 'Dhaka', 'role' => $role['name'], 'role_display' => $role['display_name'], 'is_verified_seller' => 0];
            jsonOut(['success' => true, 'token' => jwtSign(['id' => $uid, 'email' => $email, 'role' => $role['name']]), 'user' => $user], 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    if ($method === 'POST' && $path === '/auth/login') {
        $b = bodyJson();
        $email = strtolower(trim((string)($b['email'] ?? '')));
        $pass = (string)($b['password'] ?? '');
        $st = $pdo->prepare("SELECT u.*, r.name AS role, r.display_name AS role_display FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?");
        $st->execute([$email]);
        $rec = $st->fetch();
        if (!$rec || !password_verify($pass, $rec['password_hash'])) fail('Invalid email or password', 401);
        if ($rec['status'] !== 'active') fail('Account is suspended or pending', 403);
        $pdo->prepare("UPDATE users SET last_login_at = NOW() WHERE id = ?")->execute([$rec['id']]);
        logAudit((int)$rec['id'], $rec['role'], 'USER_LOGIN', 'user', $rec['id']);
        $user = [
            'id' => (int)$rec['id'], 'full_name' => $rec['full_name'], 'email' => $rec['email'],
            'phone' => $rec['phone'], 'address' => $rec['address'], 'division' => $rec['division'],
            'avatar_url' => $rec['avatar_url'], 'role' => $rec['role'], 'role_display' => $rec['role_display'],
            'is_verified_seller' => (int)$rec['is_verified_seller'],
        ];
        jsonOut(['success' => true, 'token' => jwtSign(['id' => (int)$rec['id'], 'email' => $rec['email'], 'role' => $rec['role']]), 'user' => $user]);
    }

    if ($method === 'POST' && $path === '/auth/logout') {
        $u = requireAuth();
        logAudit((int)$u['id'], $u['role'], 'USER_LOGOUT', 'user', $u['id']);
        jsonOut(['success' => true, 'message' => 'Logged out successfully']);
    }

    if ($method === 'GET' && $path === '/auth/me') {
        $u = requireAuth();
        $w = $pdo->prepare("SELECT * FROM wallets WHERE user_id = ?"); $w->execute([$u['id']]);
        $gp = $pdo->prepare("SELECT * FROM game_profiles WHERE user_id = ?"); $gp->execute([$u['id']]);
        $un = $pdo->prepare("SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0"); $un->execute([$u['id']]);
        $ps = $pdo->prepare("SELECT p.code FROM permissions p JOIN role_permissions rp ON rp.permission_id=p.id JOIN roles r ON r.id=rp.role_id WHERE r.name=?");
        $ps->execute([$u['role']]);
        jsonOut([
            'success' => true, 'user' => $u, 'wallet' => $w->fetch() ?: null, 'gameProfile' => $gp->fetch() ?: null,
            'unreadNotifications' => (int)($un->fetch()['cnt'] ?? 0),
            'permissions' => array_column($ps->fetchAll(), 'code'),
        ]);
    }

    if ($method === 'PUT' && $path === '/auth/profile') {
        $u = requireAuth();
        $b = bodyJson();
        $pdo->prepare("UPDATE users SET full_name=COALESCE(?,full_name), phone=COALESCE(?,phone), address=COALESCE(?,address), division=COALESCE(?,division) WHERE id=?")
            ->execute([$b['full_name'] ?? null, $b['phone'] ?? null, $b['address'] ?? null, $b['division'] ?? null, $u['id']]);
        $st = $pdo->prepare("SELECT u.id,u.full_name,u.email,u.phone,u.address,u.division,u.avatar_url,u.is_verified_seller,r.name AS role,r.display_name AS role_display FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?");
        $st->execute([$u['id']]);
        jsonOut(['success' => true, 'user' => $st->fetch()]);
    }

    // ==================== FARMS & PLOTS ====================
    if ($method === 'GET' && $path === '/farms') {
        $conds = []; $params = [];
        if (!empty($_GET['division'])) { $conds[] = 'f.division = ?'; $params[] = $_GET['division']; }
        if (!empty($_GET['status'])) { $conds[] = 'f.status = ?'; $params[] = $_GET['status']; } else { $conds[] = "f.status = 'active'"; }
        $where = 'WHERE ' . implode(' AND ', $conds);
        $st = $pdo->prepare(
            "SELECT f.*, COUNT(fp.id) AS total_plots, SUM(CASE WHEN fp.availability_status='available' THEN 1 ELSE 0 END) AS available_plots
             FROM farms f LEFT JOIN farm_plots fp ON fp.farm_id = f.id $where GROUP BY f.id ORDER BY f.id ASC"
        );
        $st->execute($params);
        $farms = $st->fetchAll();
        $ffRows = $pdo->query("SELECT ff.farm_id, u.id, u.full_name, u.phone FROM farm_farmers ff JOIN users u ON u.id=ff.farmer_id")->fetchAll();
        $fMap = [];
        foreach ($ffRows as $r) $fMap[$r['farm_id']][] = ['id' => $r['id'], 'full_name' => $r['full_name'], 'phone' => $r['phone']];
        foreach ($farms as &$f) {
            $f['resources'] = parseJson($f['resources_json'], []);
            $f['images'] = parseJson($f['images_json'], []);
            $f['assigned_farmers'] = $fMap[$f['id']] ?? [];
            $f['weather'] = weatherForDivision($f['division']);
        }
        jsonOut(['success' => true, 'farms' => $farms]);
    }

    if ($method === 'GET' && preg_match('#^/farms/(\d+)$#', $path, $m)) {
        $st = $pdo->prepare('SELECT * FROM farms WHERE id = ?'); $st->execute([$m[1]]);
        $farm = $st->fetch(); if (!$farm) fail('Farm not found', 404);
        $ps = $pdo->prepare("SELECT fp.*, u.full_name AS current_customer_name FROM farm_plots fp LEFT JOIN users u ON u.id=fp.current_customer_id WHERE fp.farm_id=? ORDER BY fp.size_sqft ASC");
        $ps->execute([$farm['id']]);
        $plots = $ps->fetchAll();
        foreach ($plots as &$p) $p['images'] = parseJson($p['images_json'], []);
        $farm['resources'] = parseJson($farm['resources_json'], []);
        $farm['images'] = parseJson($farm['images_json'], []);
        $farm['weather'] = weatherForDivision($farm['division']);
        $farm['plots'] = $plots;
        jsonOut(['success' => true, 'farm' => $farm]);
    }

    if ($method === 'GET' && $path === '/plots') {
        $conds = []; $params = [];
        foreach (['farm_id', 'availability_status', 'size_sqft', 'allocation_model'] as $k) {
            if (!empty($_GET[$k])) { $conds[] = "fp.$k = ?"; $params[] = $_GET[$k]; }
        }
        $where = $conds ? 'WHERE ' . implode(' AND ', $conds) : '';
        $st = $pdo->prepare("SELECT fp.*, f.name AS farm_name, f.location AS farm_location, f.division AS farm_division FROM farm_plots fp JOIN farms f ON f.id=fp.farm_id $where ORDER BY fp.availability_status ASC, fp.rent_price_bdt ASC");
        $st->execute($params);
        $plots = $st->fetchAll();
        foreach ($plots as &$p) $p['images'] = parseJson($p['images_json'], []);
        jsonOut(['success' => true, 'plots' => $plots]);
    }

    if ($method === 'POST' && $path === '/bookings') {
        $u = requireAuth(); requireRole($u, ['customer', 'admin', 'super_admin']);
        $b = bodyJson();
        if (empty($b['contract_accepted'])) fail('You must accept the land allocation and agricultural risk terms', 400);
        $plotId = (int)($b['plot_id'] ?? 0);
        $startDate = (string)($b['start_date'] ?? date('Y-m-d'));
        $duration = max(30, min(365, (int)($b['duration_days'] ?? 90)));
        $endDate = date('Y-m-d', strtotime("$startDate +$duration days"));

        $pdo->beginTransaction();
        try {
            $st = $pdo->prepare("SELECT fp.*, f.name AS farm_name FROM farm_plots fp JOIN farms f ON f.id=fp.farm_id WHERE fp.id=? FOR UPDATE");
            $st->execute([$plotId]);
            $plot = $st->fetch();
            if (!$plot) fail('Selected plot does not exist', 404);
            if ($plot['availability_status'] !== 'available') fail('This plot is currently unavailable or already reserved', 409);

            $ov = $pdo->prepare("SELECT id FROM plot_bookings WHERE plot_id=? AND status IN ('pending','confirmed','active') AND NOT (end_date < ? OR start_date > ?)");
            $ov->execute([$plotId, $startDate, $endDate]);
            if ($ov->fetch()) fail('Overlapping reservation exists for these dates', 409);

            $total = round((float)$plot['rent_price_bdt'] + (float)$plot['service_fee_bdt'], 2);
            $ws = $pdo->prepare("SELECT * FROM wallets WHERE user_id=? FOR UPDATE");
            $ws->execute([$u['id']]);
            $wallet = $ws->fetch();
            if (!$wallet || (float)$wallet['available_balance_bdt'] < $total) {
                fail("Insufficient wallet balance. Required: ৳$total. Please top up your wallet first.", 400);
            }

            $before = (float)$wallet['available_balance_bdt'];
            $after = round($before - $total, 2);
            $code = 'BK-' . date('Y') . '-' . random_int(1000, 9999);
            $txRef = 'WTX-' . time() . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));

            $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, total_spent_bdt=total_spent_bdt+? WHERE id=?")->execute([$after, $total, $wallet['id']]);
            $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'booking_payment','debit',?,?,?,'completed',?)")
                ->execute([$wallet['id'], $u['id'], $txRef, "bk-{$u['id']}-$plotId-" . time(), $total, $before, $after, "Plot reservation {$plot['plot_code']} at {$plot['farm_name']}"]);

            $bk = $pdo->prepare("INSERT INTO plot_bookings (booking_code,plot_id,customer_id,allocation_model,start_date,end_date,rent_amount_bdt,service_fee_bdt,total_amount_bdt,payment_status,status,contract_accepted,terms_snapshot_json) VALUES (?,?,?,?,?,?,?,?,?,'paid','confirmed',1,?)");
            $bk->execute([$code, $plotId, $u['id'], $plot['allocation_model'], $startDate, $endDate, $plot['rent_price_bdt'], $plot['service_fee_bdt'], $total, json_encode(['terms' => $plot['contractual_terms']])]);
            $bkId = (int)$pdo->lastInsertId();

            $pdo->prepare("UPDATE farm_plots SET availability_status='reserved', current_customer_id=? WHERE id=?")->execute([$u['id'], $plotId]);
            $pdo->prepare("UPDATE farms SET available_area_sqft=GREATEST(0, available_area_sqft-?) WHERE id=?")->execute([$plot['size_sqft'], $plot['farm_id']]);
            awardXp((int)$u['id'], 120, ['plotsBooked' => true]);
            createNotification((int)$u['id'], 'booking_confirmed', "Plot {$plot['plot_code']} Reserved!", "You reserved {$plot['name']} at {$plot['farm_name']}. Choose a crop to begin!", '/farms');
            notifyAdmins('new_booking', "New Plot Reservation: {$plot['plot_code']}", "{$u['full_name']} booked {$plot['name']} for ৳$total.", '/admin/operations');
            logAudit((int)$u['id'], $u['role'], 'PLOT_BOOKED', 'plot_booking', $bkId, ['plot_code' => $plot['plot_code'], 'total' => $total]);
            $pdo->commit();
            jsonOut(['success' => true, 'booking' => ['id' => $bkId, 'booking_code' => $code, 'plot_code' => $plot['plot_code'], 'total_amount_bdt' => $total, 'status' => 'confirmed']], 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    if ($method === 'GET' && $path === '/bookings/my-bookings') {
        $u = requireAuth();
        $st = $pdo->prepare(
            "SELECT pb.*, fp.plot_code, fp.name AS plot_name, fp.size_sqft, fp.dimensions, fp.soil_type, fp.availability_status,
                    f.id AS farm_id, f.name AS farm_name, f.location AS farm_location,
                    (SELECT COUNT(*) FROM farming_cycles fc WHERE fc.booking_id=pb.id AND fc.status NOT IN ('completed','failed','cancelled')) AS active_cycles_count
             FROM plot_bookings pb JOIN farm_plots fp ON fp.id=pb.plot_id JOIN farms f ON f.id=fp.farm_id
             WHERE pb.customer_id=? ORDER BY pb.created_at DESC"
        );
        $st->execute([$u['id']]);
        jsonOut(['success' => true, 'bookings' => $st->fetchAll()]);
    }

    if ($method === 'POST' && $path === '/admin/farms') {
        $u = requireAuth(); requireRole($u, ['admin', 'super_admin']);
        $b = bodyJson();
        $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', (string)$b['name'])) . '-' . substr((string)time(), -4);
        $st = $pdo->prepare("INSERT INTO farms (name,slug,location,division,address,latitude,longitude,total_area_sqft,available_area_sqft,soil_info,irrigation_facilities,resources_json,images_json,description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
        $area = (int)($b['total_area_sqft'] ?? 10000);
        $st->execute([$b['name'], $slug, $b['location'], $b['division'] ?? 'Dhaka', $b['address'], $b['latitude'] ?? 23.81, $b['longitude'] ?? 90.41, $area, $area, $b['soil_info'] ?? 'Fertile Loam', $b['irrigation_facilities'] ?? 'Drip Irrigation', json_encode($b['resources'] ?? []), json_encode($b['images'] ?? ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80']), $b['description'] ?? '']);
        $fid = (int)$pdo->lastInsertId();
        logAudit((int)$u['id'], $u['role'], 'FARM_CREATED', 'farm', $fid, ['name' => $b['name']]);
        jsonOut(['success' => true, 'farm' => ['id' => $fid, 'name' => $b['name']]], 201);
    }

    if ($method === 'POST' && $path === '/admin/plots') {
        $u = requireAuth(); requireRole($u, ['admin', 'super_admin']);
        $b = bodyJson();
        $model = ($b['allocation_model'] ?? 'dedicated') === 'shared' ? 'shared' : 'dedicated';
        $terms = $model === 'dedicated'
            ? 'Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this plot.'
            : 'Shared Crop Allocation: Customer holds a documented share of verified produce from this farm block.';
        $st = $pdo->prepare("INSERT INTO farm_plots (farm_id,plot_code,name,size_sqft,dimensions,soil_type,allocation_model,rent_price_bdt,service_fee_bdt,availability_status,contractual_terms) VALUES (?,?,?,?,?,?,?,?,?,'available',?)");
        $st->execute([(int)$b['farm_id'], strtoupper((string)$b['plot_code']), $b['name'], (int)$b['size_sqft'], $b['dimensions'] ?? '10ft × 10ft', $b['soil_type'] ?? 'Sandy Loam', $model, (float)$b['rent_price_bdt'], (float)($b['service_fee_bdt'] ?? 0), $terms]);
        $pid = (int)$pdo->lastInsertId();
        logAudit((int)$u['id'], $u['role'], 'PLOT_CREATED', 'farm_plot', $pid, ['plot_code' => $b['plot_code']]);
        jsonOut(['success' => true, 'plot' => ['id' => $pid]], 201);
    }

    // ==================== CROPS ====================
    if ($method === 'GET' && $path === '/crops') {
        $crops = $pdo->query("SELECT * FROM crops WHERE is_active = 1 ORDER BY name ASC")->fetchAll();
        $vars = $pdo->query("SELECT * FROM crop_varieties ORDER BY id ASC")->fetchAll();
        $stages = $pdo->query("SELECT * FROM crop_stages ORDER BY crop_id ASC, stage_order ASC")->fetchAll();
        $vMap = []; foreach ($vars as $v) $vMap[$v['crop_id']][] = $v;
        $sMap = []; foreach ($stages as $s) $sMap[$s['crop_id']][] = $s;
        foreach ($crops as &$c) {
            $c['disease_info'] = parseJson($c['disease_info_json'], []);
            $c['varieties'] = $vMap[$c['id']] ?? [];
            $c['stages'] = $sMap[$c['id']] ?? [];
        }
        jsonOut(['success' => true, 'crops' => $crops]);
    }

    if ($method === 'POST' && $path === '/admin/crops') {
        $u = requireAuth(); requireRole($u, ['admin', 'super_admin']);
        $b = bodyJson();
        $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', (string)$b['name'])) . '-' . substr((string)time(), -4);
        $days = (int)($b['estimated_growing_days'] ?? 75);
        $pdo->beginTransaction();
        try {
            $st = $pdo->prepare("INSERT INTO crops (name,slug,category,image_url,description,suitable_seasons,estimated_growing_days,expected_yield_min_kg,expected_yield_max_kg,estimated_cultivation_cost_bdt,estimated_market_price_bdt,buyback_price_bdt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
            $st->execute([$b['name'], $slug, $b['category'], $b['image_url'] ?: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80', $b['description'] ?? '', $b['suitable_seasons'] ?? 'Rabi', $days, (float)($b['expected_yield_min_kg'] ?? 25), (float)($b['expected_yield_max_kg'] ?? 45), (float)($b['estimated_cultivation_cost_bdt'] ?? 2000), (float)($b['estimated_market_price_bdt'] ?? 65), (float)($b['buyback_price_bdt'] ?? 50)]);
            $cid = (int)$pdo->lastInsertId();
            $base = [[1,'Land Preparation','land_preparation','soil_prep'],[2,'Seed Planting','planting','seeded'],[3,'Germination','germination','sprout'],[4,'Seedling','seedling','seedling'],[5,'Vegetative Growth','growing','vegetative'],[6,'Flowering','flowering','flowering'],[7,'Fruiting','fruiting','fruiting'],[8,'Harvest Ready','harvest_ready','harvest_ready'],[9,'Harvest Completed','completed','harvested']];
            $step = max(3, (int)round($days / 9));
            $ss = $pdo->prepare("INSERT INTO crop_stages (crop_id,stage_order,name,code,day_start,day_end,visual_key,description) VALUES (?,?,?,?,?,?,?,?)");
            foreach ($base as [$ord,$nm,$cd,$vis]) $ss->execute([$cid,$ord,$nm,$cd,($ord-1)*$step,$ord*$step,$vis,"$nm phase for {$b['name']}"]);
            logAudit((int)$u['id'], $u['role'], 'CROP_CREATED', 'crop', $cid, ['name' => $b['name']]);
            $pdo->commit();
            jsonOut(['success' => true, 'crop' => ['id' => $cid, 'name' => $b['name']]], 201);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    // ==================== FARMING CYCLES ====================
    if ($method === 'POST' && $path === '/farming-cycles') {
        $u = requireAuth(); requireRole($u, ['customer', 'admin', 'super_admin']);
        $b = bodyJson();
        if (empty($b['risk_disclosure_accepted'])) fail('Agricultural risk disclosure must be acknowledged', 400);
        $bookingId = (int)($b['booking_id'] ?? 0);
        $cropId = (int)($b['crop_id'] ?? 0);

        $pdo->beginTransaction();
        try {
            $bst = $pdo->prepare("SELECT pb.*, fp.farm_id, fp.plot_code, fp.size_sqft, f.name AS farm_name FROM plot_bookings pb JOIN farm_plots fp ON fp.id=pb.plot_id JOIN farms f ON f.id=fp.farm_id WHERE pb.id=? FOR UPDATE");
            $bst->execute([$bookingId]);
            $bk = $bst->fetch();
            if (!$bk) fail('Plot booking not found', 404);
            if ($u['role'] === 'customer' && (int)$bk['customer_id'] !== (int)$u['id']) fail('You do not own this plot booking', 403);

            $act = $pdo->prepare("SELECT id FROM farming_cycles WHERE plot_id=? AND status NOT IN ('completed','failed','cancelled')");
            $act->execute([$bk['plot_id']]);
            if ($act->fetch()) fail('This physical plot already has an active farming cycle', 409);

            $cst = $pdo->prepare("SELECT * FROM crops WHERE id=? AND is_active=1");
            $cst->execute([$cropId]);
            $crop = $cst->fetch();
            if (!$crop) fail('Selected crop not found', 404);
            if ((int)$bk['size_sqft'] < (int)$crop['required_area_sqft']) fail("{$crop['name']} requires at least {$crop['required_area_sqft']} sqft", 400);

            $areaFactor = max(1, (float)$bk['size_sqft'] / (float)$crop['required_area_sqft']);
            $cost = round((float)$crop['estimated_cultivation_cost_bdt'] * min($areaFactor, 4), 2);
            $expectedYield = round((((float)$crop['expected_yield_min_kg'] + (float)$crop['expected_yield_max_kg']) / 2) * $areaFactor, 2);

            $ws = $pdo->prepare("SELECT * FROM wallets WHERE user_id=? FOR UPDATE");
            $ws->execute([$bk['customer_id']]);
            $wallet = $ws->fetch();
            if (!$wallet || (float)$wallet['available_balance_bdt'] < $cost) fail("Insufficient wallet balance for {$crop['name']} package (৳$cost)", 400);

            $before = (float)$wallet['available_balance_bdt'];
            $after = round($before - $cost, 2);
            $code = 'CYC-' . date('Y') . '-' . random_int(1000, 9999);
            $pdo->prepare("UPDATE wallets SET available_balance_bdt=?, total_spent_bdt=total_spent_bdt+? WHERE id=?")->execute([$after, $cost, $wallet['id']]);
            $pdo->prepare("INSERT INTO wallet_transactions (wallet_id,user_id,reference_code,idempotency_key,tx_type,direction,amount_bdt,balance_before_bdt,balance_after_bdt,status,description) VALUES (?,?,?,?, 'package_payment','debit',?,?,?,'completed',?)")
                ->execute([$wallet['id'], $bk['customer_id'], 'WTX-' . time() . '-' . random_int(100,999), "cyc-$bookingId-" . time(), $cost, $before, $after, "Cultivation package for {$crop['name']} ($code)"]);

            $fst = $pdo->prepare("SELECT farmer_id FROM farm_farmers WHERE farm_id=? LIMIT 1"); $fst->execute([$bk['farm_id']]);
            $farmerId = $fst->fetch()['farmer_id'] ?? null;

            $ins = $pdo->prepare("INSERT INTO farming_cycles (cycle_code,booking_id,customer_id,farm_id,plot_id,crop_id,variety_id,assigned_farmer_id,planting_date,estimated_harvest_date,status,current_stage_order,current_stage_name,progress_percent,expected_yield_kg,cultivation_cost_bdt,risk_disclosure_accepted,notes) VALUES (?,?,?,?,?,?,?,?,CURDATE(),DATE_ADD(CURDATE(), INTERVAL ? DAY),'pending',0,'Pending Admin Approval',5,?,?,1,?)");
            $ins->execute([$code, $bookingId, $bk['customer_id'], $bk['farm_id'], $bk['plot_id'], $cropId, $b['variety_id'] ?: null, $farmerId, (int)$crop['estimated_growing_days'], $expectedYield, $cost, $b['notes'] ?? null]);
            $cycId = (int)$pdo->lastInsertId();

            $pdo->prepare("UPDATE plot_bookings SET status='active' WHERE id=?")->execute([$bookingId]);
            $pdo->prepare("UPDATE farm_plots SET availability_status='occupied' WHERE id=?")->execute([$bk['plot_id']]);
            $pdo->prepare("INSERT INTO crop_growth_logs (cycle_id,stage_order,stage_name,observation_type,title,summary,recorded_by) VALUES (?,0,'Pending Approval','verified_activity',?,?,?)")
                ->execute([$cycId, "{$crop['name']} Cycle Initiated", "Customer started {$crop['name']} on {$bk['plot_code']}. Awaiting Farm Admin approval.", $u['id']]);
            awardXp((int)$bk['customer_id'], 150, ['cyclesStarted' => 1]);
            notifyAdmins('cycle_pending_approval', "Approve Farming Cycle: $code", "{$u['full_name']} started {$crop['name']} on {$bk['plot_code']}.");
            logAudit((int)$u['id'], $u['role'], 'FARMING_CYCLE_CREATED', 'farming_cycle', $cycId, ['code' => $code]);
            $pdo->commit();
            jsonOut(['success' => true, 'cycle' => ['id' => $cycId, 'cycle_code' => $code, 'status' => 'pending']], 201);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    if ($method === 'GET' && $path === '/farming-cycles') {
        $u = requireAuth();
        $conds = []; $params = [];
        if ($u['role'] === 'customer') { $conds[] = 'fc.customer_id = ?'; $params[] = $u['id']; }
        elseif ($u['role'] === 'farmer') { $conds[] = 'fc.assigned_farmer_id = ?'; $params[] = $u['id']; }
        $where = $conds ? 'WHERE ' . implode(' AND ', $conds) : '';
        $st = $pdo->prepare(
            "SELECT fc.*, c.name AS crop_name, c.slug AS crop_slug, c.category AS crop_category, c.image_url AS crop_image,
                    c.estimated_growing_days, c.buyback_price_bdt, c.estimated_market_price_bdt, cv.name AS variety_name,
                    f.name AS farm_name, f.location AS farm_location, f.division AS farm_division,
                    fp.plot_code, fp.name AS plot_name, fp.size_sqft, fp.allocation_model,
                    uc.full_name AS customer_name, uf.full_name AS farmer_name
             FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id LEFT JOIN crop_varieties cv ON cv.id=fc.variety_id
             JOIN farms f ON f.id=fc.farm_id JOIN farm_plots fp ON fp.id=fc.plot_id
             JOIN users uc ON uc.id=fc.customer_id LEFT JOIN users uf ON uf.id=fc.assigned_farmer_id
             $where ORDER BY fc.created_at DESC"
        );
        $st->execute($params);
        jsonOut(['success' => true, 'cycles' => $st->fetchAll()]);
    }

    if ($method === 'GET' && preg_match('#^/farming-cycles/(\d+)$#', $path, $m)) {
        $u = requireAuth();
        $st = $pdo->prepare(
            "SELECT fc.*, c.name AS crop_name, c.slug AS crop_slug, c.category AS crop_category, c.image_url AS crop_image,
                    c.estimated_growing_days, c.disease_info_json, cv.name AS variety_name,
                    f.name AS farm_name, f.location AS farm_location, fp.plot_code, fp.name AS plot_name, fp.size_sqft, fp.allocation_model,
                    uc.full_name AS customer_name, uf.full_name AS farmer_name
             FROM farming_cycles fc JOIN crops c ON c.id=fc.crop_id LEFT JOIN crop_varieties cv ON cv.id=fc.variety_id
             JOIN farms f ON f.id=fc.farm_id JOIN farm_plots fp ON fp.id=fc.plot_id
             JOIN users uc ON uc.id=fc.customer_id LEFT JOIN users uf ON uf.id=fc.assigned_farmer_id WHERE fc.id=?"
        );
        $st->execute([$m[1]]);
        $cycle = $st->fetch();
        if (!$cycle) fail('Farming cycle not found', 404);
        if ($u['role'] === 'customer' && (int)$cycle['customer_id'] !== (int)$u['id']) fail('Forbidden', 403);
        if ($u['role'] === 'farmer' && (int)$cycle['assigned_farmer_id'] !== (int)$u['id']) fail('Forbidden', 403);

        $stages = $pdo->prepare('SELECT * FROM crop_stages WHERE crop_id=? ORDER BY stage_order ASC'); $stages->execute([$cycle['crop_id']]);
        $tasks = $pdo->prepare('SELECT ft.*, u.full_name AS farmer_name FROM farming_tasks ft LEFT JOIN users u ON u.id=ft.assigned_farmer_id WHERE ft.cycle_id=? ORDER BY ft.stage_order ASC'); $tasks->execute([$cycle['id']]);
        $ev = $pdo->prepare('SELECT te.*, u.full_name AS farmer_name FROM task_evidence te JOIN farming_tasks ft ON ft.id=te.task_id JOIN users u ON u.id=te.farmer_id WHERE ft.cycle_id=? ORDER BY te.submitted_at DESC'); $ev->execute([$cycle['id']]);
        $evRows = $ev->fetchAll();
        foreach ($evRows as &$e) { $e['media_urls'] = parseJson($e['media_urls_json'], []); $e['used_materials'] = parseJson($e['used_materials_json'], []); }
        $logs = $pdo->prepare('SELECT cgl.*, u.full_name AS recorder_name FROM crop_growth_logs cgl LEFT JOIN users u ON u.id=cgl.recorded_by WHERE cgl.cycle_id=? ORDER BY cgl.recorded_at DESC'); $logs->execute([$cycle['id']]);

        $days = $cycle['planting_date'] ? max(0, (int)floor((time() - strtotime($cycle['planting_date'])) / 86400)) : 0;
        $cycle['disease_info'] = parseJson($cycle['disease_info_json'], []);
        $cycle['days_since_planting'] = $days;
        $cycle['verified_progress'] = (int)$cycle['progress_percent'];
        $cycle['estimated_schedule_progress'] = min(100, (int)round(($days / max(1, (int)$cycle['estimated_growing_days'])) * 100));
        $cycle['stages'] = $stages->fetchAll();
        $cycle['tasks'] = $tasks->fetchAll();
        $cycle['evidence'] = $evRows;
        $cycle['growth_logs'] = $logs->fetchAll();
        jsonOut(['success' => true, 'cycle' => $cycle]);
    }

    if ($method === 'POST' && preg_match('#^/farming-cycles/(\d+)/approve$#', $path, $m)) {
        $u = requireAuth(); requireRole($u, ['admin', 'super_admin']);
        $pdo->beginTransaction();
        try {
            $st = $pdo->prepare('SELECT * FROM farming_cycles WHERE id=? FOR UPDATE'); $st->execute([$m[1]]);
            $cyc = $st->fetch();
            if (!$cyc || $cyc['status'] !== 'pending') fail('Only pending cycles can be approved', 400);
            $crop = $pdo->prepare('SELECT * FROM crops WHERE id=?'); $crop->execute([$cyc['crop_id']]); $crop = $crop->fetch();
            $farmerId = $cyc['assigned_farmer_id'];
            if (!$farmerId) {
                $ff = $pdo->prepare('SELECT farmer_id FROM farm_farmers WHERE farm_id=? LIMIT 1'); $ff->execute([$cyc['farm_id']]);
                $farmerId = $ff->fetch()['farmer_id'] ?? null;
            }
            $pdo->prepare("UPDATE farming_cycles SET status='land_preparation', assigned_farmer_id=?, current_stage_order=1, current_stage_name='Land Preparation', progress_percent=12, planting_date=CURDATE() WHERE id=?")
                ->execute([$farmerId, $cyc['id']]);

            $tpls = [[1,'Prepare soil & beds','land_preparation',0],[2,'Plant seeds/seedlings','planting',5],[3,'Germination & moisture check','watering',12],[4,'Seedling care & nutrition','fertilizing',20],[5,'Vegetative growth care','fertilizing',32],[6,'Flowering & disease scouting','disease_check',46],[7,'Fruiting & pest control','pest_control',60],[8,'Pre-harvest maturity check','harvest_prep',75],[9,'Harvest & weigh yield','harvest',85]];
            $ts = $pdo->prepare("INSERT INTO farming_tasks (cycle_id,farm_id,plot_id,assigned_farmer_id,stage_order,title,task_type,instructions,scheduled_date,status,verification_status,xp_reward) VALUES (?,?,?,?,?,?,?,?,DATE_ADD(CURDATE(), INTERVAL ? DAY),'pending','unsubmitted',60)");
            foreach ($tpls as [$ord,$ttl,$tp,$d]) $ts->execute([$cyc['id'],$cyc['farm_id'],$cyc['plot_id'],$farmerId,$ord,"$ttl ({$crop['name']})",$tp,"Execute $ttl and upload daylight photo evidence.",$d]);

            $pdo->prepare("INSERT INTO crop_growth_logs (cycle_id,stage_order,stage_name,observation_type,title,summary,recorded_by) VALUES (?,1,'Land Preparation','verified_activity','Cycle Approved & Dispatched','Admin approved cycle and generated 9 field tasks.',?)")->execute([$cyc['id'], $u['id']]);
            createNotification((int)$cyc['customer_id'], 'cycle_approved', "Cycle {$cyc['cycle_code']} Approved!", "Your {$crop['name']} cycle is live! Field tasks dispatched.", '/virtual-farm');
            logAudit((int)$u['id'], $u['role'], 'FARMING_CYCLE_APPROVED', 'farming_cycle', $cyc['id']);
            $pdo->commit();
            jsonOut(['success' => true, 'cycle' => ['id' => (int)$cyc['id'], 'status' => 'land_preparation']]);
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    }

    // ==================== AI CROP DISEASE ASSISTANT ====================
    if ($method === 'POST' && $path === '/assistant/diagnose') {
        requireAuth();
        $b = bodyJson();
        $text = strtolower((string)($b['symptoms'] ?? ''));
        if (strlen($text) < 4) fail('Please describe symptoms', 400);
        $cropName = 'General Crop'; $risks = [];
        if (!empty($b['crop_id'])) {
            $cs = $pdo->prepare('SELECT name, disease_info_json FROM crops WHERE id=?'); $cs->execute([$b['crop_id']]);
            if ($row = $cs->fetch()) { $cropName = $row['name']; $risks = parseJson($row['disease_info_json'], []); }
        }
        $rules = [
            [['yellow','curl','curling','mosaic','whitefly'], 'Viral Leaf Curl / Mosaic Stress', 'high', 'Remove severely curled shoots, install yellow sticky traps, and spray Neem oil (3ml/L) to suppress whitefly vectors.', 'Use virus-tolerant BARI varieties and insect-proof nursery netting.'],
            [['spot','brown','blight','black','fungus','rot','lesion'], 'Fungal Blight / Leaf Spot', 'high', 'Prune infected lower leaves immediately, switch to root drip irrigation, and apply Trichoderma or copper-based fungicide per BARI SOP.', 'Maintain airflow via proper spacing and avoid wet foliage overnight.'],
            [['hole','borer','worm','caterpillar','bite','pest','insect','aphid','thrip'], 'Insect / Pest Infestation (Borer / Aphid / Thrips)', 'medium', 'Deploy species-specific pheromone traps and wash leaves with mild soapy neem extract.', 'Weekly underside leaf scouting and straw mulching around stems.'],
            [['wilt','droop','dry','soft','water','root'], 'Moisture Stress or Soil-Borne Wilt', 'medium', 'Check topsoil moisture at 5cm depth; ensure drainage channels are clear if waterlogged.', 'Use raised beds and rotate crops across families every season.'],
        ];
        $matched = null;
        foreach ($rules as $r) {
            foreach ($r[0] as $kw) { if (str_contains($text, $kw)) { $matched = $r; break 2; } }
        }
        $p = $matched ?: [[], 'General Nutrient or Environmental Stress', 'low', 'Inspect soil moisture, review recent fertilizer logs, and request a daytime photo inspection from the assigned farmer.', 'Follow scheduled vermicompost enrichment and weekly scouting.'];
        jsonOut(['success' => true, 'advisory' => [
            'crop_name' => $cropName, 'known_crop_risks' => $risks,
            'primary_diagnosis' => $p[1], 'severity' => $p[2], 'recommended_action' => $p[3], 'prevention' => $p[4],
            'disclaimer' => 'Advisory guidance only — always confirm with a verified AgroVerse agronomist before applying treatments.',
        ]]);
    }

    return false;
}
