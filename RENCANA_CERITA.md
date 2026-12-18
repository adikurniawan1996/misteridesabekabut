# Forest Drive POV — Ringkasan Status & Skenario Cerita Lanjutan

Dokumen ini menyimpan seluruh konteks pengembangan game **`index.html`** agar mudah dilanjutkan dari komputer mana pun (cukup bawa `index.html` + file `RENCANA_CERITA.md` ini).

---

## 1. Arsitektur & Batasan Teknis
- **File Utama:** `index.html` (1 file HTML *standalone*, bahasa Indonesia, ±6.036 baris).
- **Engine 3D:** `Three.js r149` sudah di-*embed* inline di `<script>` pertama, semua tekstur & suara 100% prosedural (tanpa CDN eksternal dan tanpa folder aset terpisah).
- **Platform:** Desktop (`WASD` / Panah, seret mouse tengok, stir mouse) & Mobile Landscape (`Tombol Sentuh`, `Setir Geser`, `Gyro`, serta tombol sentuh `E` kontekstual).
- **Performa:** Pembagian dunia 32 sektor (`NUM_SECTORS = 32`), culling lebih ketat di HP (`secRadius = 1` vs `3` di desktop), shadow dimatikan di mobile (`isMobileDevice`).
- **Sirkuit:** Loop tertutup (`CIRCUIT_WAYPOINTS`, `ROAD_SAMPLES = 3200`) dengan 5 zona bioma (`ZONES`):
  - `0` — **Jalan Pohon Rindang** (`0.00–0.24`), lokasi **Warung Mbah Sari** (`t = 0.145`).
  - `1` — **Lembah Padang Rumput** (`0.24–0.46`).
  - `2` — **Danau & Jembatan Hutan** (`0.46–0.65`).
  - `3` — **Jurang Tebing Sempit** (`0.65–0.83`), jalan sempit berkelok dengan tebing & respawn jika jatuh ke jurang.
  - `4` — **Pegunungan Pinus** (`0.83–1.00`).

---

## 2. Fitur yang Sudah Terbangun di `index.html`

### A. Kendaraan, Dunia & Kontrol
- **Kamera POV 2 Mode (`C`):** Kokpit POV (kap mobil solid 3D, dashboard, layar mini-navigasi, spion, setir berputar, wiper) & Kap Mesin.
- **Fisika & Tabrakan:** Tabrakan 2-benda realistis (*knockback*, pantulan momentum, bunyi crash) dengan mobil AI (`trafficCars`), tabrakan 5-sudut mobil terhadap tebing batu Jurang (`cliffGeo`), pagar jembatan, pohon, dan pilar gapura (`solidObstacles`).
- **Peta Interaktif (`#minimap-canvas` & `#fullmap-canvas` / `Tab`):** Klik titik mana pun di peta untuk langsung *fast travel* ke rute tersebut.
- **5 Preset Waktu (`T`):** Pagi Cerah, Siang Terik, Senja Emas, Malam Hutan, **Kabut Horor** (`timeIdx = 4`), plus **Hujan & Wiper (`H`)** dan **Lampu Depan 3-level (`L`: Mati / Dekat / Jauh)**.

### B. Interaksi Warung, Jalan Kaki (`E`) & Gapura
- **Mode Jalan Kaki (`player.onFoot`):** Berhenti lalu tekan **`E`** (atau tombol sentuh `E`) untuk turun dari mobil, berjalan dengan `WASD` + tengok dengan seret mouse/layar (`stepWalkingPhysics`), lalu tekan **`E`** lagi dekat pintu mobil untuk masuk kembali.
- **Warung Mbah Sari (Tanpa Modal):** Interaksi lewat subtitle percakapan langsung (`#subtitle-box`) dengan tombol pilihan **`1–3` / `E`** atau klik/tap: minum kopi hitam (`+45%` Fokus), isi bensin penuh (`100%`), dan tanya cerita soal Raka & jalur berkabut. Model 3D **Mbah Sari** (`mbahGroup`) punya tekstur wajah (`createMbahFaceTexture`), kebaya lurik (`createLurikClothTexture`), konde/kerudung, animasi napas, dan menoleh ke pemain.
- **8 Gapura Checkpoint Unik (`CHECKPOINTS`, `GAPURA_CONFIGS`):** Bentuk bervariasi tiap checkpoint (`candi`, `pendopo`, `bentar`, `dermaga`, `archbridge`, `tebing`, `akar`, `pinus`) dengan tekstur batu bata berlumut (`generateMossyBrickTextures`), akar 3D (`TubeGeometry`), sulur, dan papan nama `"SELAMAT DATANG DI ..."` menghadap arah kendaraan.

