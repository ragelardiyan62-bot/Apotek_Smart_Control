# PLANNING DOCUMENT
# Sistem Prediksi Stok Obat — Apotek Kampar Medika

> Dokumen ini adalah acuan teknis lengkap untuk membangun aplikasi **Sistem Prediksi Stok Obat**.
> Ikuti seluruh spesifikasi ini secara konsisten. Jangan mengasumsikan fitur di luar dokumen ini kecuali diminta.

### Keputusan Follow-Up (14 Mei 2026)

| # | Topik | Keputusan |
|---|---|---|
| 1 | PostgreSQL | Username/password kosong, port 5432 |
| 2 | Node.js | v20 |
| 3 | Package Manager | npm |
| 4 | Stok Keluar (Fase 1) | Via halaman adjustment saja, tidak perlu form khusus |
| 5 | Periode Hitung | 1 kuartal (90 hari) — bukan 30 hari |
| 6 | Kadaluarsa | **Tracking per batch** — bukan per obat |
| 7 | Notifikasi | Muncul saat halaman dibuka (polling), bukan real-time |
| 8 | Duplikasi Notifikasi | Dibuat setiap hari selama kondisi masih aktif |
| 9 | Nomor PO | ID random (cuid) |
| 10 | Cetak/Print | Fase 2 |
| 11 | Data Seed | Data contoh |
| 12 | Backup DB | Belum diperlukan |

---

## 1. OVERVIEW PROYEK

| Item | Detail |
|---|---|
| Nama Sistem | Sistem Prediksi Stok Obat — Apotek Kampar Medika |
| Tipe Aplikasi | Web Application (Local) |
| Tujuan | Mengelola stok obat secara real-time dan memprediksi kebutuhan restock menggunakan metode Safety Stock, Lead Time, dan Reorder Point (ROP) |
| Mode Deployment | Local (tidak memerlukan cloud) |
| Integrasi Kasir | **Fase 2 (belum dikerjakan sekarang)**. Sistem saat ini berdiri sendiri (standalone). Desain schema harus mempertimbangkan kemudahan integrasi di masa mendatang. |

---

## 2. TECH STACK

| Layer | Teknologi |
|---|---|
| Frontend | Next.js 14+ (App Router) |
| Backend | Next.js API Routes (Route Handlers) |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | NextAuth.js (Credentials Provider) |
| Styling | Tailwind CSS + shadcn/ui |
| Charts | Recharts |
| Validasi | Zod |
| State Management | React Query (TanStack Query) |

---

## 2.1 UI/UX DESIGN GUIDELINES

### Tema & Warna

| Elemen | Spesifikasi |
|---|---|
| Sidebar | **Navy/Dark Blue** (`#0F172A` ~ `#1E293B`) dengan teks putih |
| Background Utama | Light / Off-white (`#F8FAFC` ~ `#F1F5F9`) |
| Accent/Primary | Blue (`#2563EB` ~ `#3B82F6`) |
| Success | Green (`#22C55E`) — status AMAN |
| Warning | Amber/Yellow (`#F59E0B`) — status ROP |
| Danger | Red (`#EF4444`) — status KRITIS |
| Card Background | White (`#FFFFFF`) dengan shadow halus |
| Typography | Inter (Google Fonts) |

### Layout

- **Sidebar kiri** (fixed, collapsible) — navigasi utama dengan ikon + label
- **Navbar atas** — judul halaman, notification badge, profil user
- **Content area** — padding konsisten, max-width untuk readability
- **Responsive** — sidebar collapse di mobile/tablet

### Komponen Kunci

- **Stats Card** — ikon berwarna, angka besar, label kecil, border-left accent
- **Data Table** — zebra striping, hover effect, pagination
- **Status Badge** — pill-shaped dengan warna sesuai status (AMAN/ROP/KRITIS)
- **Charts** — Recharts dengan color palette yang konsisten
- **Form** — label di atas input, error message merah, loading state

### Bahasa UI

- Sebagian besar label, button, dan pesan menggunakan **Bahasa Indonesia**
- Istilah teknis boleh tetap dalam Bahasa Inggris jika lebih umum (mis: Dashboard, Safety Stock, Reorder Point)

