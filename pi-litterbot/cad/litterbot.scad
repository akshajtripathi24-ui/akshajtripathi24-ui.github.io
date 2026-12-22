// LitterBot: an indoor litter-picking robot for a Raspberry Pi 5.
// Every printed part is in this one file. All sizes are in millimetres.
//
// Make one part:   openscad -D 'part="base"' -o base.stl litterbot.scad
// See everything:  openscad -D 'part="assembly"' litterbot.scad
//
// Robot axes: X = forward, Y = left, Z = up, origin = centre of the lower deck on the floor.
// Every part fits a 180 x 180 mm print bed.

part = "assembly";
$fn = 48;
e = 0.01;            // tiny overlap so unions/differences don't leave skins
tol = 0.3;           // printing clearance: raise it if parts are too tight

// ---------- bought parts (measured from the listings) ----------
// TT gear motor (B099Z85573): 70 long, 18.8 thick without shaft (37 with), 22.5 tall
motor_L = 70; motor_T = 18.8; motor_H = 22.5; shaft_stick = 9.1;
shaft_from_front = 11.2;      // shaft centre to the gearbox's front end
wheel_d = 66;                 // the kit's wheels are 65-69 mm
axle_z = wheel_d / 2;         // axle height above the floor
// MG90S servo (B0CP98TZJ2)
sv_L = 22.8; sv_W = 12.2; sv_hole = 27.8; sv_shaft_from_end = 5.9;
// 3/4 inch steel ball (B008L3V098)
ball_d = 19.05;
// M3 screws and nuts
m3 = 3.4; m3_nut = 6.4; m3_tap = 2.6; m25 = 2.8; m2 = 2.3;

// ---------- robot layout ----------
deck_L = 170; deck_W = 110; deck_t = 4; deck_r = 10;
under = axle_z + motor_H / 2;          // lower deck underside height (44.25)
axle_x = 45;                            // drive axle position (wheels near the front)
motor_out_y = deck_W / 2;               // motor outer face is flush with the deck side
motor_in_y = motor_out_y - motor_T;     // 36.2
motor_front_x = axle_x + shaft_from_front;
pillar_h = 55;
top_t = 5;
top_x0 = -114; top_x1 = 20; top_W = 114;
pillars = [[-30, 48], [-30, -48], [-70, 48], [-70, -48]];
yaw_c = [60, -30];                      // yaw servo body centre; the servo lies along Y on a printed riser, shaft 5.5 mm toward +Y
riser_h = 15;                           // riser height: the servo's tabs rest on it, its body stands on the deck
caster_x = -70;
bin_x0 = 30; bin_x1 = 72; bin_y0 = 0; bin_y1 = 42; bin_h = 36;
bin_holes = [[60, 20], [68, 20]];       // where the bin screws to the deck (robot coordinates)
end_x = 79;                             // limit switch modules: centre line, under the front corners
cliff_y = 40;                           // cliff sensor brackets
estop = [-95, 0];
pi_x0 = -82; pi_y0 = -56;               // Raspberry Pi 5 corner (board 85 x 56)
pi_holes = [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]];

// ---------- helpers ----------
module rbox(size, r) {   // box with rounded vertical edges, corner at origin
  hull() for (x = [r, size[0] - r], y = [r, size[1] - r]) translate([x, y, 0]) cylinder(r = r, h = size[2]);
}
module slot(len, d, h) { // slot along X, centred
  hull() for (x = [-len / 2, len / 2]) translate([x, 0, 0]) cylinder(d = d, h = h);
}
module nut_pocket(depth = 2.6) cylinder(d = m3_nut, h = depth, $fn = 6);
module horn_recess(depth = 1.8) {  // fits the double-arm horn that comes with the MG90S
  translate([0, 0, -e]) { cylinder(d = 8.2, h = depth + e); translate([-18, -3.8, 0]) cube([36, 7.6, depth + e]); }
}
module horn_screws(depth = 3.5) for (x = [-11, -8, 8, 11]) translate([x, 0, -5]) cylinder(d = 1.4, h = 5 + depth);  // blind pilot holes for the horn's little screws
module servo_cut(h) {   // MG90S body cut-out with tab screw holes (servo screws self-tap)
  translate([-(sv_L + 0.6) / 2, -(sv_W + 0.6) / 2, -e]) cube([sv_L + 0.6, sv_W + 0.6, h + 2 * e]);
  for (s = [-1, 1]) translate([s * sv_hole / 2, 0, -e]) cylinder(d = 1.8, h = h + 2 * e);
}

