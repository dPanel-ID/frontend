---
title: Memasang perangkat lunak
description: Pasang basis data seperti MariaDB, runtime seperti Go, atau web server di server Ubuntu dari katalog modul dPanel, tanpa perlu SSH.
sidebar_position: 6
sidebar_icon: package-plus
---

dPanel memasang perangkat lunak di server lewat modul: buka tab **Modul** server, tekan **Tambah modul**, pilih satu, dan dPanel memasangnya untuk Anda. Modul adalah resep yang sudah teruji untuk basis data, runtime bahasa pemrograman, atau perkakas: Anda menjawab beberapa pertanyaan, lalu dPanel memasang, mengatur, dan menjalankannya di server sebagai layanan systemd (program yang terus dijalankan Linux di latar belakang), lalu mencatat apa saja yang dipasangnya. Anda tidak perlu SSH atau `apt`. Belum kenal istilahnya? Lihat [Glosarium](../getting-started/glossary.md).

## Buka katalognya

1. Buka server, lalu tab **Modul**.
2. Tekan **Tambah modul**.

**Katalog modul** mengelompokkan isinya per kategori. Saring per kategori atau ketik di kolom pencarian. Modul yang sudah ada di server ditandai **Terpasang**, dengan tombol **Kelola** alih-alih **Pasang**.

| Kategori                          | Contoh                                                            |
| --------------------------------- | ----------------------------------------------------------------- |
| **Containers**                    | Docker, serta k3s atau RKE2 untuk Kubernetes satu server          |
| **Databases**                     | MariaDB, PostgreSQL, MongoDB, Redis                               |
| **Infrastructure**                | Caddy Server, Apache APISIX dan HAProxy, engine load balancer     |
| **Programming Languages Runtime** | Node.js, Bun, Go, PHP, Python, Ruby, UV                           |
| **Security**                      | Firewall, dikelola dari tampilan [Firewall](./firewall.md) server |
| **Utilities**                     | FFmpeg, FrankenPHP                                                |

![Katalog modul berisi 20 modul dalam enam kategori: Containers, Databases, Infrastructure, Programming Languages Runtime, Security dan Utilities](../../assets/servers/server-module-catalog.webp 'Tambah modul: katalog untuk server ini. Modul yang terpasang menampilkan Kelola.')

## Memilih versi

Kalau sebuah modul memasang versi tertentu, kolom versinya berisi daftar rilis terbaru, yang terbaru di atas. Pakai yang pertama kecuali aplikasi Anda butuh versi lama.

Butuh rilis yang tidak ada di daftar? Kalau daftarnya diakhiri **Custom version…**, pilih itu lalu ketik rilisnya dengan format yang sama seperti versi di daftar (misalnya `1.26.4`). dPanel memeriksa formatnya sebelum memasang.

![Formulir pemasangan Go dengan daftar Go Version terbuka: 1.27.3, 1.27.2, 1.27.1, 1.27.0, 1.26.10 dan Custom version…](../../assets/servers/server-module-version.webp 'Lima rilis terbaru, atau Custom version… untuk rilis lain.')

## Bahasa pemrograman

Node.js, Go, Python, Ruby, Bun, uv, dan PHP dipasang **sekali per server** dan dipakai bersama oleh semua pengguna dan semua aplikasi di server itu. dPanel mengunduhnya dalam bentuk siap pakai, jadi pemasangan hanya butuh beberapa detik sampai beberapa menit dan tidak memasang compiler di server Anda. Beberapa versi bisa terpasang berdampingan; setiap aplikasi memakai versi yang dimintanya.

- **PHP** hanya menyediakan versi tetap: 8.5, 8.4, 8.3, 8.2, 8.1, 8.0, 7.4, 7.3, dan 5.6, masing-masing rilis terbaru di jalurnya. PHP-FPM, Composer, dan ekstensi umum (OPcache, Redis, Imagick, Memcached, APCu, GD, intl, …) sudah disertakan. Versi 8.0 ke bawah sudah tidak didukung lagi: pakai hanya untuk aplikasi yang belum bisa pindah. Tambahkan ekstensi lain lewat **PHP Extensions**.
- **Set As Default** menjadikan sebuah versi yang dipakai saat Anda mengetik `node`, `php`, atau `python3` di terminal server. Opsi ini mati secara bawaan: terminal tetap memakai versi yang dipakainya sekarang, bahkan pada pemasangan pertama. Aplikasi selalu memakai versi yang dimintanya.
- Pengguna server tidak bisa mengunduh salinan bahasa sendiri: semuanya berasal dari pemasangan bersama, sehingga server tetap bersih.

