#!/bin/bash
# Compile a sketch for an Arduino Uno: bash build-uno.sh SKETCH.ino OUTDIR   (set SERVO to the Servo library's src folder)
set -e
INO=$1; OUT=$2; mkdir -p "$OUT/core"
CORE=${CORE:-/usr/share/arduino/hardware/arduino/avr/cores/arduino}; VAR=${VAR:-/usr/share/arduino/hardware/arduino/avr/variants/standard}
F="-mmcu=atmega328p -DF_CPU=16000000L -DARDUINO=10806 -DARDUINO_AVR_UNO -DARDUINO_ARCH_AVR -Os -flto -ffunction-sections -fdata-sections -Wall -Wextra -I$CORE -I$VAR -I$SERVO"
if [ ! -f "$OUT/core/done" ]; then
  for f in "$CORE"/*.c; do avr-gcc $F -c "$f" -o "$OUT/core/$(basename "$f").o"; done
  for f in "$CORE"/*.cpp; do avr-g++ $F -fno-exceptions -fno-threadsafe-statics -std=gnu++11 -c "$f" -o "$OUT/core/$(basename "$f").o"; done
  for f in "$CORE"/*.S; do avr-gcc $F -x assembler-with-cpp -c "$f" -o "$OUT/core/$(basename "$f").o"; done
  avr-g++ $F -fno-exceptions -std=gnu++11 -c "$SERVO/avr/Servo.cpp" -o "$OUT/core/Servo.o"
  touch "$OUT/core/done"
fi
( echo '#include <Arduino.h>'; echo "#line 1 \"$(basename "$INO")\""; cat "$INO" ) > "$OUT/sketch.cpp"
avr-g++ $F -fno-exceptions -fno-threadsafe-statics -std=gnu++11 -c "$OUT/sketch.cpp" -o "$OUT/sketch.o"
avr-gcc -mmcu=atmega328p -Os -flto -fuse-linker-plugin -Wl,--gc-sections -o "$OUT/sketch.elf" "$OUT/sketch.o" "$OUT"/core/*.o -lm
avr-objcopy -O ihex -R .eeprom "$OUT/sketch.elf" "$OUT/sketch.hex"
avr-size -A "$OUT/sketch.elf" | awk '/^\.text|^\.data|^\.bss/ {s[$1]=$2} END {printf "flash %d bytes (of 32256), RAM %d bytes (of 2048)\n", s[".text"]+s[".data"], s[".data"]+s[".bss"]}'
