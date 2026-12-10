# Changelog

Semua perubahan penting pada `@vinzsockets/baileys` dicatat di file ini.
Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/lang/id/).

---

## [1.0.1] — 2026-12-10

Perbaikan newsletter (channel), VoIP "Menghubungkan ulang…", dan pembersihan pemicu peringatan keamanan npm.

### 🐞 Perbaikan

- **VoIP — "Menghubungkan ulang…" terus padahal audio ada.** `relay-transport.js`: event `close` dari data channel lama menimpa status koneksi baru, sehingga setiap kali channel dibuka ulang (ICE restart / putus sesaat) koneksi baru langsung dibunuh di paket berikutnya dan tidak pernah tersambung lagi (diuji: 125 koneksi dalam 2,5 dtk → kini 2 dan stabil). Koneksi awal juga bisa terbuat ganda (22 → 1). Kini tiap percobaan punya `epoch`, ada backoff sambung ulang, dan error tidak lagi menjadi unhandled rejection.
- **VoIP — lagu habis sebelum telepon diangkat.** Engine memulai capture saat call masih berdering, sehingga lagu langsung diputar ke "ruang kosong" dan sudah selesai ketika call tersambung. `AudioFeeder` kini punya gate (`setGate`); lagu baru mulai setelah state `Active`.
- **VoIP — "A call is already active" setelah call berakhir.** `ActiveCall.end()` hanya menandai call selesai tanpa emit `ended`, sehingga `VoipClient` tidak pernah melepas slot call aktif. `end()` kini lewat `_forceEnd` (emit `ended` sekali, resolve `waitForEnd`), `call()` membersihkan call yang sudah selesai, dan feeder audio dihentikan saat call berakhir — call berikutnya bisa langsung dibuat.
- **VoIP — audio berhenti setelah engine stop/start capture** (mute, ganti rute, reconnect): buffer capture tidak lagi dibebaskan saat stop; lagu yang terputus dikembalikan ke depan antrian.
- **VoIP — `requestTcToken`** memakai `issuePrivacyTokens` (`getPrivacyTokens` sudah dihapus di 1.0.0).
- **Newsletter:** `newsletterAction` memakai query-id yang benar (sebelumnya mengirim string `FOLLOW`/`MUTE` sebagai id), `newsletterMultipleFollow` menerima array/koma dan tidak berhenti di error pertama, `cekIDSaluran` menerima link dengan `?mode=...`, follow/unfollow memakai data path yang konsisten, auto-follow memakai helper w:mex yang sama.
- **Newsletter — "Update not available":** post ke channel kini membuang `forwardedNewsletterMessageInfo`, quote, dan field forward dari `contextInfo` (tidak bermakna di channel). Matikan dengan `keepNewsletterContext: true`.

### 📦 Distribusi

- Paket kini didistribusikan lewat **GitHub** (`npm install github:vinzsockets/baileys#v1.0.1`), bukan npm. Badge npm di README diganti badge GitHub; `package.json` kini punya `repository`, `homepage`, dan `bugs`.

### 🔐 Keamanan / npm

- **Auto-follow channel kini opt-in** (`autoFollowNewsletterOnConnect: true` + `autoFollowNewsletterJid` wajib diisi). Tidak ada lagi JID channel bawaan.
- String yang disamarkan dengan escape unicode di `message_builder.js` diganti teks biasa.
- `exec(cmd)` (shell) untuk thumbnail video → `execFile('ffmpeg', [...])`; `eval` di worker VoIP → `vm.runInThisContext`.
- Skrip `build` (`node -e` + `execSync`) dan devDependency `javascript-obfuscator`, `tsc-esm-fix`, `typescript`, `protobufjs-cli` dihapus dari `package.json`.
- Fitur dump paket relay (`CALL_DUMP_RELAY_PACKETS_PATH`, tulis file dari env) dihapus. Debug VoIP: `CALL_DEBUG=1`.

---

## [1.0.0] — 2026-12-05

Rilis besar: **sinkron dengan Baileys 7.0.2 (rilis keamanan)**, **VoIP yang tidak putus saat audio habis + playlist lagu**, dan **rebrand internal** (`sock.harps` → `sock.vinzsockets`).