// =====================================================================
// 1. LOWER DECK (print upside down: the flat top on the bed, tabs pointing up)
// local z = 0 is the deck underside
// =====================================================================
module motor_tab(side) {  // inner tab the TT motor bolts to with two M3 x 30
  y0 = side > 0 ? motor_in_y - 4 : -motor_in_y;
  difference() {
    union() {
      translate([-12, y0, -motor_H]) cube([42, 4, motor_H + e]);
      for (x = [-12, 26]) translate([x, side > 0 ? y0 - 6 : y0 + 4, -motor_H]) cube([4, 6, motor_H + e]);  // ribs
    }
    // long slot on the shaft line: the motor's two holes land somewhere on it
    translate([9, side > 0 ? y0 - 7 : y0 - 1, -motor_H / 2]) rotate([-90, 0, 0]) slot(32, 3.6, 12);
  }
}
module base() {
  difference() {
    union() {
      translate([-deck_L / 2, -deck_W / 2, 0]) rbox([deck_L, deck_W, deck_t], deck_r);
      motor_tab(1); motor_tab(-1);
    }
    // pillar screws (heads on the underside, nuts not needed: screws go into the pillar's nut)
    for (p = pillars) translate([p[0], p[1], -1]) cylinder(d = m3, h = 10);
    // yaw servo pocket
    for (y = [-51, -9]) translate([yaw_c[0], y, -1]) cylinder(d = m3, h = 10);   // yaw riser screws
    // bin screws
    for (h = bin_holes) translate([h[0], h[1], -1]) cylinder(d = m3, h = 10);
    // caster screws (nuts on top)
    for (a = [90, 210, 330]) translate([caster_x + 12 * cos(a), 12 * sin(a), -1]) cylinder(d = m3, h = 10);
    // encoder brackets
    for (s = [-1, 1], x = [41.5, 48.5]) translate([x, s * 16, -1]) cylinder(d = m3, h = 10);
    // cliff sensor brackets
    for (s = [-1, 1], x = [61, 67]) translate([x, s * cliff_y, -1]) cylinder(d = m3, h = 10);
    // limit switch modules: their own two screws go through these slots (any hole spacing from 8 to 26 mm)
    for (s = [-1, 1]) translate([end_x, s * 35, -1]) rotate([0, 0, 90]) slot(26, m3, 10);
    // wire holes
    for (s = [-1, 1]) translate([-20, s * 30, -1]) slot(10, 8, 10);       // motor and encoder wires
    for (s = [-1, 1]) translate([75, s * 12, -1]) slot(6, 7, 10);         // front sensors
    translate([27, -15, -1]) rotate([0, 0, 90]) slot(14, 8, 10);         // main bundle up to the top deck
    translate([-80, 0, -1]) slot(12, 8, 10);                               // e-stop wires
    // hook-and-loop strap slots for the power bank (straps go round the deck)
    for (x = [-61, -47]) for (s = [-1, 1]) translate([x, s > 0 ? 37 : -40, -1]) cube([10, 3, 10]);
  }
}

// =====================================================================
// 2. TOP DECK (print flat). Pi 5 on the right, breadboard on the left, e-stop at the back.
// local z = 0 is the top deck underside
// =====================================================================
module top_deck() {
  difference() {
    union() {
      translate([top_x0, -top_W / 2, 0]) rbox([top_x1 - top_x0, top_W, top_t], 8);
      for (h = pi_holes) translate([pi_x0 + h[0], pi_y0 + h[1], top_t - e]) cylinder(d = 6, h = 6);  // Pi posts
    }
    for (p = pillars) translate([p[0], p[1], -1]) {
      cylinder(d = m3, h = 10);
      translate([0, 0, top_t - 3.2 + 1]) cylinder(d = 6.2, h = 4);    // screw heads sit flush under the breadboard
    }
    for (h = pi_holes) translate([pi_x0 + h[0], pi_y0 + h[1], -1]) {
      cylinder(d = m25, h = 20);
      cylinder(d = 5.8, h = 1 + 2.2, $fn = 6);   // M2.5 nut under the deck
    }
    translate([estop[0], estop[1], -1]) cylinder(d = 22.6, h = 10);  // 22 mm e-stop
    translate([estop[0] + 12.4, estop[1], 2]) cube([3.5, 4.2, 10], center = true); // anti-turn notch (if your button has a tab)
    // face panel screws
    for (y = [-45, -10, 15]) translate([12, y, -1]) cylinder(d = m3, h = 10);
    // wires: front-left (from the lower deck) and Pi power cable
    translate([10, 37, -1]) slot(6, 9, 10);
    translate([-50, -52, -1]) slot(14, 7, 10);
    translate([-40, 0, -1]) slot(16, 8, 10);
  }
}

