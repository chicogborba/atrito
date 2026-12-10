// Monta o FAÍSCA-01 v9 a partir de product/spec.js e liga botões, faixa de LEDs, joystick, knobs e tela ao motor.
import * as THREE from 'three';
import {
  BOX, LID_Y, LID_TOP, BOARD_Y, BTN_Y, DIM, POS, BOARD, ESP_Z, CHORDS, CHORD_X, CAP_Z, BTN_PCB_Z, KNOBS, DECKS, NOTCH,
  OLED_SCREWS, TM_HOLES, JOY_PCB, CABLES, lidHoles, tmCol,
} from '../product/spec.js';
import { cableRoute } from '../product/wiring.js';
import { MOODS, MOOD_DIRS } from '../audio/theory.js';
import { TM_KEYS } from '../audio/engine.js';
import {
  M, mesh, cyl, slab, canvasTex, expansionBoard, esp32Dev, buttonModule, tm1638Module, ky040, lm386Module, joystickKY023, joyCap,
  oled096, oledBezel, printedKnob, speaker40, lidPlate, brassStandoff, siliconeFoot, housing, housingMat,
} from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const KNOB_Y = LID_TOP + 2.5;
const WIRE_HEX = { black: 0x1d1d1f, red: 0xc8352b, white: 0xeceae3 };

export class Device {
  constructor(oledTex) {
    this.root = new THREE.Group();
    this.base = new THREE.Group();
    this.top = new THREE.Group();     // tampa + o que vai preso nela (knobs, tela, faixa de LEDs)
    this.wires = new THREE.Group();
    this.root.add(this.base, this.top, this.wires);
    this.lift = 0; this.liftTarget = 0;
    this.press = new Set();
    this.caps = {};
    this.knobs = {};
    this.click = 0;
    this.buildBase();
    this.buildTop(oledTex);
    this.buildCables();
  }

