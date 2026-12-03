# AgroVerse MySQL / MariaDB Database Design

Database Engine: **InnoDB** (`utf8mb4_unicode_ci`) — compatible with **XAMPP MariaDB 10.4+** and **MySQL 8+**.  
Database Name: **`agroverse`**  
Schema Source: [schema.sql](file:///d:/AGROVERSE/backend/database/schema.sql)

## Core Tables (31 Normalized Tables)
1. **Identity & RBAC**: `roles`, `permissions`, `role_permissions`, `users`
2. **Physical Farms & Plots**: `farms`, `farm_farmers`, `farm_plots`, `plot_bookings`
3. **Crop Catalog**: `crops`, `crop_varieties`, `crop_stages`
4. **Core Farming Operations**: `farming_cycles`, `farming_tasks`, `task_evidence`, `crop_growth_logs`, `farming_expenses`
5. **Harvest & Commerce**: `harvests`, `inventory`, `marketplace_listings`, `orders`, `order_items`, `delivery_records`, `reviews`
6. **Financial Ledger**: `wallets`, `wallet_transactions`, `payment_records`
7. **Virtual Farming Gamification**: `game_profiles`, `game_achievements`, `user_achievements`
8. **Communications & Governance**: `notifications`, `audit_logs`, `system_settings`

## Transactional Integrity Guarantees
- **No Double Booking**: `POST /api/bookings` locks the target `farm_plots` row (`SELECT ... FOR UPDATE`), validates `availability_status = 'available'` and checks overlapping date ranges inside an InnoDB transaction.
- **No Overselling**: `POST /api/orders` locks both `marketplace_listings` and `inventory` rows (`FOR UPDATE`) and ensures requested quantity never exceeds verified available stock.
- **Verified-Only Virtual Farm**: Only `POST /api/admin/tasks/:id/verify` (`decision = 'approved'`) and `POST /api/admin/harvests/:id/verify` advance `farming_cycles.current_stage_order` and `progress_percent`.
- **Auditable Wallet Ledger**: Every balance change locks `wallets` (`FOR UPDATE`), writes a balanced `wallet_transactions` row with `balance_before_bdt`, `balance_after_bdt`, and unique `idempotency_key`, and logs an `audit_logs` entry.