// pillar: 4 needed, M3 nut pocket at both ends
module pillar() {
  difference() {
    cylinder(d = 11, h = pillar_h);
    translate([0, 0, -1]) cylinder(d = m3_tap + 0.3, h = pillar_h + 2);
    translate([0, 0, -e]) nut_pocket(3);
    translate([0, 0, pillar_h - 3 + e]) nut_pocket(3);
  }
}

// =====================================================================
// 3. FACE PANEL: ultrasonic "nose", OLED eyes, camera ledge on top
// local: panel front face at x = 0, bottom at z = 0 (sits on the top deck)
// =====================================================================
face_h = 60; face_w = 110;
module face_panel() {
  difference() {
    union() {
      translate([-4, -face_w / 2, 0]) rbox([4, face_w, face_h], 1.5);              // panel
      for (y = [-45, -10, 15]) translate([-12, y - 9, 0]) cube([12, 18, 4]);         // three feet with screws
      translate([-35, -30, face_h - 4]) rbox([35, 60, 4], 3);                        // camera ledge
      for (y = [-28, 26]) translate([-35, y, face_h - 16]) cube([31, 2, 12.1]);     // ledge ribs
      // OLED pocket frame behind the window
      translate([-7, -15, 33]) difference() { cube([3 + e, 30, 30]); translate([-1, 1.2, 1.2]) cube([5, 27.6, 27.6]); }
    }
    for (y = [-45, -10, 15]) translate([-8, y, -1]) cylinder(d = m3, h = 10);
    // HC-SR04 transducers: two 16 mm cans, 26 mm apart
    for (y = [-13, 13]) translate([-5, y, 20]) rotate([0, 90, 0]) cylinder(d = 16.8, h = 10);
    for (y = [-21, 21], z = [11.5, 28.5]) translate([-5, y, z]) rotate([0, 90, 0]) cylinder(d = 2, h = 10);
    // OLED window (screen 26.7 x 19.3, visible area ~22 x 11)
    translate([-5, -12, 41.5]) cube([10, 24, 14]);
    for (y = [-11.7, 11.7], z = [36.5, 59.9 - 0.5]) translate([-8, y, z]) rotate([0, 90, 0]) cylinder(d = m2, h = 12);
    // camera strap slots in the ledge (a velcro strap or zip tie keeps the webcam on)
    for (y = [-22, 18]) translate([-25, y, face_h - 6]) cube([10, 4, 10]);
  }
}

// =====================================================================
// 4. CASTER: post + retaining ring around a 3/4 inch steel ball
// local z = 0 is the deck underside, going down
// =====================================================================
ball_c = -(under - ball_d / 2);   // ball centre height relative to the deck underside
module caster_post() {
  difference() {
    union() {
      translate([0, 0, -3]) cylinder(d = 36, h = 3);
      translate([0, 0, ball_c]) cylinder(d = 32, h = -ball_c - 3 + e);
    }
    for (a = [90, 210, 330]) translate([12 * cos(a), 12 * sin(a), -10]) cylinder(d = m3, h = 20);
    translate([0, 0, ball_c - 1]) cylinder(d = ball_d + 0.8, h = 1 + e);
    translate([0, 0, ball_c]) sphere(d = ball_d + 0.8);
    for (a = [30, 150, 270]) translate([12.5 * cos(a), 12.5 * sin(a), ball_c - 1]) cylinder(d = m3_tap, h = 10);
  }
}
module caster_ring() {   // screws under the post; its hole is smaller than the ball
  difference() {
    translate([0, 0, ball_c - 4.5]) cylinder(d = 32, h = 4.5);
    translate([0, 0, ball_c]) sphere(d = ball_d + 0.8);
    for (a = [30, 150, 270]) translate([12.5 * cos(a), 12.5 * sin(a), ball_c - 10]) cylinder(d = m3, h = 20);
  }
}

