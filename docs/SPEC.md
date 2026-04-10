<div align="center">

# 🔧 SPEC.md — المواصفات التقنية النهائية

### WaterSync — منصة الذكاء المكاني لإدارة توزيع المياه في الأزمات

</div>

---

> **آخر تحديث:** 2026-04-03
> **حالة الوثيقة:** معتمدة — جاهزة للتنفيذ
> **الخيار المعماري:** Supabase-Centric (الخيار 1) مع قابلية التوسع للخيار 2
> **المراجع:** [FEATURES.md](./FEATURES.md) · [USERS.md](./USERS.md) · [CLAUDE.md](./CLAUDE.md) · [CODE_HEALTH_REPORT.md](./CODE_HEALTH_REPORT.md)

---

## 📌 القرارات المعمارية المعتمدة

| القرار | الاختيار | السبب |
|--------|---------|-------|
| **الهيكلية** | Supabase-Centric (خيار 1) | سرعة الإطلاق + تكلفة صفر + قابلية إضافة Edge Functions لاحقاً |
| **تطبيق السائق** | React Native + Expo + WatermelonDB | مشاركة Types/Logic مع الويب + Offline-first ممتاز |
| **الاستضافة** | Vercel (Free Tier) | نشر تلقائي + CDN + بدون تكلفة |
| **الإشعارات** | In-App فقط | تكلفة صفر — لا WhatsApp في هذه المرحلة |
| **الميزانية** | $0 صارم | جميع الخدمات ضمن Free Tiers فقط |

---

## 🏗️ الهيكلية العامة (System Architecture)

