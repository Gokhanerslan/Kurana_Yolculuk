#!/usr/bin/env bash
# build/KuranaYolculuk.apk üretir. Gerekenler (Ubuntu): apt install aapt apksigner zipalign, JDK 17+
# İmza anahtarı depoya konmaz: build/anahtar.jks yoksa yenisi üretilir. Güncellemenin eskisinin üstüne kurulması için aynı anahtar gerekir.
set -euo pipefail
cd "$(dirname "$0")/.."
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
JAR=${JAR:-build/android34.jar}   # Android 14 (API 34) sınıfları ve kaynakları, Maven Central
R8=${R8:-build/r8.jar}; KEY=${KEY:-build/anahtar.jks}; T=build/apk
mkdir -p build
[ -f "$JAR" ] || curl -fsSL -o "$JAR" https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
rm -rf "$T"; mkdir -p "$T"/{sinif,dex,assets,res,gen}
[ -f "$R8" ] || curl -fsSL -o "$R8" https://storage.googleapis.com/r8-releases/raw/8.5.35/r8.jar
cp -r www/. "$T/assets/"; rm -f "$T/assets/sw.js"; cp -r android/res/. "$T/res/"
mkdir -p "$T/res/mipmap-xxxhdpi"; cp www/icon-512.png "$T/res/mipmap-xxxhdpi/ikon.png"
cp android/AndroidManifest.xml "$T/"
# Bütün sesler paketteyse uygulamaya internet izni hiç verilmez.
if python3 tools/fetch_audio.py --kontrol; then sed -i 's/<!--INTERNET-->.*<!--\/INTERNET-->//' "$T/AndroidManifest.xml"; echo "Tüm sesler pakette: internet izni yok"; else echo "UYARI: eksik ses var; eksikler internetten çalınacak"; fi
aapt package -f -m -J "$T/gen" -M "$T/AndroidManifest.xml" -S "$T/res" -I "$JAR"
javac -nowarn --release 8 -cp "$JAR" -encoding UTF-8 -d "$T/sinif" $(find android/src "$T/gen" -name '*.java') 2> "$T/javac.log" || { cat "$T/javac.log"; exit 1; }
java -cp "$R8" com.android.tools.r8.D8 --release --min-api 23 --lib "$JAR" --output "$T/dex" $(find "$T/sinif" -name '*.class')
aapt package -f -M "$T/AndroidManifest.xml" -S "$T/res" -A "$T/assets" -I "$JAR" --min-sdk-version 23 --target-sdk-version 34 --version-code "${VC:-1}" --version-name "${VN:-1.0}" -0 mp3 -F "$T/ham.apk"
(cd "$T/dex" && aapt add ../ham.apk classes.dex >/dev/null)
zipalign -f 4 "$T/ham.apk" "$T/hizali.apk"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass yolculuk -keypass yolculuk -alias ky -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Kurana Yolculuk" 2>/dev/null
apksigner sign --ks "$KEY" --ks-pass pass:yolculuk --ks-key-alias ky --out build/KuranaYolculuk.apk "$T/hizali.apk"
apksigner verify --min-sdk-version 23 build/KuranaYolculuk.apk && ls -la build/KuranaYolculuk.apk