// =====================================================================
// 5. ENCODER: 16-slot disc for the inner end of each motor shaft + sensor bracket
// =====================================================================
module encoder_disc() {
  difference() {
    union() {
      cylinder(d = 20, h = 2);
      cylinder(d = 9, h = 6.5);          // hub = spacer from the motor face
    }
    for (i = [0 : 15]) rotate([0, 0, i * 22.5]) linear_extrude(height = 5, center = true)
      polygon([[6.5 * cos(-5.6), 6.5 * sin(-5.6)], [10.5 * cos(-5.6), 10.5 * sin(-5.6)], [10.5 * cos(5.6), 10.5 * sin(5.6)], [6.5 * cos(5.6), 6.5 * sin(5.6)]]);
    // D-shaped hole for the TT shaft (5.4 mm, 3.7 mm across the flats)
    translate([0, 0, -1]) intersection() { cylinder(d = 5.5 + 0.15, h = 10); translate([-5, -1.9 - 0.1, 0]) cube([10, 3.8 + 0.2, 10]); }
  }
}
shelf_top = 16.4 - under;   // the sensor board sits 16.4 mm above the floor
module encoder_bracket() {   // left side; mirror([0,1,0]) for the right
  difference() {
    union() {
      translate([38, 9, -3]) cube([14, 12, 3 + e]);                   // flange under the deck
      translate([38, 9, shelf_top - 3]) cube([14, 3, -shelf_top + e]);  // web
      translate([38, 9, shelf_top - 3]) cube([14, 16, 3]);            // shelf
    }
    for (x = [41.5, 48.5]) translate([x, 16, -10]) cylinder(d = m3, h = 20);
    translate([45, 17.5, shelf_top - 10]) rotate([0, 0, 90]) slot(8, m3, 20);  // slide the board to line up with the disc
  }
}

// =====================================================================
// 6. CLIFF SENSOR BRACKET (TCRT5000), under the deck just behind each front corner.
//    The bumpers are pre-wired limit switch modules that screw straight under the corners (no printed part).
// =====================================================================
module cliff_bracket() {   // left side; mirror for the right
  difference() {
    union() {
      translate([58, cliff_y - 6, -3]) cube([12, 12, 3 + e]);          // flange under the deck
      translate([66.5, cliff_y - 4, -26]) cube([3.5, 8, 26]);          // sensor plate (faces forward)
    }
    for (x = [61, 67]) translate([x, cliff_y, -10]) cylinder(d = m3, h = 20);
    translate([64, cliff_y, -16]) rotate([0, 90, 0]) rotate([0, 0, 90]) slot(16, m3, 10);  // vertical slot: slide the sensor up/down
  }
}

// =====================================================================
// 6b. YAW RISER: holds the yaw servo on top of the deck (frees the space underneath for the bumpers)
// =====================================================================
module yaw_riser() {   // local: centred on the servo body, z = 0 on the deck
  difference() {
    union() {
      translate([-9.4, -18, 0]) cube([18.8, 36, riser_h]);
      translate([-9.4, -25, 0]) cube([18.8, 50, 3]);                    // feet
    }
    translate([-(sv_W + 0.6) / 2, -(sv_L + 0.6) / 2, -e]) cube([sv_W + 0.6, sv_L + 0.6, riser_h + 2 * e]);
    for (s = [-1, 1]) translate([0, s * sv_hole / 2, riser_h - 8]) cylinder(d = 1.8, h = 10);   // servo tab screws
    for (y = [-21, 21]) translate([0, y, -1]) cylinder(d = m3, h = 10);                    // to the deck
    translate([-4, (sv_L + 0.6) / 2 - 1, -e]) cube([8, 6, 7]);                             // the servo's cable comes out here
  }
}

// =====================================================================
// 7. BIN (sits on the lower deck, front left)
// =====================================================================
module bin() {
  difference() {
    rbox([bin_x1 - bin_x0, bin_y1 - bin_y0, bin_h], 4);
    translate([2, 2, 2]) rbox([bin_x1 - bin_x0 - 4, bin_y1 - bin_y0 - 4, bin_h], 3);
    for (h = bin_holes) translate([h[0] - bin_x0, h[1] - bin_y0, -1]) { cylinder(d = m3, h = 10); translate([0, 0, 2.5]) cylinder(d = 6, h = 5); }
  }
}