```
┌─────────────────────────────────────────────────────────────────────┐
│                     WaterSync Production System                     │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   ┌─────────────────────┐         ┌─────────────────────┐          │
│   │  🖥️ Web Dashboard    │         │  📱 Driver App (APK) │          │
│   │  React 19 + Vite 7  │         │  React Native (Expo)│          │
│   │  TailwindCSS 4      │         │  WatermelonDB       │          │
│   │  Zustand + idb      │         │  expo-location      │          │
│   │  Vercel (Free)      │         │  Sideload APK       │          │
│   └────────┬────────────┘         └────────┬────────────┘          │
│            │                               │                        │
│            │  @supabase/supabase-js         │  @supabase/supabase-js │
│            └───────────┬───────────────────┘                        │
│                        ▼                                            │
│   ┌─────────────────────────────────────────────────────────┐      │
│   │              ☁️ Supabase Cloud (Free Tier)               │      │
│   │                                                         │      │
│   │   ┌────────────┐  ┌──────────┐  ┌───────────────────┐  │      │
│   │   │ PostgreSQL │  │ Supabase │  │ Supabase Realtime │  │      │
│   │   │   + RLS    │  │   Auth   │  │   (WebSocket)     │  │      │
│   │   │  500 MB    │  │  50K usr │  │  Live sync        │  │      │
│   │   └────────────┘  └──────────┘  └───────────────────┘  │      │
│   │                                                         │      │
│   │   ┌────────────┐  ┌──────────────────────────────────┐  │      │
│   │   │  Storage   │  │  (مستقبلاً) Edge Functions      │  │      │
│   │   │   1 GB     │  │  Deno — عند الحاجة فقط         │  │      │
│   │   └────────────┘  └──────────────────────────────────┘  │      │
│   └─────────────────────────────────────────────────────────┘      │
│                                                                     │
│   ┌─────────────────────────────────────────────────────────┐      │
│   │              📦 Shared Package (Monorepo)                │      │
│   │   TypeScript Types + Validation (Zod) + Constants       │      │
│   │   مشترك بين Web و Mobile و Server (مستقبلاً)           │      │
│   └─────────────────────────────────────────────────────────┘      │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 💻 الأدوات والمكتبات (Tech Stack)

### واجهة الويب (Web Dashboard)

| الطبقة | الأداة | الإصدار | الحالة | الغرض |
|--------|--------|---------|--------|-------|
| Framework | React | 19.2 | ✅ موجود | إطار العمل الأساسي |
| Language | TypeScript | ~5.9 | ✅ موجود | Type safety |
| Build | Vite | 7.3 | ✅ موجود | بناء وتطوير سريع |
| Styling | TailwindCSS | 4.2 | ✅ موجود | تصميم متجاوب |
| Maps | Leaflet + React-Leaflet | 1.9/5.0 | ✅ موجود | خرائط تفاعلية |
| Spatial | @turf/turf | 7.3 | ✅ موجود | تحليل مكاني |
| State | Zustand | 5.0 | ✅ موجود | إدارة الحالة |
| Local Cache | idb | 8.0 | ✅ موجود | IndexedDB كـ Offline Cache |
| Charts | Chart.js + react-chartjs-2 | 4.5/5.3 | ✅ موجود | رسوم بيانية |
| Icons | Lucide React | 0.575 | ✅ موجود | أيقونات |
| Routing | React Router DOM | 7.13 | ✅ موجود | توجيه الصفحات |
| **Backend SDK** | **@supabase/supabase-js** | latest | 🔵 جديد | تواصل مع Supabase |
| **Excel Export** | **xlsx (SheetJS)** | latest | 🔵 جديد | تصدير تقارير Excel |
| **Dates** | **date-fns** | latest | 🔵 جديد | معالجة التواريخ (عربي) |
| **Validation** | **zod** | latest | 🔵 جديد | تحقق من البيانات |
| Hosting | Vercel | Free | 🔵 جديد | استضافة مجانية |

### تطبيق السائق (Driver Mobile App)

| الطبقة | الأداة | الغرض |
|--------|--------|-------|
| Framework | **React Native + Expo** (Managed Workflow) | تطوير سريع + APK build بدون Android Studio |
| Language | **TypeScript** | مشاركة الأنواع مع الويب |
| Offline DB | **WatermelonDB** | أفضل حل Offline-first لـ React Native (مبني على SQLite) |
| Maps | **react-native-maps** | خرائط خفيفة |
| Location | **expo-location** | GPS لتوثيق التسليم |
| Backend | **@supabase/supabase-js** | نفس SDK الويب |
| Navigation | **expo-router** | توجيه بسيط |
| Build | **EAS Build** (Free: 30 builds/month) | إنشاء APK |

### الباك-إند (Supabase Free Tier)

| الخدمة | الحد المجاني | الاستخدام المتوقع |
|--------|-------------|-------------------|
| PostgreSQL Database | 500 MB | ~50–100 MB (كافي جداً) |
| Auth Users | 50,000 MAU | ~400 مستخدم (كافي) |
| Storage | 1 GB | ~100 MB (تقارير مصدّرة) |
| Realtime Connections | 200 concurrent | ~50–100 (كافي) |
| API Requests | 500K/month | ~200K (كافي) |
| Bandwidth | 5 GB/month | ~2 GB (كافي) |
| Edge Functions | 500K invocations | 0 (لاحقاً) |

---

## 🗄️ مخطط قاعدة البيانات (PostgreSQL Schema)

### نظرة عامة على الجداول

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   profiles   │───→│organizations │───→│   drivers    │
│  (all users) │    │   (NGOs)     │    │  (per org)   │
└──────┬───────┘    └──────┬───────┘    └──────┬───────┘
       │                   │                   │
       │            ┌──────┴───────┐    ┌──────┴───────┐
       │            │  contracts   │    │    trips     │
       │            │ (org↔station)│    │  (daily)     │
       │            └──────────────┘    └──────┬───────┘
       │                                       │
┌──────┴───────┐    ┌──────────────┐    ┌──────┴───────┐
│   stations   │    │   points     │    │  deliveries  │
│  (water src) │    │ (dist. pts)  │    │  (records)   │
└──────────────┘    └──────┬───────┘    └──────────────┘
                           │
                    ┌──────┴───────┐    ┌──────────────┐
                    │ reservations │    │ exclusion_   │
                    │ (booking)    │    │   zones      │
                    └──────────────┘    └──────────────┘

                    ┌──────────────┐    ┌──────────────┐
                    │  weekly_     │    │    audit_    │
                    │   plans      │    │     log      │
                    └──────────────┘    └──────────────┘

                    ┌──────────────┐
                    │notifications │
                    └──────────────┘
```

