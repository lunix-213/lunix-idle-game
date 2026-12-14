# LUNIX ISEKAI WORLD

Idle RPG anime bergaya tower defense dengan ability roguelite, koleksi 54 hero, gacha gratis, pembangunan benteng multi-tier, dan dukungan penuh **Desktop (landscape)** maupun **Mobile Portrait (medan tempur vertikal)**.  
Murni HTML5 Canvas / CSS3 / JavaScript (ES5) — **tanpa server, tanpa database, tanpa dependensi, tanpa internet**.

## Cara Bermain

| Cara | Langkah | Keterangan |
| --- | --- | --- |
| **GitHub Pages / Web** | Aktifkan GitHub Pages dari branch `main` (root `/`) | Langsung bisa dimainkan di browser desktop maupun HP |
| **Single-file Offline (Windows)** | Dobel-klik `START.bat` → pilih `1`, atau buka `dist/LUNIX-ISEKAI-WORLD.html` | Semua skrip & 93 aset gambar sudah tertanam dalam 1 file |
| **Folder Langsung** | Dobel-klik `index.html` | Memuat langsung dari `js/`, `css/`, dan `assets/` |
| **Server Lokal** | `START.bat` → `2` atau `npm start` | Buka `http://localhost:8080` |
| **Build Ulang Bundle** | Dobel-klik `BUILD.bat` atau `npm run build` | Memperbarui `dist/LUNIX-ISEKAI-WORLD.html` |

- `npm install` **tidak diperlukan** — proyek ini 100% zero-dependency. Node.js (≥ 14) hanya dibutuhkan untuk build bundle, server dev, atau menjalankan suite test otomatis.
- Progres permainan tersimpan otomatis di `localStorage` browser dan dapat diekspor / diimpor sebagai kode melalui **Profil Pemain → Data Save**.

## Fitur Utama

- **Medan Tempur Dual-Orientasi & Visual HD**:
  - 6 latar zona fantasi HD (`1600×900` WebP) + key art layar utama HD.
  - **Mode Desktop (Landscape)** kiri-ke-kanan & **Mode Mobile Portrait** vertikal (Kastil + Hero di atas, musuh naik dari bawah).
  - **Kastil Arsitektural Multi-Tier HD** yang berevolusi secara visual seiring upgrade Kastil & 13 fasilitas (Tembok ber-barrier, Meriam ber-recoil, Menara Sihir berkristal melayang, Menara Pengawas bersorot lampu, Pandai Besi, Lab, Pos Penyembuhan, Barak, dll.).
  - Efek proyektil berekor glow, animasi skill & tebasan berlapis, petir bercabang, meteor, dan angka crit dinamis.
- **54 Hero & 18 Arketipe**: Level Up, Star, Ascension, Skill, Weapon Refine, Talent Tree, Equipment + Set Bonus, Affinity, dan Bond.
- **Roguelite Ability & Evolusi**: Naik level dalam run untuk memilih ability acak dengan evolusi kombinasi.
- **15 Jenis Musuh + 7 Bos Multi-Fase**: Dilengkapi Kamus Musuh, Menara Tanpa Akhir, Tantangan Bos, dan Eksplorasi.
- **Gacha Gratis & Progres Lengkap**: Tiket gacha terbuka (1× / 10× / 100×) dengan sistem pity & riwayat, Misi Harian/Mingguan, Hadiah Login 7 Hari, 62 Achievement, Profil Pemain (avatar, bingkai, latar, gelar), Progres Offline (2–72 jam), serta dukungan bahasa Indonesia & English.

## Struktur Proyek

```text
index.html              Entry point modular (memuat css/, js/, assets/)
css/style.css           Design system & layout responsif desktop + mobile
js/core/                Util, i18n (ID/EN), Web Audio synth, loader aset
js/data/                Data balance, hero, musuh, ability, equipment, benteng, dll.
js/systems/             Save/load, kalkulasi stat, wave, simulasi tempur (LX.Sim)
js/render/renderer.js   Renderer Canvas 2D dual-orientasi, kastil multi-tier & VFX
js/ui/                  Router layar, HUD, widget, dan layar menu (js/ui/screens/)
js/main.js              Game loop, autosave, progres offline
assets/img/             93 aset WebP (hero/, enemy/, zone/, avatar/, bg/)
tools/build.js          Builder single-file offline (dist/LUNIX-ISEKAI-WORLD.html)
tools/serve.js          Server HTTP statis lokal
tools/dev/              Suite uji otomatis tanpa browser
dist/                   Hasil build single-file siap main
START.bat  BUILD.bat    Skrip cepat Windows
```

## Pengujian & Build

```bash
# Jalankan seluruh pemeriksaan string, deskripsi, aset (93/93), dan simulasi tempur
npm test

# Bangun ulang berkas tunggal dist/LUNIX-ISEKAI-WORLD.html
npm run build
```