dPanel hanya memasang runtime siap pakai (prebuilt). Beberapa rilis lama tidak punya versi siap pakai. Dalam hal itu dPanel menolak deploy sebelum dimulai dan menyebutkan versi tertua yang bisa dipakai, misalnya Python 3.10.16 atau lebih baru. Jika Anda hanya menulis jalur versinya (misalnya `3.12`), rilis terbarunya selalu dipasang.

### Runtime lama

Di server yang sudah memiliki bahasa sebelum perubahan ini, versi-versi tersebut diberi tanda **Runtime lama** di tab Modul. Semuanya tetap berjalan, dan aplikasi yang memakainya tetap di sana. Untuk memindahkan aplikasi, buka aplikasinya, masuk ke **Deployments**, lalu pilih **Runtime** → **Pindah ke runtime baru** pada deployment-nya. dPanel memasang bahasanya di runtime baru jika perlu, membangun ulang aplikasi di atasnya, lalu memulai ulang aplikasi. **Kembali ke runtime lama** mengembalikannya dengan cara yang sama.

## Memasang basis data

1. Tekan **Pasang** pada modul yang diinginkan, misalnya **MariaDB**.
2. Formulirnya menampilkan role yang akan dijalankan dan hanya menanyakan hal yang tidak bisa diputuskan sendiri. Untuk MariaDB: **MariaDB Version**, **Root Password**, dan **Bind Address**. Atur **Bind Address** ke `127.0.0.1` kecuali ada mesin lain yang harus terhubung langsung: nilai bawaannya, `0.0.0.0`, membuat MariaDB mendengarkan di semua alamat jaringan, dan di DigitalOcean dan IDCloudHost tidak ada yang memblokir port 3306 sampai Anda menambahkan firewall.
3. Tekan **Install role**, lalu konfirmasi.

![Formulir pemasangan MariaDB: role yang dijalankan, termasuk role release-guard dan release-verify, versi 12.3, kata sandi root, dan bind address](../../assets/servers/server-module-install-form.webp)

:::warning[Tentukan kata sandinya sendiri]
Kata sandi root wajib diisi, minimal 8 karakter. Tidak ada nilai bawaan, karena basis data dengan kata sandi bawaan yang sudah tersebar bisa dimasuki siapa saja. dPanel hanya menyimpannya di server dan tidak menampilkannya lagi, jadi simpan salinannya di tempat yang aman.
:::

### Rilis yang Anda dapatkan

MariaDB, PostgreSQL, MongoDB, dan Redis memasang rilis yang Anda pilih dari repositori paket resmi basis data itu sendiri, bukan salinan lama bawaan Ubuntu. Setelah terpasang, dPanel membaca rilis yang benar-benar berjalan di server dari paketnya dan menampilkannya di chip versi modul.

| Modul      | Rilis yang tersedia                                 | Bawaan | Repositori paket     | Memindahkan server ke rilis lain |
| ---------- | --------------------------------------------------- | ------ | -------------------- | -------------------------------- |
| MariaDB    | 13.0, 12.3, 11.8, 11.4, 10.11, atau `x.y` lain      | 12.3   | Repositori MariaDB   | Tidak diizinkan                  |
| PostgreSQL | 18, 17, 16, 15, 14, atau versi mayor lain           | 18     | `apt.postgresql.org` | Tidak diizinkan                  |
| MongoDB    | 9.0.4, 8.3.13, 8.2.12, 8.0.34, 7.0.45, atau lainnya | 8.2.12 | Repositori MongoDB   | Tidak diizinkan                  |
| Redis      | 8.10, 8.8, 8.6, 8.4, 8.2, 8.0, 7.4, 7.2, 6.2        | 8.10   | `packages.redis.io`  | Hanya ke rilis yang lebih baru   |

Berkas data basis data terikat pada rilis yang menulisnya, jadi dPanel memeriksa hal ini sebelum pemasangan dimulai. Kalau server sudah menjalankan rilis lain dari basis data itu, pemasangan ditolak dengan pesan seperti _This server already runs MariaDB 10.11, so it cannot be installed as MariaDB 12.3_, dan tidak ada yang berubah di server. Pasang lagi dengan rilis yang sudah berjalan di server, atau cadangkan datanya dan hapus basis datanya lebih dulu. Redis boleh naik ke rilis yang lebih baru, tetapi tidak turun.

