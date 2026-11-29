---
title: Worker VM
description: Jalankan job dPanel di server atau VM Anda sendiri. Tambahkan worker VM di dPanel lalu pasang di salah satu server Anda dengan satu tombol, atau jalankan satu perintah di mesin lain.
sidebar_position: 3
sidebar_icon: server
---

Worker VM adalah server atau VM (virtual machine: komputer yang disewa atau dijalankan secara perangkat lunak) yang mengambil job workspace dPanel Anda. Worker ini berjalan terus, meminta job ke dPanel, dan menjalankannya ke server Anda lewat SSH. Gunakan saat server yang terhubung lewat SSH hanya bisa dijangkau dari jaringan Anda sendiri.

:::tip[Server di balik router tidak butuh worker]
Kalau server Anda ada di rumah atau di balik router, cara yang lebih mudah adalah [menghubungkannya dengan agen dPanel](../servers/register-a-private-machine.md). Job-nya lalu berjalan di server itu sendiri, dan Anda tidak butuh worker VM.
:::

Ada dua cara memasangnya:

- **Pasang di server** (paling mudah): pilih salah satu server Anda yang sudah menjalankan dPanel Agent, lalu dPanel memasang worker di sana. Tidak ada yang perlu disalin atau diketik.
- **Salin perintah**: untuk mesin lain, jalankan satu perintah di mesin itu.

## Sebelum mulai

- Server atau VM Linux dengan systemd, 64-bit (x86_64 atau arm64): Ubuntu 22.04 atau 24.04, atau Debian 12, sudah diuji. Minimal memori 1 GB dan ruang disk kosong 3 GB.
- Mesin bisa menjangkau server Anda lewat SSH, dan internet lewat HTTPS (port 443): `https://pawon.devetek.app`, GitHub, dan indeks paket Python. Tidak ada yang perlu masuk ke mesin: worker yang menghubungi keluar.
- Untuk **Pasang di server**: server ada di workspace yang sama dan dPanel Agent-nya online (server menampilkan **Agent online**). Jika agent perlu diperbarui, perbarui dulu dari halaman server.
- Untuk **Salin perintah**: Anda bisa menjalankan perintah sebagai root di mesin itu (dengan `sudo`, atau sebagai user root).

Anda tidak perlu menambahkan kunci SSH: dPanel memberi worker akses SSH ke server Anda pada setiap job.

## 1. Tambahkan worker di dPanel

1. Buka **Profil** untuk workspace pribadi, atau halaman tim Anda.
2. Di **Worker**, tekan **Tambah worker** dan pilih **VM**.
3. **Nama**: misalnya "VM Kantor".
4. **ID executor**: 2 sampai 63 huruf kecil, angka atau tanda hubung, misalnya `office-vm-01`. ID ini juga menjadi nama service di mesin.
5. Tekan **Tambah worker**.

![Dialog Add worker pada tab VM, dengan Name Office VM dan Executor ID office-vm-01](../../assets/workers/add-vm-worker.webp 'Add worker → VM, sudah diisi.')

Lalu dPanel menanyakan di mana worker dipasang, dengan dua tab: **Pasang di server** dan **Salin perintah**.

## 2. Pasang worker

### Di salah satu server Anda

1. Tetap di **Pasang di server**.
2. Pilih servernya. Hanya server yang agent-nya online yang bisa dipilih; yang lain menyebut alasannya (misalnya **Agent tidak melapor**).
3. Opsional: **Job sekaligus**, dari 1 sampai 16, agar worker menjalankan beberapa job bersamaan. Kosongkan untuk satu per satu.
4. Tekan **Pasang di server ini**.

dPanel Agent di server mengunduh installer dan menjalankannya untuk Anda. Dialog mengikuti prosesnya: **Memasang**, lalu **Menyalakan**, lalu **Terhubung**. Pemasangan pertama butuh sekitar 3 menit. Dialog boleh ditutup; waktu **Terakhir terlihat** worker di daftar **Worker** menunjukkan kapan worker sudah berjalan.

