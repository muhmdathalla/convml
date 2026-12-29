# Whats-Tok: Dual-Platform Media Downloader 🚀

Platform pengunduh media pintar serbaguna yang hadir dalam **2 platform sekaligus**:
1. 📱 **Native WhatsApp Bot**: Langsung di chat WhatsApp pribadi (*Message Yourself*), otomatis mendeteksi link dan mengirim media/album serentak ke galeri.
2. 🌐 **Professional Web Application**: Web modern siap deploy (desktop & mobile friendly) dengan antarmuka Glassmorphism gelap, tombol paste 1-klik, dan pemutar media bawaan.

---

## ✨ Fitur Utama & Platform yang Didukung

### 1. 🎵 Ekstraktor Musik & Audio (Fitur 1)
- 🎧 **Spotify**: Unduh track musik Spotify lengkap dengan cover album, judul artis, dan kualitas MP3 jernih.
- 🔊 **Mode Audio Only**: Kirim link TikTok, Reels, atau YouTube dengan kata `mp3`, `audio`, atau `lagu` di chat, bot otomatis hanya mengirimkan audio lagunya saja!

### 2. 🌐 Media Downloader Lengkap (Fitur 3)
- 🎬 **TikTok**:
  - Video HD tanpa watermark.
  - Slide Foto (Carousel) dikirim serentak sebagai Album Grid langsung ke chat.
  - Audio/soundtrack postingan.
- 📸 **Instagram**:
  - Reels & Video HD.
  - Single Photo resolusi penuh.
  - Multi-photo Carousel/Album dikirim serentak tanpa spam balon chat.
- 🐦 **Twitter / X**: Video HD, GIF, dan galeri foto tweet.
- 📌 **Pinterest**: Foto kualitas original (Original HD) & Video ide Pin.
- 👥 **Facebook**: Video publik dan Facebook Reels kualitas tinggi.
- ▶️ **YouTube**: Video dan YouTube Shorts MP4.

---

## 📁 Struktur Proyek

```text
whats-tok/
├── public/                 # Frontend Web Application (HTML, Tailwind CSS, Lucide)
│   └── index.html
├── src/
│   ├── index.js            # Entry point bot WhatsApp & Web Server
│   ├── server.js           # Express REST API & Web Server
│   ├── handler.js          # WhatsApp Message Handler & Router
│   ├── config.js           # Konfigurasi bot (onlySelf, privateOnly)
│   ├── lib/
│   │   ├── downloader.js   # Unified Router Downloader
│   │   ├── spotify.js      # Engine Spotify MP3
│   │   ├── tiktok.js       # Engine TikTok Video & Slide
│   │   ├── instagram.js    # Engine Instagram Reels & Carousel
│   │   ├── twitter.js      # Engine Twitter/X Media
│   │   ├── pinterest.js    # Engine Pinterest Photo/Video
│   │   ├── facebook.js     # Engine Facebook Video
│   │   └── youtube.js      # Engine YouTube Video/Audio
│   └── utils/
│       └── helpers.js      # Helper buffer, delay, extractor
├── session/                # Sesi login WhatsApp (Baileys Multi-Device)
├── Dockerfile              # Docker container untuk Cloud Deployment
├── package.json
└── README.md
```

---

## 🚀 Cara Menjalankan

### Opsi 1: Menjalankan Keduanya (WhatsApp Bot + Web Platform)
```bash
npm start
```
- WhatsApp Bot akan aktif dan terhubung ke nomor kamu.
- Web Platform akan berjalan di `http://localhost:3000`.

### Opsi 2: Menjalankan Web Platform Saja
Jika ingin mendeploy atau hanya menggunakan versi websitenya:
```bash
npm run web
```
Buka browser di `http://localhost:3000`.

### Opsi 3: Menjalankan di Background (PM2)
Agar tetap aktif meskipun jendela terminal ditutup:
```bash
npm run pm2:start
npm run pm2:logs     # Melihat aktivitas bot
npm run pm2:stop     # Mematikan
```

---