### Referensi Desain

Desain mengikuti gaya **modern pharmacy management dashboard** dengan:
- Glassmorphism ringan pada card
- Micro-animation pada hover dan transisi halaman
- Ikon dari Lucide React (sudah include di shadcn/ui)
- Dark navy sidebar kontras dengan light content area

---

## 3. ARSITEKTUR SISTEM

```
┌──────────────────────────────────────────────────┐
│               NEXT.JS APPLICATION                │
│                                                  │
│  ┌────────────────┐    ┌───────────────────────┐ │
│  │  Frontend      │    │  API Routes           │ │
│  │  (App Router)  │◄──►│  /api/...             │ │
│  │  React + UI    │    │  (Route Handlers)     │ │
│  └────────────────┘    └──────────┬────────────┘ │
│                                   │              │
│                            ┌──────▼──────┐       │
│                            │   Prisma    │       │
│                            │   ORM       │       │
│                            └──────┬──────┘       │
└───────────────────────────────────┼──────────────┘
                                    │
                         ┌──────────▼──────────┐
                         │    PostgreSQL DB     │
                         │    (Local)           │
                         └─────────────────────┘

[FASE 2 — BELUM DIIMPLEMENTASI]
┌──────────────┐        ┌─────────────────────┐
│  Aplikasi    │──────► │  Database Bersama   │
│  Kasir (POS) │  write │  (Integrasi nanti)  │
└──────────────┘        └─────────────────────┘
```

---

## 4. USER ROLES & PERMISSIONS

Sistem memiliki **2 role** pengguna:

| Role | Deskripsi | Akses |
|---|---|---|
| `ADMIN` | Pengelola utama sistem | Full access: semua fitur termasuk manajemen user, data master, pemesanan |
| `APOTEKER` | Operator harian | Input stok masuk, lihat dashboard, lihat notifikasi, lihat laporan |

### Matriks Akses

| Fitur | Admin | Apoteker |
|---|---|---|
| Dashboard | ✅ | ✅ |
| Data Obat (CRUD) | ✅ | ❌ (read only) |
| Data Supplier (CRUD) | ✅ | ❌ (read only) |
| Manajemen User | ✅ | ❌ |
| Input Stok Masuk | ✅ | ✅ |
| Lihat Stok & Prediksi | ✅ | ✅ |
| Notifikasi | ✅ | ✅ |
| Pemesanan ke Supplier | ✅ | ❌ |
| Laporan & Analisis Tren | ✅ | ✅ |

---

## 5. DATABASE SCHEMA (PostgreSQL + Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── ENUM ────────────────────────────────────────────────

enum Role {
  ADMIN
  APOTEKER
}

enum StatusPemesanan {
  MENUNGGU
  DIKIRIM
  DITERIMA
  DIBATALKAN
}

enum TipeNotifikasi {
  STOK_KRITIS
  ROP_TERCAPAI
  MENDEKATI_KADALUARSA
}

enum TipePergerakan {
  MASUK
  KELUAR
  ADJUSTMENT
}

// ─── TABEL UTAMA ─────────────────────────────────────────

model User {
  id          String   @id @default(cuid())
  nama        String
  email       String   @unique
  password    String
  role        Role     @default(APOTEKER)
  aktif       Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  stokMasuk     StokMasuk[]
  pemesanan     Pemesanan[]
}

model Obat {
  id              String    @id @default(cuid())
  kode            String    @unique
  nama            String
  kategori        String
  satuan          String
  hargaBeli       Decimal   @db.Decimal(12, 2)
  stokSaatIni     Int       @default(0)
  stokMinimum     Int       // batas kritis, ditentukan manual
  leadTimeDays    Int       // estimasi hari pengiriman dari supplier
  aktif           Boolean   @default(true)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  batches         BatchObat[]
  stokMasuk       StokMasuk[]
  riwayatStok     RiwayatStok[]
  prediksiStok    PrediksiStok[]
  notifikasi      Notifikasi[]
  detailPemesanan DetailPemesanan[]

  @@index([kode])
  @@index([nama])
}

