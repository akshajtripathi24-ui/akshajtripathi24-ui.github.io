# Tools: how the page was made and checked

| File | What it does |
|---|---|
| `harness.cpp` + `mock/Servo.h` | Runs a real `.ino` on a computer, with a pretend HC-SR04 and servo. Prints every Arduino call: microseconds, line, call, values. |
| `parity.js` | Runs 34 scenarios on all three sketches, in the real code and in `../sim.js`, and checks they make exactly the same calls. Then 18 checks of what the lid should do. |
| `build-uno.sh` | Compiles a sketch for a real Arduino Uno (ATmega328P) and prints how much flash and RAM it uses. |
| `diagrams.py` | Draws `../images/wiring.svg`, `how-it-works.svg` and `sound.svg`. |
| `embed.py` | Copies the three `.ino` files into `../programs.js`, so the page shows exactly the code you download. |

## Check the simulator against the real code
```bash
for n in automatic_trash_can_original automatic_trash_can automatic_trash_can_upgrade; do
  g++ -std=c++11 -O1 -fsingle-precision-constant -Imock -DSKETCH="\"../code/$n/$n.ino\"" harness.cpp -o /tmp/h_$n
done
node parity.js /tmp
```
Expected: `120 passed, 0 failed (67814 real Arduino calls compared)`.

`-fsingle-precision-constant` makes `0.034` a 32-bit float, the same as on an Uno (where `double` is 32 bits). The simulator does the same math with `Math.fround`.

## The timing model (the same in both)
- The echo pin goes HIGH 500 µs after the trigger, for `2 × cm ÷ 0.0343` µs (sound at 343 m/s).
- Nothing in range: HIGH for 38 ms. Unplugged: `pulseIn()` waits its 1 s timeout and returns 0.
- Only `delay`, `delayMicroseconds` and `pulseIn` take time.
- On the page, a servo command reaches the servo at the next 20 ms pulse, and the arm turns about 600° a second (an SG90 turns 60° in 0.1 s).

## Compile for a real Uno
Needs `gcc-avr`, `avr-libc` and the Arduino AVR core (`arduino-core-avr` on Debian/Ubuntu), plus the official Servo library:
```bash
git clone https://github.com/arduino-libraries/Servo /tmp/Servo
```
```bash
SERVO=/tmp/Servo/src bash build-uno.sh ../code/automatic_trash_can/automatic_trash_can.ino /tmp/uno
```
