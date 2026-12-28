# Android app

A small Java shell around the web app. No AndroidX, no other libraries, so the
APK stays small.

- `MainActivity` loads `file:///android_asset/www/index.html` in a WebView with
  local storage on. "View deal" opens the phone browser. The page can also ask
  for a notification.
- `DealCheckJobService` uses `JobScheduler` to check the GitHub feed about every
  6 hours. It notifies only about new deals that match the alert rules saved from
  the app.
- `BootReceiver` starts the job again after a restart.

Permissions: `INTERNET`, `ACCESS_NETWORK_STATE`, `RECEIVE_BOOT_COMPLETED`,
`POST_NOTIFICATIONS`.

The web files are copied into the APK at build time from the repo root, so there
is only one copy of the app to edit.

## Build

```bash
export JAVA_HOME="$LOCALAPPDATA/android-build/jdk"
export ANDROID_HOME="$LOCALAPPDATA/android-build/sdk"
"$LOCALAPPDATA/android-build/gradle/bin/gradle" -p android assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`.
`scripts/setup-android.sh` downloads the JDK, Gradle and the SDK packages if they
are missing.

For a release build, add a signing config in `app/build.gradle` and run
`assembleRelease`.

## Change the app name later

Edit `res/values/strings.xml`, `applicationId` in `app/build.gradle`, and the
name strings in the web files.