### تعريف الجداول التفصيلي

#### 1. `profiles` — ملفات المستخدمين

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'ngo', 'driver')),
  full_name TEXT NOT NULL,
  phone TEXT,
  org_id UUID REFERENCES organizations(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### 2. `organizations` — المؤسسات الإغاثية

```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  operating_area TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### 3. `stations` — محطات التعبئة

```sql
CREATE TABLE stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  governorate TEXT NOT NULL,
  neighborhood TEXT,
  daily_capacity INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### 4. `points` — نقاط التوزيع

```sql
CREATE TABLE points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('hospital', 'residential', 'camp', 'shelter')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  governorate TEXT NOT NULL,
  neighborhood TEXT,
  population INTEGER DEFAULT 0,
  beneficiary_count INTEGER DEFAULT 0,
  demand INTEGER DEFAULT 0,
  capacity INTEGER DEFAULT 0,
  status TEXT DEFAULT 'critical'
    CHECK (status IN ('supplied', 'warning', 'critical')),
  last_supply TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### 5. `contracts` — التعاقدات (مؤسسة ↔ محطة)

```sql
CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  station_id UUID NOT NULL REFERENCES stations(id),
  truck_count INTEGER NOT NULL DEFAULT 1,
  start_date DATE NOT NULL,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, station_id)
);
```

#### 6. `drivers` — السائقون

```sql
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  truck_plate TEXT,
  truck_capacity INTEGER DEFAULT 15,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### 7. `reservations` — حجز النقاط

```sql
CREATE TABLE reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  point_id UUID NOT NULL REFERENCES points(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  reserved_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'cancelled', 'expired')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(point_id, status) -- نقطة واحدة = حجز واحد نشط فقط
);
```

#### 8. `trips` — الرحلات

```sql
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  driver_id UUID REFERENCES drivers(id),
  station_id UUID NOT NULL REFERENCES stations(id),
  plan_id UUID REFERENCES weekly_plans(id),
  scheduled_date DATE NOT NULL,
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  stops JSONB NOT NULL DEFAULT '[]',
  route_geometry JSONB,
  total_distance DOUBLE PRECISION DEFAULT 0,
  total_demand INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### 9. `deliveries` — سجلات التسليم

```sql
CREATE TABLE deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id),
  point_id UUID NOT NULL REFERENCES points(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  driver_id UUID NOT NULL REFERENCES drivers(id),
  station_id UUID NOT NULL REFERENCES stations(id),
  quantity INTEGER DEFAULT 15,
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'loaded', 'in_transit', 'delivered', 'verified', 'cancelled')),
  loaded_at TIMESTAMPTZ,
  loaded_gps DOUBLE PRECISION[2],
  delivered_at TIMESTAMPTZ,
  delivered_gps DOUBLE PRECISION[2],
  pending_sync BOOLEAN DEFAULT false,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### 10. `weekly_plans` — الخطط الأسبوعية

```sql
CREATE TABLE weekly_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  week_start DATE NOT NULL,
  status TEXT DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'active', 'completed')),
  plan_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, week_start)
);
```

#### 11. `exclusion_zones` — مناطق الاستبعاد

```sql
CREATE TABLE exclusion_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  zone_type TEXT NOT NULL CHECK (zone_type IN ('danger', 'buffer', 'restricted')),
  shape TEXT NOT NULL CHECK (shape IN ('circle', 'rectangle', 'polygon', 'street')),
  center_lat DOUBLE PRECISION,
  center_lng DOUBLE PRECISION,
  radius DOUBLE PRECISION,
  bounds JSONB,
  path JSONB,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### 12. `notifications` — الإشعارات

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
-- Index for fast unread count
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE NOT is_read;
```

#### 13. `audit_log` — سجل التدقيق