// Tracking per batch — satu obat bisa punya banyak batch dengan kadaluarsa berbeda
model BatchObat {
  id                  String    @id @default(cuid())
  obatId              String
  noBatch             String    // nomor batch dari pabrik
  tanggalKadaluarsa   DateTime
  jumlahAwal          Int       // jumlah saat batch masuk
  jumlahSisa          Int       // jumlah sisa saat ini
  createdAt           DateTime  @default(now())
  updatedAt           DateTime  @updatedAt

  obat                Obat      @relation(fields: [obatId], references: [id])
  stokMasuk           StokMasuk[]
  riwayatStok         RiwayatStok[]
  notifikasi          Notifikasi[]

  @@index([obatId])
  @@index([tanggalKadaluarsa])
}

model Supplier {
  id            String   @id @default(cuid())
  nama          String
  kontak        String
  email         String?
  alamat        String
  leadTimeDefault Int    // estimasi hari pengiriman default
  aktif         Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  stokMasuk     StokMasuk[]
  pemesanan     Pemesanan[]
}

// ─── STOK ─────────────────────────────────────────────────

// Mencatat setiap stok masuk (kiriman dari supplier)
model StokMasuk {
  id           String    @id @default(cuid())
  obatId       String
  supplierId   String
  userId       String
  batchId      String?   // referensi ke batch obat
  pemesananId  String?   // opsional: terhubung ke pemesanan jika ada
  jumlah       Int
  hargaBeli    Decimal   @db.Decimal(12, 2)
  tanggal      DateTime  @default(now())
  keterangan   String?
  createdAt    DateTime  @default(now())

  obat         Obat       @relation(fields: [obatId], references: [id])
  supplier     Supplier   @relation(fields: [supplierId], references: [id])
  user         User       @relation(fields: [userId], references: [id])
  batch        BatchObat? @relation(fields: [batchId], references: [id])
  pemesanan    Pemesanan? @relation(fields: [pemesananId], references: [id])
}

// Audit trail semua pergerakan stok (masuk, keluar, adjustment)
// Stok keluar sementara diisi manual; Fase 2 akan diisi otomatis dari kasir
model RiwayatStok {
  id            String         @id @default(cuid())
  obatId        String
  batchId       String?        // referensi ke batch obat (opsional)
  tipe          TipePergerakan
  jumlah        Int
  stokSebelum   Int
  stokSesudah   Int
  referensiId   String?        // ID dari StokMasuk atau transaksi kasir (Fase 2)
  keterangan    String?
  tanggal       DateTime       @default(now())
  createdAt     DateTime       @default(now())

  obat          Obat           @relation(fields: [obatId], references: [id])
  batch         BatchObat?     @relation(fields: [batchId], references: [id])

  @@index([obatId, tanggal])
}

// ─── PREDIKSI & NOTIFIKASI ────────────────────────────────

// Hasil kalkulasi forecasting per obat
// Di-recalculate secara periodik (cron/trigger)
model PrediksiStok {
  id                String   @id @default(cuid())
  obatId            String
  periodeHariHitung Int      // berapa hari ke belakang yang dihitung
  rataPermintaanHarian Decimal @db.Decimal(10, 4)
  safetyStock       Int
  reorderPoint      Int      // ROP = (avg demand * lead time) + safety stock
  rekomendasiOrder  Int      // jumlah yang direkomendasikan untuk dipesan
  tanggalHitung     DateTime @default(now())
  createdAt         DateTime @default(now())

  obat              Obat     @relation(fields: [obatId], references: [id])

  @@index([obatId, tanggalHitung])
}

model Notifikasi {
  id        String         @id @default(cuid())
  obatId    String
  batchId   String?        // referensi ke batch (untuk notif kadaluarsa)
  tipe      TipeNotifikasi
  pesan     String
  isRead    Boolean        @default(false)
  createdAt DateTime       @default(now())

  obat      Obat           @relation(fields: [obatId], references: [id])
  batch     BatchObat?     @relation(fields: [batchId], references: [id])

  @@index([isRead, createdAt])
}

// ─── PEMESANAN ────────────────────────────────────────────

