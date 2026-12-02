---
title: Cara kerja aplikasi
description: Cara dPanel men-deploy aplikasi dari GitHub: membangun repositori di server Anda, menjalankannya sebagai layanan systemd, dan menyimpan build untuk rollback.
sidebar_position: 1
sidebar_icon: app-window
---

Aplikasi di dPanel adalah kode Anda dari repositori GitHub, yang dibangun dan berjalan sebagai layanan systemd di salah satu server milik Anda sendiri. dPanel tidak menyimpan kodenya: dPanel membaca repositori dan branch yang Anda tunjuk, menjalankan perintah build Anda di server, menjalankan hasilnya sebagai layanan, dan menyimpan setiap build agar Anda bisa melakukan rollback.

**Layanan** di sini berarti layanan systemd: program yang dijalankan Linux untuk Anda, tetap hidup di latar belakang, dan menyala lagi setelah server reboot. Anda tidak perlu menyiapkannya sendiri. Lihat [Glosarium](../getting-started/glossary.md) untuk istilah ini dan istilah lain.

## Tiga langkahnya

1. **Tunjuk repositori.** Hubungkan GitHub, lalu pilih repositori dan branch yang akan dibangun.
2. **dPanel membangunnya.** Secara bawaan di server Anda, atau dengan GitHub Actions di repositori Anda jika Anda memilihnya. Setiap build disimpan, jadi Anda bisa melihat apa yang dirilis dan kembali ke build sebelumnya.
3. **Aplikasi berjalan di server Anda.** dPanel memasang hasil build dan menjalankannya sebagai layanan systemd.

:::info[Tempat build berjalan]
Secara bawaan, setiap server membangun dan memasang aplikasinya sendiri. Agar build berat tidak membebani server yang sedang melayani, biarkan GitHub Actions di repositori Anda yang membangunnya; server lalu hanya memasang hasilnya. Lihat [Build di GitHub Actions](./build-on-github-actions.md).
:::

## Yang perlu disiapkan

- Server berstatus **Siap**. Lihat [Membuat server cloud](../servers/cloud-providers/create-a-cloud-server.md).
- Akun GitHub yang sudah terhubung ke dPanel. Lihat [Menghubungkan GitHub](../getting-started/connect-github.md).
- Repositori dengan perintah build dan perintah jalan. Satu skrip untuk masing-masing sudah cukup.

## Halaman Aplikasi

Buka **Aplikasi** di sidebar. Halaman ini menampilkan semua aplikasi di workspace aktif, dengan jumlahnya di bagian atas.

![Halaman Aplikasi dalam tampilan tabel, menampilkan sebuah aplikasi beserta status, repositori sumber, server, dan alamatnya](../../assets/applications/apps-list.webp 'Halaman Aplikasi dengan satu aplikasi yang berjalan.')

| Status          | Artinya                                                                      |
| --------------- | ---------------------------------------------------------------------------- |
| Berjalan        | Layanan aktif di servernya.                                                  |
| Sedang dibangun | Build atau rilis sedang berlangsung.                                         |
| Perlu perhatian | Build atau rilis terakhir gagal. Buka aplikasinya untuk melihat penyebabnya. |
| Tidak berjalan  | Belum ada yang dirilis, atau layanannya sedang berhenti.                     |

Daftarnya terbuka sebagai tabel, berisi status, repositori sumber, server, dan alamat publik setiap aplikasi. Gunakan **Cari berdasarkan nama aplikasi** untuk menemukan aplikasi dengan cepat; huruf besar dan kecil tidak dibedakan. Pilih salah satu baris untuk membukanya.

Tombol GitHub di bagian atas menunjukkan akun yang dipakai dPanel untuk membaca repositori, misalnya **Terhubung ke GitHub sebagai** login Anda. Jika tertulis **Hubungkan ulang GitHub**, GitHub tidak lagi menerima sesi yang tersimpan. Masuk kembali sebelum membangun aplikasi.

## Halaman detail aplikasi

Setiap aplikasi punya empat tab.

| Tab        | Gunanya                                                                              |
| ---------- | ------------------------------------------------------------------------------------ |
| Ringkasan  | Melihat apa yang sedang melayani, membuka situsnya, membaca log, atau merilis ulang. |
| Rilis      | Menelusuri build dan rilis, membangun lagi, atau kembali ke build lama.              |
| Log        | Membaca log layanan yang berjalan, juga log load balancer jika ada.                  |
| Pengaturan | Meninjau dan mengubah cara aplikasi dibangun dan dijalankan, atau menghapusnya.      |

Orang ditampilkan dengan namanya: siapa yang menjalankan setiap build, siapa pemilik aplikasinya. Pilih sebuah nama untuk membuka [profil publik](../teams/public-profiles.md) orang itu.

## Langkah berikutnya

- [Membuat aplikasi](./create-an-application.md) dari repositori GitHub.
- [Rilis dan rollback](./deployments-and-rollback.md): rilis commit baru, atau kembali ke build sebelumnya.
- [Variabel environment](./environment-variables.md) untuk pengaturan dan rahasia.
- [Build di GitHub Actions](./build-on-github-actions.md) agar build berat tidak membebani server Anda.
- Publikasikan di domain dengan HTTPS lewat [load balancer](../networking/load-balancers.md).

## Pertanyaan yang sering diajukan

### Apakah dPanel menyimpan kode saya?

Tidak. Kode Anda tetap di repositori GitHub, dan berjalan di server milik Anda. dPanel menghubungkan keduanya: meng-clone repositori di server, membangunnya di sana, lalu menjalankannya. Jika Anda memilih [build di GitHub Actions](./build-on-github-actions.md), GitHub Actions milik repositori Anda yang membangunnya dan server memasang hasilnya.

### Bisakah satu aplikasi berjalan di beberapa server?

Bisa. Setiap server membangun dan menjalankan salinannya sendiri. Rilis build ke lebih dari satu server lewat **Bangun dan rilis**, dan lihat setiap salinannya di **Di server**.

### Apa arti "Perlu perhatian"?

Build atau rilis terakhir gagal. Buka aplikasinya, masuk ke **Rilis**, lalu tekan **Log** pada build yang gagal. Baris-baris terakhir biasanya menyebut langkah dan galatnya.

### Bisakah saya mengelola aplikasi dari terminal?

Bisa. Alat baris perintah dnocs punya `dnocs application list`, `detail`, `create`, `deploy`, dan `delete`, ditambah `status`, `logs`, `service`, `env` untuk variabel runtime, `runtime` untuk pindah ke runtime baru, dan `rollback` untuk kembali ke folder rilis sebelumnya. Lihat [AI di terminal](../ai/ai-in-the-terminal.md) untuk memasangnya.
