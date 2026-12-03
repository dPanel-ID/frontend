---
title: Build di GitHub Actions
description: Pilih tempat build aplikasi berjalan di dPanel, di server Anda atau dengan GitHub Actions di repositori Anda sendiri, agar build berat tidak lagi memperlambat aplikasi yang sedang berjalan.
sidebar_position: 8
sidebar_icon: cloud-upload
sidebar_label: Tempat build berjalan
---

Setiap deploy dimulai dengan **build**: dPanel mengubah kode di repositori Anda menjadi sesuatu yang bisa dijalankan server, misalnya dengan memasang paket atau mengompilasinya. Secara bawaan, build itu berjalan di server yang sama dengan aplikasi Anda yang sedang melayani pengguna. Anda bisa memilih agar **GitHub Actions di repositori Anda sendiri** yang menjalankan build, sehingga server Anda hanya memasang hasil jadinya.

:::tip[Mengapa memindahkan build]
Build yang berat memakai prosesor dan memori yang sama dengan aplikasi Anda yang sedang berjalan, jadi situs bisa melambat selama deploy. Dengan GitHub Actions, bagian beratnya terjadi di mesin GitHub dan server Anda hanya membongkar hasilnya. Aplikasi Anda tetap cepat selama deploy.
:::

## Dua pilihannya

Pengaturan ini bernama **Tempat build berjalan** dan ada di tab **Pengaturan** setiap aplikasi.

| Pilihan                               | Yang terjadi                                                                                                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Di server Anda** (bawaan)           | dPanel membangun aplikasi di server tujuan deploy. Tidak ada lagi yang perlu disiapkan.                                                                                               |
| **GitHub Actions di repository Anda** | GitHub Actions milik repositori Anda yang membangun aplikasi, jadi server hanya memasang hasilnya. Memakai menit GitHub Actions Anda dan memerlukan satu file workflow di repositori. |

Setiap aplikasi dimulai dengan **Di server Anda**, dan tidak ada yang berubah sampai seseorang memilih pilihan lainnya. Anda bisa kembali kapan saja.

:::note[Akses awal]
Build di GitHub Actions dibuka secara bertahap. Jika **GitHub Actions di repository Anda** berwarna abu-abu, alasannya tertulis di sampingnya. Jika tertulis bahwa ruang kerja Anda belum masuk akses awal, minta dukungan dPanel menambahkan ruang kerja Anda.
:::

## Yang perlu disiapkan