```sql
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  details JSONB DEFAULT '{}',
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_audit_log_entity ON audit_log(entity, entity_id);
CREATE INDEX idx_audit_log_user ON audit_log(user_id, created_at DESC);
```

---

## 🔐 نموذج الأمان — Row Level Security (RLS)

### المبدأ الأساسي

```
Admin (لجنة الطوارئ)  →  يرى ويُعدّل: كل شيء
NGO (مؤسسة)          →  ترى: بياناتها فقط (org_id = user.org_id)
Driver (سائق)        →  يرى: رحلته الحالية فقط
```

### أمثلة على RLS Policies

```sql
-- محطات: الجميع يقرأ، الأدمن فقط يُعدّل
ALTER TABLE stations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stations_read_all" ON stations
  FOR SELECT USING (true);

CREATE POLICY "stations_admin_write" ON stations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- تسليمات: المؤسسة ترى تسليماتها فقط
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "deliveries_org_read" ON deliveries
  FOR SELECT USING (
    org_id IN (
      SELECT org_id FROM profiles WHERE id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- رحلات: السائق يرى رحلته فقط
CREATE POLICY "trips_driver_read" ON trips
  FOR SELECT USING (
    driver_id IN (
      SELECT id FROM drivers WHERE user_id = auth.uid()
    )
    OR org_id IN (SELECT org_id FROM profiles WHERE id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- إشعارات: كل مستخدم يرى إشعاراته فقط
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (user_id = auth.uid());
```

---

## 🔄 محرك المزامنة (Sync Engine Design)

### الاستراتيجية: Offline Queue + Server Wins

```
┌─────────────────────────────────────────────────────────┐
│                   Sync Flow                              │
│                                                          │
│  📱 جهاز السائق (Offline)                                │
│  ├── ضغط "تم التسليم" → حفظ في WatermelonDB             │
│  ├── ضغط "تم التسليم" → حفظ في WatermelonDB             │
│  ├── ضغط "تم التسليم" → حفظ في WatermelonDB             │
│  └── [Offline Queue: 3 records]                          │
│                                                          │
│  🌐 عودة الإنترنت                                        │
│  ├── التطبيق يكتشف الاتصال                               │
│  ├── يقرأ Offline Queue                                  │
│  ├── يُرسل السجلات بالترتيب → Supabase                   │
│  ├── Supabase يُعالج ويُخزّن                              │
│  ├── يُحدّث حالة النقاط (status)                          │
│  └── يحذف من Queue بعد النجاح                            │
│                                                          │
│  🖥️ لوحة القيادة (Web)                                   │
│  ├── Supabase Realtime يُرسل التحديث                     │
│  └── الخريطة تتحدث تلقائياً                              │
│                                                          │
│  ⚠️ حل التعارضات: Server Wins                            │
│  └── إذا تعارضت بيانات → بيانات السيرفر لها الأولوية    │
│      + سجل التعارض يُحفظ في audit_log                    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### تطبيق المزامنة في الويب (IndexedDB ↔ Supabase)

```typescript
// Sync Layer Pattern (Web)
interface SyncRecord {
  id: string;
  table: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  data: Record<string, unknown>;
  created_at: string;
  synced: boolean;
}

// 1. كل عملية كتابة → تُخزَّن محلياً أولاً (IndexedDB)
// 2. ثم تُضاف لـ Sync Queue
// 3. عند الاتصال → تُرسل بالترتيب لـ Supabase
// 4. عند النجاح → تُحذف من Queue
// 5. عند الفشل → تبقى في Queue + retry
```

### تطبيق المزامنة في التطبيق (WatermelonDB ↔ Supabase)

```
WatermelonDB ──(push changes)──→ Supabase PostgreSQL
             ←──(pull changes)── Supabase PostgreSQL

