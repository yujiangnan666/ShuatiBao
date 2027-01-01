#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_DIR="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK_DIR/build-tools/35.0.0"
PLATFORM_JAR="$SDK_DIR/platforms/android-35/android.jar"

BUILD_DIR="$ROOT_DIR/build"
DIST_DIR="$ROOT_DIR/dist"
SRC_MAIN="$ROOT_DIR/app/src/main"
KEYSTORE="$ROOT_DIR/quizmaster-release.jks"
APK_NAME="ShuatiBao-v1.1.0.apk"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/res_compiled" "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$DIST_DIR"

echo "[1/7] Generating launcher icons..."
python3 "$ROOT_DIR/generate_icons.py"

echo "[2/7] Compiling Android resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$SRC_MAIN/res" -o "$BUILD_DIR/res_compiled/resources.zip"

echo "[3/7] Linking resources & assets with aapt2..."
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$SRC_MAIN/AndroidManifest.xml" \
  -A "$SRC_MAIN/assets" \
  --java "$BUILD_DIR/gen" \
  -o "$BUILD_DIR/app-unaligned.apk" \
  --min-sdk-version 24 \
  --target-sdk-version 35 \
  --version-code 2 \
  --version-name "1.1.0" \
  "$BUILD_DIR/res_compiled/resources.zip"

echo "[4/7] Compiling Java sources..."
javac --release 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "$BUILD_DIR/gen/com/hakimi/quizmaster/R.java" \
  "$SRC_MAIN/java/com/hakimi/quizmaster/ShareFileProvider.java" \
  "$SRC_MAIN/java/com/hakimi/quizmaster/MainActivity.java"

echo "[5/7] Converting bytecode to DEX with d8..."
find "$BUILD_DIR/classes" -name "*.class" > "$BUILD_DIR/class_list.txt"
"$BUILD_TOOLS/d8" \
  --release \
  --min-api 24 \
  --lib "$PLATFORM_JAR" \
  --output "$BUILD_DIR/dex" \
  @"$BUILD_DIR/class_list.txt"

echo "[6/7] Packaging classes.dex and aligning APK..."
python3 - "$BUILD_DIR/app-unaligned.apk" "$BUILD_DIR/dex/classes.dex" <<'PY'
import sys, zipfile
apk_path, dex_path = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk_path, "a", compression=zipfile.ZIP_DEFLATED) as zf:
    zf.write(dex_path, "classes.dex")
PY

"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD_DIR/app-unaligned.apk" "$BUILD_DIR/app-aligned.apk"

echo "[7/7] Signing APK with release keystore..."
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -alias quizmaster \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -storepass quizmaster2027 \
    -keypass quizmaster2027 \
    -dname "CN=ShuatiBao, OU=Mobile, O=Hakimi, L=Beijing, ST=Beijing, C=CN"
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias quizmaster \
  --ks-pass pass:quizmaster2027 \
  --key-pass pass:quizmaster2027 \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$DIST_DIR/$APK_NAME" \
  "$BUILD_DIR/app-aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose "$DIST_DIR/$APK_NAME"
echo "SUCCESS! APK built at: $DIST_DIR/$APK_NAME"
ls -lh "$DIST_DIR/$APK_NAME"
