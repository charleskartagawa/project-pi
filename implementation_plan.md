# Production Readiness Audit & Implementation Plan

Berdasarkan audit menyeluruh terhadap repositori Anda (frontend, backend, NLP engine, dan konfigurasi Docker), saya telah menemukan beberapa **cacat kritikal (flaws & bugs)** yang menyebabkan aplikasi ini **belum siap untuk di-deploy ke server production/hosting publik**.

## Cacat & Kekurangan yang Ditemukan

1. **Hardcoded API Endpoint di Frontend (KRITIKAL)**
   - **Bug:** File `src/api/axios.ts` dan `src/pages/Login.tsx` menggunakan `http://${window.location.hostname}:5000/api`.
   - **Dampak:** Jika di-*hosting* dengan domain (misal: `https://stocksense.com`), *browser* akan menolak *request* tersebut karena **Mixed Content Policy** (HTTPS tidak boleh memanggil HTTP port 5000). Selain itu, *firewall server production* umumnya menutup port 5000 untuk publik.

2. **Ketiadaan Reverse Proxy Nginx untuk API**
   - **Bug:** `frontend/Dockerfile` saat ini hanya melayani *file statis* React. 
   - **Dampak:** Frontend harus memanggil IP/Port backend secara eksplisit. Seharusnya Nginx dikonfigurasi untuk meneruskan rute `/api` ke container backend internal agar frontend cukup memanggil `/api/...` secara *relative path*, yang sekaligus menyelesaikan masalah **CORS**.

3. **Kredensial Hardcoded di `docker-compose.prod.yml` (Security Flaw)**
   - **Bug:** Anda menaruh `adminpassword` dan `JWT_SECRET` langsung di dalam file `docker-compose.prod.yml`.
   - **Dampak:** Sangat tidak aman jika diunggah ke GitHub atau repositori publik.

4. **Konfigurasi Vite Environment**
   - **Kekurangan:** Frontend tidak menggunakan `.env` untuk mengatur URL API, sehingga sulit berpindah antara mode *development* dan *production*.

---

## User Review Required

> [!WARNING]
> Sebelum kita dapat melakukan *deployment* ke VPS/Hosting (misal AWS, DigitalOcean, VPS Linux), saya sangat merekomendasikan perbaikan arsitektur jaringan internal Docker seperti rencana di bawah ini.

## Proposed Changes

### Konfigurasi Frontend & API Calls
#### [MODIFY] `frontend/src/api/axios.ts`
- Mengubah `baseURL` dari hardcoded `http://hostname:5000/api` menjadi relative path `/api` (atau membaca dari `import.meta.env.VITE_API_URL`).
#### [MODIFY] `frontend/src/pages/Login.tsx`
- Mengubah request *login* agar menggunakan *instance* `api` dari axios, bukan URL mentah `http://...`.

### Konfigurasi Docker & Nginx Reverse Proxy
#### [MODIFY] `frontend/Dockerfile`
- Mengganti konfigurasi Nginx statis menjadi Nginx Reverse Proxy. Nginx akan bertugas:
  - Melayani file React di `/`
  - Mem- *proxy* `/api` ke container `backend:5000`.
  - Mengamankan komunikasi (CORS tidak lagi dibutuhkan karena frontend & backend berada di domain dan port yang sama, yakni 80/443).

### Konfigurasi Security & Environment
#### [MODIFY] `docker-compose.prod.yml`
- Menghapus *hardcoded passwords* dan menggantinya dengan referensi ke file `.env`.
- Menyembunyikan port Database (`5432:5432`) dan Backend (`5000:5000`) dari *public internet* (hanya diekspos secara internal di dalam Docker network). Nginx (frontend) akan menjadi satu-satunya gerbang masuk publik di port 80.

---

## Verification Plan

### Manual Verification
1. Menjalankan `docker-compose -f docker-compose.prod.yml up --build` secara lokal.
2. Membuka `http://localhost` (tanpa port 5000).
3. Mencoba Login dan *fetch* data. Jika API berhasil terpanggil melalui Nginx (rute `/api`), maka proyek ini secara arsitektur sudah **100% siap di-deploy ke Cloud/VPS**.
