<div align="center">

# Stub

**A receipt-style daily log for what you claim vs. what actually happened.**

[Live Web App](https://thesamarian.github.io/Stub/) · [Download v1.2 APK](https://github.com/thesamarian/Stub/releases/tag/v1.2.0)

</div>

Write up to 3 claims for the day, lock them in, check off what landed, log side quests, stamp the receipt, and swipe to tear it into your drawer.

## What's New in v1.2.0

- **Service Worker shift pings:** Moved foreground and TWA notifications from `new Notification()` to `serviceWorker.ready.showNotification`, plus a **Test Ping** button inside Shift Pings.
- **One-line mobile header:** Kept the mood badge (`WRITE THEM`, `LOCKED IT`, `WOAH`, `DONE !`) visible on small screens while keeping all header actions on a single row.
- **Serial & storage fixes:** Removed redundant hash prefixes on serial numbers and squashed stale-cache / blank-screen issues.
- **Release asset:** Shipped as `Stub v1.2.apk` (TWA wrapper) alongside the PWA.

## How It Works

1. **Claim (up to 3):** Add your commitments for the day and lock them in.
2. **Reality Check:** Mark items **DONE** or **MISSED** (with optional reasons) and log unplanned side quests.
3. **Stamp & Tear:** Pick a preset or custom stamp (up to 16 chars), write a reflection note, and swipe across the tear line to archive.
4. **Drawer & Export:** Revisit past stubs, roll missed claims into a new stub, copy plain text, or export a PNG receipt.

## App Look

| Ledger & Lock | Reality Check | Receipt & Stamps | Exported Stub |
| :---: | :---: | :---: | :---: |
| ![Ledger](docs/1000032226.png) | ![Reality Check](docs/1000032228.png) | ![Receipt](docs/1000032229.png) | ![Exported PNG](docs/1000032230.png) |

### Themes & Drawer

Switch presets or customize paper, ink, and accent colors from **Customize** — dark, mint, plum, sand, rose, and sky-blue moods all stay local.

| Mint | Plum | Sand | Rose | Sky Blue | Drawer |
| :---: | :---: | :---: | :---: | :---: | :---: |
| ![Mint](docs/1000032237.png) | ![Plum](docs/1000032238.png) | ![Sand](docs/1000032239.png) | ![Rose](docs/1000032240.png) | ![Sky Blue](docs/1000032241.png) | ![Drawer](docs/1000032227.png) |

## Features

- **Local-first & private:** Claims, stamps, themes, and drawer history save locally on your device.
- **Audio & haptics:** Printer, stamp, and tap feedback with a mute toggle.
- **PWA + TWA:** Runs in the browser or full-screen via the Android APK.
- **Built with:** Vite, TypeScript, Tailwind CSS, and a PWA service worker.

## Roadmap

- **v2.0.0 (Native Kotlin / Jetpack Compose):** True OS-scheduled reminders, home-screen widgets, and deeper Android integration.
