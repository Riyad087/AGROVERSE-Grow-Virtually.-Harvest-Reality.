# AgroVerse Setup & Deployment Guide

## 1. Prerequisites
- **Node.js** v20+ (tested on v24.12.0)
- **XAMPP** with **MySQL / MariaDB** running on `localhost:3306`

## 2. Local Development Setup

### Step 1: Configure & Seed XAMPP Database (`agroverse`)
```powershell
cd d:\AGROVERSE\backend
npm install
npm run db:reset
```
This applies [schema.sql](file:///d:/AGROVERSE/backend/database/schema.sql) to your XAMPP `agroverse` database and seeds realistic Bangladesh farms, plots, 12 crops, farming cycles, tasks, harvests, marketplace listings, and demo users.

### Step 2: Start Backend API + Socket.IO (`http://localhost:5000`)
```powershell
cd d:\AGROVERSE\backend
npm run dev
```

### Step 3: Start Frontend (`http://localhost:5173`)
```powershell
cd d:\AGROVERSE\frontend
npm install
npm run dev
```

### Seeded Demo Accounts (Password: `Password123!`)
| Role | Email | Focus |
| --- | --- | --- |
| Customer | `tanvir@agroverse.bd` | ৳25,000 wallet, active Tomato/Potato/Spinach cycles, 2D Phaser Farm, verified harvest ready for decision |
| Customer (Seller) | `nusrat@agroverse.bd` | Active Chili cycle & verified marketplace listings |
| Field Farmer | `karim.farmer@agroverse.bd` | Assigned Savar & Gazipur field tasks with photo upload |
| Field Farmer | `rahim.farmer@agroverse.bd` | Assigned Bogura & Jashore tasks |
| Farm Admin | `admin@agroverse.bd` | Analytics charts, evidence/harvest/payment verification queue |
| Super Admin | `superadmin@agroverse.bd` | Full platform configuration, commissions, gateways & audit logs |

## 3. Running Automated Tests
```powershell
cd d:\AGROVERSE\backend
npm test
```

## 4. Production VPS Deployment (Ubuntu + Node.js + MySQL + Nginx)
1. Provision MySQL 8+ / MariaDB 10.6+, create `agroverse` DB and dedicated DB user.
2. Copy `backend/.env.example` to `backend/.env` and set strong `JWT_SECRET`, production `CLIENT_ORIGIN`, DB credentials, and optional Cloudinary/OpenWeather keys.
3. Run `npm ci --omit=dev && npm run db:migrate` in `backend/`.
4. Run `npm ci && npm run build` in `frontend/` to generate `frontend/dist/`.
5. Run backend with PM2: `pm2 start src/server.js --name agroverse-api`.
6. Configure Nginx to serve `frontend/dist` at `/` and reverse-proxy `/api`, `/uploads`, and `/socket.io` (with WebSocket Upgrade headers) to `http://127.0.0.1:5000`.
