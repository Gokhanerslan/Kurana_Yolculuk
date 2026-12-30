#!/usr/bin/env bash
# Arkada çalma hizmetini Robolectric ile çalıştırır. Önce tools/build_apk.sh. Maven ve maven.google.com erişimi gerekir.
set -euo pipefail
cd "$(dirname "$0")/.."; T=build/servis; mkdir -p $T/{sinif,cfg/com/android/tools,gen}
[ -f $T/cp.txt ] || mvn -q -f android/test/servis/pom.xml dependency:build-classpath -Dmdep.outputFile="$PWD/$T/cp.txt"
[ -f $T/monitor.jar ] || { curl -fsSL -o $T/monitor.aar https://maven.google.com/androidx/test/monitor/1.7.2/monitor-1.7.2.aar; unzip -p $T/monitor.aar classes.jar > $T/monitor.jar; }
sed '/INTERNET/d' android/AndroidManifest.xml > $T/AndroidManifest.xml
printf 'android_merged_manifest=%s\nandroid_merged_assets=%s\nandroid_resource_apk=%s\nandroid_custom_package=app.kuranayolculuk\n' "$PWD/$T/AndroidManifest.xml" "$PWD/www" "$PWD/build/KuranaYolculuk.apk" > $T/cfg/com/android/tools/test_config.properties
aapt package -f -m -J $T/gen -M $T/AndroidManifest.xml -S build/apk/res -I build/android34.jar
CP="$(cat $T/cp.txt):$T/monitor.jar"
javac -nowarn -encoding UTF-8 -cp "$CP:build/android34.jar" -d $T/sinif $(find android/src $T/gen android/test/servis -name '*.java') 2>&1 | grep -v "^Note\|^Picked" || true
java --add-opens java.base/java.io=ALL-UNNAMED --add-opens java.base/java.lang=ALL-UNNAMED --add-opens java.base/java.util=ALL-UNNAMED -Dstdout.encoding=UTF-8 -Drobolectric.logging=stderr -cp "$T/cfg:$T/sinif:$CP:build/android34.jar" org.junit.runner.JUnitCore app.kuranayolculuk.DinleServisiTest 2> $T/kayit.log | grep -v "^Intent = "