// =====================================================================
// 8. ARM: turntable (on the yaw servo) + lift servo stand, arm, claw finger
// =====================================================================
yaw_horn_z = under + deck_t + 31;   // top of the yaw servo's horn: servo body standing on the deck inside the riser
lift_z = 21.2;       // lift shaft height above the turntable top
module turntable() {   // local z = 0 is the turntable underside (on the horn)
  difference() {
    union() {
      cylinder(d = 40, h = 4);
      // stand for the lift servo (shaft along +Y)
      translate([-17, 4, 4 - e]) cube([34, 3, 34]);    // off centre so a screwdriver reaches the horn screw
      for (x = [-17, 14]) translate([x, -8, 4 - e]) cube([3, 15, 14]);   // gussets
    }
    horn_recess(); horn_screws();
    translate([0, 0, -1]) cylinder(d = 6, h = 6);          // screwdriver access for the horn screw
    // lift servo: length vertical, tabs on the +Y face of the stand
    translate([0, 3, 4 + 4 + (sv_L + 0.6) / 2]) rotate([-90, 0, 0]) rotate([0, 0, 90]) servo_cut(5);
  }
}
arm_len = 75;
module arm() {   // local: lift pivot at origin, arm along +X, thickness along Y (y = 0 is the horn side)
  difference() {
    union() {
      hull() { rotate([-90, 0, 0]) cylinder(d = 18, h = 5); translate([arm_len - 8, 0, -9]) cube([1, 5, 18]); }
      translate([arm_len - 22, 0, -10]) cube([37, 5, 20]);                    // claw servo plate
      // fixed finger, moved out to the moving finger's plane
      translate([arm_len + 15 - e, 0, -10]) cube([4, 21, 6]);
      translate([arm_len + 15, 11, -10]) cube([42, 10, 6]);                   // wide enough that the moving finger closes onto it
      translate([arm_len + 54, 11, -10]) cube([3, 10, 9]);                    // fingertip lip (points up)
    }
    rotate([90, 0, 0]) translate([0, 0, -e]) mirror([0, 0, 1]) horn_recess();
    rotate([90, 0, 0]) mirror([0, 0, 1]) horn_screws(4.5);
    rotate([-90, 0, 0]) translate([0, 0, -1]) cylinder(d = 6, h = 10);       // horn screw access
    // claw servo: shaft along +Y at the arm's end
    translate([arm_len - (sv_L / 2 - sv_shaft_from_end), -1, 0]) rotate([-90, 0, 0]) servo_cut(7);
  }
}
module finger() {  // screws onto the claw servo's horn
  difference() {
    union() {
      hull() { cylinder(d = 16, h = 4); translate([14, -8, 0]) cube([1, 6, 4]); }
      translate([14, -8, 0]) cube([40, 6, 4]);
      translate([51, -8, 0]) cube([3, 11, 4]);   // fingertip lip (points down at the fixed finger)
    }
    horn_recess(1.6); horn_screws(3.5);
    translate([0, 0, -1]) cylinder(d = 2.5, h = 10);
  }
}

// =====================================================================
// 9. FIT TEST (print first, ~20 min): motor slot, servo cut-out, D-shaft hole, ball seat, M3 holes
// =====================================================================
module fit_test() {
  difference() {
    union() {
      cube([60, 30, 3]);
      translate([0, 30, 0]) cube([60, 4, 14]);
    }
    translate([16, 12, 0]) servo_cut(3);
    translate([38, 8, -1]) intersection() { cylinder(d = 5.65, h = 10); translate([-5, -2, 0]) cube([10, 4, 10]); }
    translate([50, 8, -1]) cylinder(d = m3, h = 10);
    translate([50, 20, -1]) cylinder(d = m25, h = 10);
    translate([30, 30 - 1, 7]) rotate([-90, 0, 0]) slot(32, 3.6, 10);
  }
  translate([45, 16, 0]) difference() { cylinder(d = 26, h = 6); translate([0, 0, ball_d / 2 - 2.5]) sphere(d = ball_d + 0.8); translate([0, 0, -1]) cylinder(d = 17.3, h = 10); }
}

