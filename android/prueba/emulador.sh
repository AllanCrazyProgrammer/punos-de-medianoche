#!/bin/sh
# Instala punos.apk en el emulador y lo revisa con emulador.py
mkdir -p fotos; adb shell wm size 540x1200; adb shell wm density 210; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1
# los servicios de Google se reinician solos poco después del arranque y, al morir, Android cierra también las aplicaciones que los estaban usando
adb shell pm disable-user --user 0 com.google.android.gms; sleep 5
adb install -r punos.apk && adb logcat -c && python3 -u android/prueba/emulador.py; R=$?
adb logcat -b all -d > fotos/completo.txt; grep -E 'Punos|AndroidRuntime|DEBUG  |am_(crash|anr|kill|proc_died)|ActivityManager: Killing|chromium.*(ERROR|FATAL|WARNING)' fotos/completo.txt | grep -v 'Import Map' | cut -c1-400 | tail -120; exit $R