- WatermelonDB يتتبع التغييرات محلياً تلقائياً
- عند المزامنة: push local changes → pull remote changes
- Conflict Resolution: Server Wins (آخر تعديل على السيرفر يفوز)
```

---

## 🔑 نظام المصادقة (Authentication)

### التدفق

```
┌──────────────────────────────────────────────────┐
│                  Auth Flow                        │
│                                                   │
│  تسجيل الدخول:                                   │
│  ├── المستخدم يُدخل: username + password          │
│  ├── Supabase Auth يتحقق                         │
│  ├── يُرجع JWT Token + User metadata             │
│  ├── Token يُخزَّن محلياً (localStorage)           │
│  └── الدور (role) يُقرأ من profiles table         │
│                                                   │
│  إنشاء الحسابات:                                 │
│  ├── Admin ← يُنشأ يدوياً أول مرة (seed)          │
│  ├── NGO ← ينتظر موافقة Admin → يُنشأ تلقائياً   │
│  └── Driver ← تُنشئه المؤسسة من واجهتها          │
│                                                   │
│  Offline:                                        │
│  ├── JWT مُخزَّن محلياً ← يعمل بدون إنترنت        │
│  └── انتهاء الصلاحية: 7 أيام (قابل للتعديل)      │
│                                                   │
└──────────────────────────────────────────────────┘
```

### Supabase Auth Configuration

```
- Provider: Email/Password (username يُعامل كـ email وهمي: username@watersync.local)
- JWT Expiry: 604800 seconds (7 days)
- Custom Claims: role, org_id (via profiles table)
- Password Policy: >= 6 characters (مرونة للسائقين)
```

---

## 📁 هيكلية المشروع (Monorepo Structure)

```
watersync/
├── apps/
│   ├── web/                          # واجهة الويب (React — المشروع الحالي)
│   │   ├── src/
│   │   │   ├── components/           # مكونات React
│   │   │   ├── stores/               # Zustand stores
│   │   │   ├── services/             # خدمات (DataLoader, EventBus, Sync)
│   │   │   ├── lib/                  # محركات + أدوات
│   │   │   └── types/                # → يُستورد من @watersync/shared
│   │   ├── public/data/              # GeoJSON
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── mobile/                       # تطبيق السائق (React Native + Expo)
│       ├── app/                      # Expo Router screens
│       │   ├── (auth)/login.tsx
│       │   ├── (driver)/trip.tsx
│       │   ├── (driver)/delivery.tsx
│       │   └── (driver)/sync.tsx
│       ├── components/               # مكونات React Native
│       ├── services/                 # Sync + Location
│       ├── db/                       # WatermelonDB models
│       ├── app.json
│       └── package.json
│
├── packages/
│   └── shared/                       # كود مشترك (Types + Validation + Constants)
│       ├── src/
│       │   ├── types/                # TypeScript interfaces
│       │   ├── validation/           # Zod schemas
│       │   ├── constants/            # ثوابت مشتركة
│       │   └── utils/                # دوال مساعدة مشتركة
│       ├── tsconfig.json
│       └── package.json
│
├── supabase/                         # Supabase configuration
│   ├── migrations/                   # SQL migrations
│   │   ├── 001_create_tables.sql
│   │   ├── 002_enable_rls.sql
│   │   ├── 003_seed_data.sql
│   │   └── 004_create_functions.sql
│   ├── seed.sql                      # بيانات تجريبية
│   └── config.toml
│
├── pnpm-workspace.yaml              # Monorepo workspace
├── package.json                     # Root scripts
└── SPEC.md                          # هذا الملف
```

> **ملاحظة مهمة:** الانتقال للـ Monorepo يتم **تدريجياً**:
> - **المرحلة 1:** المشروع الحالي يبقى كما هو + إضافة Supabase client فقط
> - **المرحلة 2:** استخراج الأنواع المشتركة لـ `packages/shared/`
> - **المرحلة 3:** إنشاء `apps/mobile/` لتطبيق السائق

---

## 📊 حدود Free Tier وخطة الاستخدام

### Supabase Free Tier

| المورد | الحد | استخدامنا المتوقع | النسبة |
|--------|------|-------------------|--------|
| Database | 500 MB | ~50-100 MB | 10-20% |
| Auth Users | 50,000 MAU | ~400 | <1% |
| Storage | 1 GB | ~100 MB | 10% |
| Bandwidth | 5 GB/month | ~2 GB | 40% |
| Realtime | 200 concurrent | ~50-100 | 25-50% |
| API Requests | 500K/month | ~200K | 40% |

### Vercel Free Tier

| المورد | الحد | استخدامنا المتوقع |
|--------|------|-------------------|
| Bandwidth | 100 GB/month | ~5 GB |
| Builds | 6000 min/month | ~100 min |
| Deployments | Unlimited | ~30/month |
| Serverless Functions | 100 GB-hrs | 0 (Static SPA) |

### EAS Build (Expo) Free Tier

| المورد | الحد | استخدامنا المتوقع |
|--------|------|-------------------|
| Builds | 30/month | ~5-10 |
| Updates (OTA) | Unlimited | حسب الحاجة |

---

## ⚡ متطلبات الأداء (Performance Budget)

| المعيار | الهدف | كيفية القياس |
|---------|-------|-------------|
| تحميل صفحة الويب | < 2 ثانية | Lighthouse FCP |
| تأكيد التسليم (سائق) | < 2 ثانية (نقرة واحدة) | WatermelonDB local write |
| استجابة API | < 300ms | Supabase latency |
| حجم APK | < 20 MB | EAS Build output |
| مستخدمون متزامنون | 200-300 | Supabase Realtime |
| مزامنة Offline Queue | < 5 ثوانٍ لـ 50 سجل | Batch upsert |

---

## 🛡️ خطة الاستعداد لـ Edge Functions (الخيار 2 — مستقبلاً)

### التصميم المرن من البداية

لضمان إمكانية التوسع لاحقاً، نتبع هذا المبدأ:

```
الآن (الخيار 1):
  Client ────→ Supabase SDK ────→ PostgreSQL (مباشر)