## 🌐 Panduan Deploy Web ke Cloud (Railway / Render / VPS)

Proyek ini sudah dilengkapi dengan `Dockerfile` dan konfigurasi port otomatis (`process.env.PORT`):

1. **Deploy ke Railway**:
   - Buka [railway.app](https://railway.app).
   - Buat New Project $\rightarrow$ Pilih **Deploy from GitHub repo** $\rightarrow$ pilih `muhmdathalla/whats-tok-`.
   - Railway otomatis mendeteksi `Dockerfile` dan membuatkan URL publik (misal: `https://whats-tok.up.railway.app`).

2. **Deploy ke Render**:
   - Buka [render.com](https://render.com) $\rightarrow$ New **Web Service**.
   - Hubungkan repo `muhmdathalla/whats-tok-`.
   - Build Command: `npm install`
   - Start Command: `npm run web`

---

## 👨‍💻 Author
Dibuat dengan ❤️ oleh **[Muhammad Athalla](https://github.com/muhmdathalla)**.
Repositori: [muhmdathalla/whats-tok-](https://github.com/muhmdathalla/whats-tok-)

## Universal — frontend workspace

The web interface uses the existing Express/Vercel endpoints. The animated contour field and local clock are presentation-only; extraction, media results, stickers and ML analysis use their original handlers. The layout adapts for desktop, tablet and mobile (including iOS safe-area insets) and respects the OS reduced-motion setting.

The frontend serves its utility CSS and Lucide icon subset locally, so neither Tailwind nor the icon library needs a CDN at runtime. Google Fonts are optional; system fonts are the fallback. Edit `public/workspace.css` for workspace styling and `public/workspace.js` for presentation interactions. To regenerate utility CSS after changing Tailwind classes, run from the project root:

```bash
npx --yes tailwindcss@3.4.17 -c tailwind.config.cjs -i styles/utilities.css -o public/utilities.css --minify
```

## Flow

Run `npm run build` to install the isolated browser dependencies from `flow/package-lock.json` and copy them to `public/vendor`. This happens on Vercel and before the first local web launch. Use HTTPS or localhost. Ctrl/Cmd + K opens the command bar.

- Commands are matched locally first. The optional Ask AI button sends only the typed command to Gemini via the server using `GEMINI_API_KEY`. Use an API quota for public deployments.
- Documents stay in browser memory. PDF → DOCX defaults to one rendered page image per section at original dimensions. Editable mode extracts text without OCR. DOCX → PDF creates a visual PDF. Different fonts, floating objects, tracked changes and complex page breaks can affect results. Review before submission. Compression rasterizes pages when needed.
- Pairing uses PeerJS Cloud signaling and WebRTC. Link holders can join the private session. Links expire after three minutes if unused. Transfer is one file at a time up to 100 MB with receiver consent. A restricted network may prevent direct connections.

## Audio Studio

Choose Studio or use the Flow command “remaster lagu”. Import a mono or stereo recording you have permission to edit. Playback and export run locally at 44.1 kHz. Compare at matched volume, then save each master before revising it. Remaster styles are DSP variations. Remake first separates the recording, keeps the vocal stem and replaces the backing with synthesized parts driven by peaks and drum attacks detected in the input. This is approximate and does not recreate missing material. Slider changes generate a preview of up to 12 seconds. Render the entire recording before exporting. The instrument layer follows the strongest pitches in the uploaded signal. It can mistrack dense mixes, so lower the layer or use Original+ for fidelity. Quiet tail reduction attenuates low-level decays and can also soften sustained notes. Already clipped or missing detail cannot be guaranteed recoverable.

Optional separation downloads [HTDemucs ONNX](https://huggingface.co/timcsy/demucs-web-onnx) on demand. Allow ample memory on a desktop browser. The project uses [demucs-web](https://www.npmjs.com/package/demucs-web), ONNX Runtime Web and [FFmpeg.wasm core 0.12.10](https://github.com/ffmpegwasm/ffmpeg.wasm) (GPL-2.0-or-later, unmodified single-threaded build) for local encoding. Use `npm test` to run local checks.