Di MongoDB, tetap pakai jalur bawaan 8.2 di Ubuntu 24.04 dengan kernel yang lebih baru (HWE) dan di Ubuntu 26.04: 8.0, 8.3, dan 9.0 menolak berjalan di kernel tersebut.

Basis data yang dipasang sebelum dPanel memakai repositori resmi bisa saja menjalankan rilis yang berbeda dari yang dipilih waktu itu. Barisnya lalu menampilkan **Versi lain** dengan **Berjalan 10.11, bukan 11.4** (misalnya), dan **Ringkasan** server menyebut hal yang sama. Data Anda tidak berubah; pilih rilis yang sedang berjalan saat memasangnya lagi.

### Redis

Secara bawaan Redis mendengarkan di `127.0.0.1` (**Bind Interface**), jadi hanya aplikasi di server yang sama yang bisa menjangkaunya. Agar server lain bisa memakainya, isi **Bind Interface** dengan alamat privat server ini dan isi **Password**: kata sandi minimal 16 karakter wajib setiap kali Redis mendengarkan di alamat selain `127.0.0.1`. Klien mengirimkannya lewat `AUTH`. dPanel hanya menyimpannya di server. **Memory Limit (MB)** membatasi memori yang dipakai Redis untuk data (`0` berarti seperempat memori server), dan **When Memory Is Full** memilih antara menolak penulisan baru (`noeviction`, bawaan, aman untuk antrean dan sesi) atau membuang kunci yang paling lama tidak dipakai (`allkeys-lru`, untuk cache).

## Setelah itu

Modul muncul di tab **Modul** dengan status **Memasang**. Basis data butuh beberapa menit. Di server yang terhubung dengan [agen dPanel](./register-a-private-machine.md), pemasangan pertama kali butuh beberapa menit lebih lama, karena agen menyiapkan installer dPanel di mesin itu satu kali; pemasangannya lalu berjalan di server itu sendiri. Setelah selesai:

- Tab **Modul** menampilkannya sebagai **Terpasang**, lengkap dengan versinya.
- Tab **Ringkasan** mencantumkannya di **Yang berjalan di sini**.
- Tab **Layanan** menunjukkan layanannya berjalan.

Selama pemasangan, barisnya menampilkan apa yang sedang dikerjakan setelah **Sekarang:**, dan sudah berapa lama berjalan. Kalau belum dimulai, barisnya menjelaskan alasannya:

| Pesan                                              | Artinya                                                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Menunggu pekerjaan lain di server ini selesai**  | Pekerjaan di satu server berjalan satu per satu. Yang ini dimulai saat pekerjaan sekarang selesai.                                          |
| **Menunggu server memulai pemasangan ini**         | Server belum mengambil pekerjaannya. Di server yang terhubung dengan agen, pekerjaan pertama menunggu selama agen menyiapkan installer-nya. |
| **Menunggu pemasangan lain di server ini selesai** | Program lain sedang memasang paket di server, jadi pemasangan ini menunggu giliran alih-alih gagal.                                         |

Kalau statusnya **Gagal**, pilih barisnya. **Mengapa gagal** menyebutkan tugas yang gagal dan alasannya. Perbaiki penyebabnya, lalu pasang lagi.

Modul yang menjalankan layanan, seperti Caddy Server, Redis, atau basis data, juga menampilkan **Layanan tidak berjalan** kalau layanannya berhenti atau gagal setelah dipasang. Barisnya menyebut nama layanan dan menautkan ke tab **Layanan**, tempat baris log terakhirnya menjelaskan penyebabnya; modul itu dihitung di **Perlu perhatian** dan ditandai di **Yang berjalan di sini**.

## Tab Modul

Tab **Modul** menampilkan satu baris per modul dengan versi dan statusnya (**Terpasang**, **Memasang**, **Gagal**, **Layanan tidak berjalan**, **Versi lain** kalau server menjalankan rilis yang berbeda dari yang dipilih, atau **Campuran** kalau versinya berbeda-beda). Hitungan **Modul**, **Terpasang** dan **Perlu perhatian** hanya mencakup modul tingkat atas: basis data yang Anda buat di MariaDB atau PostgreSQL tampil di tampilan **Kelola** modul itu, bukan sebagai baris sendiri.

