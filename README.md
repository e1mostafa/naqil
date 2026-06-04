# 🚛 ناقل — منصة نقل البضائع بين المحافظات المصرية

نظام متكامل لربط أصحاب البضائع بأصحاب الشاحنات عبر خطوط السفر بين المحافظات المصرية.

## هيكل المشروع

```
naqil/
├── backend/              # Node.js + Express + Prisma ORM
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema (PostgreSQL)
│   │   └── seed.js           # Initial data + test accounts
│   └── src/
│       ├── config/           # DB + Redis config
│       ├── controllers/      # Business logic (8 controllers)
│       ├── middleware/        # Auth + Validation + Error handling
│       ├── routes/           # All API routes (8 routers)
│       ├── services/         # Pricing + Socket + Notifications + Payment
│       └── utils/            # JWT + Logger + Response helpers
├── frontend/             # React 18 + Vite + Tailwind CSS
│   └── src/
│       ├── App.jsx           # Full routing (Client + Driver + Admin)
│       ├── components/       # Shared UI + BottomNav + ProtectedRoute
│       ├── hooks/            # useAuth (login/register/logout/OTP)
│       ├── pages/            # 14 pages across 3 roles
│       ├── services/         # 7 API service modules
│       ├── store/            # Zustand auth store (persisted)
│       └── utils/            # Helpers + formatters + city data
├── docker-compose.yml    # PostgreSQL 16 + Redis 7
└── README.md
```

## البدء السريع

### المتطلبات
- Node.js 18+
- Docker + Docker Compose (للـ PostgreSQL + Redis)
- أو: PostgreSQL 15+ + Redis 7+ مثبتان محليًا

---

## خطوات التشغيل

### 1. تشغيل قاعدة البيانات
```bash
docker-compose up -d
```

### 2. إعداد Backend
```bash
cd backend
cp .env.example .env
# عدّل DATABASE_URL و JWT_SECRET في .env

npm install
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed       # يضيف بيانات تجريبية

npm run dev           # يعمل على http://localhost:5000
```

### 3. إعداد Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev           # يعمل على http://localhost:3000
```

---

## بيانات الدخول التجريبية

| الدور   | الموبايل      | كلمة المرور   |
|---------|--------------|---------------|
| أدمن    | 01000000000  | Admin@123456  |
| عميل    | 01111111111  | Client@123    |
| سائق    | 01222222222  | Driver@123    |

---

## الـ Tech Stack

| الجانب       | التقنية                              |
|-------------|--------------------------------------|
| Backend      | Node.js 18, Express 4, Prisma ORM    |
| Database     | PostgreSQL 16                        |
| Cache        | Redis 7 (sessions + location cache) |
| Real-time    | Socket.io 4 (GPS tracking)          |
| Frontend     | React 18, Vite 5, Tailwind CSS 3    |
| State        | Zustand (persisted)                  |
| API Client   | Axios + React Query v5               |
| Auth         | JWT Access + Refresh Tokens          |
| Payments     | Paymob (Fawry + Vodafone Cash + Card)|
| Notifications| Firebase FCM                         |
| SMS/OTP      | Twilio                               |
| Maps         | Google Maps API                      |

---

## API Routes

### Auth
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/verify-otp
POST /api/auth/resend-otp
POST /api/auth/logout
```

### Shipments
```
POST   /api/shipments              # إنشاء شحنة (عميل)
GET    /api/shipments/my           # شحنات العميل
GET    /api/shipments/available    # الشحنات المتاحة (سائق)
GET    /api/shipments/:id          # تفاصيل شحنة
PATCH  /api/shipments/:id/cancel   # إلغاء
PATCH  /api/shipments/:id/status   # تحديث حالة (سائق)
```

### Quotes / Payments / Ratings
```
POST /api/quotes                   # عرض سعر (سائق)
POST /api/quotes/:id/accept        # قبول عرض (عميل)
POST /api/payments/initiate        # بدء الدفع
POST /api/payments/webhook         # Paymob webhook
POST /api/ratings                  # تقييم
```

### Admin
```
GET   /api/admin/dashboard
GET   /api/admin/drivers
PATCH /api/admin/drivers/:id/status
GET   /api/admin/shipments
```

### Location (GPS)
```
POST /api/location/update          # السائق يرسل موقعه
GET  /api/location/shipment/:id    # العميل يجلب موقع السائق
```

---

## Health Check
```
GET /health
```

---

## ملاحظات الإنتاج

1. **إعداد Paymob**: أضف بيانات Paymob الحقيقية في `.env`
2. **إعداد Firebase**: أضف بيانات Firebase للإشعارات
3. **إعداد Twilio**: للـ OTP عبر SMS
4. **Google Maps API**: للخرائط والمسافات
5. **HTTPS**: استخدم nginx أو Cloudflare في الإنتاج
6. **JWT Secrets**: غيّر الـ secrets في `.env` لأي بيئة إنتاج
