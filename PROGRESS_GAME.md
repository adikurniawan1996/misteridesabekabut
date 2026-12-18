# Progress Pengembangan — Forest Drive POV (*Lingkaran Kabut Jalur Selatan*)

Dokumen ini merangkum seluruh kondisi terkini dan fitur yang sudah selesai diimplementasikan serta diverifikasi di [index.html](file:///media/itki/Data/test/index.html) hingga sesi terakhir (`18 Desember 2026`).

---

## 1. Status File & Spesifikasi Teknis
- **File Utama:** [index.html](file:///media/itki/Data/test/index.html) (`9.590` baris, `1.067.394` byte — 100% *standalone*, semua library `Three.js r149`, shader, tekstur prosedural, dan Web Audio tertanam langsung di dalam 1 file).
- **Dokumen Desain Cerita Awal:** [RENCANA_CERITA.md](file:///media/itki/Data/test/RENCANA_CERITA.md)
- **Status Verifikasi Terakhir (via Node):**
  - `Script 1 syntax OK, len: 608085`
  - `Script 2 syntax OK, len: 406799`
  - `Total lines: 9590`, `Unique IDs: 126`, `Duplicate IDs: []`, `Missing IDs: []`
  - `PointLight` aktif di scene konstan (pooled) & 0 `while` loop rawan macet.

---

## 2. Peta, Dunia Luas & Jalan Bercabang
- **Sirkuit Utama Tertutup (`ROAD_SAMPLES = 3200`, `CIRCUIT_WAYPOINTS`):**
  1. `Jalan Pohon Rindang` (`0.00–0.24`, Warung Mbah Sari di `t = 0.145`)
  2. `Lembah Padang Rumput` (`0.24–0.46`)
  3. `Danau & Jembatan Hutan` (`0.46–0.65`)
  4. `Jurang Tebing Sempit` (`0.65–0.83`)
  5. `Pegunungan Pinus` (`0.83–1.00`)
- **3 Jalan Cabang Tengah Peta (`BRANCH_ROADS`, `BRANCH_SPECS`):**
  - **Jalur Pintas Selatan–Utara**, **Jalur Tengah Barat–Timur**, dan **Cabang Lembah Timur Laut**, bertemu di **Simpang Tengah Hutan** `(0, 15)` dan **Simpang Utara** `(55, -195)`.
  - Dilengkapi permukaan aspal bertekstur (`branchRoadMat`), plang petunjuk arah kayu di persimpangan (`addJunctionSign`), pepohonan/semak/bebatuan rimbun di bagian tengah (`NUM_BRANCH_SECTORS = 6`), perataan kontur via `roadGrid`, tampilan di Minimap/Peta Besar (`drawRouteMap`), serta GPS Kokpit (`drawCockpitNavScreen`).
- **8 Gapura Checkpoint Kuno Berlumut:** Setiap checkpoint memiliki variasi bentuk (`candi`, `pendopo`, `bentar`, `dermaga`, `archbridge`, `tebing`, `akar`, `pinus`) dengan sulur & akar 3D serta teks area tujuan.

---

## 3. Kampung, Variasi Rumah & NPC Interaktif
### A. 4 Perkampungan & 3 Landmark Hutan
1. **Perkampungan Tua Terbengkalai (`village`)** — Area horor luas dengan 7 bangunan + **Rumah Tetua** terkunci gembok, Pos Ronda, Sumur Batu, Gerobak Rusak, dan pagar kayu.
2. **Dusun Lembah Selatan (`villageSouth`)** — Kampung aman (`peaceful: true`) di cabang selatan–tengah dengan 5 rumah bervariasi + api unggun.
3. **Kampung Tengah Kabut (`villageMid`)** — Kampung aman di cabang barat–timur dengan 6 rumah beragam + sumur & api unggun.
4. **Dusun Simpang Utara (`villageNorth`)** — Kampung aman di cabang timur laut dengan 5 rumah beragam + sumur & api unggun.
5. **Landmark Lain:** **Warung Mbah Sari**, **Pondok Pembalak Hutan** (`pondok`), **Dermaga Tua Danau Kabut** (`pier`), dan **Mobil Raka Terbengkalai** (`rakaCar`) beroda lengkap dengan lampu *hazard* berkedip.
- **Variasi Arsitektur (`buildVillageHouse`):** Mendukung dinding anyaman bambu (`bamboo`), papan kayu gelap (`plank`), tembok kapur berlumut (`lime`); atap genteng pelana (`gable`/`tile`), joglo 2 tingkat (`joglo`), atap curam (`steep`), genteng lumut (`slate`), rumbia/ijuk (`thatch`); rumah panggung bertangga (`stiltH`); serta lampu teras (`porchLamp`). Seluruh rumah bisa dimasuki & dijadikan tempat bersembunyi.

### B. 8 Karakter Interaktif (`NPCS` + Mbah Sari — Tekan `E` untuk Ngobrol)
- **Mbah Sari** (*Warung Mbah Sari*): Pesan kopi panas (`+45%` Fokus), isi bensin tangki/botol, tanya cerita Raka & kabut.
- **Kang Bima** (*Dusun Lembah Selatan*), **Pak Darma** (*Kampung Tengah Kabut*), **Nenek Warti** (*Dusun Simpang Utara*): Masing-masing bercerita soal sejarah kabut/dusun, memberi **petunjuk dinamis lokasi barang acak (`getDynamicClueHintText`)**, dan fitur hangatkan diri di api unggun (`+22%` Fokus).
- **2 Orang Sendirian di Tengah Hutan (`LONE_CAMPS`):** **Mang Ujang** (*Api Unggun Simpang Tengah Hutan*) dan **Pak Hendra** (*Pos Tepi Danau Utara*).
- **2 Penjaga Pom Bensin (`GAS_STATIONS`):** **Bang Anton** (*Pom Mini Simpang Tengah*, `pomTengah`) & **Pak Wawan** (*SPBU Pegunungan Pinus*, `pomPinus`).

---

## 4. Sistem Bensin, Pom Bensin 3D & Jalan Kaki Bawa Botol
- **2 Titik Pom Bensin Lengkap (`buildGasStation`):** Pelataran beton bergaris kuning, kanopi merah-putih berpapan neon, 2 mesin dispenser BBM berlayar digital & selang karet (`TubeGeometry`), pos kasir berkaca, drum oli, dan penanda `⛽` di peta.
- **Kondisi Bensin Tipis & Mogok Total:**
  - Saat `fuel <= 22%`: Peringatan & monolog pengemudi bahwa bensin hampir habis.
  - Saat `fuel <= 0%`: Mesin mati total & mobil melambat berhenti; pengemudi memberi monolog harus turun membawa botol.
- **Botol Bensin 3D First-Person (`heldBottleGroup`):**
  - Saat turun dari mobil mogok, botol plastik kosong (`🧴Botol`) muncul di sudut kanan kamera. Batas jarak jalan kaki (`maxWalkDist`) otomatis dibuka (`walkingForFuel`) agar bisa berjalan jauh mencari Pom Bensin atau Warung.
  - Mengisi botol ke penjaga Pom Bensin atau Mbah Sari mengubah isi botol menyala hijau bensin (`⛽Botol`), lalu kembali ke mobil dan tekan **`E`** untuk menuang (`45%` bensin) dan menyalakan mesin lagi.

---

## 5. Barang Bukti Acak, Mekanik Horor, Pocong & *Jumpscare*
- **6 Barang Bukti 3D Realis & Diacak Lintas Zona (`createRealisticClueModel`, `createRealisticKeyModel`, `randomizeHorrorLoot`):**
  - Setiap kampanye baru, lokasi 5 bukti (**Kaset Rekaman**, **Liontin Kuningan**, **Foto Polaroid Sepia**, **Lentera Minyak Kaca**, **Kamera DSLR Retak**) diacak lintas 7 wilayah (termasuk ke dalam rumah-rumah kampung tengah), sementara **Buku Harian Raka** tetap berada di dalam **Rumah Tetua** terkunci dan **Kunci Rumah Tetua** juga diacak di area kampung/sumur/pos.
  - Seluruh objek dibuat berdetail 3D jelas dengan ring cahaya di bawah dan pilar sinar lembut, berputar pelan agar mudah dikenali.
- **4 Variasi Wajah Pocong Seram (`generatePocongFaceTexture`, `setPocongVariant`):**
  - 4 tekstur wajah prosedural berbeda (gosong berdarah, pucat bermulut sobek lebar, tengkorak tanah menyeringai, wajah cakaran bermulut menganga) + variasi warna mata merah/jingga dan bentuk mulut pada pocong pinggir jalan maupun pengejar.
- **Kejaran Halus, *Jumpscare* & Kabur Jauh (`updateHunterPocong`):**
  - Pocong punya jeda peringatan (`alertTimer`) sebelum mengejar, mengikuti kolisi dinding rumah (`resolveWalkBoxes`), dan saat tertangkap memicu **jumpscare tepat `0.72 m` di depan wajah kamera (`caughtTimer = 1.35s`)** sebelum pemain tersadar di sisi mobil.
  - Saat berjalan kaki mencari bensin di jalan hutan (`roadStalk`), pocong bisa muncul mengejar—jika pemain berlari menjauh melewati **`42 m` (`distToP > 42.0`)**, pocong menghilang ke balik kabut.

---

## 6. Narasi Pembuka, Ending 3D & UI/Kontrol
- **Narasi Pembuka + Monolog (`startHorrorPrologue` & `#story-curtain`):** Saat memulai Mode Horor, muncul tirai pembuka *"01:40 WIB • Hutan Alas Kabut, Jalur Selatan"* diikuti 3 monolog & narasi bersambung di subtitle.
- **Adegan *Ending* 3D (`endingCutscene` & `rakaEndNpc`):** Saat kembali ke Warung / Gerbang Awal dengan `>= 5/6` bukti, langit berubah ke fajar keemasan, kamera mengorbit sinematik di depan Warung Mbah Sari dengan 2 skenario (*True Ending* 6/6 bukti & 0x tertangkap memunculkan model 3D **Raka** di beranda; *Normal Ending* memunculkan dialog penyerahan bukti ke tim pencari), dilengkapi tombol `Lewati Adegan [E]`.
- **HUD Misi & Subtitle Besar PC:** Checklist misi real-time di `#story-hud` (`#mission-list`, bisa dilipat dengan tombol `Misi ▾`) mengikuti zona acak tiap sesi; subtitle mode desktop diperbesar (`20px`, lebar maks `860px`).
- **Keamanan Peta (*Anti-Cheat*):** Fitur klik peta/zona untuk teleport dinonaktifkan secara default (`devTeleportEnabled = false`). Tekan **`F9`** atau **`Ctrl + Shift + D`** untuk menyalakan/mematikan mode developer *testing*.

---

## 7. Optimasi Performa & Perbaikan Kolisi
- **Pooling 3 `PointLight` Tetap (`pooledWarmLights` & `warmLightSources`):** Menghilangkan lag/macet kompilasi ulang shader WebGL akibat 21 lampu lokal keluar-masuk jarak culling; plus `renderer.compile(scene, camera)` satu kali saat startup & `wrapAngle()` $O(1)$.
- **Spatial Collision Grid (`obsGrid`, `addSolidObstacle`, `resolveCircleObstacles`):** Seluruh pohon di tepi jalan maupun dalam hutan, batu-batu tebing Zona 3 (`cCol <= 2`), serta batu & sub-batu hutan didaftarkan ke grid spasial $16\text{m} \times 16\text{m}$ dengan pengecekan 2-*pass* untuk mobil (3 titik bumper–chassis) dan pejalan kaki sehingga tidak lagi menembus batu tebing maupun pepohonan.
