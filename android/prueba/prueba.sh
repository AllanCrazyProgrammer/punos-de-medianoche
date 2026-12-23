#!/bin/sh
# Prueba la actualización sin teléfono: sh android/prueba/prueba.sh
cd "$(dirname "$0")/.." && T=$(mktemp -d) && javac -encoding UTF-8 -d "$T" prueba/Prueba.java src/io/github/allancrazyprogrammer/punosdemedianoche/Juego.java && java -Dfile.encoding=UTF-8 -Dhttp.nonProxyHosts=127.0.0.1 -cp "$T" Prueba
