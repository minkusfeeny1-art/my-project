#!/usr/bin/env bash
# Download the Android build tools into the user folder (no admin rights needed).
set -euo pipefail

ROOT="${LOCALAPPDATA}/android-build"
mkdir -p "$ROOT"
cd "$ROOT"

if [ ! -d "$ROOT/jdk" ]; then
  echo "== JDK 17 =="
  curl -sSL -o jdk.zip "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk"
  rm -rf jdk-tmp && mkdir jdk-tmp
  unzip -q jdk.zip -d jdk-tmp
  mv jdk-tmp/* jdk
  rm -rf jdk-tmp jdk.zip
fi
echo "JAVA_HOME=$ROOT/jdk"

if [ ! -d "$ROOT/gradle" ]; then
  echo "== Gradle 8.7 =="
  curl -sSL -o gradle.zip "https://services.gradle.org/distributions/gradle-8.7-bin.zip"
  rm -rf gradle-tmp && mkdir gradle-tmp
  unzip -q gradle.zip -d gradle-tmp
  mv gradle-tmp/gradle-8.7 gradle
  rm -rf gradle-tmp gradle.zip
fi
echo "GRADLE=$ROOT/gradle/bin/gradle"

if [ ! -d "$ROOT/sdk" ]; then
  echo "== Android cmdline-tools =="
  curl -sSL -o cmdline.zip "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip"
  rm -rf sdk-tmp && mkdir sdk-tmp
  unzip -q cmdline.zip -d sdk-tmp
  mkdir -p sdk/cmdline-tools
  mv sdk-tmp/cmdline-tools sdk/cmdline-tools/latest
  rm -rf sdk-tmp cmdline.zip
fi

export JAVA_HOME="$ROOT/jdk"
export ANDROID_HOME="$ROOT/sdk"
export ANDROID_SDK_ROOT="$ROOT/sdk"
SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager.bat"

echo "== Licenses =="
yes | "$SDKM" --licenses > /dev/null || true

echo "== Packages =="
"$SDKM" --install "platform-tools" "platforms;android-34" "build-tools;34.0.0"

echo "ALL DONE"
