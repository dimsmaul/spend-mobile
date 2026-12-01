# Spend: Setup End to End

Panduan menyiapkan Spend dari nol: database, server, app mobile, build APK, CI/CD, dan semua key.

> **Dokumen ini tidak memuat nilai key apa pun.** Isinya nama key, cara mendapatkannya, dan tempat
> menyimpannya. Jangan menulis nilai asli di sini, di chat, atau di commit.

Ganti penanda `****...****` dengan nilai milikmu. Semua command untuk memasang key ada di
[3.6](#36-command-untuk-memasang-key).

## Daftar isi

1. [Gambaran sistem](#1-gambaran-sistem)
2. [Prasyarat](#2-prasyarat)
3. [Semua key](#3-semua-key)
4. [Supabase](#4-supabase)
5. [Menjalankan app di lokal](#5-menjalankan-app-di-lokal)
6. [Expo dan EAS](#6-expo-dan-eas)
7. [CI/CD GitHub Actions](#7-cicd-github-actions)
8. [Pengaturan dari dalam app](#8-pengaturan-dari-dalam-app)
9. [Web (Vercel)](#9-web-vercel)
10. [Checklist verifikasi](#10-checklist-verifikasi)
11. [Masalah yang sering muncul](#11-masalah-yang-sering-muncul)
12. [Keamanan](#12-keamanan)

---

## 1. Gambaran sistem

| Bagian | Repo / folder | Isi |
| --- | --- | --- |
| App mobile | `spend-mobile` (`mobile/`) | Expo SDK 58, expo-router, NativeWind |
| Web | `spend` (`spend/`) | Vite + React, di-deploy ke Vercel |
| Server | `spend/supabase/` | Edge Functions dan SQL |
| Database, auth, file | Supabase | Postgres, Auth, Storage |

| Edge Function | Fungsi | Verifikasi JWT |
| --- | --- | --- |
| `advisor` | Tanya jawab keuangan dengan AI | nyala |
| `receipt` | Merapikan teks struk (scan Cerdas dan share) | nyala |
| `members` | Undang, lihat, dan hapus anggota | nyala |
| `bot` | Pengaturan bot dari app | nyala |
| `ai` | Pilih provider AI dan simpan key | nyala |
| `bot-webhook` | Dipanggil Telegram, Discord, WhatsApp, dan jadwal pembersihan | **mati** |

`bot-webhook` tidak memakai JWT karena layanan chat tidak punya login Supabase. Setiap jalurnya
memeriksa secret, tanda tangan, atau kode sekali pakai sendiri.

**Semua anggota melihat data keuangan yang sama.** Data tidak dipisah per user.

---

## 2. Prasyarat

| Alat | Untuk |
| --- | --- |
| [Bun](https://bun.sh) | Install, test, menjalankan Expo |
| Node.js 22 | Dipakai EAS CLI |
| [Supabase CLI](https://supabase.com/docs/guides/cli) | Deploy Edge Functions |
| [GitHub CLI](https://cli.github.com) (opsional) | Secret dan release dari terminal |
| Expo Go di HP (SDK 58) | Preview tanpa build |

Akun yang dibutuhkan: Supabase, Expo, GitHub, serta OpenRouter atau Anthropic. Opsional: Vercel
(web), server SMTP (undangan email), Telegram, Discord, Meta (WhatsApp).

---

## 3. Semua key

### 3.1 App mobile

| Nama | Dari mana | Disimpan di |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API | `mobile/.env`, dan EAS environment `preview` + `production` |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase > Project Settings > API Keys (`sb_publishable_...`) | sama |

Semua yang berawalan `EXPO_PUBLIC_` **ikut masuk ke dalam APK** dan bisa dibaca siapa pun yang
memegang APK-nya. Jangan pernah mengisi secret key atau service role key di sana.

### 3.2 Build dan CI/CD

| Nama | Dari mana | Disimpan di |
| --- | --- | --- |
| `EXPO_TOKEN` | [expo.dev > Access tokens](https://expo.dev/settings/access-tokens) | GitHub repo `spend-mobile` > Actions secrets |
| Android keystore | Dibuat EAS pada build pertama | EAS credentials (**backup**, lihat 6.5) |
| Login EAS CLI | `bunx eas-cli login` | komputermu |
| Login Supabase CLI | `supabase login` | Keychain (macOS) |
| Login GitHub CLI | `gh auth login` | komputermu |

Bukan rahasia, tapi harus cocok dengan akunmu (ada di `mobile/app.json`): `owner`,
`extra.eas.projectId`, `updates.url`, dan `android.package`.

### 3.3 Edge Function secrets (Supabase > Edge Functions > Secrets)

| Nama | Wajib | Isi |
| --- | --- | --- |
| `ADVISOR_ALLOWED_EMAILS` | **ya**, untuk Advisor dan scan Cerdas | Email yang boleh memakai AI, dipisah koma. Kosong berarti tidak ada yang boleh |
| `OPENROUTER_API_KEY` | ya, kalau tidak mengisi key dari app | Key OpenRouter ([buat](https://openrouter.ai/settings/keys)) |
| `OPENROUTER_MODEL` | tidak | Default `deepseek/deepseek-v4.1-flash-1017`. Model harus bisa membaca gambar (untuk bot) |
| `BOT_TIMEZONE` | tidak | Default `Asia/Jakarta` |
| `WHATSAPP_GRAPH_VERSION` | tidak | Default `v26.0` |

Disediakan otomatis oleh Supabase, **tidak perlu diisi**: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`.

### 3.4 Diisi dari dalam app (tidak perlu membuka Supabase)

Disimpan di tabel `bot_config`, yang hanya bisa dibaca server. Nilainya tidak pernah dikirim balik
ke app.

| Menu | Nilai |
| --- | --- |
| Profile > AI | API key OpenRouter dan/atau Anthropic |
| Profile > Bot > Telegram | Bot token |
| Profile > Bot > Discord | Bot token, Client Secret |
| Profile > Bot > WhatsApp | Access token, Phone Number ID, Business Account ID, App Secret |

Password untuk jadwal pembersihan dibuat otomatis oleh database.

### 3.5 Dashboard Supabase

Username dan password SMTP diisi di Authentication > Emails > SMTP Settings.

### 3.6 Command untuk memasang key

Ganti bagian `****...****`. Jalankan di terminalmu sendiri, **jangan** paste hasilnya ke chat.

#### Cara aman: paste tersembunyi

Nilai yang ditulis langsung di command **tersimpan di history terminal**. Untuk key rahasia, baca
dulu ke variabel:

```sh
read -rs VALUE          # tekan Enter, paste key, Enter lagi. Tidak tampil di layar
# ...pakai "$VALUE" di command...
unset VALUE
```

Berjalan di zsh dan bash. `VALUE` hanya ada di terminal itu.

#### Supabase: Edge Function secrets

```sh
# satu key rahasia (paste tersembunyi)
read -rs VALUE
supabase secrets set OPENROUTER_API_KEY="$VALUE" --project-ref ****PROJECT_REF****
unset VALUE

# nilai yang bukan rahasia boleh langsung
supabase secrets set ADVISOR_ALLOWED_EMAILS='****EMAIL_1****,****EMAIL_2****' --project-ref ****PROJECT_REF****
supabase secrets set OPENROUTER_MODEL='****MODEL_ID****' --project-ref ****PROJECT_REF****
supabase secrets set BOT_TIMEZONE='Asia/Jakarta' --project-ref ****PROJECT_REF****

# lihat nama yang terpasang (nilainya tidak ditampilkan), dan hapus
supabase secrets list --project-ref ****PROJECT_REF****
supabase secrets unset ****NAMA_SECRET**** --project-ref ****PROJECT_REF****
```

Memasang banyak sekaligus dari file. **Simpan file-nya di luar repo.** Repo `spend` publik, dan
tidak semua nama file `.env...` di sana diabaikan git.

```sh
touch ~/.spend-secrets.env && chmod 600 ~/.spend-secrets.env
open -e ~/.spend-secrets.env     # macOS. Isi satu baris per secret: NAMA=nilai
supabase secrets set --env-file ~/.spend-secrets.env --project-ref ****PROJECT_REF****
```

Setelah selesai, pindahkan nilainya ke password manager. Jangan biarkan file itu tersinkron ke
cloud tanpa enkripsi.

Mengganti secret tidak perlu deploy ulang.

#### EAS: environment variable untuk preview dan build

```sh
# pasang atau ganti, untuk preview dan production
for target in preview production; do
  bunx eas-cli env:set $target --name EXPO_PUBLIC_SUPABASE_URL \
    --value '****SUPABASE_URL****' --visibility plaintext --type string --scope project --non-interactive
  bunx eas-cli env:set $target --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
    --value '****PUBLISHABLE_KEY****' --visibility plaintext --type string --scope project --non-interactive
done

# atau kirim semua isi mobile/.env (pastikan file itu hanya berisi variabel app)
bunx eas-cli env:push production --path .env
bunx eas-cli env:push preview --path .env

# lihat
bunx eas-cli env:list production
bunx eas-cli env:list preview

# hapus
bunx eas-cli env:delete production --variable-name ****NAMA_VARIABEL****
```

#### EAS ke lokal: membuat `.env` dari EAS

```sh
bunx eas-cli env:pull production --path .env.local   # .env.local diabaikan git
```

#### Membuat `.env` lokal tanpa EAS

Dari folder `mobile/`. Perintah ini **menimpa** `.env` yang sudah ada.

```sh
printf 'EXPO_PUBLIC_SUPABASE_URL=%s\nEXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=%s\n' \
  '****SUPABASE_URL****' '****PUBLISHABLE_KEY****' > .env
```

#### GitHub Actions: `EXPO_TOKEN`

```sh
# disarankan: tanpa nilai di command, paste saat diminta
gh secret set EXPO_TOKEN -R ****OWNER****/spend-mobile

# dari variabel tersembunyi
read -rs VALUE
printf '%s' "$VALUE" | gh secret set EXPO_TOKEN -R ****OWNER****/spend-mobile
unset VALUE

# lihat nama, dan hapus
gh secret list -R ****OWNER****/spend-mobile
gh secret delete EXPO_TOKEN -R ****OWNER****/spend-mobile
```

#### Supabase CLI tanpa Keychain (opsional)

```sh
read -rs SUPABASE_ACCESS_TOKEN && export SUPABASE_ACCESS_TOKEN
# ...jalankan command supabase...
unset SUPABASE_ACCESS_TOKEN
```

Token dibuat di Supabase > Account > Access Tokens. Token ini memberi akses ke akun Supabase-mu.

---

## 4. Supabase

Jalankan perintah dari folder `spend/`.

### 4.1 Buat project

Buat project baru, lalu catat **Project Ref** (`****PROJECT_REF****`), Project URL, dan publishable key.

### 4.2 Database

Di SQL Editor, jalankan berurutan:

1. `supabase_schema.sql`: tabel utama.
2. `supabase/bot.sql`: tabel bot dan AI yang tertutup, serta bucket private `receipts`.

Keduanya aman dijalankan ulang.

> `supabase_schema.sql` membuka tabel utama untuk publishable key (lihat [Keamanan](#12-keamanan)).
> **Jangan** menambahkan tabel `bot_*` ke kebijakan terbuka itu.

### 4.3 Akun pertama (penting untuk project baru)

1. Authentication > Users > **Add user** > Create new user, dengan **Auto Confirm User** dicentang.
2. Buka `supabase/functions/_shared/member.ts`, lalu ubah `TRUSTED_BEFORE` ke waktu (UTC)
   **sesudah** akun itu dibuat, misalnya `2027-01-15T10:00:00Z`.

Tanpa langkah 2, akun pertama **ditolak** oleh menu Anggota, Bot, dan AI.

Aturannya: akun dianggap anggota kalau dibuat sebelum `TRUSTED_BEFORE`, atau masuk lewat undangan.
Akun hasil daftar sendiri setelah tanggal itu ditolak. Karena itu jangan memajukan tanggalnya ke
masa depan.

### 4.4 Secrets

Isi sesuai [3.3](#33-edge-function-secrets-supabase--edge-functions--secrets). Minimal
`ADVISOR_ALLOWED_EMAILS`, berisi email akun pertama.

### 4.5 Deploy Edge Functions

```sh
supabase login
for f in advisor receipt members bot ai; do
  supabase functions deploy $f --project-ref ****PROJECT_REF****
done
supabase functions deploy bot-webhook --project-ref ****PROJECT_REF**** --no-verify-jwt
```

Hanya `bot-webhook` yang memakai `--no-verify-jwt`. Kalau deploy gagal karena Docker, tambahkan
`--use-api`.

Setiap kali isi `functions/_shared/` berubah, deploy ulang semua function yang memakainya.

### 4.6 Jadwal hapus foto struk

Di `supabase/bot-cron.sql`, ganti alamat project di baris `url :=` menjadi project-mu, lalu
jalankan di SQL Editor. Jadwalnya tiap hari pukul 01.00 WIB. Foto dikelompokkan per hari upload,
jadi disimpan sekitar 7 sampai 9 hari. **Tanpa langkah ini foto tidak pernah dihapus.**

### 4.7 Authentication

1. **Matikan pendaftaran publik:** Sign In / Providers > "Allow new users to sign up". Provider
   **Email tetap nyala**. Undangan dan tambah user dari dashboard tetap bisa.
2. **SMTP** (untuk undangan): Emails > SMTP Settings. Tanpa SMTP sendiri, email hanya sampai ke
   anggota tim project Supabase, maksimal 2 per jam.
3. **Template "Invite user":** app meminta kode, bukan link. Ganti isinya:

   ```html
   <h2>Undangan Spend</h2>
   <p>Buka app, tap "Saya punya kode undangan?", lalu masukkan email dan kode ini:</p>
   <h1>{{ .Token }}</h1>
   ```

> Jangan menghapus anggota lewat web: web menghapus baris `profiles`, dan data yang menempel ke
> profil itu ikut terhapus (`ON DELETE CASCADE`). Hapus anggota lewat app mobile.

---

## 5. Menjalankan app di lokal

Dari folder `mobile/`:

```sh
bun install
cp .env.example .env     # lalu isi dua nilai dari 3.1
bunx expo start
```

Scan QR dengan Expo Go. `.env` tidak ikut ke git.

| Fitur | Expo Go | APK |
| --- | --- | --- |
| Semua fitur biasa, Advisor, pengaturan Bot dan AI | ya | ya |
| Scan struk (kamera dan OCR) | tidak | ya |
| Spend muncul di menu Share Android | tidak | ya |

Expo Go hanya membawa modul native bawaannya. Patch di `patches/` dipasang otomatis oleh
`bun install`.

Cek sebelum commit:

```sh
bunx tsc --noEmit
bun test src
bunx expo-doctor
# server, dari folder spend/
bun test supabase/functions
```

---

## 6. Expo dan EAS

### 6.1 Akun dan project

Kalau memakai project Expo yang sudah ada, cukup login:

```sh
bunx eas-cli login
bunx eas-cli whoami
```

Kalau memakai **akun atau project baru**:

1. Hapus `owner` dan `extra.eas.projectId` dari `app.json`.
2. Jalankan `bunx eas-cli init`.
3. Ubah `updates.url` menjadi `https://u.expo.dev/****PROJECT_ID_BARU****`.
4. Ganti `android.package` kalau perlu. **Tentukan sebelum build pertama**: nama paket berbeda
   dianggap aplikasi berbeda oleh Android.

### 6.2 Environment variable di EAS

File `.env` tidak ikut ter-upload. Tanpa langkah ini **APK error saat dibuka**.

Perintahnya ada di [3.6](#36-command-untuk-memasang-key). `preview` dipakai update untuk Expo Go,
`production` dipakai build APK. Cek hasilnya:

```sh
bunx eas-cli env:list production
```

### 6.3 Konfigurasi yang sudah ada

| File | Isi penting |
| --- | --- |
| `eas.json` | Profil `production`: APK, channel `production`, `versionCode` naik otomatis |
| `app.json` > `runtimeVersion` | `sdkVersion`, supaya Expo Go bisa membuka update |
| `app.json` > `expo-build-properties` | Aturan ProGuard untuk ML Kit |
| `app.json` > `expo-sharing` | Menerima share gambar dan teks (Android) |

> **Jangan** menjalankan `eas update` ke channel `production` kalau ada perubahan native. Karena
> runtime hanya mengikuti versi SDK, APK tidak bisa membedakan update yang butuh kode native baru
> dan bisa crash.

### 6.4 Build pertama

Jalankan sendiri di terminal, karena EAS akan bertanya soal keystore:

```sh
bunx eas-cli build -p android --profile production
```

Link APK muncul di terminal dan di dashboard expo.dev. Paket Free memberi sampai 15 build Android
per bulan, dengan antrean prioritas rendah
([pricing](https://expo.dev/pricing), [billing](https://docs.expo.dev/billing/plans/)).

### 6.5 Backup keystore

```sh
bunx eas-cli credentials
```

Pilih Android > profil `production` > keystore, lalu unduh. Simpan di password manager, **jangan di
repo**. APK yang ditandatangani dengan keystore lain tidak bisa menimpa app yang sudah terpasang.

---

## 7. CI/CD GitHub Actions

| Workflow | Pemicu | Hasil |
| --- | --- | --- |
| `.github/workflows/preview.yml` | push ke `main` | typecheck, test, publish update ke branch `preview` |
| `.github/workflows/release.yml` | **GitHub Release dipublish** | typecheck, test, build APK `production` di EAS |

Push tag saja **tidak** memicu build.

### 7.1 Setup sekali

1. Buat `EXPO_TOKEN` (lihat [3.2](#32-build-dan-cicd)).
2. Simpan sebagai secret. Dari folder `mobile/`, jalankan tanpa menulis token di perintah, lalu
   paste saat diminta:

   ```sh
   gh secret set EXPO_TOKEN
   gh secret list
   ```

### 7.2 Preview di Expo Go

Setelah workflow hijau: expo.dev > project > **Updates** > pilih update terbaru > buka di Expo Go
(versi SDK 58).

### 7.3 Release

```sh
git tag -a v****X.Y.Z**** -m "v****X.Y.Z****"
git push origin v****X.Y.Z****
gh release create v****X.Y.Z**** --verify-tag --generate-notes
```

Setiap release memakai 1 kuota build. Workflow mengambil **nomor versi dari tag** (`v1.2.3` menjadi
versi `1.2.3`), jadi `version` di `app.json` tidak perlu diubah. Tag harus berformat `vX.Y.Z`.
`versionCode` dihitung terpisah oleh EAS dan naik otomatis.

Build yang dijalankan manual dari komputer tetap memakai `version` di `app.json`.

---

## 8. Pengaturan dari dalam app

### 8.1 AI (Profile > AI)

Pilih provider, paste key, lalu **Simpan dan pakai**. Key dicek dulu ke provider.

| Provider | Model | Key |
| --- | --- | --- |
| OpenRouter (default) | `OPENROUTER_MODEL` | [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys) |
| Anthropic | `claude-haiku-5-5` | [platform.claude.com/settings/keys](https://platform.claude.com/settings/keys) |

Dipakai Advisor, scan Cerdas, share, dan bot. Pilihannya berlaku untuk semua anggota. **Pasang batas
pengeluaran di key-nya.** Di OpenRouter, app hanya mengizinkan penyedia yang tidak mengumpulkan
data. Kalau memakai Anthropic langsung, yang berlaku kebijakan data Anthropic.

### 8.2 Bot (Profile > Bot)

Setup tiap platform cukup sekali untuk semua anggota. Setelah itu tiap anggota tinggal tap
**Hubungkan**.

**Telegram**

1. @BotFather > `/newbot` > beri nama dan username berakhiran `bot`.
2. Copy token, paste di app, tap Hubungkan.
3. Di Telegram tap **Start**.

**Discord** ([developer portal](https://discord.com/developers/applications))

1. Buat application. Ambil **token** dari halaman Bot dan **Client Secret** dari halaman OAuth2.
2. Paste di app. Server mengatur endpoint, user install, dan perintah `/struk`.
3. App menampilkan **Redirect URL**. Tambahkan di OAuth2 > Redirects (Discord tidak bisa diatur
   lewat API untuk bagian ini), lalu tap Hubungkan.

**WhatsApp** ([Meta for Developers](https://developers.facebook.com/apps))

1. Buat app dengan produk WhatsApp dan siapkan nomor untuk bot.
2. Ambil access token (**pakai token permanen** dari system user, token tes kedaluwarsa dalam
   sehari), Phone Number ID, Business Account ID, dan App Secret.
3. Paste di app. Kalau Meta menolak pendaftaran otomatis, isi Callback URL dan Verify Token yang
   ditampilkan app di WhatsApp > Configuration > Webhook, lalu subscribe field `messages`.

Tiap akun dibatasi 50 struk per 24 jam. Hasil bot masuk **Inbox** dan baru mengubah saldo setelah
di-approve.

### 8.3 Anggota (Profile > Anggota)

Undang lewat email (butuh [4.7](#47-authentication)). Yang diundang membuka halaman login, tap
**Saya punya kode undangan?**, lalu mengisi email, kode, dan password baru. Semua anggota setara.
Anggota baru belum bisa memakai Advisor dan scan Cerdas sampai emailnya masuk
`ADVISOR_ALLOWED_EMAILS`.

### 8.4 Share ke Inbox (APK, Android)

Dari mbanking atau e-wallet: Share > **Spend**. Yang didukung gambar dan teks, **bukan PDF**. Teks
dibaca di HP, dan hanya teksnya yang dikirim ke AI. Semua hasil dicatat sebagai **pengeluaran**
saat di-approve, jadi jangan meng-approve bukti uang masuk.

---

## 9. Web (Vercel)

Repo `spend` tersambung ke Vercel, jadi **push ke `main` ikut men-deploy web**.

Variabel (lihat `spend/.env.example`): `VITE_SUPABASE_URL`, serta `VITE_SUPABASE_PUBLISHABLE_KEY`
atau `VITE_SUPABASE_ANON_KEY`. Kalau kosong, kode web memakai nilai cadangan yang tertulis di
`spend/src/lib/supabase.ts`, jadi **ganti nilai itu atau selalu isi variabelnya** untuk project
baru.

> **Semua variabel `VITE_` ikut masuk ke JavaScript yang diunduh browser.** Jangan mengisi
> `VITE_GEMINI_API_KEY`, `VITE_OPENAI_API_KEY`, `VITE_OPENROUTER_API_KEY`, atau
> `VITE_BOOTSTRAP_*` di production: siapa pun yang membuka web bisa mengambilnya.

---

## 10. Checklist verifikasi

- [ ] Bisa login dengan akun pertama.
- [ ] Profile > Anggota menampilkan daftar akun.
- [ ] Profile > AI menampilkan provider dan status key.
- [ ] Advisor membalas pertanyaan.
- [ ] Profile > Bot > Telegram terhubung, dan foto struk muncul di Inbox beserta fotonya.
- [ ] Push ke `main` membuat workflow Preview hijau, dan update bisa dibuka di Expo Go.
- [ ] APK terbuka tanpa error.
- [ ] Di APK: kamera, galeri, mode Cepat dan Cerdas, serta share dari app lain.

Cek bahwa function menolak orang tanpa login (harusnya `401`):

```sh
curl -i -X POST https://****PROJECT_REF****.supabase.co/functions/v1/advisor
curl -i -X POST https://****PROJECT_REF****.supabase.co/functions/v1/bot-webhook/telegram
```

---

## 11. Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| APK error saat dibuka | env EAS `production` kosong | [6.2](#62-environment-variable-di-eas), lalu build ulang |
| "... belum di-deploy" | Edge Function belum ada | [4.5](#45-deploy-edge-functions) |
| "Akun ini tidak diizinkan" di Advisor atau scan | email tidak ada di `ADVISOR_ALLOWED_EMAILS` | tambahkan, tidak perlu deploy ulang |
| "Akun ini tidak diizinkan" di Anggota, Bot, AI | akun bukan anggota | [4.3](#43-akun-pertama-penting-untuk-project-baru) |
| "Permintaan gagal" di halaman Bot | `bot.sql` belum dijalankan | [4.2](#42-database) |
| "Server belum punya API key" | provider terpilih tidak punya key | Profile > AI, atau isi `OPENROUTER_API_KEY` |
| Bot membalas "Struk gagal diproses" | key, kredit, atau model | cek log `bot-webhook` di dashboard |
| Undangan tidak sampai | SMTP belum diisi atau kena batas | [4.7](#47-authentication) |
| `NullPointerException` saat OCR | diduga R8 membuang class ML Kit | aturan ProGuard sudah di `app.json`; build ulang. **Belum terbukti.** Kalau masih muncul, coba matikan minify |
| Preview gagal di CI | `EXPO_TOKEN` belum ada atau env `preview` kosong | [6.2](#62-environment-variable-di-eas), [7.1](#71-setup-sekali) |
| Spend tidak muncul di menu Share | memakai Expo Go atau APK lama | build APK baru |

---

## 12. Keamanan

**Risiko terbesar saat ini:** `supabase_schema.sql` memberi akses baca dan tulis penuh ke tabel
utama (transaksi, dompet, budget, dan lainnya) kepada **siapa pun yang memegang publishable key**.
Key itu ada di dalam APK dan di JavaScript web. Login app tidak melindungi data tersebut. Jangan
menyebar APK, dan kunci RLS sebelum menyimpan data yang penting.

Yang sudah tertutup: tabel `bot_config`, `bot_links`, `bot_codes`, `bot_events`, dan bucket
`receipts`.

Aturan key:

- Secret key, service role key, token bot, dan key AI **tidak pernah** masuk ke app, repo, atau
  chat. Repo `spend` bersifat **publik**.
- `.env` tidak boleh di-commit.
- Pasang batas pengeluaran pada key AI.
- Kalau sebuah key pernah tertulis di chat, log, atau commit: **cabut dan buat yang baru**.
  Menghapus pesan atau commit-nya tidak cukup.

| Key bocor | Tindakan |
| --- | --- |
| OpenRouter atau Anthropic | cabut di dashboard provider, isi yang baru di Profile > AI atau secret |
| Token bot Telegram | @BotFather > `/revoke`, lalu Profile > Bot > Ganti pengaturan |
| `EXPO_TOKEN` | cabut di expo.dev, lalu `gh secret set EXPO_TOKEN` |
| Token Supabase CLI | cabut di Supabase > Account > Access Tokens, lalu `supabase login` |