model Pemesanan {
  id          String          @id @default(cuid())
  supplierId  String
  userId      String
  status      StatusPemesanan @default(MENUNGGU)
  tanggalPesan DateTime       @default(now())
  tanggalDiterima DateTime?
  keterangan  String?
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt

  supplier    Supplier        @relation(fields: [supplierId], references: [id])
  user        User            @relation(fields: [userId], references: [id])
  detail      DetailPemesanan[]
  stokMasuk   StokMasuk[]
}

model DetailPemesanan {
  id          String   @id @default(cuid())
  pemesananId String
  obatId      String
  jumlahPesan Int
  hargaSatuan Decimal  @db.Decimal(12, 2)
  createdAt   DateTime @default(now())

  pemesanan   Pemesanan @relation(fields: [pemesananId], references: [id])
  obat        Obat      @relation(fields: [obatId], references: [id])
}
```

---

## 6. LOGIKA BISNIS FORECASTING

### Rumus Kalkulasi

Semua perhitungan menggunakan data dari `RiwayatStok` (tipe `KELUAR`) dalam periode **90 hari (1 kuartal)**.

```
// 1. Rata-rata permintaan harian
avgDemand = totalKeluar / jumlahHariPeriode

// 2. Safety Stock
// Menggunakan pendekatan sederhana (max demand - avg demand) * lead time
safetyStock = (maxDemandHarian - avgDemand) * leadTimeDays

// Jika data tidak cukup untuk max demand, gunakan rumus alternatif:
safetyStock = avgDemand * leadTimeDays * 0.5  // 50% buffer

// 3. Reorder Point (ROP)
ROP = (avgDemand * leadTimeDays) + safetyStock

// 4. Rekomendasi Order (Economic Order)
rekomendasiOrder = avgDemand * (leadTimeDays + periodeReview)
```

### Kapan Notifikasi Dipicu

| Kondisi | Tipe Notifikasi |
|---|---|
| `stokSaatIni <= stokMinimum` | `STOK_KRITIS` |
| `stokSaatIni <= ROP` | `ROP_TERCAPAI` |
| `batch.tanggalKadaluarsa <= today + 30 hari` | `MENDEKATI_KADALUARSA` (per batch) |

> **Duplikasi:** Notifikasi dibuat **setiap hari** selama kondisi masih aktif.
> **Kadaluarsa:** Dicek per `BatchObat`, bukan per obat.

### Jadwal Kalkulasi Otomatis

- Kalkulasi `PrediksiStok` dijalankan **setiap kali ada perubahan stok** (trigger dari StokMasuk atau RiwayatStok)
- Cek notifikasi dijalankan **saat halaman dibuka** (polling saat page load, bukan real-time)
- Default periode hitung: **90 hari ke belakang (1 kuartal)**

---

## 7. HALAMAN & FITUR APLIKASI

### 7.1 Struktur Routing

```
/                         → redirect ke /dashboard
/login                    → halaman login

/dashboard                → dashboard utama
/obat                     → daftar obat
/obat/tambah              → form tambah obat (Admin only)
/obat/[id]                → detail & edit obat (Admin only)

/supplier                 → daftar supplier
/supplier/tambah          → form tambah supplier (Admin only)
/supplier/[id]            → detail & edit supplier (Admin only)

/stok                     → monitoring stok real-time + tabel prediksi
/stok/masuk               → form input stok masuk
/stok/masuk/riwayat       → riwayat stok masuk
/stok/adjustment          → form adjustment stok (keluar/koreksi manual)

/pemesanan                → daftar pemesanan (Admin only)
/pemesanan/buat           → form buat pemesanan (Admin only)
/pemesanan/[id]           → detail pemesanan & update status (Admin only)

/notifikasi               → semua notifikasi
/laporan                  → laporan & analisis tren