مستقبلاً (الخيار 2):
  Client ────→ Edge Function ────→ PostgreSQL (عبر وسيط)
```

#### كيف نضمن المرونة؟

1. **طبقة Service منفصلة** — كل تواصل مع Supabase يمر عبر `services/` وليس مباشرة من Components:
   ```typescript
   // ✅ صحيح — يمكن تغيير التنفيذ بسهولة
   // services/reservationService.ts
   export async function reservePoint(pointId: string, orgId: string) {
     // الآن: Supabase SDK مباشر
     // مستقبلاً: Edge Function call
     return supabase.from('reservations').insert({...});
   }
   ```

2. **Zod Schemas مشتركة** — نفس قواعد التحقق تعمل Client + Server:
   ```typescript
   // packages/shared/validation/reservation.ts
   export const ReservationSchema = z.object({
     point_id: z.string().uuid(),
     org_id: z.string().uuid(),
   });
   ```

3. **Audit Log بـ Database Trigger** — يعمل بغض النظر عن مصدر البيانات

---

## 🗓️ خطة التنفيذ المقترحة

```
الأسبوع 1-2 ──► إعداد Supabase + ترحيل الـ Schema + Auth
                 تعديل الكود الحالي لاستخدام Supabase Client
                 
الأسبوع 3-4 ──► Sync Engine (IndexedDB ↔ Supabase)
                 RLS Policies + اختبار العزل
                 
الأسبوع 5-6 ──► تطوير واجهة الويب (Dashboard, Reports, Reservations)
                 نظام الإشعارات In-App
                 
الأسبوع 7-8 ──► تطبيق السائق (React Native + Expo)
                 WatermelonDB + Offline Sync
                 
الأسبوع 9    ──► اختبارات + تحسين الأداء + نشر على Vercel
```

---

<div align="center">

**هذه الوثيقة هي المرجع التقني النهائي لبناء النظام الإنتاجي.**
تُحدَّث مع كل قرار تقني جديد.

**المراجع:** [FEATURES.md](./FEATURES.md) · [USERS.md](./USERS.md) · [CLAUDE.md](./CLAUDE.md) · [CODE_HEALTH_REPORT.md](./CODE_HEALTH_REPORT.md)

</div>
