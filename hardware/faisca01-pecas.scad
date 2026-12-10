// FAÍSCA-01 · peças impressas (PLA, 0,2 mm, sem suporte)
// knob × 4 · berco_esp32 × 1 · berco_falante × 1 · pe × 4
peca = "knob";   // "knob" | "berco_esp32" | "berco_falante" | "pe" | "tudo"
$fn = 64;
eixo_d = 6.0; knob_d = 18; knob_h = 15.5;
esp_l = 51.5; falante_d = 40;

module knob() {
  difference() {
    union() {
      cylinder(d = knob_d, h = knob_h - 1);
      translate([0, 0, knob_h - 1]) cylinder(d1 = knob_d, d2 = knob_d - 2, h = 1);
    }
    translate([0, 0, -0.01]) cylinder(d = eixo_d + 0.15, h = 12);       // encaixe por pressão
    translate([0, 0, knob_h - 0.5]) cylinder(d = 12, h = 1);            // rebaixo do topo
    translate([0, knob_d / 2 - 2.8, knob_h - 0.8]) cylinder(d = 2, h = 2); // marca (pinte de vermelho)
    for (i = [0:47]) rotate(i * 7.5) translate([knob_d / 2, 0, -1]) cylinder(d = 0.8, h = knob_h - 2, $fn = 8);  // serrilhado fino
  }
}
module berco_esp32() {
  difference() {
    union() { translate([-30, -18, 0]) cube([60, 36, 4]); for (s = [-1, 1]) translate([s * 31 - 1, -18, 0]) cube([2, 36, 7]); }
    translate([esp_l / 2 - 23.5, -8.5, 0.6]) cube([19, 17, 5]);         // bolsão do shield (lado oposto ao USB)
    translate([-esp_l / 2 - 1, -6, 1.5]) cube([10, 12, 5]);             // USB
  }
}
module berco_falante() { difference() { cylinder(d = falante_d + 5, h = 5); translate([0, 0, 1.2]) cylinder(d = falante_d + 0.8, h = 10); translate([0, 0, -1]) cylinder(d = 18, h = 5); translate([0, falante_d / 2 - 1, 2]) cube([6, 8, 6], center = true); } }
module pe() { cylinder(d1 = 10, d2 = 8.8, h = 4); }

if (peca == "knob") knob();
if (peca == "berco_esp32") berco_esp32();
if (peca == "berco_falante") berco_falante();
if (peca == "pe") pe();
if (peca == "tudo") { for (i = [0:3]) translate([i * 22, 0, 0]) knob(); translate([30, 40, 0]) berco_esp32(); translate([110, 30, 0]) berco_falante(); for (i = [0:3]) translate([i * 13, -20, 0]) pe(); }