/settings/users           → manajemen user (Admin only)
/settings/profil          → edit profil sendiri
```

### 7.2 Detail Setiap Halaman

#### `/dashboard`
- **Kartu ringkasan:** Total jenis obat, jumlah stok kritis, jumlah notifikasi belum dibaca, pemesanan pending
- **Tabel stok kritis:** Obat yang `stokSaatIni <= stokMinimum`, warna merah
- **Tabel ROP tercapai:** Obat yang `stokSaatIni <= ROP`, warna kuning
- **Grafik line chart:** Tren pergerakan stok 30 hari terakhir (aggregasi semua obat)
- **Daftar notifikasi terbaru:** 5 notifikasi terbaru

#### `/obat`
- Tabel: kode, nama, kategori, satuan, stok saat ini, stok minimum, status (badge: Normal / Kritis / ROP)
- Search/filter: nama obat, kategori, status stok
- Tombol tambah obat (Admin only)
- Klik baris → detail obat

#### `/stok`
- Tabel gabungan stok + prediksi per obat
- Kolom: nama obat, stok saat ini, stok minimum, safety stock, ROP, rekomendasi order, status
- Status badge: `AMAN` (hijau) / `ROP` (kuning) / `KRITIS` (merah)
- Filter: tampilkan hanya yang butuh perhatian
- Tombol "Input Stok Masuk" → arahkan ke `/stok/masuk`

#### `/stok/masuk`
- Form: pilih obat (searchable dropdown), pilih supplier, **nomor batch, tanggal kadaluarsa**, jumlah, harga beli, tanggal, keterangan
- Validasi: jumlah harus > 0, obat & supplier wajib diisi, nomor batch & tanggal kadaluarsa wajib
- Setelah submit: buat/update `BatchObat`, update `stokSaatIni` di tabel `Obat`, insert ke `StokMasuk`, insert ke `RiwayatStok` (tipe: MASUK), recalculate prediksi

#### `/stok/adjustment`
- Form: pilih obat, pilih batch (dropdown batch aktif dari obat terpilih), tipe (KELUAR/ADJUSTMENT), jumlah, keterangan
- Validasi: jumlah tidak boleh melebihi stok sisa batch
- Setelah submit: update `jumlahSisa` di `BatchObat`, update `stokSaatIni` di `Obat`, insert ke `RiwayatStok`, recalculate prediksi

#### `/pemesanan`
- Tabel: nomor PO, supplier, tanggal pesan, jumlah item, total, status, aksi
- Filter: berdasarkan status
- Tombol "Buat Pemesanan" (Admin only)

#### `/pemesanan/buat`
- Form header: pilih supplier, tanggal, keterangan
- Form detail (bisa tambah banyak baris): pilih obat (tampilkan ROP & stok saat ini sebagai referensi), jumlah pesan, harga satuan
- Tombol tambah baris item
- Preview total pesanan
- Setelah submit: buat record `Pemesanan` + `DetailPemesanan`

#### `/pemesanan/[id]`
- Detail pesanan lengkap
- Tombol update status: `MENUNGGU` → `DIKIRIM` → `DITERIMA` / `DIBATALKAN`
- Saat status diubah ke `DITERIMA`: otomatis buat record `StokMasuk` untuk setiap item pesanan dan update stok

#### `/notifikasi`
- Daftar semua notifikasi dengan badge tipe
- Tombol "Tandai semua dibaca"
- Filter: semua / belum dibaca / per tipe
- Klik notifikasi → arahkan ke detail obat terkait

#### `/laporan`
- Tab: **Pergerakan Stok** | **Analisis Tren** | **Riwayat Pemesanan**
- Pergerakan Stok: filter per obat, per periode, chart bar masuk vs keluar
- Analisis Tren: line chart permintaan per obat 1-3 bulan terakhir
- Riwayat Pemesanan: tabel semua pemesanan dengan filter status & periode
- Tombol export (opsional, fase 2)

#### `/settings/users` (Admin only)
- Tabel user: nama, email, role, status aktif
- Tambah user baru
- Edit role & reset password
- Nonaktifkan user (soft delete)

---

## 8. API ROUTES

Semua API menggunakan Next.js Route Handlers di folder `app/api/`.

### Auth
```
POST   /api/auth/[...nextauth]   → NextAuth handler
```

### Obat
```
GET    /api/obat                 → list semua obat (+ query params: search, kategori, status)
POST   /api/obat                 → tambah obat baru [Admin]
GET    /api/obat/[id]            → detail obat
PUT    /api/obat/[id]            → update obat [Admin]
DELETE /api/obat/[id]            → soft delete obat [Admin]
```

### Supplier
```
GET    /api/supplier             → list supplier
POST   /api/supplier             → tambah supplier [Admin]
GET    /api/supplier/[id]        → detail supplier
PUT    /api/supplier/[id]        → update supplier [Admin]
DELETE /api/supplier/[id]        → soft delete [Admin]
```

### Stok
```
GET    /api/stok                 → list stok semua obat + data prediksi terbaru
POST   /api/stok/masuk           → input stok masuk + buat BatchObat (auto update stok & recalculate prediksi)
POST   /api/stok/adjustment      → stok keluar/koreksi manual (update batch & stok)
GET    /api/stok/riwayat         → riwayat pergerakan stok (filter: obatId, tipe, dari, sampai)
GET    /api/stok/batch/[obatId]  → list batch aktif untuk obat tertentu
```

### Prediksi
```
GET    /api/prediksi             → list prediksi semua obat
GET    /api/prediksi/[obatId]    → prediksi & riwayat kalkulasi untuk 1 obat
POST   /api/prediksi/recalculate → trigger recalculate semua prediksi [Admin]
```

### Notifikasi
```
GET    /api/notifikasi           → list notifikasi (filter: isRead)
PATCH  /api/notifikasi/[id]      → tandai dibaca
PATCH  /api/notifikasi/read-all  → tandai semua dibaca
```

### Pemesanan
```
GET    /api/pemesanan            → list pemesanan [Admin]
POST   /api/pemesanan            → buat pemesanan baru [Admin]
GET    /api/pemesanan/[id]       → detail pemesanan [Admin]
PATCH  /api/pemesanan/[id]/status → update status pemesanan [Admin]
```

### Laporan
```
GET    /api/laporan/pergerakan   → data pergerakan stok (filter: obatId, dari, sampai)
GET    /api/laporan/tren         → data tren permintaan per obat
GET    /api/laporan/pemesanan    → riwayat pemesanan
```

### Users (Admin only)
```
GET    /api/users                → list users [Admin]
POST   /api/users                → tambah user [Admin]
PUT    /api/users/[id]           → update user [Admin]
PATCH  /api/users/[id]/toggle    → aktifkan/nonaktifkan user [Admin]
```

---

## 9. STRUKTUR FOLDER PROJECT

```
apotek-stok/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx            ← sidebar + navbar + session check
│   │   ├── dashboard/page.tsx
│   │   ├── obat/
│   │   │   ├── page.tsx
│   │   │   ├── tambah/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── supplier/
│   │   │   ├── page.tsx
│   │   │   ├── tambah/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── stok/
│   │   │   ├── page.tsx
│   │   │   ├── masuk/page.tsx
│   │   │   ├── masuk/riwayat/page.tsx
│   │   │   └── adjustment/page.tsx
│   │   ├── pemesanan/
│   │   │   ├── page.tsx
│   │   │   ├── buat/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── notifikasi/page.tsx
│   │   ├── laporan/page.tsx
│   │   └── settings/
│   │       ├── users/page.tsx
│   │       └── profil/page.tsx
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── obat/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── supplier/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── stok/
│       │   ├── route.ts
│       │   ├── masuk/route.ts
│       │   ├── adjustment/route.ts
│       │   ├── riwayat/route.ts
│       │   └── batch/[obatId]/route.ts
│       ├── prediksi/
│       │   ├── route.ts
│       │   ├── [obatId]/route.ts
│       │   └── recalculate/route.ts
│       ├── notifikasi/
│       │   ├── route.ts
│       │   ├── [id]/route.ts
│       │   └── read-all/route.ts
│       ├── pemesanan/
│       │   ├── route.ts
│       │   └── [id]/
│       │       ├── route.ts
│       │       └── status/route.ts
│       ├── laporan/
│       │   ├── pergerakan/route.ts
│       │   ├── tren/route.ts
│       │   └── pemesanan/route.ts
│       └── users/
│           ├── route.ts
│           └── [id]/
│               ├── route.ts
│               └── toggle/route.ts
├── components/
│   ├── ui/                       ← shadcn/ui components
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Navbar.tsx
│   │   └── NotifBadge.tsx
│   ├── dashboard/
│   │   ├── StatsCard.tsx
│   │   ├── StokKritisTable.tsx
│   │   └── TrenChart.tsx
│   ├── stok/
│   │   ├── StokTable.tsx
│   │   ├── StokMasukForm.tsx
│   │   └── StatusBadge.tsx
│   ├── prediksi/
│   │   └── PrediksiTable.tsx
│   └── shared/
│       ├── DataTable.tsx
│       ├── SearchInput.tsx
│       └── ConfirmDialog.tsx
├── lib/
│   ├── prisma.ts                 ← singleton Prisma client
│   ├── auth.ts                   ← NextAuth config
│   ├── forecasting.ts            ← logika kalkulasi ROP, safety stock
│   ├── notifikasi.ts             ← logika generate notifikasi
│   └── validations/              ← Zod schemas
│       ├── obat.ts
│       ├── stok.ts
│       └── pemesanan.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                   ← data awal (1 admin, beberapa contoh obat)
├── .env.local
└── middleware.ts                 ← proteksi route berdasarkan role
```

---

## 10. KEAMANAN & MIDDLEWARE

### Proteksi Route
- Semua halaman selain `/login` wajib terautentikasi (cek session di `middleware.ts`)
- Route yang hanya untuk Admin (`/settings/users`, `/pemesanan`, `/api/users`, dll) dicek role di dalam handler API dan middleware

### Password
- Password di-hash menggunakan `bcrypt` sebelum disimpan ke database
- Minimal panjang password: 8 karakter

### Validasi Input
- Semua input form divalidasi di client menggunakan Zod
- Semua API endpoint divalidasi ulang di server (tidak mempercayai client)

---

## 11. SEED DATA (Data Awal)

Buat file `prisma/seed.ts` yang mengisi data awal berikut:

- **1 user Admin:** email: `admin@apotek.com`, password: `admin123`
- **1 user Apoteker:** email: `apoteker@apotek.com`, password: `apoteker123`
- **5 contoh obat** dengan berbagai kategori, stok, dan lead time berbeda
- **2 contoh supplier**

---

## 12. ENVIRONMENT VARIABLES

```bash
# .env.local

