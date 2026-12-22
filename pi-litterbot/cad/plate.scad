// Every printed part laid out, for a picture (not for printing in one go)
include <litterbot.scad>
part = "none";
module lay(x, y, c) translate([x, y, 0]) color(c) children();
lay(0, 0, "#3d7bff") rotate([180, 0, 0]) translate([0, 0, -deck_t]) base();
lay(190, 0, "#3d7bff") translate([47, 0, 0]) top_deck();
lay(345, -10, "#e9eef7") rotate([0, 90, 0]) face_panel();
lay(0, -110, "#ffd21f") bin();
lay(75, -95, "#ff8a3d") rotate([180, 0, 0]) caster_post();
lay(115, -95, "#ff8a3d") translate([0, 0, -ball_c + 4.5]) caster_ring();
for (i = [0:3]) lay(150 + i * 16, -95, "#ff8a3d") pillar();
lay(240, -95, "#ff8a3d") turntable();
lay(180, -145, "#ff5c8a") rotate([90, 0, 0]) arm();
lay(290, -160, "#ffd21f") finger();
for (i = [0:1]) lay(295 + i * 30, -95, "#ff8a3d") encoder_disc();
lay(372, -120, "#ff8a3d") translate([0, 0, -38]) rotate([0, -90, 0]) encoder_bracket();
lay(372, -150, "#ff8a3d") translate([0, 0, -38]) rotate([0, -90, 0]) mirror([0, 1, 0]) encoder_bracket();
lay(282, -45, "#ff8a3d") translate([-58, 0, 0]) rotate([180, 0, 0]) cliff_bracket();
lay(312, -45, "#ff8a3d") translate([-58, 0, 0]) rotate([180, 0, 0]) mirror([0, 1, 0]) cliff_bracket();
lay(250, -45, "#ff8a3d") yaw_riser();
lay(-20, -190, "#9aa5b8") fit_test();