![Tab Modules dengan Caddy Server, Firewall, FrankenPHP, MariaDB dan PHP terpasang, Manage firewall di baris Firewall dan Open database di baris MariaDB](../../assets/servers/server-modules.webp 'Setiap baris menunjukkan modul, versinya, statusnya, dan pintasan seperti Buka database.')

- **Segarkan inventaris** menanyakan ke agen apa yang ada di server sekarang. Modul yang tidak lagi dilaporkan agen, misalnya yang Anda hapus manual, hilang dari daftar.
- Pilih chip versi untuk melihat apa yang dicatat dPanel tentang pemasangan itu. **Uninstall** di sana hanya menghapus catatannya dari dPanel. Programnya, datanya, dan port yang terbuka tetap ada di server.
- **Buka database** (MariaDB, PostgreSQL, MongoDB) dan **Kelola firewall** (Firewall) adalah pintasan. Lihat di bawah dan [Firewall](./firewall.md).

:::tip[Runtime untuk aplikasi]
Runtime bahasa tidak harus dipasang lebih dulu. Saat [membuat aplikasi](../applications/create-an-application.md), Anda memilih runtime-nya sebagai dependensi, dan dPanel memasangnya di server.
:::

## Sudah punya MariaDB di server?

Jika MariaDB dipasang sebelum server bergabung ke dPanel, Anda tidak perlu memasangnya ulang, dan sebaiknya jangan: pemasangan bisa memperbarui database produksi. **Adopsi** memberi tahu dPanel tentang MariaDB yang sudah ada.

1. Di tab **Modul**, tekan **Adopsi MariaDB yang sudah ada**.
2. Baca konfirmasinya, yang menyebutkan port yang ditemukan dPanel, lalu setujui.

Modul ini lalu tampil sebagai terpasang di luar dPanel (diadopsi). Tidak ada perubahan di server: tanpa paket, konfigurasi, atau restart. Anda bisa membuat database di dalamnya dan memakai **Buka database**. Sejak itu dPanel menolak memasang, memperbarui, atau menghapusnya, jadi hal itu tetap di tangan Anda.

Hanya MariaDB yang bisa diadopsi. Dari terminal, `--dry-run` menunjukkan apa yang akan dicatat:

```bash
dnocs module adopt mariadb --server-id 140 --dry-run
dnocs module adopt mariadb --server-id 140
```

## Mengelola basis data

Setelah MariaDB, PostgreSQL, atau MongoDB berstatus **Terpasang**, barisnya di tab **Modul** menampilkan **Buka database**. Tombol itu membuka pengelola basis data di `dbmanager.devetek.app` pada tab baru, sudah masuk dengan akun dPanel Anda dan langsung mengarah ke server itu.

1. Tekan **Buka database**. Anda juga bisa membuka modulnya lalu menekan **Buka database** di sana.
2. Periksa mesin basis datanya, lalu isi pengguna basis data (MariaDB memakai `root`, PostgreSQL memakai pengguna admin yang Anda pilih, dan MongoDB secara bawaan memakai `RootAdmin`) dan kata sandi yang Anda tentukan saat memasangnya.
3. Tekan **Connect**.

Dari sana Anda bisa melihat tabel, menjalankan kueri, serta membuat basis data dan pengguna dengan akses baca saja atau baca-tulis.

Pengelola basis data menjangkau basis data lewat agen dPanel, atau lewat koneksi SSH server di server yang terhubung lewat SSH, jadi basis data tidak perlu dibuka ke internet. Anda bisa membukanya di server yang boleh Anda ubah: server milik Anda sendiri, dan server di workspace tempat Anda punya akses editor atau lebih tinggi.

## Membuat basis data untuk aplikasi

Aplikasi seperti WordPress atau Laravel butuh basis data sendiri dan pengguna yang hanya bisa menjangkaunya. Keduanya dibuat dari modul server basis datanya sendiri, tanpa kata sandi administrator:

1. Di tab **Modul**, tekan **Tambah modul**, lalu **Kelola** pada **MariaDB** atau **PostgreSQL**. Modul itu harus sudah **Terpasang**.
2. Di bagian **Databases**, tekan **Create database**. Bagian ini menampilkan basis data yang sudah Anda buat di server ini.