Dari terminal, pemasangan yang sama cukup satu perintah, yang menunggu sampai worker terhubung:

```bash
dnocs worker add --type vm --name office --executor-id office-01 --server-id 12
```

ID server bisa dilihat dengan `dnocs server list`.

### Di mesin lain: jalankan satu perintah

Untuk mesin tanpa dPanel Agent, pilih **Salin perintah**. dPanel menampilkan satu perintah, misalnya:

```bash
curl -fsSL https://pawon.devetek.app/api/v2/worker/install.sh | sudo bash -s -- --code dwe_...
```

Perintah ini hanya bisa dipakai **sekali, selama 2 jam**. Biarkan dialognya terbuka: dialog itu mengikuti proses pemasangan.

Tempel perintah itu di terminal mesin. Perintah ini:

1. memeriksa mesin (Linux, systemd, 64-bit, akses HTTPS) dan memasang beberapa paket sistem yang dibutuhkan;
2. membuat user sistem `dpanel-worker` dan lingkungan Python tersendiri berisi Ansible di `/opt/dpanel/vm-worker`, sehingga Python bawaan sistem tidak diubah;
3. mengunduh worker dan memeriksa checksum-nya, lalu menyiapkan koleksi Ansible yang dibutuhkan modul dPanel;
4. menyimpan pengaturan worker, termasuk tokennya, di `/etc/dpanel/worker/<executor ID>.env`, yang hanya bisa dibaca root. Token tidak pernah ditampilkan;
5. menyalakan service `dpanel-worker@<executor ID>` dan menunggu sampai terhubung.

Perintah selesai dengan **Done: the dPanel worker office-vm-01 is connected and takes jobs.** Pada saat yang sama dialog di dPanel berubah menjadi **Terhubung**. Pemasangan pertama butuh sekitar 3 menit, sebagian besar untuk paket Python.

Bentuk lain dari perintah yang sama ada di **Sudah root, atau tidak ada curl?** di dialog. Jika login sebagai root, hilangkan `sudo`:

```bash
curl -fsSL https://pawon.devetek.app/api/v2/worker/install.sh | bash -s -- --code dwe_...
```

Di mesin yang punya wget tetapi tidak punya curl, sebagai root:

```bash
wget -qO- https://pawon.devetek.app/api/v2/worker/install.sh | bash -s -- --code dwe_...
```

:::tip[Menjalankan beberapa job sekaligus]
Tambahkan `--slots 3` di akhir perintah agar worker ini menjalankan tiga job sekaligus (1 sampai 16).
:::

### Apa yang dilakukan installer

Kedua cara menjalankan installer yang sama. Di server, agent yang menjalankannya untuk Anda; kode pemasangan dikirim dPanel langsung ke agent dan tidak pernah ditampilkan.

## 3. Beralih ke private workers

Di **Worker**, pilih **Worker privat** dan konfirmasi. Dari terminal: `dnocs worker mode private`.

![Kartu Workers yang menampilkan worker VM office-vm-01 dan worker workflow GitHub acme/dpanel-workers, dengan opsi Private workers di sebelah Shared workers](../../assets/workers/worker-list.webp 'Worker Anda tampil di bawah pilihan mode. Pilih Private workers agar job dikirim ke worker tersebut.')

## Upgrade, ubah, atau hapus

Semua perintah ini dijalankan di mesin. Upgrade semua worker di mesin ke versi terbaru:

```bash
curl -fsSL https://pawon.devetek.app/api/v2/worker/install.sh | sudo bash
```

Ubah berapa job yang dijalankan tiap worker sekaligus:

```bash
curl -fsSL https://pawon.devetek.app/api/v2/worker/install.sh | sudo bash -s -- --slots 2
```

Hapus satu worker, atau tanpa `--name` untuk menghapus semua worker beserta berkasnya:

```bash
curl -fsSL https://pawon.devetek.app/api/v2/worker/install.sh | sudo bash -s -- --uninstall --name office-vm-01
```

Upgrade mempertahankan pengaturan dan token tiap worker, dan hanya me-restart worker jika ada yang berubah. Restart menghentikan job yang sedang berjalan, jadi lakukan upgrade saat tidak ada job. Setelah menghapus worker dari mesin, hapus juga di dPanel (**Worker** → ikon tempat sampah), yang sekaligus membuat tokennya tidak berlaku.

Satu mesin bisa menjalankan beberapa worker: tambahkan masing-masing di dPanel lalu jalankan perintahnya di mesin yang sama. Masing-masing mendapat service sendiri, `dpanel-worker@<executor ID>`.

## Memindahkan atau memasang ulang worker

Tekan **Pasang** pada worker di daftar **Worker**. Pilih **Pasang di server** lalu pilih servernya (atau jalankan `dnocs worker install --id <worker ID> --server-id <server ID>`), atau pilih **Salin perintah** lalu jalankan perintah baru itu di mesin (atau `dnocs worker install-command --id <worker ID>`). Worker mendapat token baru, sehingga salinan yang masih berjalan di tempat lain berhenti menerima job; hentikan di sana dengan `--uninstall`.

## Memeriksa worker

| Untuk melihat           | Jalankan di mesin                                 |
| ----------------------- | ------------------------------------------------- |
| Apakah worker berjalan  | `systemctl status dpanel-worker@office-vm-01`     |
| Log-nya                 | `journalctl -u dpanel-worker@office-vm-01 -n 100` |
| Log-nya secara langsung | `journalctl -u dpanel-worker@office-vm-01 -f`     |

Di dPanel, waktu **Terakhir terlihat** worker diperbarui selama worker meminta job.

## Pemecahan masalah

Saat pemasangan berhenti, dialog di dPanel menampilkan alasannya (perintahnya juga mencetaknya). Perbaiki, lalu tekan **Coba lagi** untuk pemasangan di server, atau jalankan perintah yang sama lagi; jika sudah lewat 2 jam, tekan **Pasang** pada worker untuk mendapat yang baru. Dari terminal, `dnocs worker install-status --id <worker ID>` menampilkan sejauh mana pemasangan terakhir.

| Saat memasang di server                          | Yang harus dilakukan                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| The server's dPanel Agent is not connected       | Tunggu sampai server menampilkan **Agent online**, atau restart agent di server, lalu coba lagi. |
| The server's dPanel Agent is too old             | Perbarui agent dari halaman server, lalu coba lagi.                                              |
| The agent on this server does not run as root    | Pasang dengan **Salin perintah**, sebagai root di mesin.                                         |
| The server was not found in this workspace       | Pilih server dari workspace tempat worker itu berada.                                            |
| Another worker is being installed on this server | Tunggu sampai pemasangan itu selesai, lalu coba lagi.                                            |

