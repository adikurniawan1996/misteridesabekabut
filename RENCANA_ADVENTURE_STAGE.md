# Rencana Desain & Pengembangan — Mode Adventure Horor Berurutan (*Chaptered Progression*)

Dokumen ini menjadi cetak biru lengkap (*master plan*) untuk mengubah alur permainan **Misteri Desa Berkabut** dari eksplorasi item acak menjadi **petualangan horor episodik berurutan per sektor (*Stage-by-Stage Adventure*)**, lengkap dengan penghalang progresif, *puzzle* interaktif ala *Resident Evil*, pertarungan melawan musuh manusia, mekanik *stealth*/kamera ala *DreadOut*, dan survival kendaraan.

---

## 1. Visi Perubahan Gameplay (Mengapa Diubah?)

### Masalah Gameplay Sebelumnya
- Barang-barang (*clue*) tersebar acak di berbagai zona sekaligus tanpa urutan wajib yang jelas, sehingga pemain mudah bingung (*"harus ke mana dulu sekarang?"*).
- Interaksi didominasi jalan kaki mengambil benda lalu kembali ke mobil, sehingga terasa berulang jika wilayahnya makin luas.
- Ancaman hanya berupa satu jenis entitas (*pocong*), belum ada konfrontasi aktif seperti pertarungan jarak dekat melawan musuh manusia atau teka-teki logika interaktif.

### Tujuan Desain Baru
1. **Arah Jelas Setiap Saat:** Pemain selalu memiliki **1 Tujuan Aktif Utama** di HUD (*misalnya: "Buka palang portal Perumahan Teh dengan mencari kunci di Kantor Mandor"*).
2. **Progres Terkunci Alami (*Gatekeeping*):** Sektor berikutnya diblokir secara fisik di jalanan (pohon tumbang, palang portal tergembok, longsoran tebing, gerbang listrik padam). Menyelesaikan misi di sektor aktif akan membuka jalan menuju sektor selanjutnya.
3. **Ritme & Variasi Mekanik Tiap Stage:** Setiap sektor menonjolkan pengalaman berbeda — investigasi sunyi → *puzzle* logika → *stealth* & kejaran gaib → pertarungan *melee* melawan musuh manusia → *boss/climax* multi-lapis.
4. **Tetap Modular & Ringan (Vite Code Splitting):** Seluruh aset, *puzzle UI*, *AI musuh*, dan objek misi lokal dimuat dinamis per file sektor (`src/sectors/sector-*.ts`) via [registry.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/sectors/registry.ts), lalu dibersihkan dari GPU saat berpindah sektor melalui `unloadActiveOuterSector()` ([world-geometry.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/core/world-geometry.ts)).

---

## 2. Fondasi Teknis yang Sudah Ada (Siap Dipakai)

Komponen berikut sudah dibangun dan diverifikasi di proyek saat ini:
- **Sistem Sektor Dinamis:** `SECTOR_LOADERS` ([registry.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/sectors/registry.ts)), `prefetchOuterSector()`, `loadOuterSector()`, `unloadActiveOuterSector()`, dan `disposeGroupHierarchy()` ([world-geometry.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/core/world-geometry.ts)) dengan *prefetch* otomatis saat *cutscene* gapura.
- **6 File Sektor Terpisah:**
  - `src/sectors/sector-pasar-teh.ts` (Pasar Malam & Kebun Teh Berteras)
  - `src/sectors/sector-kuburan.ts` (Rawa, Dusun Kosong, Kios Pak Mamat & Kuburan Keramat)
  - `src/sectors/sector-gardu.ts` (Terowongan & Gardu Induk Timur)
  - `src/sectors/sector-pabrik.ts` (Kawasan Industri Pabrik Kayu 3-Gable yang bisa dimasuki)
  - `src/sectors/sector-menara.ts` (Kota Lereng & Menara Pandang Selatan)
  - `src/sectors/sector-sekolah.ts` (Kompleks Sekolah Kolonial 1938 2-Lantai + Rumah Dinas Guru + Vila Kolonial Perumahan Kepsek 5 ruangan)
