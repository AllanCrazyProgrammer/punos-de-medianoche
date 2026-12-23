#!/bin/sh
# Instala punos.apk en el emulador y lo revisa con emulador.py
mkdir -p fotos; adb shell wm size 540x1200; adb shell wm density 210; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1
adb install -r punos.apk && adb logcat -c && python3 -u android/prueba/emulador.py; R=$?
adb logcat -b all -d > fotos/completo.txt; grep -E 'Punos|AndroidRuntime|DEBUG  |am_(crash|anr|proc_died)|chromium.*(ERROR|FATAL|WARNING)' fotos/completo.txt | grep -v 'Import Map' | cut -c1-400 | tail -80; exit $R
