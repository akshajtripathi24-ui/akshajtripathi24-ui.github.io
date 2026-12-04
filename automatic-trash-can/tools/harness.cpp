// Runs a trash can sketch on a computer, with a pretend HC-SR04 sensor and a pretend servo.
// Every Arduino call the sketch makes is printed as: microseconds  line  call  a  b
//
// Build (see README.md):
//   g++ -std=c++11 -fsingle-precision-constant -Imock -DSKETCH='"../code/automatic_trash_can/automatic_trash_can.ino"' harness.cpp -o harness
// Run:
//   ./harness UNTIL_MS FROM_MS:WHAT ...     WHAT = a distance in cm, none (nothing in front) or unplugged
//
// -fsingle-precision-constant makes 0.034 a 32-bit float, like on an Uno, where double is 32 bits.
// That's why this file has no decimal numbers of its own.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdint.h>
#include <vector>

#define HIGH 1
#define LOW 0
#define INPUT 0
#define OUTPUT 1

static unsigned long long T = 0;  // microseconds since power-on. It only moves when the sketch waits.
struct Seg { double fromMs; int kind; double cm; };  // kind: 0 = a hand at cm, 1 = nothing, 2 = unplugged
static std::vector<Seg> scen;

static void ev(int line, const char *call, long long a, long long b) { printf("%llu %d %s %lld %lld\n", T, line, call, a, b); }
static void pinMode_(int line, int p, int m) { ev(line, "pinMode", p, m); }
static void digitalWrite_(int line, int p, int v) { ev(line, "digitalWrite", p, v); }
static void delayMicroseconds_(int line, unsigned int us) { ev(line, "delayMicroseconds", us, 0); T += us; }
static void delay_(int line, unsigned long ms) { ev(line, "delay", ms, 0); T += ms * 1000ULL; }
__attribute__((unused)) static unsigned long millis_(int line) { unsigned long m = (unsigned long)(T / 1000); ev(line, "millis", m, 0); return m; }

// The HC-SR04: the echo pin goes HIGH 500 µs after the trigger, for as long as the sound took there and back.
// Nothing in range: HIGH for 38 ms. Unplugged: it never goes HIGH, so pulseIn() waits its full timeout and returns 0.
static unsigned long pulseIn_(int line, int pin, int state, unsigned long timeout = 1000000UL) {
  (void)state;
  int kind = 1; double cm = 0;
  for (const Seg &s : scen) if ((double)T >= s.fromMs * 1000) { kind = s.kind; cm = s.cm; }
  unsigned long dur; unsigned long long cost;
  if (kind == 2) { dur = 0; cost = timeout; }
  else { dur = kind == 1 ? 38000UL : (unsigned long)floor(2 * cm * 10000 / 343); cost = 500 + dur; }
  ev(line, "pulseIn", pin, dur);
  T += cost;
  return dur;
}

class Servo {
 public:
  uint8_t attach_(int line, int pin) { ev(line, "attach", pin, 0); return 0; }
  void write_(int line, int a) {  // like the Arduino library: clamp to 0-180, then map(a, 0, 180, 544, 2400) µs
    if (a < 0) a = 0;
    if (a > 180) a = 180;
    ev(line, "write", a, (long)a * (2400 - 544) / 180 + 544);
  }
};

// Each call remembers which line of the sketch it came from.
#define pinMode(...) pinMode_(__LINE__, __VA_ARGS__)
#define digitalWrite(...) digitalWrite_(__LINE__, __VA_ARGS__)
#define delayMicroseconds(...) delayMicroseconds_(__LINE__, __VA_ARGS__)
#define delay(...) delay_(__LINE__, __VA_ARGS__)
#define millis() millis_(__LINE__)
#define pulseIn(...) pulseIn_(__LINE__, __VA_ARGS__)
#define attach(...) attach_(__LINE__, __VA_ARGS__)
#define write(...) write_(__LINE__, __VA_ARGS__)

#include SKETCH

int main(int argc, char **argv) {
  if (argc < 2) { fprintf(stderr, "usage: harness UNTIL_MS FROM_MS:WHAT ...\n"); return 2; }
  double until = atof(argv[1]);
  for (int i = 2; i < argc; i++) {
    char *c = strchr(argv[i], ':');
    if (!c) { fprintf(stderr, "bad segment %s\n", argv[i]); return 2; }
    *c = 0;
    Seg s = {atof(argv[i]), 0, 0};
    if (!strcmp(c + 1, "none")) s.kind = 1;
    else if (!strcmp(c + 1, "unplugged")) s.kind = 2;
    else s.cm = strtod(c + 1, 0);
    scen.push_back(s);
  }
  setup();
  while ((double)T < until * 1000) loop();
  return 0;
}