- **Lingkungan Utama Sirkuit:** Warung Mbah Sari (*hub* & *safe zone*), Kampung Tengah (Pak Darma), Dermaga Danau & perahu, Jembatan Danau, Pom Bensin, Mushola (zona aman pengusir hantu), dan lalu lintas mobil AI.
- **Sistem Jalan Kaki & Mobil:** Fisika berkendara & berair, *cockpit POV*, turun/naik mobil (`E`), senter POV (`L`), jongkok (`C`), lari/stamina (`Shift`), pintu berengsel `[E]`, dan properti dinamis (kursi, peti, drum, kaleng) yang bisa bergeser/terguling saat tertabrak.

---

## 3. Pilar Mekanik Gameplay Baru

### A. Sistem Progresi Linear & Penghalang Antar-Sektor (*Gatekeeping*)
Menambahkan state progres utama di [runtime.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/core/runtime.ts) (`RT.story`):
- `currentStage`: `0` (Prolog) hingga `6` (Klimaks Sekolah & Pelarian).
- `unlockedStages`: menandai batas sektor yang sudah dibuka sehingga pemain tetap bisa mundur untuk isi bensin/kopi atau eksplorasi ulang jika perlu.
- **Bentuk Penghalang Fisik per Batas Jalan:**
  - **Palang Portal Besi/Kayu Tergembok:** Menutup mulut jalan perumahan/cabang; pemain harus mencari kunci gembok atau kode 4 angka, lalu menekan `E` di tiang gembok/pos jaga untuk membuka palang berputar naik.
  - **Pohon Tumbang & Longsoran Tebing:** Membutuhkan alat nyata dari stage terkait (*Gergaji Mesin* / *Sekop & Linggis*).
  - **Gerbang Listrik Gardu / Rel Pabrik:** Tertutup rapat sampai *puzzle* panel listrik/katrol diselesaikan.
- **Penanda Arah Jelas di HUD & Peta:**
  - Peta Besar (`Tab`) dan Minimap menyorot **1 Pin Tujuan Aktif (kuning/emas berkedip)** serta keterangan sektor tujuan, sementara sektor yang belum terbuka ditandai ikon gembok 🔒 agar pemain tidak bingung rute.

### B. Sistem Puzzle Interaktif (Overlay Modal Modular)
Dibuat sebagai modul ringan *reusable* (`src/core/puzzle-ui.ts` atau dimuat *lazy* per kebutuhan sektor) yang muncul saat menekan **`E`** pada panel/peti/prasasti, mendukung klik mouse maupun sentuhan jari (HP):

1. **Sliding Stone / Relief Tile Puzzle (*Resident Evil Style*):**
   - Papan `3×3` (atau `4×4` di stage akhir) berisi potongan relief batu/kayu bergambar lambang desa/gerbang yang acak namun dijamin *solvable* (permutasi genap).
   - Pemain menggeser keping ke petak kosong hingga pola tersusun rapi → membuka peti kunci gembok / ruang bawah / segel makam.
2. **Panel Sekring & Jalur Listrik (*Gardu Induk*):**
   - Papan rangkaian berisi 3–4 soket sekring berwarna & sakelar pengalih (*rotary switch*) untuk menyalurkan tegangan tanpa melebihi batas beban (*overload*).
   - Jika berhasil: lampu terowongan menyala, sirine berhenti, dan portal elektrik terbuka.
3. **Gembok Kombinasi Angka / Simbol (*Padlock Dial*):**
   - Kunci gembok 3–4 digit putar pada pintu besi/brankas/loker.
   - Kodenya tersebar di petunjuk lingkungan sektor itu (misalnya angka jam rusak di rumah kepsek, coretan papan tulis sekolah, atau catatan bon warung).
4. **Puzzle Tekanan / Tuas Berurutan (*3D World Puzzle*):**
   - Memutar 3 katup/tuas mesin di dalam hanggar pabrik atau ruang arsip dalam urutan tertentu sesuai diagram dinding.

### C. Sistem Pertarungan, Pertahanan & Kesehatan Pemain
Untuk membuat aksi terasa menegangkan tanpa mengubah game menjadi *shooter* murni, diterapkan **Survival Melee & Tactical Defense**:

1. **Status Kesehatan (*Health / HP*):**
   - Selain bar **Bensin** dan **Fokus (*Sanity*)**, ditambahkan bar **HP (Darah)** saat berhadapan dengan musuh fisik.
   - Jika terkena tebasan musuh manusia, layar berkedip merah, HP berkurang, dan gerakan sedikit melambat jika kritis.
   - **Pemulihan:** Menggunakan **Perban / Kotak P3K** (loot di rumah/ruko/UKS), atau beristirahat minum kopi hangat di **Warung Mbah Sari / Api Unggun Kampung Aman**.