- Aplikasi yang dibangun dari **repositori GitHub**. Lihat [Membuat aplikasi](./create-an-application.md).
- **Aplikasi GitHub dPanel** terpasang di akun atau organisasi pemilik repositori, dengan akses ke repositori itu. Lihat [Menghubungkan GitHub](../getting-started/connect-github.md#menambahkan-organisasi-github).
- **GitHub Actions diizinkan** untuk repositori tersebut (di GitHub: **Settings → Actions → General** milik repositori).
- Orang yang tepat, seperti dijelaskan berikut.

## Siapa yang bisa mengubahnya

Diperlukan dua peran, karena build memakai menit GitHub Actions pemilik repositori dan bisa berjalan di mesin milik pemilik itu sendiri:

- **Admin ruang kerja** di dPanel (di ruang kerja pribadi, pemiliknya). Orang lain melihat pilihan saat ini dan file workflow, dengan catatan "Hanya admin workspace yang bisa mengubah tempat build berjalan."
- **Admin repositori GitHub.** Menyalakan GitHub Actions, atau mengubah runner, environment GitHub, atau langkah build-nya, memerlukan akun GitHub yang Anda hubungkan di dPanel menjadi admin repositori. dPanel memeriksanya saat Anda menyimpan dan menampilkan siapa yang mengonfirmasi, misalnya "Dikonfirmasi oleh login-anda, admin repository di GitHub."

Kembali ke **Di server Anda** cukup dengan peran admin ruang kerja.

## Menyalakannya di aplikasi web

1. Buka aplikasinya dan masuk ke tab **Pengaturan**.
2. Cari bagian **Tempat build berjalan**.
3. Pilih **GitHub Actions di repository Anda**.
4. Di bawah **Jika GitHub tidak bisa membangun**, biarkan **Build di server saja** atau pilih **Hentikan deploy**. Lihat [Jika GitHub tidak bisa membangun](#jika-github-tidak-bisa-membangun).
5. Biarkan **Opsi lanjutan** apa adanya kecuali organisasi Anda memerlukannya. Lihat [Untuk organisasi yang mengutamakan keamanan](#untuk-organisasi-yang-mengutamakan-keamanan).
6. Tekan **Simpan tempat build**. dPanel menampilkan "Tersimpan. Deploy berikutnya dibangun di GitHub Actions."
7. Tambahkan file workflow ke repositori Anda, seperti dijelaskan di bagian berikutnya.

Jika penyimpanan ditolak, pesannya menyebutkan cara memperbaikinya. Lihat [Pemecahan masalah](#pemecahan-masalah).

## Menambahkan file workflow

GitHub menjalankan build dari satu file di repositori Anda: `.github/workflows/dpanel-build.yml`. dPanel menuliskannya untuk Anda. File ini tidak berisi password, token, atau rahasia lain, jadi aman untuk di-commit. Di bawah **File workflow**, bagian ini menunjukkan statusnya:

| Status               | Artinya                                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Belum ditambahkan    | Tambahkan file ini ke repositori Anda sebelum deploy berikutnya.                                                                                                      |
| Pull request terbuka | Merge pull request di GitHub, lalu deploy.                                                                                                                            |
| Siap                 | File sudah ada di repositori Anda. Deploy dibangun di GitHub Actions.                                                                                                 |
| Wajib diperbarui     | dPanel tidak lagi menerima file lama ini, jadi deploy dibangun di server Anda atau dihentikan, sesuai pilihan Anda. Perbarui lewat pull request atau salin file baru. |
| Diubah manual        | File ini diubah manual. dPanel tetap memakainya.                                                                                                                      |
| Belum diperiksa      | dPanel belum bisa memeriksa repositori Anda saat ini. Tekan tombol muat ulang.                                                                                        |

Ada dua cara menambahkannya.

### Biarkan dPanel membuka pull request

1. Tekan **Tambahkan workflow lewat pull request**. Aplikasi GitHub dPanel membuka pull request yang menambahkan file itu di branch baru.
2. Tekan **Buka pull request**, tinjau di GitHub, lalu merge.
3. Deploy seperti biasa.

Membuka pull request memerlukan akun GitHub yang Anda hubungkan di dPanel bisa melakukan push ke repositori. dPanel tidak pernah melakukan push ke branch Anda: pull request menunggu tinjauan Anda, dan keputusan merge tetap di tim Anda. Saat versi file yang lebih baru keluar, **Perbarui workflow lewat pull request** membuka pull request baru dengan cara yang sama.

### Salin file sendiri

Pakai cara ini jika organisasi Anda meninjau setiap perubahan workflow secara manual, atau tidak mengizinkan aplikasi membuka pull request.

1. Tekan **Tampilkan file untuk ditambahkan sendiri** (atau **Tampilkan file workflow** jika file sudah ada).
2. Tekan **Salin file**.
3. Di repositori Anda, buat `.github/workflows/dpanel-build.yml` dengan isi tersebut.
4. Commit ke branch utama Anda, lewat proses tinjauan biasa, lalu deploy.

:::note[Branch utama dan branch deploy]
GitHub hanya memulai workflow yang ada di branch utama repositori, dan menjalankan salinan yang ada di branch yang dibangun. Jika Anda men-deploy dari branch lain, misalnya `release`, merge file ini ke branch itu juga.
:::

## Yang terjadi saat Anda deploy

Anda men-deploy persis seperti sebelumnya, dengan **Bangun dan rilis** atau **Rilis ulang**. Lihat [Rilis dan rollback](./deployments-and-rollback.md).

1. dPanel meminta GitHub menjalankan workflow untuk commit yang Anda deploy.
2. GitHub mengambil commit itu dan menjalankan **langkah build Anda sendiri**, berurutan, di mesin yang cocok dengan server Anda (lihat [Dibangun untuk server Anda](#dibangun-untuk-server-anda)).
3. Hasil build diunggah ke **draft release** di repositori Anda, bernama `dpanel-build-<ID build>` sesuai build di dPanel, sebagai satu file per platform server. Draft release tidak membuat tag, tidak mengirim notifikasi, dan hanya terlihat oleh orang yang bisa push ke repositori.
4. Server Anda mengunduhnya, memeriksa bahwa hasilnya lengkap, tidak berubah, dan dibuat untuk server ini, lalu memasang dan menjalankannya. Server tidak membangun apa pun.

Deploy tetap berjalan selama GitHub membangun, lalu berlanjut seperti biasa. Build tetap ada di draft release sampai Anda menghapus build itu di dPanel (**Hapus** di tab **Rilis**), yang ikut menghapus draft release-nya. Jadi rilis ulang, server baru dengan platform yang sama, atau rollback memakai build itu lagi tanpa menjalankan GitHub Actions lagi.

### Server dengan platform berbeda

Satu aplikasi bisa berjalan di server yang berbeda jenis, misalnya Ubuntu 24.04 di `amd64`, Ubuntu 26.04 di `arm64`, dan Debian 13 di `arm64`. dPanel lalu membuat **satu build per platform server**, masing-masing di mesin GitHub yang cocok, dan setiap server memasang build yang dibuat untuknya. Server dengan platform yang sama memakai satu build bersama. Ini berlaku sama untuk deploy ke satu server maupun ke grup server. Jika satu platform tidak bisa dibangun di GitHub, hanya server platform itu yang mengikuti pilihan [Jika GitHub tidak bisa membangun](#jika-github-tidak-bisa-membangun).

### Memantau build

Di tab **Rilis**, build yang dibuat dengan cara ini menulis **Dibangun di GitHub Actions** di **Build dan rilis**. Tekan **Log** pada build itu untuk membuka **Detail dan log build**, yang menunjukkan status build, **Dibangun untuk** apa (misalnya `linux/amd64`), **Runner**, tempatnya **Disimpan di** (file di draft release), **Waktu di GitHub**, **Ukuran**, dan tautan **Buka run di GitHub**. Di bagian **Deploy**, setiap deploy yang menunggu build itu menunjukkan arti build tersebut baginya: dibangun di GitHub, beralih ke server, deploy dihentikan, atau digantikan deploy yang lebih baru, beserta alasannya bila ada. Build yang tidak berhasil menunjukkan kodenya dan langkah berikutnya.

| Status                                 | Artinya                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Dikirim ke GitHub                      | dPanel meminta GitHub memulai build.                                                                                  |
| Menunggu persetujuan                   | Environment GitHub memerlukan seseorang menyetujui run di GitHub.                                                     |
| Dimulai, Sedang dibangun               | Build sedang berjalan di GitHub.                                                                                      |
| Berhasil dibangun                      | Build selesai.                                                                                                        |
| Gagal                                  | Salah satu langkah build Anda gagal. **Langkah yang gagal** dan **Tampilkan baris terakhir log** menunjukkan di mana. |
| Berhenti merespons, Terlalu lama       | GitHub berhenti melapor, atau build melewati batas waktu.                                                             |
| Digantikan oleh deploy yang lebih baru | Anda deploy lagi sebelum build ini selesai.                                                                           |

Dari terminal, `dnocs application remote-builds --id <ID aplikasi>` menampilkan build yang sama beserta apa yang dilakukan setiap deploy dengannya; lihat [Lewat terminal](#lewat-terminal).

[Batas waktu build](./build-timeout.md) aplikasi juga berlaku di GitHub.

## Jika GitHub tidak bisa membangun

Kadang deploy tidak bisa memakai build dari GitHub: GitHub sedang gangguan, file workflow tidak ada, tidak ada mesin yang mengambil build dalam 3 menit, aplikasi GitHub dPanel tidak punya izin yang diperlukan, build gagal di luar langkah build Anda sendiri (misalnya saat mengunggah), atau server menolak memasang build yang diunduh. **Jika GitHub tidak bisa membangun** menentukan apa yang terjadi:

| Pilihan                           | Yang terjadi                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Build di server saja** (bawaan) | Deploy tetap berjalan dan server Anda membangun aplikasi, seperti sebelumnya.                           |
| **Hentikan deploy**               | Tidak ada yang berubah di server Anda, dan versi saat ini tetap berjalan. Deploy menjelaskan alasannya. |

Apa pun pilihannya, dPanel tidak pernah beralih diam-diam. Log deploy menjelaskan mengapa build dari GitHub tidak dipakai, dengan kode singkat dan tautan ke run di GitHub, dan `dnocs application deploy` diakhiri baris `Build:` yang menyebutkan asal build atau mengapa server yang membangunnya.

Langkah build yang gagal tidak pernah dipindah ke server: di sana juga akan gagal. Perbaiki langkahnya di repositori Anda lalu deploy lagi.

## Dibangun untuk server Anda

Build harus cocok dengan server tempat ia berjalan. dPanel memberi tahu GitHub seperti apa server Anda, lalu membangun untuk itu:

- **sistem operasi** beserta **distribusi Linux** dan versinya, misalnya Ubuntu 24.04;
- **jenis prosesor**: `amd64` (Intel atau AMD) atau `arm64` (ARM, misalnya AWS Graviton atau Raspberry Pi);
- **pustaka C** (C library), misalnya `glibc` 2.39.

Build berjalan di mesin GitHub dengan jenis prosesor yang sama, di dalam container distribusi server Anda, di path folder yang sama dan sebagai pengguna dengan nama yang sama seperti di server Anda. Jadi program yang dikompilasi, atau paket yang punya bagian native, berjalan di server Anda sama seperti jika server sendiri yang membangunnya. Sebelum memasang, server memeriksa bahwa setiap program di dalam build dibuat untuk prosesornya dan menemukan pustaka yang dibutuhkannya.

Langkah build Anda bisa membaca fakta ini sebagai variabel `DPANEL_TARGET_*`, sama dengan yang didapat build di server, dan `DPANEL_BUILD_ENVIRONMENT` berisi `github_actions` atau `server`. Lihat [Variabel yang ditambahkan dPanel ke setiap build](./environment-variables.md#variabel-yang-ditambahkan-dpanel-ke-setiap-build).

## Repositori Anda yang memegang build

dPanel tidak menambahkan apa pun ke build Anda. GitHub menjalankan langkah build yang sama, di folder yang sama, dengan variabel build-time yang sama seperti di server, dan dPanel tidak pernah menambah, menghapus, atau mengubah urutan langkah. Runtime bahasa yang dideklarasikan aplikasi Anda dipasang dengan versi yang sama seperti di server. Karena itulah fitur ini bekerja untuk bahasa atau framework apa pun.

Jika build Anda memerlukan alat tambahan, pasang di langkah build Anda sendiri, seperti yang Anda lakukan di server. Misalnya, build yang hanya memanggil skrip di repositori:

```bash
#!/bin/sh
# scripts/build.sh, dijalankan sebagai langkah build aplikasi
set -eu
echo "Membangun di $DPANEL_BUILD_ENVIRONMENT untuk $DPANEL_TARGET_OS/$DPANEL_TARGET_ARCH"
./scripts/install-dependencies.sh
./scripts/compile.sh
```

Perintah jalan tetap berjalan di server Anda, persis seperti sebelumnya.

## Lewat terminal

[CLI dnocs](../ai/ai-in-the-terminal.md) (v0.1.45 atau lebih baru) mengubah pengaturan yang sama dengan `dnocs application update`:

```bash
dnocs application update --id 76                                    # tampilkan pengaturan dan status workflow
dnocs application update --id 76 --build-on github-actions --workflow-pr
dnocs application update --id 76 --build-fallback none              # hentikan deploy saat GitHub tidak bisa membangun
dnocs application update --id 76 --print-workflow > .github/workflows/dpanel-build.yml
dnocs application update --id 76 --build-on server                  # kembali build di server
dnocs application remote-builds --id 76                             # build terbaru di GitHub Actions
dnocs application remote-builds --id 76 --build-id rb_d4c3b2a1      # satu build, dengan seluruh potongan log-nya
```

- `--workflow-pr` meminta aplikasi GitHub dPanel membuka pull request. Jika tidak diizinkan, jawabannya menyebutkan hal itu; pakai `--print-workflow` untuk mendapatkan file lalu commit sendiri.
- `--build-fallback server` (bawaan) atau `none` adalah pilihan yang sama dengan **Jika GitHub tidak bisa membangun**.
- `remote-builds` menampilkan status setiap build, platform server tujuannya, ukuran, commit, dan run di GitHub, serta apa yang dilakukan setiap deploy dengannya: dibangun di GitHub, beralih ke server, dihentikan, atau digantikan deploy yang lebih baru. Build yang tidak berhasil juga menampilkan langkah yang gagal, kodenya, dan baris terakhir log-nya. Tambahkan `--json` untuk skrip, atau `--artifact-id <ID build>` untuk build yang dibuat bagi satu build di tab **Rilis**.
- Opsi untuk organisasi yang ketat ada di bawah: `--build-runner`, `--build-environment`, `--build-action`, dan `--build-allow-workflow`.

Aturannya sama dengan di aplikasi web: admin ruang kerja, dan akun GitHub terhubung yang menjadi admin repositori.

## Untuk organisasi yang mengutamakan keamanan

Bagian ini untuk orang yang meninjau apa yang berjalan di organisasi GitHub Anda. Semua yang diperlukan dPanel terlihat di repositori Anda sendiri.

### Yang harus diizinkan organisasi GitHub Anda

Bagian **Tempat build berjalan** punya daftar bernama **Yang harus diizinkan organisasi GitHub Anda**, ditulis untuk repositori dan opsi Anda, sehingga bisa Anda tempel ke tinjauan keamanan. Organisasi dengan aturan ketat memblokir sebagian dari ini secara bawaan; minta pemilik organisasi mengizinkannya sebelum build pertama. Isinya misalnya:

- Aplikasi GitHub dPanel terpasang di organisasi Anda dengan akses ke repositori ini, termasuk isinya (aplikasi ini membuat dan menghapus draft release yang menyimpan build).
- GitHub Actions diizinkan untuk repositori ini.
- Workflow boleh memakai action `dPanel-ID/build-action` pada satu commit yang pasti, atau salinan Anda sendiri.

Jika Anda memakai runner sendiri atau environment GitHub (lihat di bawah), keduanya juga harus ada.

### Yang berjalan

- **File workflow** di repositori Anda. File ini hanya berjalan saat dPanel meminta build; push dan pull request tidak pernah memulainya.
- **Langkah build dari dPanel**, [dPanel-ID/build-action](https://github.com/dPanel-ID/build-action): action publik dan open source (Apache-2.0), dikunci ke commit lengkap 40 karakter, sehingga Anda bisa meninjau persis kode yang berjalan. Isinya satu skrip shell yang memakai alat umum, tanpa action lain.
- **Image container** distribusi server Anda, misalnya `ubuntu:24.04`, dari registry publiknya, beserta paket bawaan distribusi itu dan runtime bahasa yang dideklarasikan aplikasi Anda.
- **Langkah build Anda sendiri.**

### Izin

Workflow hanya meminta dua izin:

| Izin              | Untuk apa                                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `contents: write` | Mengambil commit, dan mengunggah build ke draft release yang dibuat dPanel. GitHub hanya mengizinkan unggahan ke release dengan izin ini. |
| `id-token: write` | Mendapat token GitHub berumur pendek yang membuktikan run itu ke dPanel.                                                                  |

**Arti `contents: write`.** Selama job berjalan, tokennya sebenarnya juga bisa melakukan push commit dan tag atau mengubah release di repositori. Langkah build dari dPanel memakainya untuk tepat dua hal: mengambil commit, dan satu unggahan ke draft release yang dibuat dPanel, setelah memeriksa bahwa alamatnya memang release itu di repositori ini. Langkah ini tidak pernah melakukan push, tidak pernah membuat, mengubah, atau menghapus release, tag, atau file lain, dan tidak pernah memanggil repositori lain. Token berakhir saat job selesai.

Yang menjaganya tetap terkendali, dan yang bisa ditambahkan organisasi yang ketat:

- Workflow hanya berjalan saat dPanel memulainya untuk deploy repositori ini, tidak pernah saat push atau pull request, jadi fork tidak pernah mendapat tokennya.
- Langkah build dikunci ke commit lengkap, atau berupa salinan Anda sendiri yang sudah ditinjau, jadi kode yang memegang token persis kode yang Anda tinjau.
- Langkah build adalah milik repositori Anda sendiri: siapa pun yang bisa mengubahnya sudah bisa melakukan push ke repositori.
- Branch protection dan ruleset tetap berlaku untuk token job, jadi token itu tidak bisa melewatinya.
- Environment GitHub dengan reviewer wajib atau branch yang diizinkan bisa menyaring setiap run. Lihat [Persetujuan dengan environment GitHub](#persetujuan-dengan-environment-github).

### Tidak ada rahasia di repositori Anda

Tidak ada yang disimpan di repositori selain file workflow: tidak ada password, token, atau kunci dPanel. Setiap run membuktikan dirinya dengan token berumur pendek yang ditandatangani GitHub untuk run itu, dan dPanel hanya menerima run dari repositori Anda, file workflow Anda, dan build yang dimulai dPanel sendiri, satu kali saja.

Variabel build-time Anda hanya berpindah dari dPanel ke run, disembunyikan di log run, dan tidak pernah dikirim balik atau dikemas ke dalam build. Nilai yang Anda ubah sebelum mencetaknya, misalnya base64 atau bagian dari URL, tidak lagi tersembunyi, jadi jangan mencetak rahasia di langkah build Anda. Di repositori publik, semua orang bisa membaca log run.

### Yang keluar dari organisasi Anda

| Data                                                               | Dikirim ke                                                                                   | Kapan              |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------ |
| Kode sumber Anda                                                   | Tidak ke tempat baru: hanya diambil di runner                                                |                    |
| Token run yang ditandatangani GitHub                               | dPanel                                                                                       | Setiap panggilan   |
| Sistem dan jenis prosesor runner                                   | dPanel                                                                                       | Di awal            |
| Nama dan status langkah                                            | dPanel                                                                                       | Selama build       |
| 50 baris terakhir langkah yang gagal, dengan rahasia disembunyikan | dPanel                                                                                       | Saat langkah gagal |
| Ukuran dan checksum build                                          | dPanel                                                                                       | Di akhir           |
| Aplikasi hasil build                                               | Draft release di repositori Anda sendiri, disimpan sampai Anda menghapus build itu di dPanel | Di akhir           |

Server Anda lalu mengunduh build dari GitHub dan memeriksa checksum-nya. Jika server Anda hanya boleh menghubungi alamat tertentu, izinkan `api.github.com` dan `release-assets.githubusercontent.com` di port 443.

### Mengunci, fork, atau mirror action

- **Dikunci ke commit lengkap** (bawaan, **Langkah build dari dPanel**): ini sudah memenuhi kebijakan "require actions to be pinned to a full-length commit SHA". Versi yang lebih baru hanya sampai ke Anda sebagai pull request baru atau file baru untuk disalin, yang Anda tinjau.
- **Salinan Anda sendiri**: jika organisasi Anda hanya mengizinkan action milik sendiri, fork atau mirror [dPanel-ID/build-action](https://github.com/dPanel-ID/build-action) ke organisasi Anda lalu tinjau. Di **Opsi lanjutan → Langkah build yang dipakai workflow**, pilih **Salinan Anda sendiri** dan tulis `owner/repository@` diikuti commit lengkap 40 karakter, lalu tambahkan file workflow yang baru. Dari terminal: `--build-action org-anda/build-action@<commit>`. Mirror tidak memerlukan apa pun dari dPanel-ID saat berjalan.

Untuk menemukan commit lengkap sebuah rilis: `git ls-remote https://github.com/dPanel-ID/build-action refs/tags/<tag>`, lalu pakai ke-40 karakternya.

### Runner self-hosted

Runner adalah mesin yang dipakai GitHub untuk menjalankan build. dPanel memilih runner standar GitHub yang cocok dengan prosesor server Anda (`ubuntu-24.04` untuk `amd64`, `ubuntu-24.04-arm` untuk `arm64`). Untuk memakai mesin sendiri, isi **Opsi lanjutan → Runner** untuk setiap jenis prosesor, misalnya `["self-hosted", "linux", "arm64"]`. Dari terminal: `--build-runner arm64='["self-hosted","linux","arm64"]'`, dan `--build-runner arm64=` kembali ke runner GitHub.

Runner self-hosted memerlukan Linux dengan Docker (atau alat yang kompatibel dengan Docker), `bash`, `curl`, `jq`, `git`, GNU `tar`, `sha256sum`, dan `timeout`, serta akses jaringan ke dPanel, GitHub (untuk mengambil kode dan mengunggah build), registry container, mirror paket distribusi Anda, dan situs unduhan runtime bahasa Anda.

### Persetujuan dengan environment GitHub

Agar setiap build harus disetujui seseorang, buat environment GitHub dengan reviewer wajib di repositori, lalu tulis namanya di **Opsi lanjutan → Environment GitHub** (terminal: `--build-environment <nama>`), dan tambahkan file workflow yang diperbarui. Setiap deploy lalu menunggu di GitHub dengan status **Menunggu persetujuan** sampai reviewer menyetujuinya. Jika organisasi Anda menjalankan reusable workflow bersama, izinkan dengan `--build-allow-workflow owner/repo/.github/workflows/<file>.yml@<ref>`.

## Pemecahan masalah

### Saat penyimpanan atau penambahan workflow ditolak

| Pesannya menyebut                                                          | Yang perlu dilakukan                                                                                                                                          |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Minta admin workspace ini                                                  | Hanya admin ruang kerja yang bisa mengubah tempat build berjalan. Minta salah satunya.                                                                        |
| Build di GitHub Actions masih akses awal                                   | Minta dukungan dPanel menambahkan ruang kerja Anda.                                                                                                           |
| Hanya aplikasi dari repository GitHub yang bisa dibangun di GitHub Actions | Tetap build di server Anda.                                                                                                                                   |
| Pasang aplikasi GitHub dPanel                                              | Tekan **Buka aplikasi GitHub dPanel di GitHub** dan pasang di akun atau organisasi pemilik repositori, lalu simpan lagi.                                      |
| Beri akses ke repository ini                                               | Di pengaturan aplikasi GitHub dPanel di GitHub, tambahkan repositori ini, lalu simpan lagi.                                                                   |
| Hubungkan akun GitHub yang menjadi admin repository                        | Tekan **Hubungkan akun GitHub Anda** dan masuk dengan akun yang menjadi admin repositori. Lihat [Menghubungkan GitHub](../getting-started/connect-github.md). |
| Minta admin repository di GitHub                                           | Akun GitHub Anda bukan admin repositori. Minta salah satu admin melakukan perubahan di dPanel.                                                                |
| Minta orang yang bisa push ke repository                                   | Pull request memerlukan akses push. Minta orang yang punya, atau pakai **Tampilkan file untuk ditambahkan sendiri**.                                          |
| Periksa nilai di Opsi lanjutan                                             | Daftar runner, nama environment, atau salinan action tidak ditulis dengan benar. Kolomnya menjelaskan cara memperbaikinya.                                    |
| GitHub tidak menjawab, atau repository berubah                             | Coba lagi sebentar lagi.                                                                                                                                      |

### Saat build di GitHub tidak selesai

| Yang Anda lihat                                     | Yang perlu dilakukan                                                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| File workflow tidak ada                             | Tambahkan file dari **Pengaturan**, di branch utama dan branch yang Anda deploy.                                          |
| Aplikasi perlu akses ke GitHub Actions              | Beri aplikasi GitHub dPanel akses ke GitHub Actions dan isi repositori ini, di GitHub.                                    |
| File workflow yang lebih baru diperlukan            | Tekan **Perbarui workflow lewat pull request**, atau salin file baru lewat **Tampilkan file workflow**, lalu deploy lagi. |
| Server tidak memasang build                         | Log deploy menyebutkan alasan dari server. Pastikan server bisa menghubungi GitHub, lalu deploy lagi.                     |
| GitHub Actions dimatikan                            | Nyalakan GitHub Actions di pengaturan repositori di GitHub.                                                               |
| Tidak ada runner yang mengambil build dalam 3 menit | Pastikan label runner cocok dengan runner yang Anda punya, dan akun masih punya menit GitHub Actions.                     |
| Menunggu persetujuan, atau persetujuan habis waktu  | Setujui run environment GitHub di GitHub.                                                                                 |
| Salah satu langkah build Anda gagal                 | Buka **Tampilkan baris terakhir log** atau **Buka run di GitHub**, perbaiki langkahnya di repositori, lalu deploy lagi.   |
| Terlalu lama                                        | Naikkan [batas waktu build](./build-timeout.md) atau percepat build.                                                      |
| GitHub tidak bisa membangun untuk sistem server ini | Pilih **Di server Anda** untuk aplikasi ini.                                                                              |
| Repository berubah                                  | Simpan lagi tempat build di **Pengaturan**.                                                                               |

## Biaya

Build di GitHub Actions memakai **menit GitHub Actions** milik akun atau organisasi pemilik repositori, sesuai paket GitHub Anda. Setiap build baru berjalan sekali per platform server, dan rilis ulang atau rollback dari build yang sudah ada tidak memakai menit. Build disimpan sebagai file release, yang tidak dihitung ke penyimpanan GitHub Actions. Build di runner self-hosted milik Anda tidak memakai menit runner GitHub, dan deploy yang beralih ke server juga tidak memakainya.

## Pertanyaan yang sering diajukan

### Apakah saya harus mengubah langkah build?

Tidak. GitHub menjalankan langkah build yang sudah dimiliki aplikasi Anda, dengan urutan yang sama. Repositori Anda tetap yang menentukan cara aplikasi dibangun dan dijalankan.

### Bagaimana cara kembali build di server?

Pilih **Di server Anda** di **Tempat build berjalan** lalu tekan **Simpan tempat build**, atau jalankan `dnocs application update --id <id> --build-on server`. Deploy berikutnya dibangun di server. File workflow boleh dibiarkan di repositori atau dihapus.

### Apa yang terjadi jika saya mengganti repositori aplikasi?

Aplikasi kembali ke **Di server Anda**, karena konfirmasi GitHub tadi milik repositori lama. Nyalakan lagi GitHub Actions untuk repositori yang baru.

### Apakah dPanel melihat kode sumber saya?

dPanel tidak mendapat salinan baru. GitHub mengambil kode di runner-nya, dan hasil build masuk ke draft release di repositori Anda sendiri lalu ke server Anda. dPanel menerima status, ukuran, dan checksum build, serta baris terakhir log saat sebuah langkah gagal.