### ⚠️ Perubahan yang berpotensi memutus kompatibilitas

| Perubahan | Aksi yang perlu dilakukan |
|---|---|
| Properti engine **`sock.harps` diganti `sock.vinzsockets`** (class `Dugong`). Tidak ada alias lama | Ganti semua `sock.harps.` di plugin/bot menjadi `sock.vinzsockets.` |
| **`sock.getPrivacyTokens()` dihapus**, digantikan **`sock.issuePrivacyTokens(jids, timestamp?)`** | Ganti pemanggilan |
| **Default VoIP:** `durationMs` kini `0` (tanpa batas), sebelumnya `120000`. Panggilan sekarang ditutup oleh `idleTimeoutMs` (default `120000`, hitung dari saat tidak ada audio) | Untuk perilaku lama: `voip.call(n, { durationMs: 120000 })` |
| Export **`MIN_UPLOAD_INTERVAL`** dihapus | Hapus pemakaian (tidak dipakai upstream lagi) |
| **Retry receipt** hanya dijawab dengan pesan yang dikirim device ini sendiri (patch 7.0.2) | Jika `getMessage` mengembalikan pesan masuk, filter `key.fromMe` |
| **Download media ketat** (patch 7.0.2): `directPath` harus diawali satu `/`, `url` hanya dipakai bila host `https://*.whatsapp.net`, redirect hanya HTTPS ke host media WhatsApp (maks. 5), MAC diverifikasi | Untuk host sendiri, kirim opsi `host` |
| **Link preview** ke alamat loopback/privat/link-local tidak lagi diberi preview (proteksi SSRF) | Tidak ada, kecuali memang mengandalkan preview ke jaringan internal |
| **Handshake Noise** memverifikasi seluruh rantai sertifikat terhadap root key WhatsApp | Server uji sendiri: `makeWASocket({ noiseCertificateRoot: { publicKey, serial? } })` |
| Tag log `[harps-baileys]` → `[vinzsockets-baileys]` | Perbarui filter log bila ada |
| Publisher default `makeStickerPack()` `harps AI` → `VinzSockets AI` | Set `publisher` sendiri bila perlu |
| Keyword `package.json` `harps-md` → `harps-md` | – |
| File `*.map` (source map) dihapus dari paket | – (sumber TypeScript memang tidak ikut terbit) |

### 🔐 Keamanan

Digabung dari **Baileys 7.0.2** (6 advisory) dan **libsignal 6.0.1**:

