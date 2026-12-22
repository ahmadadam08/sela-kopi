# Sela Kopi

Prototipe portofolio peracik kopi 3D. Pengunjung bisa menggabungkan beberapa racikan dan jumlah gelas dalam satu keranjang, lalu mencoba simulasi pembayaran. Sistem akun hanya untuk staf demo. Pembayaran tidak memindahkan uang.

## Menjalankan

Untuk langsung mencoba, klik dua kali **Buka Sela Kopi.html** di File Explorer. Semua aset sudah disertakan dan halaman ini bisa dibuka tanpa server. Setelah mengubah kode atau aset, buat ulang file dengan `npm run offline`.

## Pengembangan

Gunakan Node.js 24 dan npm. Jalankan perintah berikut dari direktori proyek.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5186
```

Buka [Sela Kopi](http://127.0.0.1:5186/). Jalankan `npm test` untuk uji resep dan `npm run build` untuk pemeriksaan TypeScript serta build produksi. Gunakan `npm run preview` untuk mencoba hasil build dengan API aktif. Aplikasi tidak memerlukan Blender saat dipakai.

## Penyimpanan pesanan

Jalankan `npm run dev` atau `npm run build` lalu `npm run preview` dengan Node.js 24 untuk menggunakan backend lokal. Keduanya menyediakan `POST /api/orders`. Server memvalidasi isi keranjang, menghitung ulang harga dan menyimpan satu baris per pesanan di `.data/orders.sqlite`. Setiap baris mencatat waktu, ID, total rupiah dan detail semua racikan dalam JSON. Pengiriman ulang ID yang sama dengan isi yang sama tidak menggandakan pesanan.

Keranjang disimpan di localStorage browser. File HTML offline menjalankan simulasi lokal tanpa sinkronisasi server. Menyajikan folder dist melalui server statis saja tidak menyediakan API pesanan.

## Demo kedai

Gunakan Node.js 24 dan `npm run dev`. Seluruh halaman memakai server yang sama di http://127.0.0.1:5186/. XAMPP tidak diperlukan. HTML offline hanya menjalankan simulasi pelanggan dengan katalog bawaan.

- Buka `/` untuk pelanggan, dan `/login` di tab lain untuk staf. Akun awal pegawai menggunakan `pegawai` dan `kopi1234`. Akun awal admin menggunakan `admin` dan `admin123`. Akun ini ditampilkan di halaman login untuk demo lokal. Hindari data pribadi dan jangan publikasikan server demo.
- Antrean di `/pegawai/pesanan` diperbarui setiap 2,5 detik. Aktifkan Suara untuk mendengar notifikasi selama halaman terbuka. Pesanan baru mendapat nomor unik dan melalui tahap Baru, Diproses, Siap diambil, lalu Selesai. Pesanan sebelum fitur staf ditambahkan berada di Riwayat sebagai Arsip.
- Tekan Cetak pada antrean atau riwayat. Pilih tiket barista berisi takaran per gelas atau struk pelanggan dengan nominal. Samakan lebar 58 atau 80 mm dengan setelan printer, skala 100%, lalu matikan header dan footer browser. Gunakan Simpan sebagai PDF untuk simulasi tanpa mesin cetak.
- Admin dapat mengakses antrean, mengatur menu berbasis delapan resep dan model 3D, serta menambah, menonaktifkan atau mengubah peran akun lain. Harga berlaku untuk pesanan baru. Akun yang diubah harus login lagi.
- Ringkasan, Penjualan, Transaksi dan Laporan memakai tanggal lokal browser. Omzet adalah semua pembayaran simulasi terkonfirmasi termasuk arsip dan pesanan yang masih diproses, sebelum biaya. Pilih periode dan tanggal acuan untuk mengekspor .xlsx atau cetak/PDF.
- Sesi berlaku delapan jam. Keluar untuk berganti akun atau gunakan profil browser berbeda untuk menguji dua peran internal sekaligus. Data kedai disimpan di `.data/orders.sqlite`.

## Menguji peracik

1. Pilih Caffè Latte. Animasi berjalan otomatis kecuali jika perangkat membatasi gerakan. Tekan **Lewati** untuk melihat hasil langsung, lalu **Putar animasi** untuk mengulang. Perhatikan posisi teko, aliran susu, pusaran, serta busa. Geser gelas atau fokuskan lalu gunakan tombol panah.
2. Gunakan panah untuk beralih ke Americano ketika susu sedang mengalir. Periksa dua aliran espresso diikuti tuangan air transparan. Setelah transisi berakhir, susu dan busa harus sama-sama 0 ml.
3. Pilih biji lain. Coba Less Sugar, Less Ice dan Normal Ice. Tambah hingga dua extra shot seharga Rp3.000 per shot. Batas gelas 270 ml, satu shot 30 ml.
4. Tekan **Tambah ke keranjang**, lalu **Ubah**. Tambahkan kopi lain dan sesuaikan jumlah gelas. Nilai sebelumnya harus bertahan. Konfirmasi melalui **Bayar simulasi**, coba lewati animasinya, lalu cek jumlah gelas, racikan, dan total di ringkasan pesanan.
5. Tekan **Racik lagi**. Katalog Coffee muncul kembali. Ulangi di layar tegak dengan preferensi gerakan terbatas.

Untuk pesanan beberapa gelas, konfirmasi menampilkan tiap gelas sesuai jumlah dan racikannya dengan maksimal enam gelas sekaligus di desktop atau empat di layar sempit. Tekan **Lewati animasi** untuk langsung melihat ringkasan. Mode gerakan terbatas dan mode tanpa WebGL langsung menampilkan ringkasan.

## Suara

Aktifkan ikon pengeras suara sebelum memilih kopi. `src/sound.ts` menghasilkan bunyi espresso, air, susu, gula dan es lewat Web Audio tanpa mengambil berkas dari internet. Animasi memicu efek sesuai waktu tuang dan benturan. Uji dengan Less Ice lalu Normal Ice untuk mendengar dua percikan diikuti tiga percikan tambahan.

## Model dan tampilan

- Delapan profil gelas di `src/cups.json` digunakan bersama oleh Blender dan shader cairan. `python assets/model.py --cups` membuat ulang dan menimpa `assets/cups.blend` serta `public/cups.glb`. Gunakan `--cups --verify` untuk verifikasi saja. Setiap resep memilih satu mesh lewat properti `cup`. Gambar katalog `public/cup-0.webp` hingga `cup-7.webp` mengikuti urutan resep.

- `assets/kopi.blend` memuat objek Glass, Drink, Foam, Bean, Pitcher, dan titik Spout yang mengikuti teko. `public/kopi.glb` merupakan ekspor untuk website. Pertahankan nama objek dan titik asal saat menyunting.
- `assets/model.py` membangun ulang geometri melalui perintah terstruktur [Rust Blender MCP](https://github.com/EL4CTEO/rust-blender-mcp) dengan eksekusi Python pada server MCP dimatikan. Diuji dengan Blender 5.3 dan server 0.5.5. Skrip memerlukan Python 3.11+ dan membaca jalur server proyek di `.codex/config.toml`, atau menggunakan `rust-blender-mcp` di PATH jika file konfigurasi tidak ada.
- `python assets/model.py --verify` mengimpor GLB ke sesi Blender sementara. **Menjalankan tanpa `--verify` akan membuat ulang dan menimpa kedua aset 3D**, jadi simpan salinan perubahan manual terlebih dahulu.
- `src/Coffee.tsx` mengendalikan sudut pandang, gerakan teko, ketinggian isi, animasi, dan gambar konfirmasi. `src/finish.ts` mengatur pantulan kaca, pencampuran visual, biji kopi dan motif busa. Efek cairan menggunakan shader dan perpindahan geometri. Volume visual disederhanakan agar takaran kecil tetap terlihat.
- `src/recipe.ts` menyimpan resep, harga contoh, batas, serta profil rasa ilustratif. Render delapan model gelas di src/menu.tsx juga digunakan saat WebGL tidak tersedia. Gula dituangkan dengan sendok. Less Ice menjatuhkan dua kubus dan Normal Ice lima kubus. Setiap extra shot dituang ulang. Pengurangan bahan menggunakan transisi visual. Volume tidak termasuk es.
- `assets/kebun.png` merupakan ilustrasi asli dari alat imagegen bawaan. Versi terkompresi ada di `public/kebun.webp`. Prompt lengkap ada di [catatan ilustrasi](assets/ilustrasi.md).
