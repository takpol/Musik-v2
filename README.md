# Arya Music v1.8.1

Pemutar musik Hybrid (Pop Original, Remix/DJ, dan Audio Lokal HP) dengan dukungan PWA, Cloudflare Worker API, dan Capacitor Android APK.

## Struktur File
- `index.html` — Antarmuka utama & mesin pemutar audio Hybrid
- `worker.js` — Script Cloudflare Worker untuk jalur `/search` dan `/trending`
- `manifest.json` — Konfigurasi Progressive Web App (PWA)
- `package.json` — Konfigurasi build & dependensi Capacitor
- `capacitor.config.json` — Konfigurasi aplikasi Android (`com.aryamusic.app`)

## Cara Pakai
1. Ekstrak seluruh isi file ZIP ke folder proyek GitHub kamu.
2. Deploy `worker.js` ke Cloudflare Workers (opsional, aplikasi tetap berjalan otomatis lewat jalur Hybrid langsung).
3. Jalankan `npm install` lalu `npm run build` jika ingin mem-build ke folder `www/` untuk Capacitor Android.
