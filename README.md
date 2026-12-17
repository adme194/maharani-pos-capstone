# Maharani POS & Manajemen Inventaris Konsinyasi (Tim A26-CS097)

Aplikasi web kasir (Point of Sale) dan manajemen inventaris ganda untuk **UMKM Pusat Oleh-Oleh Maharani** guna memisahkan pencatatan **Stok Reguler (milik toko)** dan **Stok Konsinyasi (barang titipan pemasok lokal)** secara akurat, terintegrasi dengan analitik prediksi kuota (Data Science) dan asisten operasional berbasis AI (Gen AI).

## Permasalahan UMKM yang Diselesaikan
Pemilik pusat oleh - oleh sebelumnya kesulitan karena pencatatan stok reguler dan barang titipan bercampur. Pencatatan barang titipan membutuhkan pelacakan khusus per kedatangan (*batch*): tanggal setor (*drop-off*), batas tanggal ambil, jumlah terjual, barang sisa/retur (*pick-up*), hingga kalkulasi tagihan bersih (*settlement*) untuk tiap mitra pemasok.

## Fitur Utama
1. **Autentikasi & Hak Akses Nyata (JWT + Bcrypt):** Pemisahan peran **Owner** (akses penuh) dan **Kasir** (khusus operasional kasir POS).
2. **Manajemen Stok Reguler (Milik Toko):** CRUD produk sendiri, pantauan batas stok minimum, serta fitur *Restock* & *Stock Opname*.
3. **Siklus Konsinyasi Lengkap (*Batch Tracking*):** Pencatatan barang titipan masuk (*drop-off*), otomatis hitung batas ambil sesuai siklus supplier, serta pencatatan retur/pengambilan sisa (*pick-up*).
4. **Kasir POS Multi-Item Atomik:** Satu struk transaksi mendukung campuran produk reguler dan barang titipan sekaligus, memotong stok & menghitung tagihan pemasok secara otomatis dalam *database transaction*.
5. **Rekonsiliasi & Pelunasan Tagihan (*Settlement*):** Filter hutang per mitra, pencatatan cicilan/pelunasan penuh, serta ekspor rekap CSV.
6. **Dashboard Analitik, Prediksi Kuota & AI Copilot:** Perbandingan penjualan reguler vs. konsinyasi, rekomendasi kuota titipan, serta AI Copilot melalui Backend dengan riwayat tersimpan di database (`Riwayat_AI`) dan *fallback* otomatis bila layanan eksternal gangguan.

## Arsitektur & Tech Stack (Decoupled)
- **Frontend:** React + Vite + Tailwind CSS + Axios + Lucide React (Responsif desktop & ponsel)
- **Backend:** Node.js + Express.js (`/api/v1/...`) + Joi Validation + JWT + Prisma ORM
- **Database:** PostgreSQL (Neon Cloud)
- **Integrasi:** REST API Bridge ke layanan Data Science & Gen AI (FastAPI/Flask)

## Akun Demo Pengujian
| Peran | Email | Password |
| :--- | :--- | :--- |
| Owner / Admin | `owner@maharani.com` | `owner123` |
| Kasir POS | `kasir@maharani.com` | `kasir123` |

## Ringkasan Endpoint Backend (`/api/v1`)
- `GET /health` — Cek status server & koneksi database
- `POST /auth/login` | `GET /auth/me` | `POST /auth/register` (Owner)
- `GET|POST /suppliers` | `GET|PUT|DELETE /suppliers/:id`
- `GET|POST /products/regular` | `PUT|DELETE /products/regular/:id` | `PATCH /products/regular/:id/stock`
- `GET|POST /consignments` | `PATCH /consignments/:no_batch/retur` | `PATCH /consignments/:no_batch/settlement`
- `GET /transactions/catalog` | `GET|POST /transactions`
- `GET /dashboard/summary` | `GET /dashboard/predictions` (Owner)
- `POST /ai/copilot` | `GET /ai/history` (Owner)

## Kontrak API Integrasi Tim DS & Gen AI
1. **Data Science (`DS_API_URL` - `GET`):**
   Mengembalikan JSON `{ "data": [{ "kode_sku", "nama_produk", "id_supplier", "nama_supplier", "rata_rata_setor", "sell_through_rate", "return_rate", "rekomendasi_kuota", "selisih_kuota", "status_rekomendasi" }] }`.
2. **Gen AI (`AI_API_URL` - `POST`):**
   Menerima JSON `{ "query": "...", "fitur": "COPILOT_CHAT|EXPIRY_ALERT|SETTLEMENT_SUMMARY", "context": {...} }` dan mengembalikan `{ "hasil_ai": "..." }`.

## Cara Menjalankan di Lokal
1. **Backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env   # Isi DATABASE_URL Neon & JWT_SECRET
   npx prisma db push
   npx prisma db seed
   npm run dev

2. **frontend:**
   cd frontend
   npm install
   cp .env.example .env   # Pastikan VITE_API_BASE_URL=http://localhost:5000/api/v1
   npm run dev