  buildBase() {
    const b = this.base;
    const plate = slab(BOX.w, BOX.d, BOX.base, BOX.r, M.pla, 0.9); plate.position.y = -BOX.base; b.add(plate);
    for (const [x, z] of BOX.posts) {
      const boss = cyl(4.6, BOX.boss, M.pla, 32); boss.position.set(x, BOX.boss / 2, z); b.add(boss);
      const so = brassStandoff(); so.position.set(x, BOX.boss, z); b.add(so);
      const f = siliconeFoot(); f.position.set(x, -BOX.base - BOX.foot / 2, z); b.add(f);
    }
    // berços dos botões: um trilho impresso com um degrau pra cada plaquinha
    for (const D of DECKS) { const s = slab(D.w, D.d, BTN_Y - 1.2, 3, M.pla, 1.2); s.position.set(D.x, 0, D.z); b.add(s); }
    CHORDS.forEach((_, k) => {
      const B = DIM.btn;
      for (const sx of [-1, 1]) { const lip = slab(1.6, B.l + 1, 2.6, 0.5, M.plaShade, 0.3); lip.position.set(CHORD_X[k] + sx * (B.w / 2 + 0.8), BTN_Y - 1.2, BTN_PCB_Z); b.add(lip); }
      const seat = slab(B.w - 1, B.l - 1, 1.2, 1, M.plaShade, 0.3); seat.position.set(CHORD_X[k], BTN_Y - 1.2, BTN_PCB_Z); b.add(seat);
      const m = buttonModule(); m.position.set(CHORD_X[k], BTN_Y, BTN_PCB_Z); b.add(m);
      m.userData.cap.mesh.userData.control = { kind: 'key', id: 'c' + k };
      this.caps['c' + k] = { g: m.userData.cap.g, y0: m.userData.cap.g.position.y, cur: 0 };
    });
    // cérebro: pedestal impresso, placa de expansão e o ESP32 acima do vidro
    const E = DIM.exp;
    const plinth = slab(E.w - 6, E.l - 8, BOARD_Y, 4, M.pla, 1.2); plinth.position.set(BOARD.x, 0, BOARD.z); b.add(plinth);
    const eb = expansionBoard(); eb.position.set(BOARD.x, BOARD_Y, BOARD.z); b.add(eb);
    const esp = esp32Dev(); esp.position.set(BOARD.x, BOARD_Y + E.pcb + E.sock + 2.5, ESP_Z); b.add(esp);
    // joystick em 4 pilares, conector virado pro cérebro (−z)
    const J = DIM.joy;
    for (const [lx, lz] of [[-10.5, -14], [10.5, -14], [-10.5, 10], [10.5, 10]]) { const p = cyl(2.4, J.pcbY, M.pla, 16); p.position.set(JOY_PCB.x - lx, J.pcbY / 2, JOY_PCB.z - lz); b.add(p); }
    const joy = joystickKY023(); joy.position.set(JOY_PCB.x, J.pcbY, JOY_PCB.z); joy.rotation.y = Math.PI; b.add(joy);
    this.stick = joy.userData.stick;
    const cap = joyCap(); cap.position.y = 32 - (J.pcbY + J.pcb + 9); this.stick.add(cap); this.joyCap = cap;
    cap.traverse((o) => { if (o.isMesh) o.userData.control = { kind: 'joy' }; });
    // alto-falante num anel de 3 pernas, terminais virados pra borda (+x)
    const S = POS.speaker, rimY = LID_Y - 1;
    const ringSh = new THREE.Shape(); ringSh.absarc(0, 0, 21.2, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, 18.4, 0, Math.PI * 2, true); ringSh.holes.push(hole);
    const rg = new THREE.ExtrudeGeometry(ringSh, { depth: 1.5, bevelEnabled: false, curveSegments: 64 }); rg.rotateX(-Math.PI / 2);
    const cr = mesh(rg, M.pla); cr.position.set(S.x, rimY - 1.4 - 1.5, S.z); b.add(cr);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 6 + (i / 3) * Math.PI * 2, h = rimY - 2.9;
      const leg = cyl(2, h, M.pla, 16); leg.position.set(S.x + Math.cos(a) * 20, h / 2, S.z + Math.sin(a) * 20); b.add(leg);
    }
    const spk = speaker40(); spk.position.set(S.x, rimY, S.z); spk.rotation.y = Math.PI; b.add(spk);
    // amplificador num degrau, embaixo do knob EFEITO
    const L = DIM.lm;
    const pad = slab(L.w + 3, L.d + 3, L.pad, 1.5, M.plaShade, 0.6); pad.position.set(POS.lm.x, 0, POS.lm.z); b.add(pad);
    const amp = lm386Module(); amp.position.set(POS.lm.x, L.pad, POS.lm.z); b.add(amp);
  }

  buildTop(oledTex) {
    const t = this.top;
    this.lid = lidPlate(lidHoles()); this.lid.position.y = LID_Y; this.lid.renderOrder = 2; t.add(this.lid);
    this.print = this.makePrint(); this.print.position.y = LID_TOP + 0.03; t.add(this.print);
    this.screws = BOX.posts.map(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, LID_TOP, z);
      const h = mesh(new THREE.SphereGeometry(2.8, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.steel); h.scale.y = 0.55; g.add(h);
      const hex = cyl(1.1, 0.3, M.chip, 6); hex.position.y = 1.45; g.add(hex);
      t.add(g); return g;
    });
    // knobs: encoders presos pela porca, conector virado pro cérebro
    for (const k of KNOBS) {
      const enc = ky040(); enc.position.set(k.x, LID_Y, k.z); enc.rotation.y = k.side > 0 ? 0 : Math.PI; t.add(enc);
      const kn = printedKnob(k.big ? DIM.knobBig : DIM.knob); kn.position.set(k.x, KNOB_Y, k.z); t.add(kn);
      kn.traverse((o) => { if (o.isMesh) o.userData.control = { kind: 'knob', id: k.id }; });
      this.knobs[k.id] = kn;
    }
    // tela em cima da tampa, com os pinos caindo dentro do recorte
    const O = DIM.oled;
    const bz = oledBezel(OLED_SCREWS, POS.oled.z); bz.position.set(POS.oled.x, LID_TOP, POS.oled.z); t.add(bz);
    const ol = oled096(oledTex); ol.position.set(POS.oled.x, LID_TOP + O.lift, POS.oled.z); t.add(ol);
    // faixa de LEDs em 4 espaçadores
    const T = DIM.tm;
    for (const [x, z] of TM_HOLES) {
      const sp = cyl(2.6, T.spacer, std0, 16); sp.position.set(x, LID_TOP + T.spacer / 2, z); t.add(sp);
      const hd = cyl(2.7, 1.4, M.steelDark, 20); hd.position.set(x, LID_TOP + T.spacer + T.pcb + 0.7, z); t.add(hd);
    }
    const tm = tm1638Module(); tm.position.set(POS.tm.x, LID_TOP + T.spacer, POS.tm.z); t.add(tm);
    this.tm = tm.userData;
    this.tm.keys.forEach((k, i) => { k.mesh.userData.control = { kind: 'tm', id: TM_KEYS[i].id }; this.caps[TM_KEYS[i].id] = { g: k.g, y0: k.y0, cur: 0, travel: 0.5 }; });
  }

  makePrint() {
    const { w, d } = BOX, ppm = 9;
    const tex = canvasTex(w, d, ppm, () => {});
    const INK = 'rgba(16,16,17,0.9)', SOFT = 'rgba(16,16,17,0.55)';
    const paint = () => {
      const { ctx, canvas } = tex.userData;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save(); ctx.translate(canvas.width / 2, canvas.height / 2); ctx.scale(ppm, ppm);
      const txt = (s, x, z, size, { font = 'Space Mono', weight = 700, align = 'center', color = INK, italic = false, rot = 0 } = {}) => {
        ctx.save(); ctx.translate(x, z); ctx.rotate(rot);
        ctx.fillStyle = color; ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px "${font}", "Space Mono", monospace`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 0);
        ctx.restore();
      };
      const dot = (x, z, r, color = INK) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); ctx.fill(); };
      ctx.strokeStyle = INK; ctx.lineWidth = 0.22;
      // marca
      txt('FAÍSCA-01', -BOX.w / 2 + 6.2, -36, 9.5, { font: 'Doto', weight: 900, rot: -Math.PI / 2 });
      const pb = { x: 90, z: 64 };
      ctx.fillStyle = 'rgba(250,249,245,0.97)'; ctx.beginPath(); ctx.roundRect(pb.x - 15, pb.z - 6.5, 30, 13, 2); ctx.fill();
      txt('by', pb.x - 9.6, pb.z + 0.6, 2.2, { weight: 400 });
      txt('atrito', pb.x + 2.2, pb.z - 0.2, 7.2, { font: 'Instrument Serif', weight: 400, italic: true });
      // acordes: numeral embaixo de cada capa
      CHORDS.forEach((c, k) => txt(c, CHORD_X[k], CAP_Z + 8.4, 3, { font: 'Inter', weight: 500 }));
      // faixa de LEDs: nome de cada tecla
      TM_KEYS.forEach((k, i) => txt(k.label, tmCol(i), POS.tm.z + DIM.tm.d / 2 + 1.7, k.label.length > 3 ? 1.35 : 1.7, { weight: i < 4 ? 700 : 400 }));
      ctx.beginPath(); ctx.moveTo(tmCol(3.5), POS.tm.z + DIM.tm.d / 2 + 0.6); ctx.lineTo(tmCol(3.5), POS.tm.z + DIM.tm.d / 2 + 2.8); ctx.stroke();
      // guia rápido, no canto da frente
      const gx = -BOX.w / 2 + 6, gz = 57;
      txt('COMO TOCAR', gx, gz, 1.7, { align: 'left' });
      ['1  escolha a pista (1–4)', '2  REC e toque os acordes', '3  ela repete: grave a próxima', 'segure a pista: apaga'].forEach((s, i) => txt(s, gx, gz + 3 + i * 2.6, 1.45, { align: 'left', weight: 400, color: i === 3 ? SOFT : INK }));
      // bússola do joystick
      const J = POS.joy;
      for (const r of [10.6, 13.6]) { ctx.beginPath(); ctx.arc(J.x, J.z, r, 0, Math.PI * 2); ctx.stroke(); }
      MOOD_DIRS.forEach((k, i) => {
        const a = (i / 8) * Math.PI * 2, sx = Math.sin(a), sz = -Math.cos(a);
        ctx.beginPath(); ctx.moveTo(J.x + sx * 13.6, J.z + sz * 13.6); ctx.lineTo(J.x + sx * 15.2, J.z + sz * 15.2); ctx.stroke();
        txt(MOODS[k].short, J.x + sx * 18.6, J.z + sz * 18.6, 1.8, { weight: i % 2 ? 400 : 700 });
      });
      txt('MOOD', J.x + 24, J.z + 14, 2.2, { align: 'left' });
      txt('clique: ARPEJO', J.x + 24, J.z + 17.4, 1.45, { align: 'left', weight: 400 });
      // knobs: anel de pontos (giram sem fim) e o nome
      for (const k of KNOBS) {
        const R = (k.big ? DIM.knobBig.d : DIM.knob.d) / 2 + 2.6;
        for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; dot(k.x + Math.sin(a) * R, k.z - Math.cos(a) * R, i % 6 ? 0.25 : 0.45); }
        txt(k.label, k.x, k.z + R + 4, 2.2);
        txt(k.hint, k.x, k.z + R + 6.8, 1.4, { weight: 400 });
      }
      ctx.beginPath(); ctx.arc(POS.speaker.x, POS.speaker.z, 18.6, 0, Math.PI * 2); ctx.stroke();
      // números dos cabos na borda do recorte, na altura de cada trinca
      const seen = new Set();
      for (const c of CABLES) for (const wi of c.wires) {
        const e = wi.b; if (e.t !== 'board') continue;
        const key = `${Math.sign(e.x)}:${e.z.toFixed(2)}`; if (seen.has(key)) continue; seen.add(key);
        const sx = Math.sign(e.x - BOARD.x);
        txt(String(c.n), BOARD.x + sx * (NOTCH.w / 2 + 3.2), e.z, 1.9);
        ctx.beginPath(); ctx.moveTo(BOARD.x + sx * (NOTCH.w / 2 + 0.8), e.z); ctx.lineTo(BOARD.x + sx * (NOTCH.w / 2 + 1.7), e.z); ctx.stroke();
      }
      txt('USB-C ↑', BOARD.x - NOTCH.w / 2 - 9, -BOX.d / 2 + 3, 1.5, { weight: 400 });
      ctx.restore();
      tex.needsUpdate = true;
    };
    paint();
    document.fonts?.ready.then(paint);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.6, color: 0xffffff }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 3;
    return m;
  }

  // ── cabos: rotas e corpos dos jumpers vêm prontos de product/wiring.js ──
  buildCables() {
    this.cables = CABLES.map((c) => {
      const g = new THREE.Group(); this.wires.add(g);
      const mats = {}; for (const k of ['black', 'red', 'white']) mats[k] = new THREE.MeshStandardMaterial({ color: WIRE_HEX[k], roughness: k === 'white' ? 0.55 : 0.5 });
      const hmat = housingMat.clone();
      const R = cableRoute(c);
      const entry = { c, g, mats, hmat, R, tubes: [], topHouses: [], dynamic: R.paths.some((p) => p.some((q) => q.top)) };
      for (const hs of R.houses) {
        const h = housing(hmat); h.position.set(...hs.at); h.quaternion.setFromUnitVectors(UP, V(...hs.dir)); g.add(h);
        if (hs.top) entry.topHouses.push({ h, y: hs.at[1] });
      }
      this.buildTubes(entry, 0);
      return entry;
    });
  }
  buildTubes(entry, lift) {
    for (const t of entry.tubes) { entry.g.remove(t); t.geometry.dispose(); }
    entry.tubes = [];
    for (const { h, y } of entry.topHouses) h.position.y = y + lift;
    entry.c.wires.forEach((w, k) => {
      const pts = entry.R.paths[k].map((q) => V(q.p[0], q.p[1] + (q.top ? lift : 0), q.p[2]));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
      const tube = mesh(new THREE.TubeGeometry(curve, Math.min(320, Math.max(40, Math.round(pts.length * 1.4))), DIM.wire / 2, 6), entry.mats[w.color], true);
      entry.g.add(tube); entry.tubes.push(tube);
    });
  }

  setLift(v) { this.liftTarget = v; }
  setLidVisible(v) { this.lid.visible = v; this.print.visible = v; this.screws.forEach((s) => { s.visible = v; }); }
  highlightStep(n) {
    const pale = new THREE.Color(0xd8d4cb);
    for (const e of this.cables) {
      const s = e.c.step, show = !n || s <= n, dim = n && s < n;
      e.g.visible = show;
      for (const [k, m] of Object.entries(e.mats)) m.color.setHex(WIRE_HEX[k]).lerp(pale, dim ? 0.72 : 0);
      e.hmat.color.setHex(0x151517).lerp(pale, dim ? 0.72 : 0);
    }
  }
  pulseJoy() { this.click = 1; }

  tick(dt, engine) {
    if (Math.abs(this.liftTarget - this.lift) > 0.05) {
      this.lift += (this.liftTarget - this.lift) * Math.min(1, dt * 7);
      if (Math.abs(this.liftTarget - this.lift) < 0.05) this.lift = this.liftTarget;
      this.top.position.y = this.lift;
      for (const e of this.cables) if (e.dynamic) this.buildTubes(e, this.lift);
    }
    for (const [id, c] of Object.entries(this.caps)) {
      const target = this.press.has(id) ? 1 : 0;
      c.cur += (target - c.cur) * Math.min(1, dt * 30);
      c.g.position.y = c.y0 - c.cur * (c.travel ?? 0.9);
    }
    const k = 0.42, { x, y } = engine.mood;
    this.stick.rotation.x += (y * k - this.stick.rotation.x) * Math.min(1, dt * 18);
    this.stick.rotation.z += (x * k - this.stick.rotation.z) * Math.min(1, dt * 18);
    this.click = Math.max(0, this.click - dt * 6);
    this.joyCap.position.y = 32 - (DIM.joy.pcbY + DIM.joy.pcb + 9) - this.click * 1.2;
    const turn = (v) => -v * Math.PI * 1.6;
    this.knobs.tempo.rotation.y = turn(engine.knobValue('tempo'));
    this.knobs.fx.rotation.y = turn(engine.knobValue('fx'));
    // faixa de LEDs: 8 LEDs vermelhos + 8 dígitos
    const leds = engine.leds();
    this.tm.leds.forEach((m, i) => { m.emissiveIntensity += ((leds[i] ? 2.2 : 0) - m.emissiveIntensity) * Math.min(1, dt * 40); });
    this.tm.setDigits(engine.segText());
  }
}
const std0 = new THREE.MeshStandardMaterial({ color: 0xd8d4cb, roughness: 0.4, metalness: 0.2 });