2. **Peralatan Tangan / Slot Cepat (`1`, `2`, `3` atau tombol sentuh):**
   - **Slot 1 — Senter Saku (`L`):** Selalu ada; punya fitur baru **Sorot Silau (*Flash Focus / Klik Kanan*):** menghabiskan baterai/stamina sesaat untuk menyilaukan musuh manusia (±2 detik *stun*), memberi waktu kabur atau menyerang balik.
   - **Slot 2 — Senjata *Melee* (Linggis / Pipa Besi / Sekop):** Diperoleh mulai Stage 3 (atau setelah mengambil linggis di area tambang/pos). Klik kiri / tombol **Serang** mengayunkan senjata (memakai stamina); tepat waktu menekan **Hindar (*Dodge* / `Spasi` saat jalan kaki)** menghindar ke samping saat musuh mengayun.
   - **Slot 3 — Kamera Raka (*DreadOut / Fatal Frame Mechanic*):** Diperoleh pada fase lanjutan; menghasilkan *blitz* cahaya jarak menengah untuk memukul mundur **Entitas Gaib** (yang kebal terhadap pukulan linggis) dan membuka petunjuk tersembunyi/foto bukti!
3. **Benda Pengalih Perhatian (*Distraction*):**
   - Botol kosong / batu / kaleng yang bisa dilempar (`G`) untuk membuat bunyi keras di arah berlawanan agar penjaga/musuh menoleh ke suara lemparan.

### D. Dua Kategori Ancaman / Musuh dengan AI Berbeda

1. **Musuh Manusia (Penjaga Sekte / Preman Hutan / Mandor Terinfeksi):**
   - *Visual 3D:* Karakter bertubuh gelap/bermantel lusuh/topeng karung dengan lentera merah redup atau senjata (parang/linggis/pentungan).
   - *Perilaku AI (`FSM`):*
     - **`Patrol`:** Berjalan menyusuri koridor/perumahan/hanggar antar *waypoint*.
     - **`Suspicious / Investigate`:** Mendengar langkah kaki lari atau melihat sorotan senter dari jauh → mendekati titik terakhir terlihat sambil senternya menyorot.
     - **`Chase & Attack`:** Mengejar pemain, mengayunkan serangan jarak dekat dengan *telegraph* ancang-ancang (±0.5 detik) supaya pemain sempat melakukan *dodge* atau mundur.
     - **`Stunned / Knockback`:** Terkena sorot silau senter atau hantaman linggis (punya HP musuh; jika kalah, musuh pingsan/tumbang dan menjatuhkan kunci akses!).
2. **Entitas Gaib (Pocong / Penunggu Kolonial Sekolah & Kuburan):**
   - **Kebal serangan fisik** (jika dipukul linggis tidak mempan—justru mengurangi Fokus).
   - Hanya bisa dilawan/ditahan menggunakan **Kamera Raka (*blitz*)**, dihindari dengan **`Stealth` (`C` + matikan senter)** di *Hiding Spot*, atau diusir saat pemain masuk ke **Mushola / Mobil (Zona Aman)**.

### E. Kendaraan Sebagai *Mobile Safe Zone* (*Pacific Drive Style*)
- Mobil tetap menjadi tempat berlindung saat di luar ruangan, namun **musuh manusia tetap bisa memukul bodi mobil / mengepung di sekitar mobil** (menurunkan *kondisi/ketahanan pintu* sementara jika diam saja, memaksa pemain melaju atau memancing mereka menjauh).
- Pemanfaatan **Lampu Jauh**, **Klakson (`F`)** untuk memancing penjaga keluar dari pos jaga sempit, dan **Radio Statis** sebagai detektor bahaya.

---

## 4. Rancangan Alur 7 Stage / Chapter Berurutan

Setiap stage memiliki **Lokasi Utama**, **Penghalang Pembuka**, **Misi Inti**, **Tantangan Utama**, dan **Hadiah Pembuka Stage Berikutnya**:

| Stage | Lokasi & Sektor | Penghalang / Syarat Lanjut | Mekanik & Tantangan Utama |
| :--- | :--- | :--- | :--- |
| **Prolog** | Sirkuit Awal & Warung Mbah Sari | **Arah Jalur Mbah Sari / Hutan Awal** | Tutorial menyetir malam berkabut, isi bensin, ketemu **Mbah Sari** yang memberi Senter & cerita Raka, lalu diarahkan menuju Sektor 1 (Pasar Malam). |
| **Stage 1** | **Pasar Malam & Kampung Teh (`sector-pasar-teh`, `BRANCH_ROADS[3]`)** | **Kunci Brankas Mandor (Pembuka Sektor 2)** | Jelajahi Pos Retribusi & Alun-Alun Pasar Malam (52×52m, 3 ruko), temui Kang Asep & baca **Nota Teh** (2 angka akhir), masuk **Kampung Pemetik Teh** mengambil **Linggis**, cek **Kalender Merah Rumah Mandor** (2 angka awal), pecahkan **Puzzle Brankas 4-Digit** untuk mendapat **Kunci Portal Perkebunan** + lolos dari penyergapan *stealth* perdana! |
| **Stage 2** | **Perkebunan Teh & Gudang Pengeringan (`sector-kebun-teh`, `BRANCH_ROADS[9]`)** | **Palang Portal Besi Perkebunan + Pintu Kantor Terpaku** | Buka **Palang Portal Besi** memakai Kunci Mandor, periksa Pos Timbangan Teh, susuri hamparan **Kebun Teh Berteras**, masuki **Gudang Pengeringan Teh 20×16m** yang gelap, congkel pintu **Kantor Kepala Gudang** dengan **Linggis**, ambil **Surat Jalan & Kunci Sektor 3**, lalu kabur dari kejaran melewati gapura keluar menuju Kuburan! |
| **Stage 3** | **Rawa, Dusun Kosong & Kuburan (`sector-kuburan`)** | **Gerbang Batu Makam / Jembatan Rawa Tertutup** | Temui penjual bensin eceran **Pak Mamat** yang memberi info arah. Jelajahi bangunan-bangunan kosong sekitar makam mencari **3 Keping Batu Prasasti**, selesaikan **Puzzle Geser Batu (3×3)** ala *Resident Evil* di Cungkup Keramat untuk membuka segel & mendapat **Kunci Gerbang Timur**, sambil menghindari kejaran entitas gaib (gunakan Mushola / bersembunyi). |
| **Stage 4** | **Terowongan & Gardu Induk Timur (`sector-gardu`)** | **Gerbang Besi Listrik Terowongan Mati** | Listrik sektor padam. Pemain menghadapi **Musuh Manusia Pertama (Penjaga Sekte Terowongan)** yang berpatroli. Gunakan *stealth*, lempar pengalih, *flash stun* senter, atau pertarungan *melee* dengan linggis untuk merebut **2 Sekring Utama**, lalu selesaikan **Puzzle Panel Sekring Listrik** agar terowongan terang & gerbang menuju kawasan industri terbuka. |
| **Stage 5** | **Kawasan Pabrik Kayu Tua (`sector-pabrik`)** | **Blokade Kayu Besar & Gerbang Berat Sektor Barat** | Jelajahi hanggar *sawmill* 3-gable yang gelap dan luas. Gabungan *stealth* menghindari 2 penjaga bersenjata + duel *boss* mini **Mandor Pabrik** di ruang boiler untuk mendapatkan **Kunci Gudang Mesin** & menyalakan **Tuas Katrol (`3D Puzzle`)** guna membersihkan blokade jalan + menemukan **Kamera Raka** yang tertinggal di kantor pabrik! |
| **Stage 6** | **Kota Lereng & Menara Pandang (`sector-menara`)** | **Kabut Gelap Tebal & Gerbang Kampus Sekolah Tersegel** | Menelusuri kota kolonial berkabut yang mulai ramai gangguan gabungan (penjaga bersenjata & entitas penunggu). Kumpulkan **3 Komponen Suar / Kode Kunci Sekolah** dari ruko-ruko kolonial, kalahkan/kelabui pengejar di tangga menara, dan nyalakan **Lampu Suar Menara Pandang** untuk menyingkap jalur aman menuju Kompleks Sekolah Tua. |
| **Stage 7 (Klimaks)** | **Perumahan Kepsek & Sekolah Kolonial 1938 (`sector-sekolah`)** | **Gerbang Pelarian Desa / Konfrontasi Akhir** | **Bagian A — Perumahan Kepsek (5 Ruangan Gelap):** Masuki rumah dinas/kepsek bergaya kolonial, geledah Ruang Tamu, 2 Kamar Tidur, Ruang Kerja, & Dapur untuk memecahkan **Puzzle Brankas Kepsek** dan mengambil **Kunci Induk Sekolah**.<br>**Bagian B — Sekolah Tua 2 Lantai (*DreadOut Climax*):** Buka seluruh ruangan lantai 1 & 2 (Ruang Piket, UKS, TU, Perpustakaan, Lab), hadapi kejaran entitas utama dengan **Kamera Raka (*blitz*)** dan lawan pemimpin sekte, temukan kebenaran hilangnya Raka, lalu pacu mobil menembus gerbang pelarian akhir sebelum fajar! |