![Bagian Databases di tampilan Manage MariaDB, dengan satu basis data dan tombol Create database](../../assets/servers/server-module-databases.webp)

3. Isi **Database Name** dan **Database User**, serta **Database Password** minimal 8 karakter. Nama di PostgreSQL memakai huruf kecil, angka, dan garis bawah.
4. Tekan **Install role**.

![Formulir Create database: nama basis data, pengguna, dan kata sandi](../../assets/servers/server-module-create-database.webp)

dPanel membuat basis data dan penggunanya, memberi pengguna itu semua hak hanya pada basis data tersebut, dan mengizinkannya masuk dari server itu sendiri (`127.0.0.1`), yaitu cara aplikasi di server yang sama terhubung. Membuat nama basis data yang sama lagi dengan kata sandi baru akan mengganti kata sandi penggunanya.

Arahkan aplikasi ke sana dengan variabel runtime: host `127.0.0.1`, port `3306` untuk MariaDB atau `5432` untuk PostgreSQL, nama basis data, pengguna, dan kata sandinya. Lihat [Variabel lingkungan](../applications/environment-variables.md).

Anda juga bisa meminta **Ask dPanel** memasang modul atau membuat basis data aplikasi untuk Anda; asisten membuatkan kata sandinya dan menampilkannya sekali saja. Lihat [Kumpulan prompt](../ai/prompt-cookbook.md).

## Dari terminal

CLI `dnocs` memasang modul yang sama. Pasang dengan panduan [AI di terminal](../ai/ai-in-the-terminal.md).

```bash
dnocs module list --server-id 140                      # katalog untuk server ini
dnocs module install nodejs --server-id 140 --var nodejs.nodejs_version=22
dnocs module install postgresql --server-id 140 --generate-secrets
dnocs module installed --server-id 140                 # yang terpasang, beserta ID-nya
dnocs module uninstall nodejs --server-id 140 --var nodejs.nodejs_version=22.23.5
```

`--generate-secrets` membuat kata sandi yang wajib, misalnya kata sandi admin basis data, dan menyimpannya ke berkas yang hanya bisa Anda baca; yang dicetak hanya lokasi berkasnya, tidak pernah nilainya.

`dnocs module uninstall` menghapus satu versi bahasa pemrograman dari server, yang disebutkan dengan `--var`, dan menolak selama masih ada aplikasi yang memakainya. `dnocs module forget` hanya menghapus catatan pemasangan di dPanel. Kalau pemasangan ditolak sebelum dimulai, misalnya karena perpindahan rilis basis data, CLI mencetak alasan lengkapnya di baris yang gagal.

## Banyak server sekaligus

Grup server memasang modul yang sama ke semua anggotanya dalam satu operasi, dan menampilkan hasilnya per server. Grup ada di **Servers**, lalu **Server groups**. Lihat [Grup server umum](../clusters/generic-groups.md).

## Pertanyaan yang sering diajukan

### Apakah saya harus memasang runtime sebelum men-deploy aplikasi?

Tidak. Saat [membuat aplikasi](../applications/create-an-application.md), Anda memilih runtime-nya sebagai dependensi dan dPanel memasangnya di server.

### Kenapa basis data aplikasi saya tidak muncul di tab Modul?

Basis data itu milik server basis datanya. Buka **Tambah modul**, lalu **Kelola** pada MariaDB atau PostgreSQL, dan lihat bagian **Databases**.

### Saya menghapus perangkat lunak secara manual. Kenapa masih tercantum?

dPanel menampilkan apa yang terakhir dilaporkan agen. Tekan **Segarkan inventaris**; modul yang tidak lagi ditemukan agen akan hilang dari daftar.

### Apakah Uninstall menghapus perangkat lunak dari server?

Untuk bahasa pemrograman, ya: **Uninstall** menghapus versi itu dari server, dan menolak selama masih ada aplikasi yang memakainya. Untuk perangkat lunak lain, tidak: **Uninstall** pada chip versi hanya menghapus catatan dPanel, sedangkan paket, datanya, dan layanannya tetap ada di server.

### Bisakah saya memasang versi yang tidak ada di daftar?

Bisa, pada modul yang mengizinkannya: pilih **Custom version…** lalu ketik rilisnya dengan format yang sama seperti versi di daftar.