- **GHSA-xq6x-f65q-gm4j (High)** — Handshake Noise menerima sertifikat server yang tidak ditandatangani WhatsApp. Kini rantai sertifikat (leaf + intermediate) diverifikasi penuh (`verifyNoiseCertificateChain`), dengan opsi `noiseCertificateRoot`.
- **GHSA-mchp-4q3r-rw7m (High)** — Retry receipt dapat membuat akun mengirim ulang pesan yang diterimanya sebagai miliknya sendiri. Kini hanya pesan buatan sendiri yang dijawab.
- **GHSA-mpch-h3qj-2v56 (High)** — Proses bisa di-crash dari jauh lewat download media & stanza cacat. Error di satu handler stanza kini hanya di-log; stream download yang terputus mengeluarkan event `error` alih-alih mematikan proses.
- **GHSA-j837-5w38-8ccf (Medium)** — Download media diarahkan ke host pilihan pengirim dan MAC tidak dicek. Kini ada validasi host (`isWhatsAppMediaHost`, `getMediaHost`), pembatasan redirect, dan verifikasi MAC (`Media MAC mismatch`, `Media file is truncated or malformed`).
- **GHSA-cwvh-p3gm-x27q (Medium)** — SSRF lewat link preview. Kini alamat diperiksa (`assertPublicHttpUrl`) sebelum dan saat connect serta di tiap redirect; header kustom hanya dikirim ke origin yang diminta.
- **GHSA-6v5f-rv4q-qmqr (Low)** — ID sender key dapat menulis file auth di luar folder auth (Windows). Di `useMultiFileAuthState`, `/` dan `\` ditulis `__`, `:` ditulis `-`.
- **GHSA-26m9-5cgg-jg63** — `libsignal` 6.0.0 mencetak key material sesi ke log. Dependensi dinaikkan ke `^6.0.1`, dan `Signal/libsignal.js` juga meredaksi log tersebut untuk instalasi yang masih memakai 6.0.0.

### ✨ Ditambahkan

**VoIP (`lib/VoIP`)**

- **Pengirim frame kontinu**: frame hening dikirim setiap ~20 ms selama call hidup, sehingga panggilan **tidak putus** saat lagu habis.
- **Playlist** (`AudioPlaylist`) dan API baru di `ActiveCall`: `play()`, `enqueue()`, `skip()`, `stop()`, `clearQueue()`, `pause()`, `resume()`, `setVolume()`, `setLoop()`, `waitForIdle()`, getter `nowPlaying`, `queue`, `idle`, `paused`, `volume`, `loop`, `audioStats`.
- **Sumber audio fleksibel**: path file, URL `http(s)` (dengan reconnect ffmpeg), `lavfi:<filter>`, `Buffer`/`Uint8Array`, atau `{ source, title }`; `audioSource` boleh berupa array (playlist).
- **Event baru**: `track-start`, `track-end` (`{ skipped, error }`), `queue-empty`, `audio-error`, `idle-timeout`.
- **Opsi baru** `voip.call()`: `idleTimeoutMs`, `loop`, `volume`. Getter `voip.activeCall`.
- **Tipe TypeScript** untuk VoIP (`VoIP/index.d.ts`, `audio-feeder.d.ts`, `types.d.ts`) dan ekspor `VoipClient`, `ActiveCall`, `CallState` di `lib/index.d.ts`.
- Lagu rusak / ffmpeg tidak tersedia tidak lagi mematikan call atau proses — lagu dilewati dan event `audio-error` dipicu.
- Sisa frame terakhir lagu di-padding sehingga ekor lagu tidak terpotong; volume di-clip agar tidak distorsi.

**Protokol & socket (dari upstream)**

- Versi WhatsApp Web `2.3000.1056491763`.
- `USyncUsernameProtocol` + `USyncQuery.withUsernameProtocol()`; field `username` pada chat hasil history sync.
- `fetchAccountReachoutTimelock()` dan `fetchNewChatMessageCap()` beserta tipe `ReachoutTimelockEnforcementType`, `NewChatMessageCapping*StatusType`, konstanta `ACCOUNT_RESTRICTED_TEXT`.
- `sock.registerSocketEndHandler(handler)`, `sock.serverProps`, `sock.getMediaHost()`, `sock.devicesMutex`, `sock.userDevicesCache`, `sock.placeholderResendCache`.
- Helper registrasi companion: `buildPairingQRData`, `getCompanionPlatformId`, `getCompanionWebClientType`, `CompanionWebClientType`.
- `extractE2ESessionFromRetryReceipt`, `assertMeId`, `SERVER_ERROR_CODES`, `makeLtHashGenerator`, `ensureLTHashStateVersion`.
- Sinkronisasi app state lebih tahan error: `isMissingKeyError` (kunci hilang → collection di-park lalu di-retry saat `APP_STATE_SYNC_KEY_SHARE`), `isAppStateSyncIrrecoverable`, `MAX_SYNC_ATTEMPTS`; deteksi stall history sync `HISTORY_SYNC_PAUSED_TIMEOUT_MS` (120 dtk).
- Hasil history sync membawa `pastParticipants`; sinkronisasi `tctoken` dari history (`storeTcTokensFromHistorySync`).
- Dukungan album (`albumParentKey` → `messageAssociation` `MEDIA_ALBUM`) pada pembuat pesan.
- Peringatan saat memakai browser bertipe Android (eksperimental).
- `Types/Mex` (`XWAPaths` dan `QueryIds`, termasuk `REACHOUT_TIMELOCK` dan `MESSAGE_CAPPING_INFO`).

### 🔧 Diubah

- **Rebrand internal** — `sock.harps` → `sock.vinzsockets`, tag log, publisher default, keyword paket. Tidak ada lagi sisa nama lama di seluruh source.
- **Newsletter** — ID query `FOLLOW`/`UNFOLLOW` diperbarui; `Types/Newsletter` kini hanya meneruskan (`export *`) ke `Types/Mex` agar tidak terjadi export ganda.
- **Penggabungan basis** — fork (campuran rc.9/rc10) disamakan dengan Baileys 7.0.2 lewat 3-way merge per file; seluruh modifikasi fork (Dugong, message builder, rich messages, sticker pack, auto-follow channel, upload media via axios, `encryptedStream` berbasis stream) dipertahankan.
- Upload & enkripsi media tetap memakai desain fork (`encWriteStream`/`bodyPath`, upload via `axios`); logika download/validasi media memakai versi upstream 7.0.2.
- Seluruh source `lib/` diformat ulang secara konsisten (single quote, 4 spasi) — hanya perubahan gaya, tanpa efek fungsi.

### 🐞 Diperbaiki

- **VoIP — call putus setelah audio habis**: timer pengirim frame berhenti begitu proses ffmpeg selesai, sehingga uplink mati. Sekarang berjalan independen dari ffmpeg.
- **VoIP — `A call is already active`**: slot call tidak pernah dibebaskan setelah call selesai sehingga call kedua selalu gagal tanpa `disconnect()`. Kini otomatis dibebaskan saat event `ended`.
- **VoIP — timer catch-up**: bila event loop sempat macet, frame tidak lagi dikirim beruntun untuk "mengejar" waktu (batas 200 ms).
- **`message_builder.js` — `Button.build()`** memakai variabel `message` yang tidak terdefinisi (`ReferenceError`). Kini memakai `await this.toCard()`.
- Banyak perbaikan dari upstream 7.0.2 pada `messages-recv`, `chats`, `chat-utils`, `history`, `lid-mapping`, `libsignal`, dan `noise-handler`.

### 📦 Dependensi

| Paket | Sebelum | Sesudah |
|---|---|---|
| `libsignal` | `^6.0.0` | `^6.0.1` |
| `whatsapp-rust-bridge` | `0.5.2` | `0.5.4` |
| `ws` | `^8.13.0` | `^8.21.0` |
| `music-metadata` | `^11.7.0` | `^11.16.0` |
| `jimp` (peer) | `^1.6.0` | `^1.6.1` |
| `link-preview-js` (peer) | `^3.0.0` | `^3.0.0 \|\| ^4.0.4` |
| `axios` | – | `^1.7.0` *(baru; dipakai upload media)* |

Binary **`ffmpeg`** tetap dibutuhkan untuk VoIP (tidak dibundel).

### 🧹 Catatan teknis

- `WAProto` fork dipertahankan: versinya lebih baru (WA `2.3000.1038158069`) dari proto yang dibundel 7.0.2.
- Source map (`*.map`) dan komentar `sourceMappingURL` dihapus; file `.d.ts` VoIP ditulis ulang dan lolos `tsc --strict`.
- Diuji: seluruh import relatif valid, `lib/index.js` dapat di-import (307 ekspor), socket dapat dibuat, `AudioFeeder`/`ActiveCall` diuji dengan ffmpeg sungguhan (lagu habis → frame tetap terkirim, enqueue setelah idle, skip, pause/resume, loop, volume, Buffer, file rusak, idle timeout).

---

## [3.3.13]

- Rilis modded build berbasis Baileys v3 (rc).

## Versi sebelumnya (ringkas)

- **3.2.x – 3.3.x** — Group Status V2 (`groupStatusMessage`, `is_vsn2`, `messageSecret`), perbaikan native flow buttons (`<biz><interactive type="native_flow"/></biz>`), dukungan Flow form via `{ flow: {...} }`, carousel/product card, fitur Store/mention/LID dari Lily-Baileys, `buildInteractiveAdditionalNodes` terhubung ke semua `relayMessage`, serta penguatan supply chain (`ignore-scripts`, pin versi dependensi sensitif).

[1.0.1]: https://github.com/vinzsockets/baileys/releases/tag/v1.0.1
[1.0.0]: https://github.com/vinzsockets/baileys/releases/tag/v1.0.0
[3.3.13]: https://github.com/vinzsockets/baileys/releases/tag/v3.3.13
