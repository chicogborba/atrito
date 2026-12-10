// Monta o FAÍSCA-01 a partir de data/layout.js e liga a matriz de pontos ao som.
import * as THREE from 'three';
import * as P from './parts.js';
import {
  BOX, TOP_Y, TOP_SURFACE, DIM, POS, CRADLE_FLOOR, WIRES, WIRE_COLORS, BB_PARTS, CONTROLS, KNOB_X, KNOB_Z, PITCH,
  topHoles, BASE_HOLES, espPin, bbHole, potPin, matrixPin, padPos, lmPin,
} from '../data/layout.js';
import { PART_STEP } from '../data/steps.js';
import { drawArt, canvasPen } from '../data/art.js';
import { matrixFrame } from '../synth/screens.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const tag = (obj, control) => obj.traverse((o) => { o.userData.control = control; });
const LIT = new THREE.Color(1, 0.08, 0.03), DARK = new THREE.Color(0.11, 0.025, 0.02);

export class Device {
  constructor({ ink = 'uv' } = {}) {
    this.root = new THREE.Group();
    this.base = new THREE.Group(); this.top = new THREE.Group(); this.wireGroup = new THREE.Group();
    this.root.add(this.base, this.top, this.wireGroup);
    this.lift = 0; this.liftTarget = 0;
    this.parts = []; this.wires = []; this.knobs = []; this.pads = [];
    this.step = Infinity; this.anims = [];
    this.artMode = ink;
    this.build();
  }

  reg(key, obj, parent) { parent.add(obj); this.parts.push({ key, step: PART_STEP[key] ?? 1, obj, home: obj.position.clone() }); return obj; }

