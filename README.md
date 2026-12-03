# AGROVERSE — Grow Virtually. Harvest Reality.

**AgroVerse** is a real-world farming platform with interactive virtual farming game mechanics built by **Team Charkol** (*Department of Software Engineering, Daffodil International University*).

> 🌐 **Live Prototype:** https://agroverse.iamriyad.xyz

---

## Overview

AgroVerse allows customers to reserve demarcated portions of real agricultural farms in Bangladesh, choose crops (such as Tomato, Potato, Cucumber, Chili, Spinach, Rice, and more), monitor real-world farming progress through an interactive **Phaser.js 2.5D Isometric Virtual Farm**, inspect verified farmer-uploaded photos and logs, and decide how to handle their real harvest:

1. **Request doorstep delivery** (or collect directly from the farm).
2. **Sell harvested crops directly back to AgroVerse** under agreed terms.
3. **List harvested crops on the AgroVerse Marketplace** for other buyers.

> **Core Integrity Principle:** The virtual farm reflects verified real-world farming progress only—customers cannot artificially accelerate real crop growth by clicking game buttons.

---

## UN Sustainable Development Goals Alignment

- **SDG 2 — Zero Hunger** *(Targets 2.3 & 2.4)*
- **SDG 8 — Decent Work and Economic Growth** *(Target 8.3)*
- **SDG 12 — Responsible Consumption and Production** *(Target 12.2)*

---

## Repository Structure

| Directory | Description |
|---|---|
| `frontend/` | React 19 + Vite 8 + Tailwind CSS v4 + Phaser.js 2.5D Virtual Farm + Framer Motion + Leaflet Maps + Recharts |
| `backend/` | Modular monolithic Node.js + Express 5 + Socket.IO + MySQL/MariaDB REST API (`31`-table schema, migrations, seeds, integration tests) |
| `hosting-php/` | PHP 8.3 + PDO MariaDB REST API parity build for shared hosting deployment |
| `documentation/` | Full API reference (`API.md`), database schema guide (`DATABASE.md`), and setup guide (`SETUP.md`) |
| `presentation/` | 12-slide startup pitch presentation deck (`.pptx` with speaker notes & `.pdf`) |
| `pitch-video/` | 3-minute 1080p pitch video production pipeline (HTML5/CSS/JS stage, synced English `.srt` subtitles, TTS & audio scripts) |

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Phaser.js, Framer Motion, Leaflet, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, JWT Auth, Role-Based Access Control (4 roles: Customer, Farmer, Admin, Super Admin), Socket.IO
- **Database:** MySQL / MariaDB (`31` normalized tables)
- **Payments & Integrations:** bKash, Nagad, SSLCommerz (with manual payment verification), Weather & GPS Farm Maps

---

## Local Development Setup

### 1. Database (XAMPP MySQL / MariaDB)
Create a database named `agroverse`, copy `backend/.env.example` (or configure `backend/.env`), then run:

```bash
cd backend
npm install
npm run migrate
npm run seed
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

### Seeded Demo Accounts (`Password123!`)
- **Customer:** `tanvir@agroverse.bd`
- **Field Farmer:** `karim.farmer@agroverse.bd`
- **Farm Admin:** `admin@agroverse.bd`
- **Super Admin:** `superadmin@agroverse.bd`

---

## Team Charkol

**Daffodil International University — Department of Software Engineering**

1. **Saiful Islam Riyad** *(Team Leader)*
2. **Rajin Al Maruf Bin Asad Anada**
3. **Akash Chandra Ray**
4. **Bodiul Alam Badhon**
