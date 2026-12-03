# AgroVerse REST & Real-Time API Documentation

Base URL (local): `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <JWT>`

## Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register new customer account (creates wallet + game profile) |
| POST | `/auth/login` | Public | Login with email/password, returns JWT + user profile |
| POST | `/auth/logout` | Authenticated | Audit logs session sign-out |
| GET | `/auth/me` | Authenticated | Current user, permissions, wallet summary, game profile, unread count |
| PUT | `/auth/profile` | Authenticated | Update personal details |

## Farms, Plots & Bookings
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/farms` | Public | List active farms with plot availability, assigned farmers & weather |
| GET | `/farms/:id` | Public | Farm detail including plots and GPS coordinates |
| GET | `/plots` | Public | Filter plots by `farm_id`, `size_sqft`, `allocation_model`, `availability_status` |
| GET | `/plots/:id` | Public | Single plot details and contractual terms |
| POST | `/bookings` | Customer / Admin | Atomic plot reservation with double-booking lock & wallet debit |
| GET | `/bookings/my-bookings` | Authenticated | Current customer's plot reservations |
| POST / PUT | `/admin/farms`, `/admin/farms/:id` | Admin / Super Admin | Register or update physical farms |
| POST / PUT | `/admin/plots`, `/admin/plots/:id` | Admin / Super Admin | Define or update configurable farm plots |

## Crop Catalog & AI Assistant
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/crops` | Public | List active crops with varieties & 9-stage growing schedules |
| GET | `/crops/:id` | Public | Detailed crop agronomy, buyback rates, diseases & stages |
| POST / PUT | `/admin/crops`, `/admin/crops/:id` | Admin / Super Admin | Add or update crops and buyback terms |
| POST | `/assistant/diagnose` | Authenticated | Symptom-based IPM crop disease advisory |

## Farming Cycles & Growth Monitoring
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/farming-cycles` | Customer / Admin | Start crop cycle on booked plot (charges cultivation package) |
| GET | `/farming-cycles` | Authenticated | Role-scoped farming cycles |
| GET | `/farming-cycles/:id` | Authenticated | Full cycle detail: verified stages, photos, logs, expenses & harvests |
| GET | `/farming-cycles/:id/progress` | Authenticated | Verified progress vs calendar schedule comparison |
| POST | `/farming-cycles/:id/approve` | Admin / Super Admin | Approve pending cycle & auto-generate 9 real-world farmer tasks |
| POST | `/farming-cycles/:id/report-issue` | Farmer / Admin | Report crop disease, pest, or weather delay |

## Farmer Operations & Evidence Verification
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/farmer/dashboard` | Farmer / Admin | Today's tasks, pending, awaiting review, completed, assigned farms |
| GET | `/farmer/tasks`, `/farmer/tasks/:id` | Farmer / Admin | Farmer's assigned tasks and evidence history |
| PUT | `/farmer/tasks/:id/status` | Farmer / Admin | Update task status (`in_progress`, `needs_review`) |
| POST | `/farmer/tasks/:id/evidence` | Farmer / Admin | Multipart photo/video upload + materials + offline draft sync |
| POST | `/admin/tasks/:id/verify` | Admin / Super Admin | Approve/reject evidence; approval advances virtual farm via Socket.IO |

## Harvests, Deliveries & Marketplace
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/harvests` | Authenticated | Role-scoped harvest records with buyback valuation |
| POST | `/harvests` | Farmer / Admin | Record actual weighed harvest quantity & quality grade |
| POST | `/admin/harvests/:id/verify` | Admin / Super Admin | Verify harvest yield and notify customer |
| POST | `/harvests/:id/decision` | Customer | Execute delivery, farm pickup, instant AgroVerse buyback, or marketplace listing |
| GET | `/deliveries` | Authenticated | Track home deliveries and farm pickups |
| GET | `/marketplace`, `/marketplace/:id` | Public | Search & filter verified agricultural produce |
| POST | `/orders` | Authenticated | Atomic checkout preventing overselling, crediting sellers net of commission |
| GET | `/orders` | Authenticated | Buyer/Admin order history |
| PUT | `/admin/orders/:id/status` | Admin / Super Admin | Update order fulfillment status |
| POST | `/marketplace/reviews` | Authenticated | Submit verified buyer review |

## Wallet, Game & Admin
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/wallet`, `/wallet/transactions` | Authenticated | Available/pending balances and auditable transaction ledger |
| POST | `/wallet/deposit` | Authenticated | Deposit via SSLCommerz (instant sandbox), bKash, Nagad, or Manual |
| POST | `/admin/payments/:id/verify` | Admin / Super Admin | Approve/reject pending manual deposits |
| GET | `/game/profile` | Authenticated | Virtual farm plots, XP, level, achievements, challenges & leaderboard |
| GET / PUT | `/notifications`, `/notifications/:id/read` | Authenticated | Live in-app notifications |
| GET | `/admin/dashboard` | Admin / Super Admin | KPI metrics and chart datasets |
| GET | `/admin/verification-requests` | Admin / Super Admin | Unified queue: cycles, task evidence, harvests & manual payments |
| GET | `/admin/reports?format=csv` | Admin / Super Admin | Financial report JSON or CSV export |
| GET / PUT | `/admin/settings` | Admin (GET) / Super Admin (PUT) | Platform commissions, gateways & legal disclosures |
| GET | `/admin/audit-logs` | Admin / Super Admin | Complete financial & operational audit trail |

## Real-Time Socket.IO Events
- `notification`: Real-time notification pushed to `user:<id>`
- `farm:updated`: Emitted to `user:<id>` when Admin verifies farmer evidence so the Phaser 2D virtual farm refreshes immediately