| Pesan                                                                    | Yang harus dilakukan                                                                                                                                                                                     |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The command was not run as root                                          | Jalankan dengan `sudo`, atau jadi root dengan `sudo -i` atau `su -` lalu pakai bentuk root.                                                                                                              |
| The machine does not run systemd                                         | Gunakan server atau VM penuh. Container tanpa systemd tidak didukung. Di Windows, gunakan VM Linux.                                                                                                      |
| The machine is not 64-bit                                                | Gunakan sistem x86_64 atau arm64. Di Raspberry Pi, pasang Raspberry Pi OS 64-bit.                                                                                                                        |
| A required tool is missing and could not be installed                    | Pasang `curl`, `git`, `python3`, `python3-venv`, `openssh-client` dan `libsodium23` dengan package manager sistem (misalnya `sudo apt-get install -y curl git python3-venv openssh-client libsodium23`). |
| The machine cannot reach dPanel or GitHub over HTTPS                     | Izinkan HTTPS keluar (port 443) ke `pawon.devetek.app`, `raw.githubusercontent.com`, `github.com` dan `pypi.org`. Periksa proxy atau firewall.                                                           |
| dPanel did not accept the install code                                   | Perintah sudah dipakai atau lebih tua dari 2 jam. Tekan **Pasang** pada worker untuk mendapat yang baru.                                                                                                 |
| Python 3.10 or newer with venv could not be installed                    | Gunakan Ubuntu 22.04 atau lebih baru, atau Debian 12 atau lebih baru. Pesan pip di atas error menyebut paket mana yang gagal.                                                                            |
| The dPanel worker could not be downloaded, or failed its integrity check | Unduhan terputus karena masalah jaringan. Jalankan perintahnya lagi.                                                                                                                                     |
| The worker service did not start                                         | Baca `journalctl -u dpanel-worker@<executor ID> -n 100`. Lalu jalankan perintahnya lagi.                                                                                                                 |
| The worker started but has not connected to dPanel                       | Mesin sempat menjangkau dPanel saat pemasangan, jadi biasanya ini proxy atau firewall yang memutus koneksi panjang. Periksa log-nya; worker terus mencoba sendiri.                                       |

Installer menyiapkan koleksi Ansible yang dibutuhkan modul dPanel, sehingga job pertama langsung mulai. Jika installer tidak sempat menyiapkannya, job pertama menyiapkannya sekali lalu menyimpannya, dan butuh beberapa menit lebih lama.

## Memasang secara manual

Jika Anda ingin menyiapkan service sendiri, jalankan `dnocs worker add --type vm --name office --executor-id office-01 --show-token`. Perintah ini menampilkan token dan pengaturan executor; simpan di berkas environment yang hanya bisa dibaca root, lalu jalankan `dpanelprod-executor` dari [dPanel-ID/artifacts](https://github.com/dPanel-ID/artifacts/tree/main/executor) sebagai service, dengan Ansible core 2.16 di `PATH`-nya. **Token baru** pada worker mengganti tokennya; token lama langsung berhenti berlaku.

## Pertanyaan yang sering diajukan

### Mesin apa yang bisa menjadi worker VM?

Server atau VM Linux apa pun dengan systemd, x86_64 atau arm64, yang bisa menjangkau server Anda lewat SSH dan internet lewat HTTPS. Ubuntu 22.04 atau 24.04 dan Debian 12 sudah diuji. Mesin boleh berada di dalam jaringan privat Anda.

### Apakah perintah ini membuka port atau menambahkan kunci SSH?

Tidak. Worker menghubungi dPanel keluar lewat HTTPS. Tidak ada yang masuk, dan tidak ada kunci yang ditambahkan ke mesin.

### Di mana tokennya?

Di `/etc/dpanel/worker/<executor ID>.env`, yang hanya bisa dibaca root. Perintah tidak pernah menampilkannya, dan dPanel hanya menyimpan sidik jarinya.

### Bisakah saya menambahkan worker VM dari terminal?

Bisa. `dnocs worker add --type vm --name office --executor-id office-01 --server-id 12` memasangnya di server Anda dan menunggu sampai terhubung. Tanpa `--server-id`, perintah ini menampilkan perintah pemasangan; `dnocs worker install-command --id <worker ID>` menampilkan perintah baru.

### Apakah kode pemasangan pernah ditampilkan saat memasang di server?

Tidak. dPanel hanya memberikannya ke agent di server Anda, yang meneruskannya ke installer. Kode itu tidak tampil di dPanel, di terminal, atau di log mana pun.

### Apa yang terjadi saat saya menghapus worker VM?

Worker berhenti menerima job dan tokennya tidak berlaku lagi. Hapus juga dari mesin dengan `--uninstall` (lihat [Upgrade, ubah, atau hapus](#upgrade-ubah-atau-hapus)).
