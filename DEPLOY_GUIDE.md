# Panduan Online-kan Khaiz Fit (Gratis Permanen di HP & Laptop)

Arsitektur: **Render (Web App Gratis)** + **Neon PostgreSQL (Database Gratis Permanen)** via **GitHub**.

---

## Langkah 1 — Bikin Database Gratis di Neon (2 Menit)
1. Buka **https://neon.tech** → daftar gratis pakai akun GitHub / Google (tanpa kartu kredit).
2. Klik **Create Project** → nama `khaiz-fit`, pilih region **Singapore** (paling cepat buat Indonesia).
3. Salin **Connection String** yang bentuknya `postgresql://...` — simpan dulu buat Langkah 3.

## Langkah 2 — Upload Folder `D:\KhaizFit\dashboard` ke GitHub (1 Menit)
1. Buka **https://github.com/new** → bikin repository baru bernama `khaiz-fit` (boleh pilih **Private** biar cuma lu yang lihat!).
2. Buka PowerShell / CMD di folder `D:\KhaizFit\dashboard`, lalu jalankan:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<USERNAME-GITHUB-LU>/khaiz-fit.git
   git push -u origin main
   ```

## Langkah 3 — Deploy di Render Gratis (2 Menit)
1. Buka **https://render.com** → login pakai GitHub.
2. Klik **New +** → **Web Service** → pilih repo `khaiz-fit`.
3. Pastikan pengaturannya:
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 60`
   - **Instance Type:** **Free**
4. Scroll ke **Environment Variables** → tambahkan 2 variabel:
   - `DATABASE_URL` = *(paste Connection String PostgreSQL dari Neon tadi)*
   - `SECRET_KEY` = *(isi teks acak panjang, misal `khaizfit-rahasia-2026-aman`)*
5. Klik **Create Web Service** → tunggu ±2 menit sampai status **Live**!
6. Buka link online lu (misal `https://khaiz-fit.onrender.com`), login pakai `khaiz` / `lari10k` (segera ganti password di Pengaturan!), lalu di iPhone Safari tap **Share → Add to Home Screen**!

## Langkah 4 — Hubungkan Langsung ke Strava (1 Menit)
1. Buka **https://www.strava.com/settings/api**.
2. Di **Authorization Callback Domain**, isi domain online Render lu (contoh: `khaiz-fit.onrender.com`, tanpa `https://`).
3. Di Khaiz Fit → **Pengaturan** → **Koneksi Langsung Strava** → masukkan **Client ID** & **Client Secret** → centang **Otomatis kirim ke Strava** → klik **Simpan & Hubungkan Strava**!