DATABASE_URL="postgresql://localhost:5432/apotek_stok"

NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-random-secret-here"
```

---

## 13. CATATAN INTEGRASI KASIR (FASE 2 — BELUM DIKERJAKAN)

> Bagian ini adalah **catatan perencanaan masa depan**, tidak perlu diimplementasi sekarang.

Ketika integrasi dengan aplikasi kasir dilakukan nanti, rencana pendekatannya adalah:

1. **Stok keluar otomatis:** Aplikasi kasir akan menulis ke tabel `RiwayatStok` (tipe: `KELUAR`) dan mengurangi `stokSaatIni` di tabel `Obat` setiap kali ada transaksi penjualan.
2. **Schema kompatibel:** Tabel `Obat` dan `RiwayatStok` sudah dirancang agar mudah dibaca oleh aplikasi kasir.
3. **Tidak ada perubahan besar:** Saat integrasi dilakukan, tidak perlu merombak schema yang ada — cukup menambahkan foreign key atau koneksi dari sisi kasir.

---

## 14. PRIORITAS PENGEMBANGAN

Kerjakan fitur dalam urutan berikut:

1. ✅ Setup project (Next.js, Prisma, PostgreSQL, NextAuth, shadcn)
2. ✅ Auth (login, session, middleware proteksi route)
3. ✅ CRUD Obat + Supplier
4. ✅ Input Stok Masuk + update stok otomatis
5. ✅ Kalkulasi Prediksi (ROP, Safety Stock) + PrediksiStok
6. ✅ Sistem Notifikasi otomatis
7. ✅ Dashboard (stats card, tabel kritis, chart)
8. ✅ Halaman Stok (gabungan monitoring + prediksi)
9. ✅ Manajemen Pemesanan
10. ✅ Laporan & Analisis Tren
11. ✅ Manajemen User

---

*Dokumen ini dibuat berdasarkan Proposal Pengembangan Software RPL — Sistem Prediksi Stok Obat Apotek Kampar Medika, TA 2025/2026.*