---

## 5. Detail Rancangan Stage 1 & Stage 2 (Sudah Dieksekusi & Terverifikasi)

Agar ukuran tiap sektor ringkas dan tidak terlalu panjang di peta, kawasan Pasar & Kebun Teh dipecah menjadi **2 sektor terpisah dengan jalur lingkar masing-masing**:

### Stage 1 — *Pasar Malam & Kampung Pemetik Teh* ([sector-pasar-teh.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/sectors/sector-pasar-teh.ts), `BRANCH_ROADS[3]`)
1. **Pos Portal Depan & Pos Retribusi Pasar (`u = 0.15–0.18`):** Jalan masuk pasar dengan spanduk sambutan dan Pos Retribusi yang bisa dimasuki (`[E]` catatan pengumuman, meja, kursi & peti dinamis).
2. **Alun-Alun Pasar Malam Terbengkalai (`u = 0.42`, `52×52m`):** Plaza terbuka bebas pohon hutan berisi panggung oktagonal, gerobak pasar, lapak bertenda solid, serta **3 ruko permanen yang bisa dimasuki**:
   - **Warung Kopi & Los Pasar** (**Kang Asep** mengarahkan ke Kampung Pemetik Teh & nota).
   - **Kios Klontong Pak Wira** (berisi **`🩹 Perban P3K [E]`**).
   - **Los Karcis & Gudang Pasar** (berisi **`🧾 Nota Pengiriman Teh [E]`** yang mengungkap 2 digit akhir kode brankas).
3. **Kampung Pemetik Teh & Rumah Mandor (`u = 0.70`):** Dihubungkan jalan tanah menuju 3 rumah pekerja yang bisa dimasuki, **Gudang Perkakas** (mengambil **🧰 Linggis Besi `[E]`**), dan **Rumah Mandor** (3 ruangan gelap, pintu engsel `[E]`, **Kalender Merah `[E]`** pembuka 2 digit awal kode, dan **Brankas Kombinasi 4-Digit `[E]`** yang membuka kunci portal & memicu penyergapan *stealth*, sekaligus membuka Stage 2!).

### Stage 2 — *Perkebunan Teh Berteras & Gudang Pengeringan* ([sector-kebun-teh.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/sectors/sector-kebun-teh.ts), `BRANCH_ROADS[9]`)
*(Pada peta awal tampil abu-abu terkunci `🔒` hingga Stage 1 diselesaikan.)*
1. **Palang Portal Besi Perkebunan & Pos Timbangan (`u = 0.22`):** Tembok sayap batu `±14m` + palang besi tergembok yang memblokir mobil & pejalan kaki; terangkat naik halus setelah dibuka pakai **Kunci Portal Mandor (`[E]`)**. Di sampingnya berdiri **Pos Timbangan Teh** yang bisa dimasuki.
2. **Hamparan Kebun Teh Berteras (`u = 0.28–0.88`):** Lereng perkebunan teh bertingkat menggantikan hutan kosong.
3. **Kompleks Gudang Pengeringan Teh (`20m × 16m`, `u = 0.58`):** Gedung luas gelap (*indoor darkness `0.90`*) yang bisa dimasuki, dilengkapi 2 jalur rak pengering bambu bertingkat, tungku pemanas menyala redup, 9 properti dinamis (kursi, peti, barel bergulir), dan **Kantor Kepala Gudang** yang dicongkel dengan **Linggis (`[E]`)** untuk mengambil **Surat Jalan & Kunci Sektor 3 (Kuburan Keramat)** serta lolos dari kejaran klimaks.

---

## 6. Rencana UI & Kontrol (Desktop & Mobile)

