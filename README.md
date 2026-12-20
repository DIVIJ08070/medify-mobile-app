# Hridyam — mobile app (Android & iPhone)

The Hridyam Health Care Hospital app, built with Expo (SDK 58, Expo Router). It talks to the same backend as the website.

**Patients:** home with OPD status and services, booking (doctor → time → patient → confirm), visits with live queue position once checked in, family members, cancel, directions. Patients pay at the reception, so there is no online payment.

**Staff:** a Staff tab appears for staff accounts.
- **Reception:** today's list, Arrived / Didn't come / Cancel, walk-ins, and the waiting room with reorder.
- **Doctor screen:** "Now seeing" and "Done — call next", updated live.
- **Schedule:** close days or times and change places per time (admin only).

Team management stays on the website (`/staff/team`).

## Run it

```bash
npm install
cp .env.example .env     # point at a local backend and turn on test sign-in
npx expo start           # scan the QR code with Expo Go (Android) or the Camera app (iPhone)
```

- `npx expo start --web` runs the same screens in a browser, which is handy for quick checks.
- The iOS Simulator needs Xcode, which is a free App Store download.
- The Android emulator needs Android Studio.

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Backend URL. Default: `https://hridyam-backend.onrender.com`. On a real phone use your computer's LAN IP, e.g. `http://192.168.1.5:8080`; on the Android emulator use `http://10.0.2.2:8080`. |
| `EXPO_PUBLIC_ENABLE_DEV_LOGIN` | `true` shows the test sign-in. It only works when the backend runs with the `local` profile. |

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

## Google sign-in

Works in the installed Android app (`src/lib/google.ts`). It is off in Expo Go and the web preview, which don't contain Google's native library.

The app asks Google for a token for the hospital's **Web** client ID, the same one the website and backend use. Google only allows this if the same Google Cloud project also has an **Android** client with:

- Package name: `com.hridyamhospital.app`
- SHA-1 of the key that signed the app. For the test APKs built on GitHub: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`

The Play Store version is signed with a different key, so it needs a second Android client with that key's SHA-1. "Code 10" (DEVELOPER_ERROR) in the app means the package name or SHA-1 doesn't match.

iPhone still needs an iOS client ID, the package's config plugin with `iosUrlScheme` in `app.json`, and `googleReady` switched on for iOS.

## Android APK (install directly on a phone)

GitHub builds the APK (`.github/workflows/android-apk.yml`), so no Android Studio or Expo account is needed:

1. On GitHub open **Actions → Android APK → Run workflow**, or push a tag: `git tag apk-2 && git push origin apk-2`.
2. When it finishes, open the run and download **Hridyam-apk** (a zip with `Hridyam.apk` inside). You must be signed in to GitHub.
3. Open `Hridyam.apk` on the phone. Android asks once to allow installs from that app.

Each run also opens the app on an Android emulator and checks that the home screen appears.

These APKs use the live backend, have test sign-in turned off, and are signed with Android's shared debug key. They are for testing only; the Play Store needs a private signing key.

## Store builds

These use EAS, Expo's build service, with the profiles in `eas.json`. Sign in first with `npx eas-cli@latest login`.

```bash
npx eas-cli@latest build --platform android --profile production   # Play Store .aab
npx eas-cli@latest build --platform ios --profile production       # App Store (needs an Apple Developer account)
```

App IDs: `com.hridyamhospital.app` (iOS and Android).