### C. Horor Saat Ini (Masih Versi Awal / Linear)
- **Pocong (`GHOSTS`, 6 sosok):** Kain kafan lusuh bernoda tanah & lipatan (`generateShroudTextures`), 4 tali pengikat, helai kain sobek, wajah gelap, serta mata merah menyala (`redGlowTex`). Melompat kecil di tepi jalan, menoleh ke mobil, memicu *flicker* lampu + *horror sting* + monolog pengemudi di subtitle (`HORROR_MONOLOGUES`) lalu menghilang.
- **Item Saat Ini (`CLUES`):** Baru 3 petunjuk di tepi jalan (`Kaset Rekaman Raka`, `Lentera Tua Tepi Danau`, `Catatan Terakhir Raka`) yang langsung terambil saat mobil melintas dekat—belum memerlukan turun jalan kaki, belum ada posisi acak, dan belum ada kejar-kejaran/sembunyi.

---

## 3. Skenario Cerita & Gamifikasi Baru yang Akan Dieksekusi

### Premis: *"Lingkaran Kabut Jalur Selatan"*
Pemain mencari sahabatnya (**Raka**) yang hilang di jalur hutan berkabut. Jalur ini memutar kembali ke titik awal selama barang-barang Raka belum dikembalikan/ditemukan di tengah kabut.

### A. Perluasan Lokasi Eksplorasi (Jalan Kaki Masuk Area, Bukan di Pinggir Jalan)
Pemain harus memarkir mobil di bahu jalan, menyalakan/mematikan lampu mobil secara taktis, lalu turun (`E`) berjalan kaki masuk ke dalam area dengan senter:
1. **Warung Mbah Sari (Hub & *Safe Zone*):** Awal misi, Mbah Sari memberi **Senter** & menandai area pencarian di peta. Warung tetap menjadi titik aman memulihkan Fokus (kopi) & Bensin.
2. **Pondok Pembalak — Hutan Rindang Dalam:** Jalan setapak bertanah masuk ke balik rimbun pohon (`1–2` benda acak di antara beberapa titik: dalam gubuk lapuk, sumur tua, tunggul berlubang).
3. **Perkampungan Tua Terbengkalai *(Zona Baru)* — Area Lembah:** Deretan **3–5 rumah kayu kosong, pos ronda lapuk, dan sumur/bale tua** tersembunyi di lembah dari jalur utama (`2–3` benda dengan posisi **diacak tiap sesi** di antara ~6–8 titik rumah/pos).
   - **Mini-puzzle ringan:** Salah satu rumah paling dalam pintunya tergembok; pemain harus mencari kuncinya dulu di bangunan lain di kampung itu.
4. **Dermaga Tua Danau Kabut:** Jembatan kayu & pos penjaga di atas air berkabut (`1` benda acak).
5. **Mobil Raka yang Terbengkalai — Tanjakan Hutan Pinus:** Bangkai mobil Raka mogok di tepi hutan dengan **lampu hazard menyala redup** dan pintu terbuka (`1` benda terakhir pemicu klimaks).

### B. Sistem Barang Acak (**6–7 Benda**) & Event Pemicu Ketegangan
- **Spawn Acak (*Randomized Loot*):** Setiap kali mulai permainan baru / mode cerita di-reset, lokasi benda-benda di dalam tiap zona diacak di antara beberapa titik kandidat agar tidak mudah dihafal.
- **Variasi Reaksi Saat Mengambil Benda:**
  - *Benda awal/biasa:* memicu suara ranting patah, bayangan/tatapan sekilas di jendela rumah kampung, dan monolog pengemudi bersambung lewat subtitle.
  - *Benda berisiko / penting* (misal *Buku Harian* di rumah terdalam Perkampungan Tua atau *Kamera* di mobil Raka): memicu layar bergetar, senter berkedip, kabut menebal, dan **Pocong langsung *spawn* acak** di jalur keluar (mulut gang / balik pohon pada radius sekitar `18–35m`) lalu **aktif mengejar** sampai pemain keluar ke mobil!

