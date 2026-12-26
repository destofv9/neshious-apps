# Neshious Apps

Free, ad-free Android APKs, bot plugins, and PC scripts by Neshious (destofv9). Android apps require Android 8+.

> **Repository layout note:** App folders keep their original names and locations on purpose — installed apps check those exact paths for in-app updates, so folders must not be moved or renamed.

## 📱 Apps

Every app checks for updates on launch. When a new version is available, the app shows what's new and asks to update — tap **Update now** to download and install, or **Later** and it will remind you next launch. Each folder contains the app's APK and its update manifest (`update.json`, or `version.json` for Wingman).

| Folder | App | Version | Purpose | Download |
|---|---|---|---|---|
| [`grab/`](grab/) | ClipGrab | 1.1.4 | Download TikTok / Facebook / Instagram / YouTube videos from a link | [neshious-grab.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/grab/neshious-grab.apk) |
| [`reply-wingman/`](reply-wingman/) | Wingman | 1.0.6 | Suggests what to text next from a conversation screenshot | [reply-wingman.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/reply-wingman/reply-wingman.apk) |
| [`lyrics/`](lyrics/) | LyricPlay | 1.5.0 | Search songs, full + karaoke-synced lyrics, preview clips, charts | [neshious-lyrics.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/lyrics/neshious-lyrics.apk) |
| [`clear/`](clear/) | CleanSweep | 1.0.7 | Storage cleaner: cache shortcuts, junk scanner | [neshious-clear.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/clear/neshious-clear.apk) |
| [`clearfeed/`](clearfeed/) | AdShield | 1.0.7 | DNS ad-blocking for the phone | [clearfeed-phone.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/clearfeed/clearfeed-phone.apk) |
| [`link/`](link/) | MirrorLink | 1.0.5 | Consent-based phone-to-phone screen view/control on same WiFi | [neshious-link.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/link/neshious-link.apk) |
| [`vault/`](vault/) | SafeBackup | 1.0.5 | Phone file backup to Drive/Downloads, optional encryption | [neshious-vault.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/vault/neshious-vault.apk) |
| [`daily-ledger/`](daily-ledger/) | Daily Ledger | 1.0.8 | Calculator, unit converter, notes and saved apps | [daily-ledger.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/daily-ledger/daily-ledger.apk) |
| [`stats/`](stats/) | Social Stats | 1.2.0 | Social growth, leaderboard, charts, goals, insights and milestones | [neshious-stats.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/stats/neshious-stats.apk) |
| [`anipulse/`](anipulse/) | AniPulse | 1.4.0 | Watch anime streams in-app | [anipulse.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/anipulse/anipulse.apk) |
| [`postpulse/`](postpulse/) | PostPulse | 1.1.0 | Live posting-limit counter and weekly clip budget tracker | [postpulse.apk](https://raw.githubusercontent.com/destofv9/neshious-apps/main/postpulse/postpulse.apk) |

### Install

1. Download the APK above.
2. Open it; allow "install unknown apps" for your browser/Files if asked.
3. Play Protect warning: **More details → Install anyway**.
4. Updates after that arrive inside each app.

## 🤖 Bot plugins — [`bot-plugins/`](bot-plugins/)

WhatsApp bot plugin updates (JavaScript). Current plugins:

`bible.js`, `crypto.js`, `currency.js`, `define.js`, `dl.js`, `facebook-dl.js`, `football.js`, `fun.js`, `insta-dl.js`, `lyrics.js`, `telegram.js`, `tiktok-dl.js`, `twitter-dl.js`, `wiki.js`

## 🖥️ PC scripts — [`scripts/`](scripts/)

Safe Windows tools by Neshious — see [`scripts/README.md`](scripts/README.md) for what each script does, when to use it, and any warnings.

- `Neshious-PC-Scripts.zip` — the 12-tool PC script pack (network fix, system repair, disk-space report, battery report, startup apps, update all apps, shutdown timer, document backup, Wi-Fi info, PC info, game mode, privacy clean)
- `Neshious-PC-Cleaner.bat` — cache/temp cleaning

## Other / non-apps

There are no other folders in this repository. The only remaining root files are:

| Item | What it is |
|---|---|
| `README.md` | This file — the repository index |
| `LICENSE` | Repository license |
