#!/usr/bin/env bash
# Compile l'APK. Outils (Ubuntu 24.04) : openjdk aapt dalvik-exchange apksigner zipalign libandroid-23-java
set -euo pipefail
cd "$(dirname "$0")"
P=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/gen build/cls build/dex
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -A web -I $P -F build/brut.apk
javac -nowarn --release 8 -Xlint:-options -encoding UTF-8 -cp $P -d build/cls build/gen/cd/salem/proches/R.java src/cd/salem/proches/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=build/dex/classes.dex build/cls
(cd build/dex && aapt add ../brut.apk classes.dex >/dev/null)
zipalign -f 4 build/brut.apk build/aligne.apk
CLE_MDP="${CLE_MDP:-ecris-leur}"
if [ -z "${CLE:-}" ]; then
  CLE=build/temporaire.p12
  keytool -genkeypair -keystore $CLE -storetype PKCS12 -storepass $CLE_MDP -alias proches -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Temporaire" 2>/dev/null
fi
export CLE_MDP
apksigner sign --ks "$CLE" --ks-pass env:CLE_MDP --out build/Ecris-leur.apk build/aligne.apk
apksigner verify build/Ecris-leur.apk && ls -l build/Ecris-leur.apk
