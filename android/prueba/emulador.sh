#!/bin/sh
# Instala punos.apk en el emulador, espera a que el juego llegue a la portada y prueba girar, salir y volver
P=io.github.allancrazyprogrammer.punosdemedianoche; mkdir -p fotos; foto() { adb exec-out screencap -p > "fotos/$1.png"; }
espera() { i=0; while [ $i -lt "$2" ]; do adb logcat -d -s Punos:V AndroidRuntime:E > fotos/registro.txt; grep -q "$1" fotos/registro.txt && return 0; grep -q "FATAL" fotos/registro.txt && break; adb shell pidof $P > /dev/null || { echo "se cerró a los $i s"; break; }; sleep 5; i=$((i+5)); done; return 1; }
adb shell wm size 540x1200; adb shell wm density 210; adb shell settings put secure immersive_mode_confirmations confirmed  # pantalla chica: aquí no hay tarjeta gráfica
adb install -r punos.apk && adb shell settings put system accelerometer_rotation 0 && adb shell settings put system user_rotation 1 && adb logcat -c && adb shell am start -W -n "$P/.Principal"; sleep 3; foto abre
espera "listo 20" 420; R=$?; sleep 5; foto portada
if [ $R = 0 ]; then adb shell input keyevent KEYCODE_BACK; sleep 3; foto fuera; adb shell am start -W -n "$P/.Principal"; sleep 4; foto regresa; adb shell pidof $P || R=1; fi
adb logcat -b all -d > fotos/completo.txt; grep -E 'Punos|punosdemed|lowmemorykiller|DEBUG  |libc  |am_(kill|crash|anr|proc_died|low_mem)|AndroidRuntime|chromium.*(ERROR|FATAL)' fotos/completo.txt | grep -vE 'Import Map|Config changes|Current config' | cut -c1-260 | tail -120; [ $R = 0 ] && echo "bien, llegó a la portada" || echo "MAL, no llegó"
python3 android/prueba/fotos.py; exit $R