### C. Mekanik Jalan Kaki, Kejar-kejaran & Sembunyi (Desktop & HP)
- **Lari (`Shift` / tombol sentuh Lari) & Bar Stamina:** Untuk kabur saat dikejar; jika stamina habis, kecepatan turun sementara dan terdengar napas terengah.
- **Senter (`L` / tombol Senter) & Jongkok/Sembunyi (`C` / tombol Sembunyi):**
  - Di dalam Perkampungan Tua & hutan terdapat **Titik Sembunyi** (dalam pondok/rumah, balik dinding pos ronda, kolong meja/dipan, atau semak belukar tinggi).
  - Pocong jauh lebih peka jika **senter menyala** atau pemain **berlari di ruang terbuka**.
  - Masuk titik sembunyi + **jongkok + matikan senter** → status HUD **`Tersembunyi`**. Pocong akan berpatroli sebentar di sekitar area lalu berpindah menjauh, memberi peluang kabur ke mobil.
- **Jebakan Suara (*Noise Trap*):** Papan lapuk berderit / genangan air / kaleng di kampung tua; kalau diinjak sambil berlari, menarik arah gerak pocong; kalau berjalan pelan sambil mengendap, aman.
- **Strategi Parkir & Lampu Jauh Mobil:** Mobil adalah **Safe Zone** saat dikejar di hutan. Jika mobil diparkir menghadap gerbang kampung/jalan setapak dengan lampu jauh menyala, cahayanya membantu jadi penunjuk arah balik—tetapi ikut berkedip ketika pocong mendekat.
- **Detektor Radio Mobil:** Saat menyetir malam/kabut, jika pocong muncul acak di pinggir/tikungan depan, radio mobil mengeluarkan desis statis makin keras sebelum sosoknya terlihat.
- **Konsekuensi Tertangkap:** Bukan *game over* keras—jika tertangkap saat di hutan, muncul *jumpscare* singkat, **Fokus (`Sanity`)** turun drastis, pemain tersadar di dekat mobil (dan item terakhir yang belum aman dibawa keluar bisa gagal diambil).

### D. Ending Ganda
- **Tamat Selamat:** Terkumpul minimal `5` benda (atau target utama) lalu memacu mobil keluar melewati Hutan Pinus hingga kembali ke Warung / Gerbang Awal saat fajar menyingsing.
- **True Ending:** Berhasil mengumpulkan semua (`6–7`) benda termasuk barang terdalam di Perkampungan Tua tanpa pernah tertangkap—membuka dialog penutup rahasia dari Mbah Sari tentang misteri Raka.

---

## 4. Rencana Tahap Eksekusi (Belum Dikerjakan — Siap Dilanjutkan)
Saat melanjutkan di komputer lain, tinggal buka folder proyek yang berisi `index.html` & `RENCANA_CERITA.md`, lalu kerjakan bertahap:
1. **Tahap 1 — Zona & Geometri Eksplorasi:** Tambah area **Perkampungan Tua** (3–5 rumah kayu sederhana yang bisa dimasuki + pos ronda + gembok/titik sembunyi), jalur setapak Hutan Rindang, ujung Dermaga Danau, dan prop **Mobil Raka** di Hutan Pinus (tetap ringan untuk WebGL HP).
2. **Tahap 2 — Sistem Item Acak & Monolog Cerita:** Ubah `CLUES` menjadi 6–7 benda acak per lokasi + kunci rumah terkunci + subtitle cerita bersambung.
3. **Tahap 3 — AI Pocong Patroli/Kejar, Sembunyi, Stamina & Senter:** Tambah bar Stamina, tombol `Shift` (Lari) & `C` (Sembunyi) beserta tombol sentuh HP saat `player.onFoot`, status `Tersembunyi`/`Terlihat!`, *noise trap*, dan *dynamic ambush spawn* + efek tertangkap.
4. **Tahap 4 — Atmosfer & Ending:** Tambah audio statis radio, fajar/transisi akhir saat misi tuntas, serta UI ringkasan akhir (*Normal Ending* vs *True Ending*).
