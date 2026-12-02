---
title: Menghubungkan GitHub
description: Hubungkan GitHub ke dPanel agar dPanel bisa membaca repositori Anda dan deploy aplikasi dari GitHub, termasuk repositori milik organisasi GitHub.
sidebar_position: 4
sidebar_icon: git-branch
---

dPanel men-deploy aplikasi dari repositori GitHub, jadi sebelum aplikasi pertama Anda, tautkan dulu akun GitHub. Cukup sekali untuk setiap akun dPanel. Setelah itu dPanel menampilkan setiap repositori dan branch yang bisa dibaca oleh akun tersebut dan oleh organisasi GitHub tempat Anda memasang GitHub App dnocs-id.

## Yang perlu disiapkan

- Akun GitHub yang bisa membaca repositori yang ingin Anda deploy.
- Untuk repositori milik organisasi: izin memasang GitHub App di organisasi itu, atau rekan yang punya izin tersebut.

## Menghubungkan

1. Buka **Aplikasi** di sidebar.
2. Tekan **Hubungkan GitHub** di bagian atas halaman.
3. GitHub meminta Anda masuk dan menyetujui dPanel. Setujui.
4. Anda kembali ke dPanel. Tombolnya kini menampilkan login GitHub Anda dengan tanda centang.

Profil Anda menampilkan tautan yang sama di **Keamanan akun**: **Akun GitHub** berstatus **Terhubung**.

## Menambahkan organisasi GitHub

Pemilih repositori di **Buat Aplikasi** menampilkan akun Anda sendiri dan semua organisasi yang bisa dibaca dPanel.

1. Buka **Aplikasi**, lalu **Buat Aplikasi**.
2. Buka daftar **Tim GitHub**.
3. Kalau organisasinya belum ada, pilih **Tambah akun GitHub**. Pilihan ini membuka GitHub App dnocs-id di GitHub.
4. Pasang aplikasinya di organisasi tersebut, dan beri akses ke repositori yang Anda perlukan.
5. Kembali ke dPanel, organisasinya kini muncul di **Tim GitHub**.

## Kalau GitHub tidak lagi merespons

Token GitHub bisa kedaluwarsa. Ketika dPanel tidak bisa lagi memverifikasi akun Anda, Anda akan melihat salah satu dari ini:

- **Hubungkan ulang GitHub** di halaman Aplikasi.
- Banner di halaman aplikasi bahwa sesi GitHub kedaluwarsa, dengan tombol **Login ulang GitHub**.
- Di daftar branch: GitHub tidak dapat mengonfirmasi akun Anda.

Tekan tombolnya dan masuk lagi ke GitHub. Tidak ada yang lain berubah. Aplikasi Anda tetap berjalan selama GitHub terputus; yang berhenti hanya pembacaan repositori dan branch.

## Langkah berikutnya

Buat aplikasi pertama Anda. Lihat [Cara kerja aplikasi](../applications/overview.md) dan [Membuat aplikasi](../applications/create-an-application.md).

Anda juga bisa bertanya kepada **Ask dPanel** repositori dan branch mana yang bisa dilihatnya, atau memintanya men-deploy salah satunya; lihat [Prompt cookbook](../ai/prompt-cookbook.md).

## Pertanyaan yang sering diajukan

### Apakah dPanel mengubah kode saya di GitHub?

Tidak. dPanel hanya membaca repositori dan branch Anda untuk membangunnya. dPanel tidak melakukan push. Jika Anda memilih [build di GitHub Actions](../applications/build-on-github-actions.md), dPanel bisa membuka pull request yang menambahkan satu file workflow, dan Anda yang memutuskan untuk me-merge-nya atau tidak.

### Apakah GitHub harus dihubungkan di setiap ruang kerja?

Tidak, cukup sekali per akun dPanel. Semua ruang kerja yang Anda ikuti memakai tautan yang sama.

### Repositori saya privat. Bisakah dPanel men-deploy-nya?

Bisa, selama akun GitHub yang Anda hubungkan, atau GitHub App dnocs-id di organisasi tersebut, bisa membacanya.

### Apa yang terjadi pada aplikasi saya kalau GitHub terputus?

Aplikasi tetap berjalan. Hanya pembacaan repositori dan branch yang berhenti, jadi Anda tidak bisa memulai build baru sampai GitHub terhubung lagi.
