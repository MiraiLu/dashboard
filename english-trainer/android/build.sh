#!/bin/bash
# Збирає APK (Linux, пакети aapt apksigner zipalign dalvik-exchange android-sdk-platform-23, JDK).
# Використання: OUT=/шлях/для/збірки KEYSTORE=/шлях/до/ключа ./build.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/.." && pwd)"
OUT="${OUT:-$HERE/out}"
KEYSTORE="${KEYSTORE:-$HERE/release.keystore}"
SDK=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf "$OUT" && mkdir -p "$OUT/classes" "$OUT/apkroot/assets/www"
(cd "$APP" && cp -r index.html manifest.webmanifest css js vendor icons "$OUT/apkroot/assets/www/")
javac -nowarn --release 8 -cp "$SDK" -d "$OUT/classes" $(find "$HERE/src" -name '*.java') 2>&1 | grep -v JAVA_TOOL_OPTIONS || true
dalvik-exchange --dex --output="$OUT/apkroot/classes.dex" "$OUT/classes" 2>&1 | grep -v JAVA_TOOL_OPTIONS || true
aapt package -f -M "$HERE/AndroidManifest.xml" -S "$HERE/res" -I "$SDK" -A "$OUT/apkroot/assets" -0 arsc -0 png -F "$OUT/unsigned.apk"
(cd "$OUT/apkroot" && aapt add ../unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
[ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
  -alias englishtrainer -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=English Trainer,O=MiraiLu,C=UA" 2>&1 | grep -v JAVA_TOOL_OPTIONS || true
apksigner sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android --ks-key-alias englishtrainer \
  --min-sdk-version 21 --out "$OUT/EnglishTrainer.apk" "$OUT/aligned.apk"
apksigner verify -v "$OUT/EnglishTrainer.apk" | grep -E "Verifies|v2|v3" || true
ls -lh "$OUT/EnglishTrainer.apk"