1. **Panel Misi Terfokus (Kiri Atas):**
   - Menampilkan **1 Bab Aktif** (*Contoh: `STAGE 1 — PASAR & KEBUN TEH`*) beserta **1–3 sub-langkah berurutan** dengan tanda centang otomatis, plus indikator jarak/kompas ringan ke area target.
   - Daftar misi jangka panjang bisa dilipat agar layar bersih (terutama di layar HP).
2. **HUD Jalan Kaki Baru:**
   - **Bar HP (Merah)** + **Bar Fokus (Ungu/Biru)** + **Bar Stamina (Hijau)** kompak di kiri atas.
   - **Quick-Slot Inventory (`1` Senter | `2` Linggis/Senjata | `3` Kamera Raka | `H/Q` Pakai Perban)** di bagian bawah layar saat turun dari mobil.
   - **Kontrol Sentuh HP Kontekstual:** Saat memegang senjata/kamera di mode jalan kaki, muncul tombol sentuh **`SERANG / BLITZ`** & **`HINDAR`** berdampingan dengan tombol `E` (Interaksi), `L` (Senter), `C` (Jongkok), dan `Shift` (Lari).
3. **Modal Puzzle Interaktif:**
   - Tampil terpusat dengan tombol **Tutup / Mundur (`Esc`)**, dukungan *drag/tap* sel puzzle untuk layar HP maupun klik mouse desktop, dan animasi suara mekanik (*klik batu, dengung listrik, putaran gembok*) melalui `SoundEngine`.

---

## 7. Roadmap Eksekusi Bertahap (Langkah Kerja Selanjutnya)

Agar pengembangan terkontrol, minim *bug*, dan setiap stage langsung bisa dimainkan & diuji sebelum lanjut ke stage berikutnya:

1. **Fase 1 — Sistem Fondasi Adventure & Barrier Antar-Sektor:**
   - Tambah `currentStage`, `unlockedStages`, `hp`, `inventory` (senjata, kamera, kunci, perban) ke `RT.story` & `RT.player` ([runtime.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/core/runtime.ts)).
   - Pasang palang portal fisik di setiap akses cabang sektor yang otomatis terbuka sesuai `unlockedStages`, plus pembaruan HUD Misi Terfokus & *Quick-Slot* di [cockpit-map-ui.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/core/cockpit-map-ui.ts) & [index.html](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/index.html).
2. **Fase 2 — Sistem Puzzle Modular & Sistem Combat/Enemy AI Dasar:**
   - Bangun modul *overlay* puzzle (`Sliding Puzzle`, `Code Padlock`, `Fuse Panel`) yang ringan dan bisa dipanggil oleh sektor mana pun via `sectorApi`.
   - Bangun kerangka **Musuh Manusia (Patrol + Chase + Stun + Melee Hit)** dan mekanik **Ayun Melee / Dodge / Flash Stun / HP** di [physics-loop.ts](file:///media/adhisa/fadhila/PROGRAM/misteridesabekabut/src/core/physics-loop.ts) & helper sektor.
3. **Fase 3 — Detailing & Eksekusi Stage demi Stage:**
   - **Langkah 3A:** Rancang & eksekusi **Prolog & Stage 1 (`sector-pasar-teh`)** secara penuh + uji alur bermain.
   - **Langkah 3B:** Rancang & eksekusi **Stage 2 (`sector-kuburan`)** — *Sliding Stone Puzzle* + rumah kosong + pengejar rawa.
   - **Langkah 3C:** Rancang & eksekusi **Stage 3 (`sector-gardu`)** — *Fuse Panel Puzzle* + pertarungan musuh manusia pertama.
   - **Langkah 3D:** Rancang & eksekusi **Stage 4 (`sector-pabrik`)** — Hanggar *stealth*, *boss* mini Mandor, dan penemuan *Kamera Raka*.
   - **Langkah 3E:** Rancang & eksekusi **Stage 5 (`sector-menara`)** — Kota kolonial & Suar Menara Pandang.
   - **Langkah 3F:** Rancang & eksekusi **Stage 6 (`sector-sekolah`)** — Klimaks **Perumahan Kepsek** + **Gedung Sekolah 2 Lantai** + *Ending Cutscene*.
4. **Fase 4 — Balancing, Audio, & Uji Desktop/HP Menyeluruh:**
   - Penyempurnaan keseimbangan stamina, damage, *hit feedback*, audio pertarungan/puzzle, serta *checkpoint auto-save* progres stage di `localStorage` supaya pemain tidak perlu mengulang dari Prolog jika menutup browser.
