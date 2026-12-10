<div align="center">

<img src="https://files.catbox.moe/b2ytgv.png" alt="vinzsockets Baileys Banner" width="100%" />

# @vinzsockets/baileys

### Modded Baileys v3 — WebSocket Multi-Device WhatsApp API dengan Interactive Message, AI Rich Response, VoIP + Playlist, Album & Newsletter

[![Version](https://img.shields.io/github/package-json/v/vinzsockets/baileys?color=181717&logo=github&logoColor=white&style=for-the-badge)](https://github.com/vinzsockets/baileys)
[![Stars](https://img.shields.io/github/stars/vinzsockets/baileys?color=181717&logo=github&logoColor=white&style=for-the-badge)](https://github.com/vinzsockets/baileys/stargazers)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-339933?logo=node.js&logoColor=white&style=for-the-badge)](https://nodejs.org)
[![ESM](https://img.shields.io/badge/ESM-only-F7DF1E?logo=javascript&logoColor=black&style=for-the-badge)](#)
[![Upstream](https://img.shields.io/badge/upstream-Baileys%207.0.2-25D366?style=for-the-badge)](https://github.com/WhiskeySockets/Baileys)

</div>

---

## 📑 Daftar Isi

1. [Tentang Proyek](#-tentang-proyek)
2. [Yang Baru di v1.0.0](#-yang-baru-di-v1)
3. [Fitur Utama](#-fitur-utama)
4. [Perbandingan dengan Baileys Standar](#-perbandingan-dengan-baileys-standar)
5. [Instalasi](#-instalasi)
6. [Mulai Cepat](#-mulai-cepat)
7. [Autentikasi & Koneksi](#-autentikasi--koneksi)
8. [Reconnect & DisconnectReason](#-reconnect--disconnectreason)
9. [Konfigurasi `makeWASocket` Lengkap](#-konfigurasi-makewasocket-lengkap)
10. [Sistem Event](#-sistem-event)
11. [Mengirim Pesan Dasar](#-mengirim-pesan-dasar)
12. [Menerima & Memproses Pesan](#-menerima--memproses-pesan)
13. [Interactive Message Engine (`sock.vinzsockets`)](#-interactive-message-engine-sockvinzsockets)
14. [AI Rich Response Engine](#-ai-rich-response-engine)
15. [VoIP / Panggilan Suara + Playlist](#-voip--panggilan-suara--playlist)
16. [Manajemen Grup](#-manajemen-grup)
17. [Manajemen Komunitas](#-manajemen-komunitas)
18. [Newsletter / Channel WhatsApp](#-newsletter--channel-whatsapp)
19. [Business & Katalog Produk](#-business--katalog-produk)
20. [Profil & Privasi](#-profil--privasi)
21. [Kontak, Label & Modifikasi Chat](#-kontak-label--modifikasi-chat)
22. [Sticker Pack Custom](#-sticker-pack-custom)
23. [USync, Status & Utilitas Lain](#-usync-status--utilitas-lain)
24. [Utilitas JID](#-utilitas-jid)
25. [Keamanan (Patch Baileys 7.0.2)](#-keamanan-patch-baileys-702)
26. [Referensi API Tingkat Lanjut (Low-Level)](#-referensi-api-tingkat-lanjut-low-level)
27. [Struktur Proyek Bot yang Disarankan](#-struktur-proyek-bot-yang-disarankan)
28. [Deployment ke Produksi](#-deployment-ke-produksi)
29. [Best Practices & Tips Performa](#-best-practices--tips-performa)
30. [Struktur Folder & Modul](#-struktur-folder--modul)
31. [Contoh Lengkap: Bot Serba Guna](#-contoh-lengkap-bot-serba-guna)
32. [Panduan Migrasi ke v1.0.0](#-panduan-migrasi-ke-v1.0.0)
33. [Troubleshooting](#-troubleshooting)
34. [FAQ](#-faq)
35. [Changelog](#-changelog)
36. [Kontribusi](#-kontribusi)
37. [Kredit](#-kredit)
38. [Lisensi & Disclaimer](#-lisensi--disclaimer)

---

## 📖 Tentang Proyek

`@vinzsockets/baileys` adalah **modded build dari Baileys v3**, library WhatsApp Web Multi-Device API yang paling banyak dipakai untuk membuat bot WhatsApp berbasis Node.js. Library ini tidak memerlukan Selenium, Puppeteer, atau browser otomatis apa pun — koneksi ke server WhatsApp dilakukan murni lewat protokol **WebSocket** (`ws`), persis seperti WhatsApp Web asli, sehingga ringan, cepat, dan hemat resource untuk dijalankan di VPS, panel hosting, maupun perangkat kecil.

Dibandingkan Baileys versi stok (upstream), `@vinzsockets/baileys` menambahkan modul-modul berikut secara native:

- **Interactive Message Engine** — mesin internal bernama `Dugong` (diakses lewat `sock.vinzsockets`) untuk pesan interaktif tingkat lanjut: tombol native flow, carousel, product, payment, album, event, poll result, hingga story grup (group status).
- **AI Rich Response Engine** — helper untuk membuat balasan "ala AI assistant": tabel, list, code block dengan syntax highlighting, rumus LaTeX, dan link dengan citation.
- **VoIP Engine native + Playlist** — SDK panggilan suara WhatsApp (`VoipClient`) di atas WASM engine. Sejak v1.0.0 panggilan **tidak putus saat audio habis** dan punya antrian lagu (`play`, `enqueue`, `skip`, `pause`, `loop`, `volume`).
- **Newsletter & Communities** — dukungan penuh untuk Channel dan Komunitas WhatsApp.
- **Sticker Pack custom**, **status mention**, **Group Story (swgc)**, **tabel/list/code block instan**, dan utilitas pelengkap lain.
- **Basis keamanan Baileys 7.0.2** — seluruh patch keamanan upstream (verifikasi sertifikat Noise, validasi host media + cek MAC, proteksi SSRF link preview, dan lainnya) sudah digabung. Lihat [Keamanan](#-keamanan-patch-baileys-702).

Paket ini didistribusikan sebagai **runtime terkompilasi** (folder `lib/`) beserta artefak protobuf (`WAProto/`), dan dirancang untuk dipakai langsung lewat GitHub maupun sebagai dependency di ekosistem bot seperti **Harps-MD**.

> ℹ️ **Soal asal-usul kode**: proyek ini berbasis [`WhiskeySockets/Baileys`](https://github.com/WhiskeySockets/Baileys) (MIT) dengan modul tambahan dari sejumlah kontributor komunitas. Daftar lengkapnya ada di bagian [Kredit](#-kredit). Modul *Interactive Message Builder* membawa watermark pembuat aslinya di dalam kode dan **tidak boleh dihapus**.

## 🆕 Yang Baru di v1.0.0

Ringkasan singkat — detail lengkap ada di [CHANGELOG.md](CHANGELOG.md).

| Area | Perubahan |
|---|---|
| 🔐 **Keamanan** | Patch Baileys **7.0.2** (6 advisory + libsignal 6.0.1) digabung ke fork: verifikasi rantai sertifikat Noise, validasi host & redirect media, cek MAC media, proteksi SSRF link preview, retry receipt hanya untuk pesan buatan sendiri, handler stanza tidak lagi menjatuhkan socket, nama file auth state aman |
| 📞 **VoIP** | Panggilan **tidak lagi putus saat lagu habis** (frame hening terus dikirim). Antrian lagu baru: `play`, `enqueue`, `skip`, `stop`, `pause/resume`, `setLoop`, `setVolume`. Sumber audio bisa path, URL, Buffer, atau `{ source, title }`. Event baru `track-start`, `track-end`, `queue-empty`, `audio-error`, `idle-timeout` |
| 📞 **VoIP** | Slot panggilan otomatis dibebaskan setelah selesai — `voip.call()` berikutnya tidak lagi error *"A call is already active"* |
| 🔁 **Rebrand** | `sock.ourin` → **`sock.vinzsockets`**, tag log → `[vinzsockets-baileys]`, publisher default sticker pack → `vinzsockets AI`. Tidak ada sisa nama lama di kode |
| 🌐 **Protokol** | Versi WhatsApp Web `2.3000.1056491763`, `USyncUsernameProtocol`, helper registrasi companion (`buildPairingQRData`, `getCompanionPlatformId`, dst.), `fetchAccountReachoutTimelock`, `fetchNewChatMessageCap`, `registerSocketEndHandler`, sinkronisasi app state yang lebih tahan error |
| 🗞️ **Newsletter** | ID query follow/unfollow terbaru; `Types/Newsletter` kini alias ke `Types/Mex` |
| 🐞 **Perbaikan** | Bug `ReferenceError` pada `Button.build()` di `message_builder.js` |
| 📦 **Dependensi** | `libsignal ^6.0.1`, `whatsapp-rust-bridge 0.5.4`, `ws ^8.21.0`, `music-metadata ^11.16.0`, `jimp ^1.6.1`, ditambah `axios` (dipakai upload media) |

> ⚠️ Ada **breaking change** kecil (`sock.ourin`, `getPrivacyTokens`, default durasi VoIP). Baca [Panduan Migrasi](#-panduan-migrasi-ke-v1.0.0) sebelum upgrade dari 3.3.x.

## ✨ Fitur Utama

| Kategori | Fitur |
|---|---|
| 🔌 **Koneksi** | WebSocket multi-device, QR code & pairing code, auto reconnect, multi-file auth state |
| 💬 **Pesan Dasar** | Teks, gambar, video, audio/voice note, dokumen, stiker, lokasi, kontak, poll, event, view-once, edit & hapus pesan |
| 🧩 **Interactive Message** | Native flow buttons, carousel card, product message, payment request, album multi-media, poll result |
| 🤖 **AI Rich Response** | Tabel, list, code block (syntax highlight), LaTeX, link dengan citation, unified response |
| 📞 **VoIP** | Panggilan suara native lewat WASM engine, playlist lagu, mute, event ringing/connected/ended |
| 📰 **Newsletter** | Create, follow/unfollow, mute, update profil, react ke post, fetch pesan channel |
| 👥 **Communities** | Create, link/unlink grup, kelola partisipan, undangan, pengaturan komunitas |
| 👨‍👩‍👧‍👦 **Grup** | Create, update subjek/deskripsi, kelola partisipan, invite code, ephemeral, approval mode, **Group Story (`swgc`)** |
| 🛍️ **Business** | Katalog produk, order detail, update profil bisnis, cover photo |
| 🔐 **Privasi & Profil** | Semua pengaturan privasi WhatsApp, update nama/foto profil |
| 🏷️ **Label & Chat** | Label chat/pesan, quick reply, star pesan, modifikasi chat (archive/pin/mute) |
| 🏷️ **Sticker Pack** | Generate sticker pack custom dari buffer/URL dengan publisher & cover custom |
| 🔎 **USync** | Cek nomor terdaftar (`onWhatsApp`), fetch status, durasi disappearing message, protokol username |
| 🛡️ **Keamanan** | Signal Protocol E2EE (`libsignal`), verifikasi sertifikat server, validasi host media, proteksi SSRF |

## 📊 Perbandingan dengan Baileys Standar

| Fitur | Baileys Standar | `@vinzsockets/baileys` |
|---|---|---|
| Koneksi WebSocket multi-device | ✅ | ✅ |
| Kirim pesan teks/media dasar | ✅ | ✅ |
| Patch keamanan 7.0.2 | ✅ | ✅ (sudah digabung) |
| Native flow buttons | ⚠️ Rakit payload sendiri | ✅ Otomatis via `interactiveButtons` |
| Carousel card | ⚠️ Rakit protobuf manual | ✅ `interactiveMessage.carouselMessage` |
| Album (multi-media satu bubble) | ✅ | ✅ + `album` shorthand via engine |
| Payment & Product message | ⚠️ Manual | ✅ `requestPaymentMessage` / `productMessage` |
| Tabel, list, code block, LaTeX instan | ❌ | ✅ `sendTable`, `sendList`, `sendCodeBlock`, `sendLatex`, dst. |
| VoIP / panggilan suara native | ❌ | ✅ `VoipClient` + playlist lagu |
| Group Story / status grup | ❌ | ✅ `swgc()` / `groupStatusMessage` |
| Sticker pack custom helper | ❌ | ✅ `makeStickerPack()` |
| Newsletter/Channel API | ✅ | ✅ + `cekIDSaluran` |
| Communities API | ✅ | ✅ |
| TypeScript typings | ✅ | ✅ (termasuk VoIP) |

> Kalau kamu cuma butuh kirim-terima pesan dasar, Baileys standar sudah cukup. Kalau butuh pesan interaktif tingkat lanjut, balasan kaya format ala AI, atau panggilan suara dengan playlist tanpa library tambahan, `@vinzsockets/baileys` menyediakannya langsung.

## 📦 Instalasi

Paket ini didistribusikan lewat **GitHub** (bukan npm). Pasang langsung dari repository:

```bash
npm install github:vinzsockets/baileys
```

Pin ke versi/tag tertentu supaya build bisa diulang:

```bash
npm install github:vinzsockets/baileys#v1.0.1
```

Atau dengan Yarn / pnpm:

```bash
yarn add github:vinzsockets/baileys#v1.0.1
# atau
pnpm add github:vinzsockets/baileys#v1.0.1
```

Lewat `package.json` (nama paket tetap `@vinzsockets/baileys`, jadi `import` tidak berubah):

```json
{
  "dependencies": {
    "@vinzsockets/baileys": "github:vinzsockets/baileys#v1.0.1"
  }
}
```

Kalau bot-mu masih mengimpor nama lama `@vinzsocket/baileys`, pakai alias supaya kode tidak perlu diubah:

```json
{
  "dependencies": {
    "@vinzsocket/baileys": "github:vinzsockets/baileys#v1.0.1"
  }
}
```

### Dependency wajib (otomatis ter-install)

| Package | Fungsi |
|---|---|
| `ws` | Koneksi WebSocket ke server WhatsApp |
| `libsignal` (`^6.0.1`) | Enkripsi end-to-end (Signal Protocol). **Wajib 6.0.1+** — versi 6.0.0 membocorkan key material ke log |
| `protobufjs` | Encode/decode payload protobuf WhatsApp |
| `pino` | Logger internal |
| `@hapi/boom` | Error handling bergaya HTTP status |
| `async-mutex` | Mutex untuk mencegah race condition |
| `p-queue` | Antrian proses async |
| `lru-cache` / `@cacheable/node-cache` | Cache metadata grup, device, dsb. |
| `music-metadata` | Metadata audio (durasi voice note, dsb.) |
| `fflate` | Kompresi/dekompresi data history sync |
| `whatsapp-rust-bridge` | Jembatan native untuk sebagian operasi kriptografi/WASM |
| `axios` | Upload media (dipakai `getWAUploadToServer`) |

### Dependency opsional

```bash
npm install sharp              # resize & proses gambar (thumbnail, sticker, dsb.)
npm install jimp               # alternatif sharp (pure JS)
npm install fluent-ffmpeg      # thumbnail/preview video
npm install audio-decode       # decode audio
npm install @roamhq/wrtc       # WebRTC native — dibutuhkan fitur VoIP
npm install link-preview-js    # auto link preview di pesan teks
npm install qrcode-terminal    # menampilkan QR login di terminal
```

Untuk **VoIP** kamu juga butuh binary **`ffmpeg`** terpasang di sistem (cek dengan `ffmpeg -version`) — dipakai untuk men-decode lagu jadi PCM.

> 💡 Kalau `sharp` atau `fluent-ffmpeg` tidak terpasang, library mencetak `[vinzsockets-baileys] WARNING: Module "..." is not installed` saat start. Ini **bukan error fatal**; hanya fitur terkait yang nonaktif.

### Requirement sistem

- **Node.js** `>= 20.0.0`
- Paket ini **ESM only** (`"type": "module"`) — pakai `import`. Dari project CommonJS gunakan `await import('@vinzsockets/baileys')`.

## 🚀 Mulai Cepat

> ⚠️ Opsi `printQRInTerminal` sudah **deprecated** (sejak Baileys v3) dan tidak lagi mencetak QR otomatis. Tangani QR sendiri lewat event `connection.update`, seperti contoh berikut.

```js
import makeWASocket, { useMultiFileAuthState, DisconnectReason } from '@vinzsockets/baileys'
import { Boom } from '@hapi/boom'
import qrcode from 'qrcode-terminal'

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')

  const sock = makeWASocket({ auth: state })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true }) // scan lewat Linked Devices

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode
      const shouldReconnect = code !== DisconnectReason.loggedOut
      console.log('Koneksi terputus, reconnect:', shouldReconnect)
      if (shouldReconnect) startBot()
    } else if (connection === 'open') {
      console.log('✅ Bot berhasil terkoneksi!')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return

    const jid = msg.key.remoteJid
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''

    if (text === '!ping') {
      await sock.sendMessage(jid, { text: 'Pong! 🏓' }, { quoted: msg })
    }
  })

  return sock
}

startBot()
```

## 🔐 Autentikasi & Koneksi

### Login via QR Code

Dengarkan `connection.update`, ambil field `qr`, lalu render (contoh di atas memakai `qrcode-terminal`). Scan lewat WhatsApp di HP → **Linked Devices → Link a Device**.

### Login via Pairing Code

Alternatif tanpa scan QR — cocok untuk server headless:

```js
const sock = makeWASocket({ auth: state })

if (!sock.authState.creds.registered) {
  const phoneNumber = '628123456789' // tanpa "+", spasi, atau strip
  const code = await sock.requestPairingCode(phoneNumber)
  console.log('Kode pairing:', code)
  // di HP: Linked Devices → Link with phone number
}
```

`requestPairingCode(phoneNumber, customPairingCode?)` menerima parameter kedua opsional untuk kode custom 8 karakter.

### Menyimpan Sesi Login

```js
import { useMultiFileAuthState } from '@vinzsockets/baileys'

const { state, saveCreds } = await useMultiFileAuthState('auth_info')
// state     -> makeWASocket({ auth: state })
// saveCreds -> dipanggil tiap event 'creds.update'
```

`useMultiFileAuthState(folder)` menyimpan kredensial & signal key dalam banyak file kecil. Sejak 7.0.2, karakter `/` dan `\` pada ID key ditulis sebagai `__`, dan `:` sebagai `-`, sehingga file **tidak mungkin keluar dari folder auth** (berlaku juga di Windows). Untuk produksi multi-instance, tulis auth state custom yang menyimpan ke database.

### Siklus hidup koneksi

| Method | Keterangan |
|---|---|
| `sock.logout(msg?)` | Logout resmi (sesi dihapus dari server) |
| `sock.end(error?)` | Menutup WebSocket tanpa logout (bisa reconnect dengan sesi sama) |
| `sock.registerSocketEndHandler(handler)` | **Baru.** Daftarkan callback yang dipanggil saat socket ditutup (mis. untuk membersihkan resource) |
| `sock.waitForSocketOpen()` | Menunggu WebSocket benar-benar terbuka |
| `sock.waitForConnectionUpdate(check, timeoutMs?)` | Menunggu kondisi tertentu pada `connection.update` |
| `sock.onUnexpectedError(err, msg)` | Hook penanganan error tak terduga |

## 🔄 Reconnect & DisconnectReason

| `DisconnectReason` | Kode | Penyebab umum | Tindakan |
|---|---|---|---|
| `connectionClosed` | 428 | Koneksi ditutup server tanpa alasan spesifik | Reconnect |
| `connectionLost` | 408 | Jaringan putus (timeout) | Reconnect |
| `connectionReplaced` | 440 | Sesi diambil alih koneksi lain dengan auth sama | **Jangan** reconnect — ada instance ganda |
| `timedOut` | 408 | Server tidak merespons | Reconnect |
| `loggedOut` | 401 | Device di-unlink / sesi dihapus | **Jangan** reconnect — hapus auth & login ulang |
| `badSession` | 500 | File sesi korup | Hapus auth & login ulang |
| `restartRequired` | 515 | WhatsApp minta restart (normal setelah pairing) | Reconnect langsung |
| `multideviceMismatch` | 411 | Versi protokol tidak cocok | Update library |
| `forbidden` | 403 | Akun dibatasi/diblokir | Jangan reconnect otomatis — investigasi |
| `unavailableService` | 503 | Layanan WhatsApp gangguan | Reconnect dengan backoff |

Contoh reconnect dengan exponential backoff:

```js
import { DisconnectReason } from '@vinzsockets/baileys'
import { Boom } from '@hapi/boom'

let retryCount = 0

sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
  if (connection === 'close') {
    const code = new Boom(lastDisconnect?.error)?.output?.statusCode
    if (code === DisconnectReason.loggedOut) return console.log('Sesi logout — hapus auth_info & login ulang.')

    retryCount++
    const delay = Math.min(retryCount * 2000, 30000)
    console.log(`Reconnect dalam ${delay}ms (percobaan ke-${retryCount})`)
    setTimeout(() => startBot(), delay)
  } else if (connection === 'open') {
    retryCount = 0
  }
})
```

## ⚙️ Konfigurasi `makeWASocket` Lengkap

| Opsi | Tipe | Default | Keterangan |
|---|---|---|---|
| `auth` | `AuthenticationState` | – | **Wajib.** Biasanya dari `useMultiFileAuthState()` |
| `logger` | `ILogger` | `pino` | Logger kustom. Level `'silent'` untuk mematikan log |
| `version` | `[n, n, n]` | `2.3000.1056491763` | Override versi WhatsApp Web saat handshake |
| `browser` | `[string, string, string]` | `Browsers.macOS('Chrome')` | Signature browser, mis. `Browsers.ubuntu('Chrome')`. Browser bertipe Android bersifat eksperimental dan memunculkan warning |
| `waWebSocketUrl` | `string \| URL` | `wss://web.whatsapp.com/ws/chat` | Endpoint WebSocket (berguna untuk mock server) |
| `noiseCertificateRoot` | `{ publicKey, serial? }` | root WhatsApp | **Baru.** Root key untuk verifikasi sertifikat server. Hanya perlu diubah untuk server uji milik sendiri |
| `connectTimeoutMs` | `number` | `20000` | Batas waktu koneksi |
| `defaultQueryTimeoutMs` | `number` | `60000` | Timeout default query ke server |
| `keepAliveIntervalMs` | `number` | `30000` | Interval ping untuk menjaga koneksi |
| `qrTimeout` | `number` | – | Waktu sebelum QR baru dibuat |
| `emitOwnEvents` | `boolean` | `true` | Event ikut terpicu untuk aksi socket sendiri |
| `markOnlineOnConnect` | `boolean` | `true` | Set status "online" saat konek |
| `syncFullHistory` | `boolean` | `true` | Minta sinkronisasi riwayat chat |
| `shouldSyncHistoryMessage({ syncType })` | `function` | semua kecuali `FULL` | Pilih jenis history yang diproses |
| `fireInitQueries` | `boolean` | `true` | Jalankan query inisialisasi saat connect |
| `generateHighQualityLinkPreview` | `boolean` | `false` | Upload thumbnail kualitas tinggi untuk link preview |
| `linkPreviewImageThumbnailWidth` | `number` | `192` | Lebar thumbnail link preview |
| `countryCode` | `string` | `'US'` | Kode negara nomor yang dipakai |
| `retryRequestDelayMs` / `maxMsgRetryCount` | `number` | `250` / `5` | Jeda & batas retry pengiriman |
| `enableAutoSessionRecreation` | `boolean` | `true` | Buat ulang sesi Signal otomatis saat gagal kirim |
| `enableRecentMessageCache` | `boolean` | `true` | Cache pesan terbaru untuk mempercepat retry |
| `shouldIgnoreJid(jid)` | `function` | `() => false` | Abaikan event & dekripsi dari JID tertentu |
| `patchMessageBeforeSending(msg, jids?)` | `function` | identitas | Modifikasi payload sebelum dikirim |
| `getMessage(key)` | `function` | `undefined` | Ambil pesan dari store sendiri (penting untuk retry). **Kembalikan hanya pesan yang kamu kirim sendiri** — lihat [Keamanan](#-keamanan-patch-baileys-702) |
| `cachedGroupMetadata(jid)` | `function` | `undefined` | Cache metadata grup kustom |
| `mediaCache` / `msgRetryCounterCache` / `userDevicesCache` / `callOfferCache` / `placeholderResendCache` | `CacheStore` | LRU in-memory | Cache kustom |
| `makeSignalRepository(...)` | `function` | libsignal | Override Signal repository |
| `transactionOpts` | `{ maxCommitRetries, delayBetweenTriesMs }` | `10` / `3000` | Pengaturan transaksi key store |
| `appStateMacVerification` | `{ patch, snapshot }` | `false` / `false` | Verifikasi MAC saat sync app state |
| `customUploadHosts` | array | `[]` | Host upload media kustom |
| `agent` / `fetchAgent` | `Agent` | – | Proxy untuk WebSocket / HTTP fetch |
| `options` | `RequestInit` | `{}` | Opsi tambahan fetch |
| `autoFollowNewsletterOnConnect` | `boolean` | `false` | Opt-in: follow `autoFollowNewsletterJid` saat konek |
| `autoFollowNewsletterJid` / `autoFollowNewsletterDelayMs` | `string` / `number` | `''` / `90000` | JID channel (wajib bila auto-follow aktif) & delay |

> ℹ️ Auto-follow channel **nonaktif secara default**. Aktifkan hanya untuk akunmu sendiri: `autoFollowNewsletterOnConnect: true` + `autoFollowNewsletterJid: '...@newsletter'`.

```js
import pino from 'pino'
import makeWASocket, { useMultiFileAuthState, Browsers } from '@vinzsockets/baileys'

const { state, saveCreds } = await useMultiFileAuthState('auth_info')

const sock = makeWASocket({
  auth: state,
  logger: pino({ level: 'silent' }),
  browser: Browsers.ubuntu('Chrome'),
  markOnlineOnConnect: true,
  syncFullHistory: false,
  autoFollowNewsletterOnConnect: false,
  generateHighQualityLinkPreview: true,
  shouldIgnoreJid: (jid) => jid.endsWith('@newsletter'),
  getMessage: async (key) => myMessageStore.get(key.id), // hanya pesan yang kamu kirim sendiri
})
```

## ⚡ Sistem Event

```js
sock.ev.on('messages.upsert', (data) => {})          // pesan baru masuk
sock.ev.on('messages.update', (data) => {})          // pesan diedit/dihapus/reaction
sock.ev.on('presence.update', (data) => {})          // online/typing berubah
sock.ev.on('groups.update', (data) => {})            // info grup berubah
sock.ev.on('group-participants.update', (data) => {})// member masuk/keluar/promote
sock.ev.on('chats.upsert', (data) => {})             // chat baru
sock.ev.on('contacts.update', (data) => {})          // kontak berubah
sock.ev.on('lid-mapping.update', (data) => {})       // pemetaan LID ↔ nomor telepon
sock.ev.on('call', (data) => {})                     // panggilan masuk/keluar
```

| Method `sock.ev` | Keterangan |
|---|---|
| `ev.process(handler)` | Satu handler untuk semua event (menerima object `events`), return fungsi unsubscribe |
| `ev.buffer()` / `ev.flush()` | Mulai / keluarkan buffer event (berguna saat sync history besar) |
| `ev.isBuffering()` | Cek mode buffer |
| `ev.createBufferedFunction(work)` | Bungkus fungsi async agar event-nya otomatis di-buffer |

> Sejak 7.0.2, error di satu handler stanza (sync maupun async) **hanya di-log** dan tidak lagi menghentikan socket; stanza yang sama tetap sampai ke handler lain. Frame yang tidak bisa didecode tetap mengakhiri koneksi.

## 💬 Mengirim Pesan Dasar

Semua lewat satu pintu: `sock.sendMessage(jid, content, options?)`.

### Teks

```js
await sock.sendMessage(jid, { text: 'Halo dari vinzsockets!' })

await sock.sendMessage(jid, {
  text: 'Halo @628123456789',
  mentions: ['628123456789@s.whatsapp.net'],
})

await sock.sendMessage(jid, { text: 'Ini balasan' }, { quoted: msg })
```

### Media

```js
await sock.sendMessage(jid, { image: { url: './foto.jpg' }, caption: 'Keterangan' })
await sock.sendMessage(jid, { video: { url: './video.mp4' }, caption: 'Video keren' })
await sock.sendMessage(jid, { audio: { url: './suara.mp3' }, ptt: true }) // ptt: true -> voice note
await sock.sendMessage(jid, {
  document: { url: './laporan.pdf' },
  mimetype: 'application/pdf',
  fileName: 'Laporan Bulanan.pdf',
})
await sock.sendMessage(jid, { sticker: { url: './stiker.webp' } })
```

### Lokasi & Kontak

```js
await sock.sendMessage(jid, { location: { degreesLatitude: -6.2, degreesLongitude: 106.8 } })

await sock.sendMessage(jid, {
  contacts: {
    displayName: 'Admin Harps',
    contacts: [{ vcard: 'BEGIN:VCARD\nVERSION:3.0\nFN:Admin Harps\nTEL;type=CELL:+628123456789\nEND:VCARD' }],
  },
})
```

### Poll & Event

```js
await sock.sendMessage(jid, {
  poll: { name: 'Mau nongkrong kapan?', values: ['Sabtu', 'Minggu', 'Gak bisa dua-duanya'], selectableCount: 1 },
})

await sock.sendMessage(jid, {
  event: {
    name: 'Meetup Komunitas',
    description: 'Ketemuan bulanan member',
    startDate: new Date('2026-12-20T19:00:00+07:00'),
    location: { degreesLatitude: -6.2, degreesLongitude: 106.8, name: 'Cafe XYZ' },
  },
})
```

### View-once, Edit & Hapus

```js
await sock.sendMessage(jid, { image: { url: './rahasia.jpg' }, viewOnce: true })
await sock.sendMessage(jid, { text: 'Teks sudah diedit', edit: msg.key })
await sock.sendMessage(jid, { delete: msg.key })
```

## 📥 Menerima & Memproses Pesan

```js
import { getContentType, extractMessageContent } from '@vinzsockets/baileys'

sock.ev.on('messages.upsert', async ({ messages, type }) => {
  // type: 'notify' (real-time) | 'append' (hasil sinkronisasi history)
  const msg = messages[0]
  if (!msg.message) return

  const content = extractMessageContent(msg.message) // buka wrapper ephemeral/viewOnce/edit
  const kind = getContentType(content)

  switch (kind) {
    case 'conversation':
    case 'extendedTextMessage':
      console.log('Teks:', content.conversation || content.extendedTextMessage?.text)
      break
    case 'imageMessage':
      console.log('Gambar, caption:', content.imageMessage.caption)
      break
    case 'buttonsResponseMessage':
      console.log('Klik tombol:', content.buttonsResponseMessage.selectedButtonId)
      break
    case 'listResponseMessage':
      console.log('Pilih list:', content.listResponseMessage.singleSelectReply?.selectedRowId)
      break
    case 'interactiveResponseMessage': {
      const params = JSON.parse(content.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson)
      console.log('Native flow response:', params)
      break
    }
  }
})
```

### Download media

```js
import { downloadMediaMessage } from '@vinzsockets/baileys'

const buffer = await downloadMediaMessage(
  msg,
  'buffer', // atau 'stream'
  {},
  { logger: sock.logger, reuploadRequest: sock.updateMediaMessage },
)
```

Aturan download sejak 7.0.2 (lihat [Keamanan](#-keamanan-patch-baileys-702)):

- `directPath` harus diawali satu `/`; `url` dari pengirim hanya dipakai bila menunjuk ke host `https://*.whatsapp.net`.
- Redirect hanya lewat HTTPS ke host media WhatsApp (maks. 5 hop).
- MAC media diverifikasi pada download penuh. Gagal → `Media MAC mismatch` / `Media file is truncated or malformed`.
- Untuk host sendiri, kirim opsi `host`. Kalau koneksi putus di tengah download, stream mengeluarkan event `error` (tidak lagi mematikan proses).
- Saat memakai `'stream'`, data keluar **sebelum** MAC selesai dicek — anggap tidak tepercaya sampai stream selesai tanpa error. Mode `'buffer'` sudah menangani ini.

### Reaction, Poll Vote & Event Response

```js
import { getAggregateVotesInPollMessage } from '@vinzsockets/baileys'

sock.ev.on('messages.update', (updates) => {
  for (const { key, update } of updates) {
    if (update.reactions) console.log('Reaction baru di', key.id, update.reactions)
    if (update.pollUpdates) {
      const votes = getAggregateVotesInPollMessage({ message: originalPollMsg.message, pollUpdates: update.pollUpdates })
      console.log('Hasil polling:', votes)
    }
  }
})
```

## 🧩 Interactive Message Engine (`sock.vinzsockets`)

Fitur andalan: mesin internal **`Dugong`**, diakses lewat properti **`sock.vinzsockets`** (sebelum v1.0.0 bernama `sock.ourin`). Kamu **tidak perlu memanggilnya manual** — cukup kirim `content` dengan properti kunci tertentu ke `sock.sendMessage()`, dan tipe pesan dideteksi otomatis lewat `sock.vinzsockets.detectType(content)`:

| Properti kunci di `content` | Tipe | Handler internal |
|---|---|---|
| `requestPaymentMessage` | `PAYMENT` | `handlePayment` |
| `productMessage` | `PRODUCT` | `handleProduct` |
| `interactiveButtons` | `INTERACTIVE_BUTTONS` | `handleInteractiveButtons` |
| `interactiveMessage.carouselMessage` | `CAROUSEL` | `handleCarousel` |
| `interactiveMessage` | `INTERACTIVE` | `handleInteractive` |
| `albumMessage` / `album` | `ALBUM` | `handleAlbum` |
| `eventMessage` | `EVENT` | `handleEvent` |
| `pollResultMessage` | `POLL_RESULT` | `handlePollResult` |
| `groupStatusMessage` | `GROUP_STORY` | `handleGroupStory` |

### Tombol Interaktif (Native Flow)

```js
await sock.sendMessage(jid, {
  text: 'Pilih salah satu opsi:',
  footer: 'vinzsockets Bot',
  interactiveButtons: [
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Tombol 1', id: 'btn1' }) },
    { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Kunjungi Website', url: 'https://vinzhosting.my.id' }) },
  ],
})
```

### Carousel

```js
await sock.sendMessage(jid, {
  interactiveMessage: {
    body: { text: 'Katalog produk kami:' },
    footer: { text: 'Geser untuk lihat lebih banyak' },
    carouselMessage: {
      cards: [
        {
          header: { title: 'Produk A', imageMessage: { url: './produk-a.jpg' } },
          body: { text: 'Deskripsi produk A' },
          nativeFlowMessage: {
            buttons: [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Beli', url: 'https://...' }) }],
          },
        },
        { header: { title: 'Produk B', imageMessage: { url: './produk-b.jpg' } }, body: { text: 'Deskripsi produk B' } },
      ],
    },
  },
})
```

### Album

```js
await sock.sendMessage(jid, {
  album: [
    { image: { url: './foto1.jpg' } },
    { image: { url: './foto2.jpg' } },
    { video: { url: './video1.mp4' } },
  ],
})
```

Album dikirim sebagai satu "parent message" (`albumMessage`), lalu tiap media ditautkan otomatis ke parent-nya (`messageAssociation` / `albumParentKey`) — di HP penerima tampil sebagai satu bubble galeri.

### Payment, Product & Poll Result

```js
await sock.sendMessage(jid, {
  requestPaymentMessage: { currency: 'IDR', amount: 50000, note: 'Pembayaran invoice #123', expiry: 0 },
})

await sock.sendMessage(jid, {
  productMessage: {
    product: {
      productId: 'SKU-001',
      title: 'Paket Hosting Pro',
      description: 'Hosting 1 tahun + domain gratis',
      currencyCode: 'IDR',
      priceAmount1000: 150000000, // satuan 1/1000
      productImage: { url: './produk.jpg' },
    },
    businessOwnerJid: jid,
  },
})

await sock.sendMessage(jid, {
  pollResultMessage: {
    name: 'Hasil polling: Mau nongkrong kapan?',
    pollVotes: [
      { optionName: 'Sabtu', optionVoteCount: 12 },
      { optionName: 'Minggu', optionVoteCount: 7 },
    ],
  },
})
```

### Group Story (Status Grup — `swgc`)

```js
await sock.swgc(groupJid, { text: 'Pengumuman penting buat semua member!' })

// atau lewat sendMessage
await sock.sendMessage(groupJid, { groupStatusMessage: { text: 'Pengumuman!' } })
```

`swgc()` hanya menerima JID grup (`@g.us`); selain itu melempar error 400.

### Status / Story dengan Mention

```js
await sock.vinzsockets.sendStatusWhatsApp(
  { image: { url: './story.jpg' }, text: 'Cerita hari ini' },
  ['628123456789@s.whatsapp.net', '120363000000000000@g.us'],
)

// alias tingkat atas
await sock.sendStatusMention({ text: 'Halo!' }, ['628123456789@s.whatsapp.net'])
```

### Message Builder (fluent API)

Modul `lib/Modded/message_builder.js` mengekspor builder fluent (`Button`, `ButtonV2`, `Carousel`, `AIRich`/`ORich`, `Toolkit`, `RowBuilder`, `CardBuilder`) untuk merakit pesan interaktif dengan chaining, lalu dikirim lewat `.build(jid)` + `relayMessage`. Builder ini adalah karya pihak ketiga — lihat [Kredit](#-kredit).

## 🤖 AI Rich Response Engine

Untuk membangun balasan kaya format ala asisten AI — tabel, list, code block dengan syntax highlighting, rumus LaTeX, dan link berkutipan. Cocok untuk bot AI chat, dokumentasi, dan edukasi.

### Tabel

```js
await sock.sendTable(
  jid,
  'Perbandingan Paket Hosting',
  ['Paket', 'Harga', 'Storage'],
  [
    ['Basic', 'Rp 20.000', '1 GB'],
    ['Pro', 'Rp 50.000', '5 GB'],
    ['Business', 'Rp 120.000', '20 GB'],
  ],
  msg, // quoted (opsional)
)
```

### List

```js
await sock.sendList(jid, 'Langkah Instalasi', [
  'Clone repository',
  'Jalankan npm install',
  ['Konfigurasi file .env', 'Isi API key dan token bot'], // sub-list
  'Jalankan npm start',
])
```

### Code Block

```js
await sock.sendCodeBlock(jid, `function sapa(nama) {\n  return \`Halo, \${nama}!\`\n}`, null, {
  language: 'javascript',
  title: 'contoh.js',
})
```

Highlighting didukung untuk JavaScript, Python, Go, Lua, dan Bash.

### LaTeX

```js
await sock.sendLatex(jid, null, {
  text: 'Rumus luas lingkaran:',
  expressions: [{ latexExpression: 'A = \\pi r^2', url: 'https://.../rendered.png', width: 200, height: 60 }],
})
```

Atau render otomatis jadi PNG lewat `sendLatexImage` / `sendLatexInlineImage` — keduanya butuh fungsi `renderLatexToPng` dan `uploadFn` buatanmu sendiri (rendering LaTeX→PNG tidak dibundel).

### Link dengan Citation & Preview

```js
await sock.sendLink(jid, 'Sumber referensi:', [{ url: 'https://example.com', displayName: 'Contoh' }], msg)
// item boleh juga berupa string URL saja
await sock.sendPreview(jid, { url: 'https://vinzhosting.my.id', title: 'VinzHosting', description: 'Hosting murah', caption: 'Cek ini' })
```

Tersedia juga varian `sendTableV2`, `sendCodeBlockV2`, `sendLinkV2` untuk format rich response generasi baru.

### Unified Response

```js
const sent = await sock.sendRichMessage(jid, [
  { type: 'TEXT', text: 'Berikut hasil analisis:' },
  { type: 'TABLE', ...tableContent },
], msg)

const captured = sock.captureUnifiedResponse(sent.message)
if (captured) await sock.sendUnifiedResponse(targetJid, null, captured)
```

## 📞 VoIP / Panggilan Suara + Playlist

`VoipClient` menjalankan panggilan suara WhatsApp lewat WASM engine — tanpa WhatsApp terbuka di HP kamu. Penerima tetap mendapat notifikasi panggilan masuk seperti biasa.

> **Prasyarat:** `@roamhq/wrtc` + `audio-decode` terpasang, dan binary **`ffmpeg`** tersedia di `PATH`.

### Panggilan dasar

```js
import makeWASocket, { useMultiFileAuthState, VoipClient } from '@vinzsockets/baileys'

const { state, saveCreds } = await useMultiFileAuthState('auth_info')
const sock = makeWASocket({ auth: state })
sock.ev.on('creds.update', saveCreds)
// ... tunggu connection === 'open'

const voip = new VoipClient({ resourcesPath: './voip-resources' })
await voip.connectWithSocket(sock)

const call = await voip.call('628123456789', {
  audioSource: './pesan-suara.mp3', // path / URL / Buffer / { source, title } / array
})

call.on('ringing', () => console.log('📞 Menghubungi...'))
call.on('connected', () => console.log('✅ Tersambung!'))
call.on('ended', (reason) => console.log('Berakhir:', reason))
call.on('audio', (pcm) => { /* Float32Array 16kHz mono dari lawan bicara */ })

await call.waitForEnd()
```

### Opsi `voip.call(nomor, options)`

| Opsi | Tipe | Default | Keterangan |
|---|---|---|---|
| `audioSource` | `string \| Buffer \| { source, title } \| array` | `'silence'` | Audio awal. Array = playlist. `'silence'` = tanpa audio |
| `durationMs` | `number` | `0` | Batas keras durasi call. `0` = tanpa batas *(dulu 120000)* |
| `idleTimeoutMs` | `number` | `120000` | Tutup call otomatis bila **tidak ada audio** selama N ms setelah tersambung. `0` = nonaktif |
| `loop` | `'off' \| 'track' \| 'queue' \| boolean` | `'off'` | Ulang lagu / seluruh antrian. `true` = `'queue'` |
| `volume` | `number` | `1` | 0 – 4 |

**Sumber audio** yang didukung: path file lokal, URL `http(s)` (dengan auto-reconnect ffmpeg), `lavfi:<filter>` (mis. `lavfi:sine=frequency=440:duration=3`), `Buffer`/`Uint8Array`, atau objek `{ source, title }`. Format apa pun yang dikenali ffmpeg boleh.

### Lanjut call setelah audio habis & putar lagu lain

Sebelum 1.0.0, pengirim frame berhenti ketika ffmpeg selesai sehingga call putus. Sekarang frame **hening dikirim terus** setiap 20 ms selama call hidup. Kamu bebas menambah lagu kapan saja:

```js
const call = await voip.call('628123456789', { audioSource: ['intro.mp3', 'lagu-1.mp3'] })

call.on('track-start', (t) => console.log('▶️', t.title))
call.on('track-end', (t, info) => console.log('⏹️', t.title, info.skipped ? '(di-skip)' : ''))

// antrian habis -> call TETAP hidup, tinggal isi lagi
call.on('queue-empty', () => call.enqueue('lagu-berikutnya.mp3'))

call.enqueue(['lagu-2.mp3', 'lagu-3.mp3'])   // tambah ke antrian
await call.play(bufferMp3)                    // putar sekarang (menyela), resolve saat selesai
call.skip()                                   // lompat lagu
call.pause(); call.resume()
call.setVolume(0.8)
call.setLoop('queue')                         // 'off' | 'track' | 'queue'
call.stop()                                   // hening + kosongkan antrian (call tetap tersambung)
await call.waitForIdle()                      // tunggu sampai semua lagu selesai
call.end()                                    // tutup panggilan
```

### API `ActiveCall`

| Member | Keterangan |
|---|---|
| `play(source, { queue? })` | Putar sekarang, menyela lagu berjalan (antrian utuh). `queue: true` = tambah ke belakang. Return `Promise` yang resolve saat lagu itu selesai (`{ skipped }`, `{ cleared }`, atau `{ ended }`). `'silence'` = `stop()` |
| `enqueue(source \| array)` | Tambah ke antrian, return panjang antrian |
| `skip()` | Lompat ke lagu berikutnya (antrian kosong → hening) |
| `stop()` | Hentikan lagu + kosongkan antrian; call tetap hidup |
| `clearQueue()` | Kosongkan antrian tanpa menghentikan lagu berjalan |
| `pause()` / `resume()` | Jeda / lanjut (saat jeda yang terkirim hening) |
| `setVolume(v)` / `volume` | 0 – 4, di-clip ke ±1 agar tidak distorsi |
| `setLoop(mode)` / `loop` | `'off'`, `'track'`, `'queue'` |
| `nowPlaying` / `queue` / `idle` / `paused` | Status saat ini |
| `waitForIdle()` | Resolve saat tidak ada lagu & antrian kosong |
| `audioStats` | `{ chunksEmitted, silenceChunks, underflowChunks, bytesProduced }` |
| `mute(bool)` | Mute mic |
| `end()` / `waitForEnd()` | Tutup panggilan / tunggu sampai selesai |
| `state` / `ended` | State saat ini (`CallState`) / apakah sudah berakhir |

### Event `ActiveCall`

| Event | Argumen | Kapan |
|---|---|---|
| `ringing` | – | Nada dering diterima lawan bicara |
| `connected` | – | Panggilan tersambung |
| `track-start` | `(track)` | Lagu mulai diputar |
| `track-end` | `(track, { skipped, error })` | Lagu selesai / di-skip / gagal |
| `queue-empty` | – | Semua lagu habis — **call tetap hidup** |
| `audio-error` | `(err, track)` | Lagu gagal diputar (file rusak, ffmpeg tidak ada); lagu dilewati |
| `idle-timeout` | – | Call ditutup karena idle melebihi `idleTimeoutMs` |
| `audio` | `(pcm)` | Frame audio dari lawan bicara |
| `ended` | `(reason)` | Panggilan berakhir |

`VoipClient` juga punya getter `activeCall` dan method `disconnect()`. Slot call dibebaskan otomatis saat `ended`, jadi `voip.call()` berikutnya langsung bisa dipakai tanpa `disconnect()`.

### Status panggilan (`CallState`)

| State | Keterangan |
|---|---|
| `Idle` | Belum ada panggilan |
| `Calling` | Sedang menghubungi |
| `PreacceptReceived` | Nada dering diterima lawan bicara |
| `ReceivedCall` | Ada panggilan masuk |
| `AcceptSent` / `AcceptReceived` | Proses terima panggilan |
| `Active` | Tersambung penuh |
| `ActiveElsewhere` | Aktif di device lain |
| `Ending` | Sedang ditutup |

### Call link & tolak panggilan

```js
const link = await sock.createCallLink('audio') // atau 'video'

sock.ev.on('call', async ([callEvent]) => {
  if (callEvent.status === 'offer') await sock.rejectCall(callEvent.id, callEvent.from)
})
```

## 👨‍👩‍👧‍👦 Manajemen Grup

| Method | Keterangan |
|---|---|
| `groupCreate(subject, participants)` | Buat grup baru |
| `groupMetadata(jid)` | Metadata lengkap grup |
| `groupLeave(id)` | Keluar dari grup |
| `groupUpdateSubject(jid, subject)` / `groupUpdateDescription(jid, description?)` | Ganti nama / deskripsi |
| `groupParticipantsUpdate(jid, participants, action)` | `'add' │ 'remove' │ 'promote' │ 'demote' │ 'modify'` |
| `groupInviteCode(jid)` / `groupRevokeInvite(jid)` | Ambil / reset kode invite |
| `groupAcceptInvite(code)` / `groupGetInviteInfo(code)` | Gabung / lihat info lewat kode |
| `groupRevokeInviteV4(groupJid, invitedJid)` / `groupAcceptInviteV4(key, inviteMessage)` | Undangan personal (v4) |
| `groupToggleEphemeral(jid, expiration)` | Pesan sementara (detik, 0 = mati) |
| `groupSettingUpdate(jid, setting)` | `'announcement' │ 'not_announcement' │ 'locked' │ 'unlocked'` |
| `groupMemberAddMode(jid, mode)` | `'admin_add' │ 'all_member_add'` |
| `groupJoinApprovalMode(jid, mode)` | `'on' │ 'off'` |
| `groupRequestParticipantsList(jid)` / `groupRequestParticipantsUpdate(jid, participants, action)` | Kelola request join (`'approve' │ 'reject'`) |
| `groupFetchAllParticipating()` | Semua grup yang diikuti |

```js
const group = await sock.groupCreate('Grup Komunitas vinzsockets', ['628123456789@s.whatsapp.net'])
await sock.groupParticipantsUpdate(group.id, ['628111111111@s.whatsapp.net'], 'promote')
await sock.groupSettingUpdate(group.id, 'announcement') // hanya admin yang bisa chat
```

Metadata grup kini juga membawa `pastParticipants` pada hasil sinkronisasi history.

## 👥 Manajemen Komunitas

API komunitas identik dengan grup, dengan prefix `community`:

| Method | Keterangan |
|---|---|
| `communityCreate(subject, body)` / `communityCreateGroup(subject, participants, parentJid)` | Buat komunitas / grup di dalam komunitas |
| `communityMetadata(jid)` / `communityLeave(id)` | Metadata / keluar |
| `communityUpdateSubject` / `communityUpdateDescription` | Ganti nama / deskripsi |
| `communityLinkGroup(groupJid, parentJid)` / `communityUnlinkGroup(...)` / `communityFetchLinkedGroups(jid)` | Kelola tautan grup |
| `communityParticipantsUpdate` / `communityRequestParticipantsList` / `communityRequestParticipantsUpdate` | Kelola member & request join |
| `communityInviteCode` / `communityRevokeInvite` / `communityAcceptInvite` / `communityGetInviteInfo` | Kode invite |
| `communityRevokeInviteV4` / `communityAcceptInviteV4` | Undangan personal |
| `communityToggleEphemeral` / `communitySettingUpdate` / `communityMemberAddMode` / `communityJoinApprovalMode` | Pengaturan |
| `communityFetchAllParticipating()` | Semua komunitas yang diikuti |

## 📰 Newsletter / Channel WhatsApp

| Method | Keterangan |
|---|---|
| `newsletterCreate(name, description?)` | Buat channel |
| `newsletterMetadata(type, key)` | Metadata — `type`: `'invite'` atau `'jid'` |
| `newsletterUpdate(jid, updates)` / `newsletterUpdateName` / `newsletterUpdateDescription` | Update data channel |
| `newsletterUpdatePicture(jid, content)` / `newsletterRemovePicture(jid)` | Foto profil channel |
| `newsletterFollow` / `newsletterUnfollow` / `newsletterMultipleFollow(jids)` | Follow/unfollow |
| `newsletterMute` / `newsletterUnmute` | Notifikasi |
| `newsletterSubscribers(jid)` / `newsletterAdminCount(jid)` | Statistik |
| `newsletterReactMessage(jid, serverId, reaction?)` | React ke post |
| `newsletterFetchMessages(jid, count, since, after)` | Riwayat post |
| `newsletterFetchAllSubscribe()` / `subscribeNewsletterUpdates(jid)` | Daftar channel / update real-time |
| `newsletterChangeOwner` / `newsletterDemote` / `newsletterDelete` / `newsletterAction` | Administrasi |
| `cekIDSaluran(url)` | Detail channel dari link invite (tanpa follow) |

```js
const channel = await sock.newsletterCreate('Update vinzsockets', 'Channel resmi info rilis')
await sock.newsletterUpdatePicture(channel.id, { url: './logo-channel.jpg' })

const info = await sock.cekIDSaluran('https://whatsapp.com/channel/xxxxxxxxxxxxx')
```

> ID query follow/unfollow channel diperbarui di v1.0.0 mengikuti upstream; `QueryIds` & `XWAPaths` kini diekspor dari `Types/Mex`.

## 🛍️ Business & Katalog Produk

| Method | Keterangan |
|---|---|
| `getCatalog({ jid, limit, cursor })` / `getCollections(jid?, limit?)` | Katalog & koleksi |
| `productCreate` / `productUpdate(productId, update)` / `productDelete(productIds)` | Kelola produk |
| `getOrderDetails(orderId, tokenBase64)` | Detail pesanan |
| `getBusinessProfile(jid)` / `updateBusinessProfile(args)` (alias `updateBussinesProfile`) | Profil bisnis |
| `updateCoverPhoto(photo)` / `removeCoverPhoto(id)` | Foto sampul katalog |

## 👤 Profil & Privasi

```js
await sock.updateProfileName('vinzsockets Bot')
await sock.updateProfileStatus('Online 24 jam 🚀')
await sock.updateProfilePicture(sock.user.id, { url: './avatar.jpg' })
await sock.removeProfilePicture(sock.user.id)

await sock.updateLastSeenPrivacy('contacts')       // 'all' | 'contacts' | 'contact_blacklist' | 'none'
await sock.updateOnlinePrivacy('match_last_seen')  // 'all' | 'match_last_seen'
await sock.updateProfilePicturePrivacy('all')
await sock.updateStatusPrivacy('contacts')
await sock.updateReadReceiptsPrivacy('none')       // 'all' | 'none'
await sock.updateGroupsAddPrivacy('contacts')
await sock.updateCallPrivacy('known')              // 'all' | 'known'
await sock.updateMessagesPrivacy('contacts')
await sock.updateDisableLinkPreviewsPrivacy(false)
await sock.updateDefaultDisappearingMode(604800)   // 7 hari (detik)

const settings = await sock.fetchPrivacySettings()
const blocked = await sock.fetchBlocklist()
await sock.updateBlockStatus(jid, 'block') // atau 'unblock'
```

## 🏷️ Kontak, Label & Modifikasi Chat

```js
await sock.addOrEditContact(jid, { firstName: 'Budi', fullName: 'Budi Santoso' })
await sock.removeContact(jid)

// label (akun Business)
await sock.addLabel(jid, { labelId: '1', type: 'add' })
await sock.addChatLabel(jid, '1')
await sock.removeChatLabel(jid, '1')
await sock.addMessageLabel(jid, msg.key.id, '1')
await sock.removeMessageLabel(jid, msg.key.id, '1')

await sock.star(jid, [{ id: msg.key.id, fromMe: true }], true)

await sock.chatModify({ archive: true, lastMessages: [msg] }, jid)
await sock.chatModify({ pin: true }, jid)
await sock.chatModify({ mute: 8 * 60 * 60 * 1000 }, jid)

await sock.addOrEditQuickReply({ shortcut: '/halo', message: 'Halo, ada yang bisa dibantu?' })
await sock.removeQuickReply(timestamp)
```

## 🏷️ Sticker Pack Custom

```js
import { makeStickerPack } from '@vinzsockets/baileys'

const pack = makeStickerPack({
  name: 'Paket Stiker vinzsockets',
  publisher: 'vinzsockets',           // default: 'vinzsockets AI'
  description: 'Koleksi stiker',
  stickers: [
    { sticker: { url: './stiker1.webp' }, emojis: ['😄'] },
    { sticker: { url: './stiker2.webp' }, emojis: ['🔥'] },
    bufferStiker3,                     // Buffer langsung juga boleh
  ],
  cover: { url: './cover.jpg' },     // default: stiker pertama
})

await sock.sendMessage(jid, pack)
```

## 🔎 USync, Status & Utilitas Lain

```js
const result = await sock.onWhatsApp('628123456789')              // [{ jid, exists }]
const statuses = await sock.fetchStatus('628123456789', '628987654321')
const durations = await sock.fetchDisappearingDuration('628123456789')
const avatarUrl = await sock.profilePictureUrl(jid, 'image')

await sock.sendPresenceUpdate('composing', jid)
await sock.presenceSubscribe(jid)

// info pembatasan akun (baru di 1.0.0)
const timelock = await sock.fetchAccountReachoutTimelock()
const cap = await sock.fetchNewChatMessageCap()

// query USync kustom — kini tersedia protokol username
import { USyncQuery, USyncUser } from '@vinzsockets/baileys'
const query = new USyncQuery().withContactProtocol().withUsernameProtocol().withUser(new USyncUser().withPhone('+628123456789'))
const res = await sock.executeUSyncQuery(query)
```

## 🔗 Utilitas JID

| Fungsi | Keterangan |
|---|---|
| `jidNormalizedUser(jid)` | Normalisasi JID (hapus device id) |
| `jidDecode(jid)` / `jidEncode(user, server, device?, agent?)` | Pecah / rakit JID |
| `areJidsSameUser(a, b)` | Cek user yang sama (beda device dianggap sama) |
| `isJidGroup` / `isJidBroadcast` / `isJidStatusBroadcast` / `isJidNewsletter` | Cek tipe JID |
| `isJidBot` / `isJidMetaAI` | Bot resmi WhatsApp / Meta AI |
| `isPnUser(jid)` / `isLidUser(jid)` | Nomor telepon vs. LID (*Linked ID*) |

Konstanta: `S_WHATSAPP_NET`, `STORIES_JID`, `SERVER_JID`, `PSA_WID`, `OFFICIAL_BIZ_JID`, `META_AI_JID`.

## 🛡️ Keamanan (Patch Baileys 7.0.2)

v1.0.0 menggabungkan rilis keamanan **Baileys 7.0.2** ke dalam fork. Ringkasan advisory yang ditutup:

| Advisory | Severity | Ringkasan |
|---|---|---|
| GHSA-xq6x-f65q-gm4j | High | Handshake Noise menerima sertifikat server yang tidak ditandatangani WhatsApp |
| GHSA-mchp-4q3r-rw7m | High | Retry receipt bisa membuat akun mengirim ulang pesan yang diterimanya sebagai miliknya sendiri |
| GHSA-mpch-h3qj-2v56 | High | Proses bisa di-crash dari jauh lewat download media & stanza cacat |
| GHSA-j837-5w38-8ccf | Medium | Download media diarahkan ke host pilihan pengirim, MAC media tidak dicek |
| GHSA-cwvh-p3gm-x27q | Medium | SSRF lewat link preview |
| GHSA-6v5f-rv4q-qmqr | Low | ID sender key bisa menulis file auth di luar folder auth (Windows) |
| GHSA-26m9-5cgg-jg63 | – | `libsignal` 6.0.0 mencetak key material ke log → wajib `libsignal ^6.0.1` |

### Perubahan perilaku yang perlu kamu tahu

- **Sertifikat server.** Handshake memverifikasi seluruh rantai sertifikat terhadap root key WhatsApp. Untuk server uji sendiri: `makeWASocket({ noiseCertificateRoot: { publicKey, serial } })`.
- **Retry receipt.** Socket hanya menjawab retry dengan pesan yang **dikirim device ini sendiri** (dari cache kirim atau `getMessage`). Jika `getMessage`-mu juga mengembalikan pesan masuk, filter dengan `key.fromMe`.
- **Media.** Lihat aturan download di bagian [Menerima & Memproses Pesan](#-menerima--memproses-pesan).
- **Link preview.** URL yang resolve ke alamat loopback/privat/link-local tidak diberi preview (dicek ulang saat connect dan di setiap redirect, maks. 5). Header kustom hanya dikirim ke origin yang diminta. Dengan `proxyUrl`/dispatcher kustom, alamat dicek sebelum request tetapi tidak saat connect.
- **Stanza handler.** Error di satu handler hanya di-log, tidak lagi menjatuhkan socket.
- **Auth state.** Nama file dibersihkan (`/`, `\` → `__`, `:` → `-`).

> Laporkan kerentanan secara privat — jangan lewat issue publik.

## 🧰 Referensi API Tingkat Lanjut (Low-Level)

### Koneksi & query mentah

| Method | Keterangan |
|---|---|
| `query(node, timeoutMs?)` | Kirim binary node mentah dan tunggu balasan |
| `sendNode(frame)` / `sendRawMessage(data)` | Kirim tanpa menunggu balasan / data mentah ke WebSocket |
| `generateMessageTag()` | Tag unik query/pesan |
| `waitForMessage(msgId, timeoutMs?)` | Tunggu balasan pesan tertentu |
| `ws` / `logger` / `user` / `type` | WebSocket mentah / logger / akun login / selalu `'md'` |
| `serverProps` | Properti konfigurasi dari server |
| `getMediaHost()` | Host media yang sedang dipakai |

### Enkripsi & Signal

| Method | Keterangan |
|---|---|
| `uploadPreKeys(count?, retryCount?)` / `uploadPreKeysToServerIfRequired()` | Upload pre-key |
| `digestKeyBundle()` / `rotateSignedPreKey()` | Verifikasi key bundle / rotasi signed pre-key |
| `assertSessions(jids, force?)` | Pastikan sesi Signal ada |
| `issuePrivacyTokens(jids, timestamp?)` | **Baru** (menggantikan `getPrivacyTokens`) — terbitkan privacy/tc token |
| `signalRepository` / `authState` | Key store / state autentikasi mentah |

### Pesan tingkat rendah

| Method | Keterangan |
|---|---|
| `relayMessage(jid, message, options)` | Fondasi dari `sendMessage()` |
| `createParticipantNodes(...)` | Node terenkripsi per-participant |
| `upsertMessage(msg, type)` | Masukkan pesan ke pipeline event |
| `sendMessageAck(node, errorCode?)` / `sendRetryRequest(node, forceIncludeKeys?)` | Ack / minta kirim ulang |
| `requestPlaceholderResend(messageKey, msgData?)` / `fetchMessageHistory(...)` | Resend placeholder / minta history |
| `readMessages(keys)` / `sendReceipt(...)` / `sendReceipts(keys, type)` | Read receipt |
| `updateMediaMessage(message)` / `refreshMediaConn(forceGet?)` / `waUploadToServer` | Media |
| `getUSyncDevices(jids, useCache, ignoreZeroDevices)` / `executeUSyncQuery(query)` | USync |
| `updateMemberLabel(jid, memberLabel)` / `sendPeerDataOperationMessage(pdo)` / `getBotListV2()` | Lain-lain |

### App state & mutex

| Member | Keterangan |
|---|---|
| `appPatch(patchCreate)` / `resyncAppState(collections, isInitialSync)` / `cleanDirtyBits(type, ts?)` | Sinkronisasi app state |
| `messageMutex` / `receiptMutex` / `appStatePatchMutex` / `notificationMutex` / `devicesMutex` | Mutex internal (`.mutex(fn)`) |
| `messageRetryManager` / `userDevicesCache` / `placeholderResendCache` | Manajer retry & cache (bisa `null`) |
| `wamBuffer` / `sendWAMBuffer(buffer)` / `sendUnifiedSession()` / `updateServerTimeOffset(...)` | Telemetri & sesi |

Sinkronisasi app state di 1.0.0 lebih tahan error: kunci yang hilang memicu *Blocked → retry* saat `APP_STATE_SYNC_KEY_SHARE` tiba, dan kegagalan yang tidak bisa dipulihkan dikenali lewat `isAppStateSyncIrrecoverable` / `isMissingKeyError` (dengan batas `MAX_SYNC_ATTEMPTS`).

## 📁 Struktur Proyek Bot yang Disarankan

```
my-whatsapp-bot/
├── auth_info/              → sesi (useMultiFileAuthState) — JANGAN di-commit
├── plugins/                → satu file per command/fitur
│   ├── ping.js
│   └── admin/kick.js
├── lib/
│   ├── loadPlugins.js
│   └── database.js
├── config.js
├── index.js                → entry point
├── package.json
└── .gitignore              → wajib masukkan auth_info/
```

`plugins/ping.js`:

```js
export default {
  command: '!ping',
  description: 'Cek apakah bot masih hidup',
  execute: async (sock, msg) => {
    const start = Date.now()
    await sock.sendMessage(msg.key.remoteJid, { text: `Pong! ${Date.now() - start}ms` }, { quoted: msg })
  },
}
```

`lib/loadPlugins.js`:

```js
import { readdirSync } from 'fs'

export async function loadPlugins(sock) {
  const commands = new Map()
  for (const file of readdirSync('./plugins').filter((f) => f.endsWith('.js'))) {
    const { default: plugin } = await import(`../plugins/${file}`)
    commands.set(plugin.command, plugin)
  }

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
    const [cmd, ...args] = text.trim().split(/\s+/)
    await commands.get(cmd.toLowerCase())?.execute(sock, msg, args)
  })
  return commands
}
```

## 🚀 Deployment ke Produksi

### PM2 (VPS)

```bash
npm install -g pm2
pm2 start index.js --name whatsapp-bot
pm2 save && pm2 startup
pm2 logs whatsapp-bot
```

### Docker

```dockerfile
FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
VOLUME ["/app/auth_info"]
CMD ["node", "index.js"]
```

```bash
docker build -t whatsapp-bot .
docker run -d --name whatsapp-bot -v $(pwd)/auth_info:/app/auth_info whatsapp-bot
```

> 💡 Selalu mount `auth_info/` sebagai volume persisten, kalau tidak bot minta scan ulang tiap container restart. Baris `ffmpeg` hanya perlu bila memakai VoIP.

## ✅ Best Practices & Tips Performa

- **Isi `getMessage` dan `cachedGroupMetadata`.** Keduanya sangat memengaruhi kecepatan & keandalan kirim ke grup besar. `getMessage` hanya boleh mengembalikan pesan yang kamu kirim sendiri.
- **Jangan buffering tanpa batas.** Pasangkan `ev.buffer()` dengan `ev.flush()`, atau pakai `ev.createBufferedFunction()`.
- **Beri jeda saat broadcast** (≥ 1 detik per pesan) untuk mengurangi risiko nomor dibatasi.
- **Pakai `shouldIgnoreJid`** untuk broadcast/channel yang tidak perlu diproses.
- **Satu folder sesi = satu proses.** Berbagi folder antar dua `makeWASocket` memicu `connectionReplaced`.
- **Backup `auth_info/`** secara berkala.
- **VoIP:** pasang `idleTimeoutMs` yang masuk akal agar call tidak menggantung selamanya, dan antrikan lagu lewat `enqueue()` alih-alih membuat call baru.
- **Matikan auto-follow channel** (`autoFollowNewsletterOnConnect: false`) bila tidak dibutuhkan.

## 🗂️ Struktur Folder & Modul

```
@vinzsockets/baileys/
├── WAProto/              → skema protobuf WhatsApp (.proto) + hasil generate
├── lib/
│   ├── Socket/           → koneksi WebSocket & modul fitur: chats, groups, communities,
│   │                       newsletter, business, messages-send, messages-recv,
│   │                       dugong.js (Interactive Message Engine)
│   ├── VoIP/             → engine panggilan: wasm-engine, relay-transport, signaling,
│   │                       audio-feeder (feeder + AudioPlaylist), worker-bootstrap, index (VoipClient/ActiveCall)
│   ├── Modded/           → message_builder.js — builder fluent pesan interaktif
│   ├── Signal/           → Signal Protocol, libsignal repository, LID mapping
│   ├── WAUSync/          → protokol USync (status/device/kontak/username)
│   ├── WABinary/         → encode/decode binary node
│   ├── WAM/              → WhatsApp Analytics Messaging
│   ├── Utils/            → auth state, sticker-pack, rich-messages, link-preview, noise-handler,
│   │                       chat-utils, history, messages-media, tc-token-utils, dll.
│   ├── Types/            → seluruh tipe TypeScript (termasuk Mex.js untuk newsletter)
│   └── Defaults/         → konfigurasi default socket, versi WA, browser signature
├── CHANGELOG.md
└── package.json
```

## 🧪 Contoh Lengkap: Bot Serba Guna

```js
import makeWASocket, {
  useMultiFileAuthState, DisconnectReason, getContentType, downloadMediaMessage, VoipClient,
} from '@vinzsockets/baileys'
import { Boom } from '@hapi/boom'
import qrcode from 'qrcode-terminal'
import pino from 'pino'

const logger = pino({ level: 'silent' })

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')

  const sock = makeWASocket({
    auth: state,
    logger,
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    autoFollowNewsletterOnConnect: false,
    getMessage: async () => undefined,
  })

  const voip = new VoipClient()

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true })

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode
      if (code === DisconnectReason.loggedOut) return console.log('❌ Logout. Hapus auth_info lalu login ulang.')
      console.log('🔄 Reconnect...')
      startBot()
    } else if (connection === 'open') {
      console.log('✅ Bot vinzsockets siap!')
      await voip.connectWithSocket(sock)
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return

    const jid = msg.key.remoteJid
    const kind = getContentType(msg.message)

    if (kind === 'buttonsResponseMessage' || kind === 'interactiveResponseMessage') {
      return sock.sendMessage(jid, { text: 'Terima kasih sudah memilih!' }, { quoted: msg })
    }

    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
    const [cmd, ...args] = text.trim().split(/\s+/)

    switch (cmd.toLowerCase()) {
      case '!ping':
        await sock.sendMessage(jid, { text: 'Pong! 🏓' }, { quoted: msg })
        break

      case '!menu':
        await sock.sendMessage(jid, {
          text: 'Selamat datang di vinzsockets Bot 👋',
          footer: 'vinzsockets Bot',
          interactiveButtons: [
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '📊 Lihat Harga', id: '!harga' }) },
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'ℹ️ Tentang Bot', id: '!about' }) },
          ],
        }, { quoted: msg })
        break

      case '!harga':
        await sock.sendTable(jid, 'Daftar Harga Layanan', ['Paket', 'Harga'], [
          ['Basic', 'Rp 20.000'], ['Pro', 'Rp 50.000'], ['Business', 'Rp 120.000'],
        ], msg)
        break

      case '!sticker':
        if (msg.message.imageMessage) {
          const buffer = await downloadMediaMessage(msg, 'buffer', {})
          await sock.sendMessage(jid, { sticker: buffer }, { quoted: msg })
        } else {
          await sock.sendMessage(jid, { text: 'Kirim gambar dengan caption !sticker.' }, { quoted: msg })
        }
        break

      case '!telpon': { // !telpon 628123456789 lagu1.mp3 lagu2.mp3
        const [nomor, ...lagu] = args
        const call = await voip.call(nomor, { audioSource: lagu, idleTimeoutMs: 60_000 })
        call.on('queue-empty', () => sock.sendMessage(jid, { text: 'Semua lagu selesai — call masih tersambung 🎧' }))
        call.on('ended', (r) => sock.sendMessage(jid, { text: `Panggilan berakhir: ${r}` }))
        break
      }
    }
  })

  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    if (action !== 'add') return
    for (const p of participants) {
      await sock.sendMessage(id, { text: `Selamat datang @${p.split('@')[0]}! 🎉`, mentions: [p] })
    }
  })

  return sock
}

startBot()
```

## 🔁 Panduan Migrasi ke v1.0.0

| Dari (3.3.x) | Ke (1.0.0) | Catatan |
|---|---|---|
| `sock.ourin.*` | `sock.vinzsockets.*` | Rename properti engine `Dugong`. Cari-ganti semua pemanggilan di plugin/bot |
| `sock.getPrivacyTokens(jids)` | `sock.issuePrivacyTokens(jids, timestamp?)` | Mengikuti upstream |
| `voip.call(n, { durationMs })` default 120 dtk | default **tanpa batas** + `idleTimeoutMs: 120000` | Untuk perilaku lama: `{ durationMs: 120000 }` |
| `call._audioSource` / `new ActiveCall(id, engine, durationMs)` | Masih kompatibel | Argumen ke-3 boleh angka atau `{ durationMs, idleTimeoutMs }` |
| `MIN_UPLOAD_INTERVAL` | dihapus | Tidak dipakai lagi oleh upstream |
| `getMessage` mengembalikan pesan masuk | filter `key.fromMe` | Retry hanya untuk pesan buatan sendiri |
| Link preview ke alamat privat/lokal | tidak lagi diberi preview | Proteksi SSRF |
| `printQRInTerminal: true` | tangani `qr` di `connection.update` | Deprecated sejak Baileys v3 |
| Warning `[ourin-baileys]` | `[vinzsockets-baileys]` | Hanya mempengaruhi filter log |
| Publisher sticker pack default | `vinzsockets AI` | Set `publisher` sendiri bila perlu |
| `Types/Newsletter` | alias ke `Types/Mex` | `import { QueryIds } from '@vinzsockets/baileys'` tetap jalan |

Cari sisa pemakaian lama di proyekmu:

```bash
grep -rn "\.ourin\b\|getPrivacyTokens" ./plugins ./lib
```

## 🛠️ Troubleshooting

**QR tidak muncul di terminal**
→ `printQRInTerminal` sudah deprecated. Ambil field `qr` dari `connection.update` dan render dengan `qrcode-terminal` (lihat [Mulai Cepat](#-mulai-cepat)).

**Warning `Module "sharp" is not installed` / `"fluent-ffmpeg" is not installed`**
→ Bukan error fatal. `npm install sharp` untuk resize gambar, `npm install fluent-ffmpeg` untuk preview video.

**`requestPairingCode` gagal / kode ditolak**
→ Format nomor tanpa `+`, spasi, atau strip (`628123456789`).

**`Not connected. Call connectWithSocket() first.` (VoIP)**
→ Panggil `await voip.connectWithSocket(sock)` setelah `connection === 'open'`.

**VoIP tersambung tapi tidak ada suara**
→ Cek `ffmpeg -version`. Tanpa ffmpeg, event `audio-error` terpicu untuk tiap lagu dan yang terkirim hanya hening. Pantau `call.audioStats.silenceChunks`.

**Call tertutup sendiri setelah lagu habis**
→ Itu `idleTimeoutMs` (default 120 detik tanpa audio). Naikkan nilainya, set `0` untuk menonaktifkan, atau `enqueue()` lagu baru di event `queue-empty`.

**`A call is already active.`**
→ Pada 3.3.x slot call tidak dibebaskan. Di 1.0.0 sudah otomatis; update library.

**`Media MAC mismatch` / `Media redirect is not allowed` saat download**
→ Perlindungan 7.0.2. Pesan/URL kemungkinan rusak atau diarahkan ke host non-WhatsApp. Untuk host milikmu, kirim opsi `host`.

**Handshake gagal pada server uji sendiri**
→ Berikan `noiseCertificateRoot: { publicKey, serial? }` dari server ujimu.

**`TypeError: sock.ourin is undefined`**
→ Sudah diganti jadi `sock.vinzsockets`. Lihat [Panduan Migrasi](#-panduan-migrasi-ke-v1.0.0).

**Sesi logout sendiri (`loggedOut`)**
→ Device di-unlink dari HP, batas device tertaut terlampaui, atau auth state korup. Hapus folder auth dan login ulang.

**Pesan interactive/carousel tidak muncul di sebagian device**
→ Native flow/carousel butuh WhatsApp penerima versi cukup baru; device lama menampilkan fallback teks.

## ❓ FAQ

**Apakah paket ini resmi dari WhatsApp/Meta?**
Tidak. Ini library pihak ketiga (reverse-engineered) berbasis Baileys. Automasi masif/spam berisiko membuat nomor diblokir.

**Bisa dipakai di banyak nomor dalam satu server?**
Bisa — buat instance `makeWASocket` terpisah dengan folder `useMultiFileAuthState` berbeda per nomor.

**Mendukung TypeScript?**
Ya — definisi tipe ada di `lib/index.d.ts`, termasuk VoIP (`VoipClient`, `ActiveCall`, `CallOptions`, event, dan tipe playlist).

**Kenapa harus ESM?**
`package.json` memakai `"type": "module"`. Dari CommonJS gunakan `await import('@vinzsockets/baileys')`.

**Kenapa call VoIP bisa lanjut setelah lagu habis?**
Pengirim frame berjalan terus dan mengirim hening di sela lagu. Kamu mengisi antrian kapan saja; call hanya ditutup oleh `end()`, lawan bicara, `durationMs`, atau `idleTimeoutMs`.

**Apakah fitur VoIP aman dipakai?**
Memakai protokol panggilan WhatsApp apa adanya (bukan eksploit), tapi tetap tunduk pada Terms of Service WhatsApp/Meta. Jangan dipakai untuk spam call.

**Apakah library ini mem-follow channel secara otomatis?**
Tidak. Default-nya nonaktif; hanya jalan bila kamu set `autoFollowNewsletterOnConnect: true` dan mengisi `autoFollowNewsletterJid`.

## 📝 Changelog

Ringkasan versi terbaru — riwayat lengkap ada di **[CHANGELOG.md](CHANGELOG.md)**.

### v1.0.0 — 2026-12-05

- 🔐 Gabung patch keamanan **Baileys 7.0.2** (6 advisory) + `libsignal ^6.0.1`.
- 📞 VoIP: call tidak putus saat audio habis, antrian lagu (`play`/`enqueue`/`skip`/`stop`/`pause`/`loop`/`volume`), sumber Buffer & URL, event baru, slot call otomatis dibebaskan.
- 🔁 Rebrand internal: `sock.ourin` → `sock.vinzsockets`, tag log & publisher default.
- 🌐 Versi WA `2.3000.1056491763`, `USyncUsernameProtocol`, `fetchAccountReachoutTimelock`, `fetchNewChatMessageCap`, `registerSocketEndHandler`, `issuePrivacyTokens`, app state sync lebih tahan error.
- 🗞️ Newsletter: ID query follow/unfollow baru, `Types/Mex`.
- 🐞 Fix `ReferenceError` di `Button.build()`.
- 📦 Dependensi diperbarui, `axios` ditambahkan.

### v3.3.13

- Rilis modded build berbasis Baileys v3 (rc).

## 🤝 Kontribusi

Pull request dan issue sangat terbuka.

1. Fork repository ini.
2. Buat branch: `git checkout -b fitur/nama-fitur`.
3. Pastikan perubahan lolos uji import (`node -e "import('./lib/index.js')"`) dan tidak menambah nama/identitas dari proyek lain di kode.
4. Jelaskan perubahan secara ringkas di deskripsi PR, dan tambahkan entri di `CHANGELOG.md`.

## 🙏 Kredit

- **[WhiskeySockets/Baileys](https://github.com/WhiskeySockets/Baileys)** — basis WhatsApp Web Multi-Device API open-source (MIT). v1.0.0 mengikuti rilis 7.0.2; terima kasih kepada para pelapor kerentanan (P. Cunha, N. Weinberger, R. Linhares, S. Pundir).
- **Interactive Message Builder** (`lib/Modded/message_builder.js`) — oleh **Nixel** (NIXCODE). Watermark di dalam kode **tidak boleh dihapus**. Boleh dipakai & dimodifikasi untuk proyek pribadi maupun komersial, tapi tidak boleh di-upload ulang, dijual ulang, dilisensikan ulang, atau didistribusikan sebagai produk berdiri sendiri, dan tidak boleh diklaim sebagai karya sendiri.
- **VoIP** (`lib/VoIP`, berasal dari `baileys-caller`) — oleh **ShellTear**. Audio feeder & playlist di v1.0.0 dikembangkan di atasnya.
- **Lily-Baileys** dan kontributor komunitas lain atas berbagai modul tambahan.
- Dikembangkan & di-maintain oleh **vinzsockets**.

## 📄 Lisensi & Disclaimer

Dilisensikan di bawah **MIT License** — lihat ketentuan tambahan pada bagian [Kredit](#-kredit) untuk modul Interactive Message Builder.

**Disclaimer:** Proyek ini tidak berafiliasi, didukung, atau disponsori oleh WhatsApp Inc. maupun Meta Platforms, Inc. "WhatsApp" adalah merek dagang milik Meta Platforms, Inc. Gunakan library ini dengan bijak — penyalahgunaan untuk spam, penipuan, atau pelanggaran Terms of Service WhatsApp sepenuhnya menjadi tanggung jawab pengguna, bukan pengembang library ini.

---

<div align="center">

Dibuat dengan ❤️ oleh komunitas **vinzsockets**

</div>