  build() {
    const { base, top } = this;
    const bp = P.plate(BASE_HOLES); bp.position.y = -BOX.t; this.reg('base', bp, base);
    for (const [x, z] of BOX.feet) { const f = P.foot(); f.position.set(x, -BOX.t, z); this.reg('feet', f, base); }
    for (const [x, z] of BOX.standoffXY) { const s = P.standoff(); s.position.set(x, 0, z); this.reg('standoff', s, base); }
    const cr = P.cradle(); cr.position.set(POS.esp32.x, 0, POS.esp32.z); this.reg('cradle', cr, base);
    const esp = P.esp32(); esp.position.set(POS.esp32.x, CRADLE_FLOOR + DIM.esp32.pcb / 2, POS.esp32.z); esp.rotation.y = Math.PI; this.reg('esp32', esp, base);
    const bb = P.breadboard170(); bb.position.set(POS.bb.x, 0, POS.bb.z); this.reg('bb', bb, base);
    const lm = P.lm386(); lm.position.set(POS.lm386.x, 0.2, POS.lm386.z); this.reg('lm386', lm, base);
    const sc = P.speakerCradle(); sc.position.set(POS.speaker.x, 0, POS.speaker.z); this.reg('spkcradle', sc, base);
    const sp = P.speaker(); sp.position.set(POS.speaker.x, 0.5, POS.speaker.z); this.reg('speaker', sp, base);
    for (const c of BB_PARTS) {
      const a = bbHole(...c.a), b = bbHole(...c.b);
      const va = V(a.x, DIM.bb170.h, a.z), vb = V(b.x, DIM.bb170.h, b.z);
      this.reg(c.id, c.kind === 'cap' ? P.capacitor(va, vb) : P.resistor(va, vb, c.bands), base);
    }
    // fios do alto-falante
    const sw = new THREE.Group();
    [['SPK+', '#c4221a', -2], ['SPK-', '#1b1b1d', 2]].forEach(([pin, col, dz]) => {
      const q = lmPin(pin), a = V(POS.speaker.x - 2 + dz, 4, POS.speaker.z + 16), b = V(q.x, 18.3, q.z);
      sw.add(P.mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(a, a.clone().add(V(0, 8, 6)), b.clone().add(V(4, 8, 0)), b), 30, 0.45, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })));
    });
    const conn = new THREE.Mesh(new THREE.BoxGeometry(2.6, 14, 5.1), P.M.plasticBlack); const q = lmPin('SPK+'); conn.position.set(q.x, 4.3 + 7, POS.lm386.z); sw.add(conn);
    this.reg('spkwire', sw, base);

    // tampa
    const tp = P.plate(topHoles()); tp.position.y = TOP_Y; this.reg('top', tp, top);
    this.print = P.printLayer(BOX.w - 1, BOX.d - 1, 9, (ctx) => this.paintArt(ctx));
    this.print.position.y = TOP_SURFACE + 0.27; this.reg('top', this.print, top);
    const mx = P.matrixModule(); mx.position.set(POS.matrix.x, TOP_SURFACE + DIM.matrix.lift, POS.matrix.z); this.reg('matrix', mx, top);
    this.dots = mx.userData.dots;
    CONTROLS.knobs.forEach((k, i) => {
      const pm = P.potModule(); pm.position.set(KNOB_X[i], TOP_Y, KNOB_Z); this.reg('pot', pm, top);
      const kn = P.knob(); kn.position.set(KNOB_X[i], TOP_SURFACE + 4, KNOB_Z);
      tag(kn, { kind: 'knob', id: k.id }); this.reg('knob', kn, top);
      this.knobs.push({ id: k.id, obj: kn });
    });
    CONTROLS.pads.forEach((p, i) => {
      const q2 = padPos(i);
      const s = P.touchScrew(); s.position.set(q2.x, TOP_Y, q2.z);
      tag(s, { kind: 'pad', id: p.id }); this.reg('screw', s, top);
      this.pads.push({ id: p.id, obj: s });
    });
    for (const [x, z] of BOX.standoffXY) { const s = P.capScrew(); s.position.set(x, TOP_SURFACE, z); this.reg('standoffscrew', s, top); }
    for (const w of WIRES) this.addWire(w);
    this.setLift(0, true);
  }

  paintArt(ctx) { drawArt(canvasPen(ctx, { inkColor: this.artMode === 'laser' ? 'rgba(255,255,255,0.9)' : '#111' }), { mode: this.artMode }); }
  setArt(mode) { this.artMode = mode; this.print.userData.redraw((ctx) => this.paintArt(ctx)); }

  endInfo(e) {
    const H = DIM.dupont.housing, up = V(0, 1, 0);
    const mk = (pin, dir, top) => ({ pin, p: pin.clone().addScaledVector(dir, H), dir, top });
    switch (e.t) {
      case 'esp': { const q = espPin(e.pin, e.side); return mk(V(q.x, CRADLE_FLOOR + DIM.esp32.pcb + 2.5, q.z), up, false); }
      case 'bb': { const q = bbHole(e.col, e.row); return mk(V(q.x, DIM.bb170.h, q.z), up, false); }
      case 'lm': { const q = lmPin(e.pin); return mk(V(q.x, 0.2 + DIM.lm386.pcb + 2.5, q.z), up, false); }
      case 'pot': { const q = potPin(e.k, e.pin); return mk(V(q.x, q.y, q.z), V(0, -0.15, -1).normalize(), true); }
      case 'mx': {
        // sai da tela, desce pela fenda da tampa
        const q = matrixPin(e.pin), r = mk(V(q.x, q.y, q.z), V(1, 0, 0), true);
        const sx = POS.slot.x, sz = POS.slot.z - 5.08 + e.pin * PITCH;
        r.via = [V(sx, TOP_SURFACE + 4, sz), V(sx, TOP_Y - 8, sz)];
        r.dirAfter = V(0, -1, 0);
        return r;
      }
      case 'pad': { const q = padPos(e.k); return mk(V(q.x, TOP_Y - 4.6, q.z - 2), V(0, -0.25, -1).normalize(), true); }
      default: throw new Error('ponta ' + e.t);
    }
  }

  addWire(w) {
    const g = new THREE.Group();
    const ends = [w.a, w.b].map((e, idx) => { const info = this.endInfo(e); const housing = P.dupontEnd(w.kind[idx] === 'M'); g.add(housing); return { info, housing }; });
    const tube = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: WIRE_COLORS[w.color], roughness: 0.55 }));
    tube.castShadow = true; g.add(tube);
    const entry = { w, ends, tube };
    this.wireGroup.add(g); this.wires.push(entry);
    this.parts.push({ key: `wire:${w.color}:${w.kind}`, step: w.step, obj: g, home: g.position.clone(), wire: true });
  }
  updateWire(entry) {
    const L = this.lift;
    const ends = entry.ends.map(({ info, housing }) => {
      const off = V(0, info.top ? L : 0, 0);
      housing.position.copy(info.pin).add(off);
      housing.quaternion.setFromUnitVectors(V(0, 1, 0), info.dir);
      return { exit: info.p.clone().add(off), dir: info.dir, via: info.via?.map((v) => v.clone().add(off)), dirAfter: info.dirAfter };
    });
    // fio com caminho (passa pela fenda): curva suave por pontos
    const withVia = ends.find((e) => e.via);
    if (withVia) {
      const other = ends.find((e) => e !== withVia);
      const pts = [withVia.exit, withVia.exit.clone().add(V(3, 0.5, 0)), ...withVia.via];
      const last = withVia.via[withVia.via.length - 1];
      pts.push(last.clone().add(V(0, -6, 0)).lerp(other.exit.clone().addScaledVector(other.dir, 14), 0.35));
      pts.push(other.exit.clone().addScaledVector(other.dir, 10), other.exit);
      entry.tube.geometry.dispose();
      entry.tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 80, 0.65, 7);
      return;
    }
    const [A, B] = ends;
    const dist = A.exit.distanceTo(B.exit), k = Math.max(8, Math.min(45, dist * 0.42));
    const c1 = A.exit.clone().addScaledVector(A.dir, k), c2 = B.exit.clone().addScaledVector(B.dir, k);
    const sag = Math.min(6, dist * 0.05); c1.y -= sag; c2.y -= sag;
    if (L < 1) { const lim = TOP_Y - 3; c1.y = Math.min(c1.y, lim); c2.y = Math.min(c2.y, lim); }
    entry.tube.geometry.dispose();
    entry.tube.geometry = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(A.exit, c1, c2, B.exit), Math.max(18, Math.round(dist / 3)), 0.65, 7);
  }
  setLift(v, instant = false) { this.liftTarget = v; if (instant) { this.lift = v; this.applyLift(); } }
  applyLift() { this.top.position.y = this.lift; for (const w of this.wires) this.updateWire(w); }

  setStep(n, animate = true) {
    const prev = this.step; this.step = n;
    for (const p of this.parts) {
      p.obj.visible = p.step <= n;
      if (p.step === n && n !== Infinity && animate && prev !== n) {
        const from = p.home.clone().add(V(0, 24, 0)); p.obj.position.copy(from);
        this.anims.push({ obj: p.obj, from, to: p.home.clone(), t0: performance.now(), dur: 600 });
      } else if (!p.wire) p.obj.position.copy(p.home);
    }
  }
  setTopVisible(on) { this.parts.filter((p) => p.key === 'top').forEach((p) => { p.obj.visible = on && p.step <= this.step; }); }
  setKnobVisual(id, v) { const k = this.knobs.find((q) => q.id === id); if (k) k.obj.rotation.y = Math.PI - (v - 0.5) * (5 * Math.PI / 3); }
  setFinish({ knob } = {}) { const K = { branco: 0xf2f1ec, preto: 0x1c1c1e, vermelho: 0xff2e1f }; if (K[knob] !== undefined) P.M.knob.color.set(K[knob]); }

  pressPad(id, down) { const q = this.pads.find((p) => p.id === id); if (q) q.down = down; }

  tick(dt) {
    for (const p of this.pads) p.obj.position.y = TOP_Y - (p.down ? 0.4 : 0);
    if (Math.abs(this.lift - this.liftTarget) > 0.05) { this.lift += (this.liftTarget - this.lift) * Math.min(1, dt * 7); this.applyLift(); }
    const now = performance.now();
    this.anims = this.anims.filter((a) => { const t = Math.min(1, (now - a.t0) / a.dur); a.obj.position.lerpVectors(a.from, a.to, easeOut(t)); return t < 1; });
    const f = matrixFrame(undefined, now);
    for (let i = 0; i < 256; i++) this.dots.setColorAt(i, f[i] ? LIT : DARK);
    this.dots.instanceColor.needsUpdate = true;
  }
}