// =====================================================================
// ASSEMBLY (for pictures, not for printing)
// =====================================================================
module ghost_motor(side) {
  color("gold") translate([motor_front_x - motor_L, side > 0 ? motor_in_y : -motor_out_y, axle_z - motor_H / 2]) cube([motor_L, motor_T, motor_H]);
  color("dimgray") translate([axle_x, side * (motor_out_y + 1.5), axle_z]) rotate([side > 0 ? -90 : 90, 0, 0]) cylinder(d = wheel_d, h = 26);
}
module assembly() {
  translate([0, 0, under]) {
    color("#3d7bff") base();
    color("#ff8a3d") { encoder_bracket(); mirror([0, 1, 0]) encoder_bracket(); cliff_bracket(); mirror([0, 1, 0]) cliff_bracket(); }
    color("#ff8a3d") translate([yaw_c[0], yaw_c[1], deck_t]) yaw_riser();
    for (s = [-1, 1]) color("darkgreen") translate([end_x - 8, s > 0 ? 15 : -55, -5]) cube([16, 40, 1.6]);   // limit switch modules (bought)
    color("#ff8a3d") translate([caster_x, 0, 0]) { caster_post(); caster_ring(); }
    color("silver") translate([caster_x, 0, ball_c]) sphere(d = ball_d);
    color("#ffd21f") translate([bin_x0, bin_y0, deck_t]) bin();
    color("#ff8a3d") for (p = pillars) translate([p[0], p[1], deck_t]) pillar();
    translate([0, 0, deck_t + pillar_h]) {
      color("#3d7bff") top_deck();
      color("#e9eef7") translate([top_x1, 0, top_t]) face_panel();
      color("darkgreen") translate([pi_x0, pi_y0, top_t + 6]) cube([85, 56, 1.6]);
      color("white") translate([-82, 2, top_t]) cube([82.5, 54.5, 8.5]);
      color("red") translate([estop[0], estop[1], top_t]) cylinder(d = 40, h = 30);
    }
    // ghosts of bought parts
    color("black", 0.6) translate([-77, -35, deck_t]) cube([100, 70, 22]);   // power bank (up to 105 x 70)
  }
  ghost_motor(1); ghost_motor(-1);
  for (s = [-1, 1]) color("#ff8a3d") translate([axle_x, s * (motor_in_y - 6.5 - 2), axle_z]) rotate([s > 0 ? -90 : 90, 0, 0]) encoder_disc();
  // arm at rest, reaching forward and down
  translate([yaw_c[0], yaw_c[1] + sv_L / 2 - sv_shaft_from_end, yaw_horn_z]) {
    color("#ff8a3d") turntable();
    translate([0, 7 + 12, 4 + lift_z]) rotate([0, 50, 0]) { color("#ff5c8a") arm(); color("#ffd21f") translate([arm_len, 17, 0]) rotate([-90, 0, 0]) rotate([0, 0, -8]) finger(); }
  }
}

if (part == "assembly") assembly();
if (part == "base") rotate([180, 0, 0]) translate([0, 0, -deck_t]) base();
if (part == "top_deck") top_deck();
if (part == "pillar") pillar();
if (part == "face_panel") rotate([0, 90, 0]) face_panel();
if (part == "caster_post") rotate([180, 0, 0]) caster_post();
if (part == "caster_ring") translate([0, 0, -ball_c + 4.5]) caster_ring();
if (part == "encoder_disc") encoder_disc();
if (part == "encoder_bracket_left") translate([0, 0, -38]) rotate([0, -90, 0]) encoder_bracket();
if (part == "encoder_bracket_right") translate([0, 0, -38]) rotate([0, -90, 0]) mirror([0, 1, 0]) encoder_bracket();
if (part == "cliff_bracket_left") translate([0, 0, e]) rotate([180, 0, 0]) cliff_bracket();
if (part == "yaw_riser") yaw_riser();
if (part == "cliff_bracket_right") translate([0, 0, e]) rotate([180, 0, 0]) mirror([0, 1, 0]) cliff_bracket();
if (part == "bin") bin();
if (part == "turntable") turntable();
if (part == "arm") translate([0, 0, 10]) arm();   // printed on its side: no supports needed
if (part == "finger") finger();
if (part == "fit_test") fit_test();
