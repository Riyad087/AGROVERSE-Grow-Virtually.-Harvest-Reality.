-- AgroVerse Complete Normalized MySQL / MariaDB Schema
-- Target: MariaDB 10.4+ / MySQL 8+ (XAMPP compatible)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  display_name VARCHAR(80) NOT NULL,
  description VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS permissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  module VARCHAR(60) NOT NULL,
  description VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rp_perm FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  phone VARCHAR(30),
  password_hash VARCHAR(255) NOT NULL,
  address TEXT,
  division VARCHAR(80) DEFAULT 'Dhaka',
  avatar_url VARCHAR(500),
  status ENUM('active','suspended','pending') NOT NULL DEFAULT 'active',
  is_verified_seller TINYINT(1) NOT NULL DEFAULT 0,
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role_id),
  INDEX idx_users_status (status),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farms (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  location VARCHAR(150) NOT NULL,
  division VARCHAR(80) NOT NULL DEFAULT 'Dhaka',
  address TEXT NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL DEFAULT 23.8103000,
  longitude DECIMAL(10, 7) NOT NULL DEFAULT 90.4125000,
  total_area_sqft INT UNSIGNED NOT NULL DEFAULT 10000,
  available_area_sqft INT UNSIGNED NOT NULL DEFAULT 10000,
  soil_info VARCHAR(255),
  irrigation_facilities VARCHAR(255),
  resources_json LONGTEXT,
  images_json LONGTEXT,
  description TEXT,
  status ENUM('active','inactive','maintenance') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_farms_division (division),
  INDEX idx_farms_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farm_farmers (
  farm_id INT UNSIGNED NOT NULL,
  farmer_id INT UNSIGNED NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (farm_id, farmer_id),
  CONSTRAINT fk_ff_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
  CONSTRAINT fk_ff_farmer FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farm_plots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  farm_id INT UNSIGNED NOT NULL,
  plot_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  size_sqft INT UNSIGNED NOT NULL,
  dimensions VARCHAR(60),
  soil_type VARCHAR(100),
  allocation_model ENUM('dedicated','shared') NOT NULL DEFAULT 'dedicated',
  rent_price_bdt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  service_fee_bdt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  availability_status ENUM('available','reserved','occupied','maintenance') NOT NULL DEFAULT 'available',
  current_customer_id INT UNSIGNED NULL DEFAULT NULL,
  images_json LONGTEXT,
  contractual_terms TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_plots_farm (farm_id),
  INDEX idx_plots_status (availability_status),
  CONSTRAINT fk_plots_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
  CONSTRAINT fk_plots_customer FOREIGN KEY (current_customer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plot_bookings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL UNIQUE,
  plot_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  allocation_model ENUM('dedicated','shared') NOT NULL DEFAULT 'dedicated',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  rent_amount_bdt DECIMAL(12, 2) NOT NULL,
  service_fee_bdt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total_amount_bdt DECIMAL(12, 2) NOT NULL,
  payment_status ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  status ENUM('pending','confirmed','active','completed','cancelled') NOT NULL DEFAULT 'pending',
  contract_accepted TINYINT(1) NOT NULL DEFAULT 1,
  terms_snapshot_json LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_bookings_plot_dates (plot_id, start_date, end_date, status),
  INDEX idx_bookings_customer (customer_id),
  CONSTRAINT fk_bookings_plot FOREIGN KEY (plot_id) REFERENCES farm_plots(id),
  CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crops (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(130) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL,
  image_url VARCHAR(500),
  description TEXT,
  suitable_seasons VARCHAR(160),
  soil_requirements VARCHAR(200),
  required_area_sqft INT UNSIGNED NOT NULL DEFAULT 100,
  seed_requirements VARCHAR(160),
  estimated_growing_days INT UNSIGNED NOT NULL DEFAULT 60,
  estimated_harvest_days INT UNSIGNED NOT NULL DEFAULT 14,
  water_requirements VARCHAR(160),
  fertilizer_requirements VARCHAR(200),
  expected_yield_min_kg DECIMAL(10, 2) NOT NULL DEFAULT 10.00,
  expected_yield_max_kg DECIMAL(10, 2) NOT NULL DEFAULT 25.00,
  estimated_cultivation_cost_bdt DECIMAL(12, 2) NOT NULL DEFAULT 1500.00,
  estimated_market_price_bdt DECIMAL(10, 2) NOT NULL DEFAULT 60.00,
  buyback_price_bdt DECIMAL(10, 2) NOT NULL DEFAULT 48.00,
  buyback_max_kg DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
  buyback_quality_notes VARCHAR(255),
  farming_instructions TEXT,
  disease_info_json LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_crops_category (category),
  INDEX idx_crops_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_varieties (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  crop_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  growing_days INT UNSIGNED NOT NULL DEFAULT 60,
  yield_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1.00,
  season_notes VARCHAR(200),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_varieties_crop (crop_id),
  CONSTRAINT fk_varieties_crop FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_stages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  crop_id INT UNSIGNED NOT NULL,
  stage_order TINYINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(60) NOT NULL,
  day_start INT UNSIGNED NOT NULL DEFAULT 0,
  day_end INT UNSIGNED NOT NULL DEFAULT 10,
  description TEXT,
  visual_key VARCHAR(60) NOT NULL DEFAULT 'sprout',
  care_tips TEXT,
  UNIQUE KEY uq_crop_stage_order (crop_id, stage_order),
  CONSTRAINT fk_stages_crop FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farming_cycles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cycle_code VARCHAR(40) NOT NULL UNIQUE,
  booking_id INT UNSIGNED NULL DEFAULT NULL,
  customer_id INT UNSIGNED NOT NULL,
  farm_id INT UNSIGNED NOT NULL,
  plot_id INT UNSIGNED NOT NULL,
  crop_id INT UNSIGNED NOT NULL,
  variety_id INT UNSIGNED NULL DEFAULT NULL,
  assigned_farmer_id INT UNSIGNED NULL DEFAULT NULL,
  planting_date DATE NULL DEFAULT NULL,
  estimated_harvest_date DATE NULL DEFAULT NULL,
  actual_harvest_date DATE NULL DEFAULT NULL,
  status ENUM(
    'pending','approved','land_preparation','planting','growing',
    'flowering','fruiting','harvest_ready','harvesting','completed',
    'failed','cancelled'
  ) NOT NULL DEFAULT 'pending',
  current_stage_order TINYINT UNSIGNED NOT NULL DEFAULT 0,
  current_stage_name VARCHAR(100) NOT NULL DEFAULT 'Awaiting Approval',
  progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expected_yield_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  actual_yield_kg DECIMAL(10, 2) NULL DEFAULT NULL,
  cultivation_cost_bdt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  health_status ENUM('healthy','watch','at_risk','damaged') NOT NULL DEFAULT 'healthy',
  risk_disclosure_accepted TINYINT(1) NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_cycles_customer (customer_id),
  INDEX idx_cycles_farmer (assigned_farmer_id),
  INDEX idx_cycles_plot_status (plot_id, status),
  INDEX idx_cycles_status (status),
  CONSTRAINT fk_cycles_booking FOREIGN KEY (booking_id) REFERENCES plot_bookings(id) ON DELETE SET NULL,
  CONSTRAINT fk_cycles_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_cycles_farm FOREIGN KEY (farm_id) REFERENCES farms(id),
  CONSTRAINT fk_cycles_plot FOREIGN KEY (plot_id) REFERENCES farm_plots(id),
  CONSTRAINT fk_cycles_crop FOREIGN KEY (crop_id) REFERENCES crops(id),
  CONSTRAINT fk_cycles_variety FOREIGN KEY (variety_id) REFERENCES crop_varieties(id) ON DELETE SET NULL,
  CONSTRAINT fk_cycles_farmer FOREIGN KEY (assigned_farmer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farming_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cycle_id INT UNSIGNED NOT NULL,
  farm_id INT UNSIGNED NOT NULL,
  plot_id INT UNSIGNED NOT NULL,
  assigned_farmer_id INT UNSIGNED NULL DEFAULT NULL,
  stage_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  title VARCHAR(160) NOT NULL,
  task_type VARCHAR(60) NOT NULL DEFAULT 'general',
  instructions TEXT,
  scheduled_date DATE NOT NULL,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  status ENUM('pending','in_progress','needs_review','completed','rejected') NOT NULL DEFAULT 'pending',
  verification_status ENUM('unsubmitted','pending_review','approved','rejected') NOT NULL DEFAULT 'unsubmitted',
  verified_by INT UNSIGNED NULL DEFAULT NULL,
  verified_at TIMESTAMP NULL DEFAULT NULL,
  rejection_reason TEXT,
  xp_reward INT UNSIGNED NOT NULL DEFAULT 50,
  advances_stage TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tasks_cycle (cycle_id),
  INDEX idx_tasks_farmer_status (assigned_farmer_id, status),
  INDEX idx_tasks_verification (verification_status),
  CONSTRAINT fk_tasks_cycle FOREIGN KEY (cycle_id) REFERENCES farming_cycles(id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_farm FOREIGN KEY (farm_id) REFERENCES farms(id),
  CONSTRAINT fk_tasks_plot FOREIGN KEY (plot_id) REFERENCES farm_plots(id),
  CONSTRAINT fk_tasks_farmer FOREIGN KEY (assigned_farmer_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS task_evidence (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  farmer_id INT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  media_urls_json LONGTEXT,
  used_materials_json LONGTEXT,
  input_quantity VARCHAR(120),
  notes TEXT,
  has_issue TINYINT(1) NOT NULL DEFAULT 0,
  issue_type VARCHAR(80),
  issue_severity ENUM('none','low','medium','high','critical') NOT NULL DEFAULT 'none',
  offline_draft_id VARCHAR(80),
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_evidence_task (task_id),
  CONSTRAINT fk_evidence_task FOREIGN KEY (task_id) REFERENCES farming_tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_evidence_farmer FOREIGN KEY (farmer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_growth_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cycle_id INT UNSIGNED NOT NULL,
  task_id INT UNSIGNED NULL DEFAULT NULL,
  stage_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  stage_name VARCHAR(100) NOT NULL,
  observation_type ENUM('verified_activity','farmer_observation','weather_estimate','issue_report') NOT NULL DEFAULT 'verified_activity',
  title VARCHAR(180) NOT NULL,
  summary TEXT,
  media_url VARCHAR(500),
  recorded_by INT UNSIGNED NULL DEFAULT NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_growth_cycle (cycle_id),
  CONSTRAINT fk_growth_cycle FOREIGN KEY (cycle_id) REFERENCES farming_cycles(id) ON DELETE CASCADE,
  CONSTRAINT fk_growth_task FOREIGN KEY (task_id) REFERENCES farming_tasks(id) ON DELETE SET NULL,
  CONSTRAINT fk_growth_recorder FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farming_expenses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cycle_id INT UNSIGNED NULL DEFAULT NULL,
  farm_id INT UNSIGNED NOT NULL,
  category VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount_bdt DECIMAL(12, 2) NOT NULL,
  quantity DECIMAL(10, 2) NULL DEFAULT NULL,
  unit VARCHAR(40),
  incurred_date DATE NOT NULL,
  recorded_by INT UNSIGNED NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_expenses_cycle (cycle_id),
  INDEX idx_expenses_farm (farm_id),
  CONSTRAINT fk_expenses_cycle FOREIGN KEY (cycle_id) REFERENCES farming_cycles(id) ON DELETE SET NULL,
  CONSTRAINT fk_expenses_farm FOREIGN KEY (farm_id) REFERENCES farms(id),
  CONSTRAINT fk_expenses_recorder FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS harvests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  harvest_code VARCHAR(40) NOT NULL UNIQUE,
  cycle_id INT UNSIGNED NOT NULL,
  crop_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  farmer_id INT UNSIGNED NOT NULL,
  actual_harvest_date DATE NOT NULL,
  harvested_quantity_kg DECIMAL(10, 2) NOT NULL,
  quality_grade ENUM('A+','A','B','C') NOT NULL DEFAULT 'A',
  product_images_json LONGTEXT,
  farmer_notes TEXT,
  verification_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  verified_by INT UNSIGNED NULL DEFAULT NULL,
  verified_at TIMESTAMP NULL DEFAULT NULL,
  buyback_price_per_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  decision_status ENUM('pending','delivery_requested','farm_pickup','sold_to_agroverse','listed_on_marketplace') NOT NULL DEFAULT 'pending',
  decided_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_harvests_cycle (cycle_id),
  INDEX idx_harvests_customer (customer_id),
  INDEX idx_harvests_verification (verification_status),
  CONSTRAINT fk_harvests_cycle FOREIGN KEY (cycle_id) REFERENCES farming_cycles(id),
  CONSTRAINT fk_harvests_crop FOREIGN KEY (crop_id) REFERENCES crops(id),
  CONSTRAINT fk_harvests_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_harvests_farmer FOREIGN KEY (farmer_id) REFERENCES users(id),
  CONSTRAINT fk_harvests_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  harvest_id INT UNSIGNED NULL DEFAULT NULL,
  owner_id INT UNSIGNED NOT NULL,
  crop_id INT UNSIGNED NOT NULL,
  owner_type ENUM('customer','agroverse') NOT NULL DEFAULT 'customer',
  quality_grade ENUM('A+','A','B','C') NOT NULL DEFAULT 'A',
  total_quantity_kg DECIMAL(10, 2) NOT NULL,
  available_quantity_kg DECIMAL(10, 2) NOT NULL,
  reserved_quantity_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  unit_price_bdt DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  pickup_location VARCHAR(200),
  delivery_available TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('active','depleted','archived') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_inventory_owner (owner_id),
  INDEX idx_inventory_crop (crop_id),
  CONSTRAINT fk_inventory_harvest FOREIGN KEY (harvest_id) REFERENCES harvests(id) ON DELETE SET NULL,
  CONSTRAINT fk_inventory_owner FOREIGN KEY (owner_id) REFERENCES users(id),
  CONSTRAINT fk_inventory_crop FOREIGN KEY (crop_id) REFERENCES crops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS marketplace_listings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  inventory_id INT UNSIGNED NOT NULL,
  seller_id INT UNSIGNED NOT NULL,
  crop_id INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  category VARCHAR(80) NOT NULL,
  quality_grade ENUM('A+','A','B','C') NOT NULL DEFAULT 'A',
  price_per_kg DECIMAL(10, 2) NOT NULL,
  available_quantity_kg DECIMAL(10, 2) NOT NULL,
  images_json LONGTEXT,
  pickup_location VARCHAR(200) NOT NULL,
  division VARCHAR(80) NOT NULL DEFAULT 'Dhaka',
  delivery_available TINYINT(1) NOT NULL DEFAULT 1,
  is_agroverse_owned TINYINT(1) NOT NULL DEFAULT 0,
  quality_verified TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('active','paused','sold_out','removed') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_listings_status_cat (status, category),
  INDEX idx_listings_division (division),
  INDEX idx_listings_seller (seller_id),
  CONSTRAINT fk_listings_inventory FOREIGN KEY (inventory_id) REFERENCES inventory(id),
  CONSTRAINT fk_listings_seller FOREIGN KEY (seller_id) REFERENCES users(id),
  CONSTRAINT fk_listings_crop FOREIGN KEY (crop_id) REFERENCES crops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(40) NOT NULL UNIQUE,
  buyer_id INT UNSIGNED NOT NULL,
  subtotal_bdt DECIMAL(12, 2) NOT NULL,
  delivery_fee_bdt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  commission_bdt DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total_amount_bdt DECIMAL(12, 2) NOT NULL,
  payment_method ENUM('wallet','bkash','nagad','sslcommerz','manual') NOT NULL DEFAULT 'wallet',
  payment_status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'paid',
  fulfillment_type ENUM('delivery','farm_pickup') NOT NULL DEFAULT 'delivery',
  delivery_address TEXT,
  status ENUM('pending','confirmed','processing','ready_for_pickup','out_for_delivery','delivered','cancelled','refunded') NOT NULL DEFAULT 'confirmed',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_buyer (buyer_id),
  INDEX idx_orders_status (status),
  CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  listing_id INT UNSIGNED NOT NULL,
  inventory_id INT UNSIGNED NOT NULL,
  seller_id INT UNSIGNED NOT NULL,
  crop_name VARCHAR(120) NOT NULL,
  quantity_kg DECIMAL(10, 2) NOT NULL,
  unit_price_bdt DECIMAL(10, 2) NOT NULL,
  subtotal_bdt DECIMAL(12, 2) NOT NULL,
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_listing FOREIGN KEY (listing_id) REFERENCES marketplace_listings(id),
  CONSTRAINT fk_oi_inventory FOREIGN KEY (inventory_id) REFERENCES inventory(id),
  CONSTRAINT fk_oi_seller FOREIGN KEY (seller_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wallets (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  available_balance_bdt DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  pending_balance_bdt DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  total_deposited_bdt DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  total_spent_bdt DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  total_earned_bdt DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(10) NOT NULL DEFAULT 'BDT',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  wallet_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  reference_code VARCHAR(60) NOT NULL UNIQUE,
  idempotency_key VARCHAR(120) NULL UNIQUE,
  tx_type ENUM(
    'deposit','booking_payment','package_payment','service_payment',
    'marketplace_purchase','marketplace_sale','buyback_payout',
    'refund','commission','withdrawal'
  ) NOT NULL,
  direction ENUM('credit','debit') NOT NULL,
  amount_bdt DECIMAL(14, 2) NOT NULL,
  balance_before_bdt DECIMAL(14, 2) NOT NULL,
  balance_after_bdt DECIMAL(14, 2) NOT NULL,
  status ENUM('pending','completed','failed','reversed') NOT NULL DEFAULT 'completed',
  description VARCHAR(255) NOT NULL,
  metadata_json LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_wtx_wallet (wallet_id),
  INDEX idx_wtx_user (user_id),
  INDEX idx_wtx_type (tx_type),
  CONSTRAINT fk_wtx_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
  CONSTRAINT fk_wtx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  wallet_transaction_id INT UNSIGNED NULL DEFAULT NULL,
  gateway ENUM('bkash','nagad','sslcommerz','manual','wallet') NOT NULL,
  external_tx_id VARCHAR(120),
  idempotency_key VARCHAR(120) NULL UNIQUE,
  amount_bdt DECIMAL(14, 2) NOT NULL,
  purpose VARCHAR(80) NOT NULL DEFAULT 'wallet_deposit',
  purpose_ref_id INT UNSIGNED NULL DEFAULT NULL,
  sender_account VARCHAR(80),
  proof_url VARCHAR(500),
  status ENUM('pending','verified','completed','failed','rejected','refunded') NOT NULL DEFAULT 'pending',
  verified_by INT UNSIGNED NULL DEFAULT NULL,
  verified_at TIMESTAMP NULL DEFAULT NULL,
  raw_payload_json LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_payments_user (user_id),
  INDEX idx_payments_status (status),
  CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_payments_wtx FOREIGN KEY (wallet_transaction_id) REFERENCES wallet_transactions(id) ON DELETE SET NULL,
  CONSTRAINT fk_payments_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS delivery_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tracking_code VARCHAR(40) NOT NULL UNIQUE,
  harvest_id INT UNSIGNED NULL DEFAULT NULL,
  order_id INT UNSIGNED NULL DEFAULT NULL,
  customer_id INT UNSIGNED NOT NULL,
  delivery_type ENUM('home_delivery','farm_pickup') NOT NULL DEFAULT 'home_delivery',
  recipient_name VARCHAR(120) NOT NULL,
  recipient_phone VARCHAR(30),
  address TEXT NOT NULL,
  scheduled_date DATE NULL DEFAULT NULL,
  status ENUM('requested','scheduled','packed','in_transit','ready_for_pickup','delivered','cancelled') NOT NULL DEFAULT 'requested',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_deliveries_customer (customer_id),
  INDEX idx_deliveries_status (status),
  CONSTRAINT fk_del_harvest FOREIGN KEY (harvest_id) REFERENCES harvests(id) ON DELETE SET NULL,
  CONSTRAINT fk_del_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  CONSTRAINT fk_del_customer FOREIGN KEY (customer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS game_profiles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  xp INT UNSIGNED NOT NULL DEFAULT 0,
  level TINYINT UNSIGNED NOT NULL DEFAULT 1,
  level_title VARCHAR(80) NOT NULL DEFAULT 'Beginner Farmer',
  streak_days INT UNSIGNED NOT NULL DEFAULT 0,
  last_activity_date DATE NULL DEFAULT NULL,
  total_cycles_started INT UNSIGNED NOT NULL DEFAULT 0,
  total_cycles_completed INT UNSIGNED NOT NULL DEFAULT 0,
  total_harvested_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  progress_score INT UNSIGNED NOT NULL DEFAULT 0,
  seasonal_points INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_gp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS game_achievements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'sprout',
  xp_reward INT UNSIGNED NOT NULL DEFAULT 100,
  criteria_type VARCHAR(60) NOT NULL,
  criteria_value INT UNSIGNED NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id INT UNSIGNED NOT NULL,
  achievement_id INT UNSIGNED NOT NULL,
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, achievement_id),
  CONSTRAINT fk_ua_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ua_ach FOREIGN KEY (achievement_id) REFERENCES game_achievements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  type VARCHAR(60) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  link VARCHAR(255),
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  metadata_json LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_user_read (user_id, is_read),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  listing_id INT UNSIGNED NOT NULL,
  reviewer_id INT UNSIGNED NOT NULL,
  seller_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review_order_listing (order_id, listing_id, reviewer_id),
  CONSTRAINT fk_rev_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_rev_listing FOREIGN KEY (listing_id) REFERENCES marketplace_listings(id) ON DELETE CASCADE,
  CONSTRAINT fk_rev_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id),
  CONSTRAINT fk_rev_seller FOREIGN KEY (seller_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_id INT UNSIGNED NULL DEFAULT NULL,
  actor_role VARCHAR(40),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60),
  details_json LONGTEXT,
  ip_address VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_actor (actor_id),
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_created (created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_settings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  value_type ENUM('string','number','boolean','json') NOT NULL DEFAULT 'string',
  category VARCHAR(60) NOT NULL DEFAULT 'general',
  description VARCHAR(255),
  updated_by INT UNSIGNED NULL DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_settings_updater FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
