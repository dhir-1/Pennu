# Pennu

Personal, offline-first Android expense tracker, calendar planner, and calm pixel companion.

- **App name:** Pennu
- **Android package:** `com.pennu.personal`
- **Storage:** 100% local SQLite on your phone (`pennu.db`) — no backend, no login, no cloud, no ads, no AI APIs.
- **Mascot:** Calm-alive 30 FPS Pocket Penguin perched on the balance card edge, built with `patch-gg/pixelfx` (`assets/mascot/pennu-penguin-atlas.png`).

---

## Development

```bash
npm install
npm start          # Start Expo dev server
npm run typecheck  # TypeScript check
npm test           # Run unit tests (money, dates, recurrence, budgets)
```

---

## Build an Installable Android APK (No Android OS / Emulator Needed on PC)

This project is pre-configured with **`eas.json`** so the `preview` and `production` profiles generate a direct **`.apk`** file (not an `.aab`) using Expo's cloud build service.

1. Install the EAS CLI once:
   ```bash
   npm install -g eas-cli
   ```
2. Log in to a free Expo account:
   ```bash
   eas login
   ```
3. Configure your project ID once (first time only):
   ```bash
   eas build:configure
   ```
4. Build the installable Android APK:
   ```bash
   eas build --platform android --profile preview
   ```
   When it finishes, EAS prints a download link and QR code for the `.apk`.

*(Optional local build if you later install Android SDK/JDK: `eas build --platform android --profile preview --local`.)*

---

## Install the APK on Your Android Phone

1. Open the EAS download link on your phone and download the `.apk` file.
2. Tap the downloaded APK in your browser or Files app.
3. If Android asks, tap **Settings → Allow from this source** for your browser/Files app.
4. Tap **Install**, then open **Pennu** from your app drawer.
5. Note on reminders: Local Android notifications use `expo-notifications` and work offline without servers. Test on your physical phone (Expo Go does not mirror final APK notification behavior), and disable battery optimization for Pennu if your phone delays reminders.

---

## Backup & Safety

All data lives strictly on your Android phone inside Pennu's private SQLite database. Open **More → Settings & backup** to:
- Export a dated **JSON backup** (all entries, categories, limits, events, goals, notes, templates, and preferences).
- Restore a validated **JSON backup** with a confirmation warning before replacing data.
- Export transactions as **CSV** for spreadsheets.
