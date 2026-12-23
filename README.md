# Sela Kopi

**Sela Kopi** adalah proyek portofolio interaktif yang menyimulasikan satu kedai kopi, dari memilih biji hingga melihat omzet. Pelanggan meracik minuman dalam 3D, barista menerima takaran per gelas, dan admin melihat penjualan dari pesanan yang sama. Semua pembayaran bersifat simulasi.

[Coba di komputer](#cara-menjalankan) · [Lihat alur kedai](#dari-pelanggan-ke-barista) · [Pelajari teknologi](#di-balik-animasi)

| Caffè Latte | Americano |
| --- | --- |
| ![Susu bercampur dengan espresso lalu membentuk motif hati di atas latte](docs/media/latte.webp) | ![Dua aliran espresso masuk ke gelas Americano lalu disusul air](docs/media/americano.webp) |
| Kamera mendekat saat susu membentuk motif hati di permukaan kopi. | Dua shot espresso dituang lebih dulu, lalu air mengisi gelas. |

Kedua cuplikan direkam langsung dari aplikasi. Untuk mendengar suara tuangan dan es yang jatuh, aktifkan ikon pengeras suara sebelum memilih kopi di website.

## Dari pelanggan ke barista

### Pilih satu dari delapan kopi

Setiap resep memiliki model gelas dan urutan pembuatan sendiri. Bandingkan cangkir kecil Espresso dengan gelas tinggi Caffè Latte, atau perhatikan perbedaan tebal busa Flat White dan Cappuccino.

![Katalog Sela Kopi berisi delapan minuman, dari Espresso sampai Caffè Latte, beserta harga dan bentuk gelasnya](docs/media/katalog.png)

### Racik dan pesan beberapa gelas

Pilih biji kopi, atur gula dan es, lalu tambahkan hingga dua *extra shot*. Saat memilih **Less Ice**, dua es batu jatuh ke dalam gelas. Beralih ke **Normal Ice** menambahkan tiga lagi. Setiap *extra shot* memicu tuangan espresso baru dan memperbarui harga.

![Pratinjau 3D Americano dengan pilihan biji Gayo, tingkat gula, es, extra shot, dan harga per gelas](docs/media/racikan.png)

<details>
<summary><strong>Lihat konfirmasi pembayaran di ponsel</strong> · 3 gelas, 2 racikan</summary>

Pelanggan bisa mengatur jumlah gelas dan mengubah tiap racikan di keranjang. Setelah pembayaran dikonfirmasi, animasi menampilkan gelas sesuai pesanan. Contoh ini berisi dua Americano panas dan satu Caffè Latte dengan es, sedikit gula, dan satu shot tambahan.

<img src="docs/media/konfirmasi.png" width="310" alt="Konfirmasi di ponsel untuk dua Americano dan satu Caffè Latte">

</details>

### Siapkan pesanan di meja barista

Pegawai melihat nomor antrean, pilihan biji, dan takaran per gelas. Pada pesanan **#0001**, misalnya, barista perlu membuat **dua Americano** dengan tiga shot espresso dan 150 ml air **untuk setiap gelas**. Tiket barista memuat resep, sedangkan struk pelanggan memuat harga.

![Antrean pegawai menampilkan tiga pesanan dengan rincian bahan, tombol cetak, dan tombol untuk mulai memproses pesanan](docs/media/antrean.png)

### Pantau penjualan sebagai admin

Tiga transaksi di bawah menghasilkan empat gelas terjual dengan omzet simulasi Rp114.000. Admin bisa membandingkan periode, melihat kopi terlaris, mengekspor laporan Excel, serta mengelola menu dan akun staf.

![Dasbor admin dengan omzet, jumlah transaksi, grafik penjualan, kopi terlaris, dan transaksi terbaru](docs/media/ringkasan.png)

## Cara menjalankan

**Untuk mencoba sisi pelanggan saja**, unduh [Buka Sela Kopi.html](Buka%20Sela%20Kopi.html) melalui tombol **Download raw file** di GitHub, lalu buka berkas tersebut di browser. Semua aset sudah disertakan. Dalam mode offline, pembayaran disimulasikan di browser dan pesanan tidak masuk ke antrean staf.

**Untuk mencoba seluruh kedai**, gunakan Node.js 24 dan npm. Jalankan dari folder proyek setelah mengunduh atau mengkloning repositori.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5186
```

Buka [halaman pelanggan](http://127.0.0.1:5186/) dan [login staf](http://127.0.0.1:5186/login) di dua tab. Masuk sebagai pegawai, buat pesanan di tab pelanggan, lalu pilih **Bayar simulasi** dan konfirmasi. Periksa antrean pegawai, kemudian masuk sebagai admin untuk melihat transaksi tersebut.

| Peran demo | Nama pengguna | Kata sandi |
| --- | --- | --- |
| Pegawai | `pegawai` | `kopi1234` |
| Admin | `admin` | `admin123` |

> Akun demo ditampilkan di halaman login. Jalankan server hanya untuk demo lokal dan gunakan data contoh. Aplikasi dapat berjalan tanpa XAMPP atau Blender.

## Di balik animasi

- **React, TypeScript, dan Vite** menangani antarmuka. [Data resep](src/recipe.ts) menentukan harga, komposisi, dan batas volume.
- **Blender** menghasilkan aset GLB. [Profil gelas](src/cups.json) yang sama dipakai untuk membangun model dan menyesuaikan bentuk cairan di dalamnya.
- **Three.js, React Three Fiber, dan GSAP** mengatur [gerakan kamera dan teko](src/Coffee.tsx). [Shader dan geometri](src/finish.ts) membentuk pantulan kaca, pusaran susu, serta motif busa.
- **Web Audio** menghasilkan [efek suara](src/sound.ts) sesuai waktu tuangan dan benturan.
- **Node.js dan SQLite** memvalidasi pesanan, menghitung ulang harga, dan menyimpan transaksi untuk antrean serta laporan.

<details>
<summary><strong>Panduan operasional dan pengembangan</strong></summary>

Jalankan `npm test` untuk uji resep dan `npm run build` untuk pemeriksaan TypeScript serta build produksi. Gunakan `npm run preview` untuk mencoba hasil build dengan API aktif. Setelah mengubah kode atau aset, buat ulang berkas HTML mandiri dengan `npm run offline`.

### Penyimpanan pesanan

Jalankan `npm run dev` atau `npm run build` lalu `npm run preview` dengan Node.js 24 untuk menggunakan backend lokal. Keduanya menyediakan `POST /api/orders`. Server memvalidasi isi keranjang, menghitung ulang harga dan menyimpan satu baris per pesanan di `.data/orders.sqlite`. Setiap baris mencatat waktu, ID, total rupiah dan detail semua racikan dalam JSON. Pengiriman ulang ID yang sama dengan isi yang sama tidak menggandakan pesanan.

Keranjang disimpan di localStorage browser. File HTML offline menjalankan simulasi lokal tanpa sinkronisasi server. Menyajikan folder dist melalui server statis saja tidak menyediakan API pesanan.

### Demo kedai

- Antrean di `/pegawai/pesanan` diperbarui setiap 2,5 detik. Aktifkan Suara untuk mendengar notifikasi selama halaman terbuka. Pesanan baru mendapat nomor unik dan melalui tahap Baru, Diproses, Siap diambil, lalu Selesai. Pesanan sebelum fitur staf ditambahkan berada di Riwayat sebagai Arsip.
- Tekan Cetak pada antrean atau riwayat. Pilih tiket barista berisi takaran per gelas atau struk pelanggan dengan nominal. Samakan lebar 58 atau 80 mm dengan setelan printer, skala 100%, lalu matikan header dan footer browser. Gunakan Simpan sebagai PDF untuk simulasi tanpa mesin cetak.
- Admin dapat mengakses antrean, mengatur menu berbasis delapan resep dan model 3D, serta menambah, menonaktifkan atau mengubah peran akun lain. Harga berlaku untuk pesanan baru. Akun yang diubah harus login lagi.
- Ringkasan, Penjualan, Transaksi dan Laporan memakai tanggal lokal browser. Omzet adalah semua pembayaran simulasi terkonfirmasi termasuk arsip dan pesanan yang masih diproses, sebelum biaya. Pilih periode dan tanggal acuan untuk mengekspor .xlsx atau cetak/PDF.
- Sesi berlaku delapan jam. Keluar untuk berganti akun atau gunakan profil browser berbeda untuk menguji dua peran internal sekaligus. Data kedai disimpan di `.data/orders.sqlite`.

### Menguji peracik

1. Pilih Caffè Latte. Animasi berjalan otomatis kecuali jika perangkat membatasi gerakan. Tekan **Lewati** untuk melihat hasil langsung, lalu **Putar animasi** untuk mengulang. Perhatikan posisi teko, aliran susu, pusaran, serta busa. Geser gelas atau fokuskan lalu gunakan tombol panah.
2. Gunakan panah untuk beralih ke Americano ketika susu sedang mengalir. Periksa dua aliran espresso diikuti tuangan air transparan. Setelah transisi berakhir, susu dan busa harus sama-sama 0 ml.
3. Pilih biji lain. Coba Less Sugar, Less Ice dan Normal Ice. Tambah hingga dua extra shot seharga Rp3.000 per shot. Batas gelas 270 ml, satu shot 30 ml.
4. Tekan **Tambah ke keranjang**, lalu **Ubah**. Tambahkan kopi lain dan sesuaikan jumlah gelas. Nilai sebelumnya harus bertahan. Konfirmasi melalui **Bayar simulasi**, coba lewati animasinya, lalu cek jumlah gelas, racikan, dan total di ringkasan pesanan.
5. Tekan **Racik lagi**. Katalog Coffee muncul kembali. Ulangi di layar tegak dengan preferensi gerakan terbatas.

Untuk pesanan beberapa gelas, konfirmasi menampilkan tiap gelas sesuai jumlah dan racikannya dengan maksimal enam gelas sekaligus di desktop atau empat di layar sempit. Tekan **Lewati animasi** untuk langsung melihat ringkasan. Mode gerakan terbatas dan mode tanpa WebGL langsung menampilkan ringkasan.

### Suara

Aktifkan ikon pengeras suara sebelum memilih kopi. `src/sound.ts` menghasilkan bunyi espresso, air, susu, gula dan es lewat Web Audio tanpa mengambil berkas dari internet. Animasi memicu efek sesuai waktu tuang dan benturan. Uji dengan Less Ice lalu Normal Ice untuk mendengar dua percikan diikuti tiga percikan tambahan.

### Model dan tampilan

- Delapan profil gelas di `src/cups.json` digunakan bersama oleh Blender dan shader cairan. `python assets/model.py --cups` membuat ulang dan menimpa `assets/cups.blend` serta `public/cups.glb`. Gunakan `--cups --verify` untuk verifikasi saja. Setiap resep memilih satu mesh lewat properti `cup`. Gambar katalog `public/cup-0.webp` hingga `cup-7.webp` mengikuti urutan resep.

- `assets/kopi.blend` memuat objek Glass, Drink, Foam, Bean, Pitcher, dan titik Spout yang mengikuti teko. `public/kopi.glb` merupakan ekspor untuk website. Pertahankan nama objek dan titik asal saat menyunting.
- `assets/model.py` membangun ulang geometri melalui perintah terstruktur [Rust Blender MCP](https://github.com/EL4CTEO/rust-blender-mcp) dengan eksekusi Python pada server MCP dimatikan. Diuji dengan Blender 5.3 dan server 0.5.5. Skrip memerlukan Python 3.11+ dan membaca jalur server proyek di `.codex/config.toml`, atau menggunakan `rust-blender-mcp` di PATH jika file konfigurasi tidak ada.
- `python assets/model.py --verify` mengimpor GLB ke sesi Blender sementara. **Menjalankan tanpa `--verify` akan membuat ulang dan menimpa kedua aset 3D**, jadi simpan salinan perubahan manual terlebih dahulu.
- `src/Coffee.tsx` mengendalikan sudut pandang, gerakan teko, ketinggian isi, animasi, dan gambar konfirmasi. `src/finish.ts` mengatur pantulan kaca, pencampuran visual, biji kopi dan motif busa. Efek cairan menggunakan shader dan perpindahan geometri. Volume visual disederhanakan agar takaran kecil tetap terlihat.
- `src/recipe.ts` menyimpan resep, harga contoh, batas, serta profil rasa ilustratif. Render delapan model gelas di src/menu.tsx juga digunakan saat WebGL tidak tersedia. Gula dituangkan dengan sendok. Less Ice menjatuhkan dua kubus dan Normal Ice lima kubus. Setiap extra shot dituang ulang. Pengurangan bahan menggunakan transisi visual. Volume tidak termasuk es.
- `assets/kebun.png` merupakan ilustrasi asli dari alat imagegen bawaan. Versi terkompresi ada di `public/kebun.webp`. Prompt lengkap ada di [catatan ilustrasi](assets/ilustrasi.md).

</details>
