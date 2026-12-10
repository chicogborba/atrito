// Monta o FAÍSCA-01 v9 a partir de product/spec.js e liga botões, faixa de LEDs, joystick, knobs e tela ao motor.
import * as THREE from 'three';
import {
  BOX, LID_Y, LID_TOP, BOARD_Y, BTN_Y, CARRIER_T, DIM, POS, BOARD, ESP_Z, CHORDS, CHORD_X, CAP_Z, BTN_PCB_Z, KNOBS, DECKS, NOTCH,
  BOARD_HOLES, SPK_POSTS, deckPosts,
  OLED_SCREWS, JOY_PCB, FN, FN_X, FN_CAP_Z, FN_PCB_Z, CABLES, lidHoles,
} from '../product/spec.js';
import { cableRoute, tieSlots } from '../product/wiring.js';
import { MOODS, MOOD_DIRS } from '../audio/theory.js';
import {
  M, mesh, cyl, slab, canvasTex, expansionBoard, esp32Dev, buttonModule, ky040, lm386Module, joystickKY023, joyCap,
  oled096, oledBezel, printedKnob, speaker40, lidPlate, brassStandoff, siliconeFoot, housing, housingMat, aluMaterial,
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
    // base: chapa de alumínio 2 mm cortada a laser, escovada, com os furos das abraçadeiras
    const plate = slab(BOX.w, BOX.d, BOX.base, BOX.r, aluMaterial(), 0.5, tieSlots()); plate.position.y = -BOX.base; b.add(plate);
    const screwHead = (x, y, z, up = 1) => { const hd = cyl(2.75, 1.6, M.steelDark, 20); hd.position.set(x, y + up * 0.8, z); b.add(hd); };
    for (const [x, z] of BOX.posts) {
      const so = brassStandoff(BOX.standoff, [20, 8]); so.position.set(x, 0, z); b.add(so);
      const f = siliconeFoot(); f.position.set(x, -BOX.base - BOX.foot / 2, z); b.add(f);
    }
    // suportes de acrílico preto pros botões, em espaçadores de latão de 20 mm
    for (const D of DECKS) {
      const s = slab(D.w, D.d, CARRIER_T, 2, M.acrylicBlack, 0.4); s.position.set(D.x, BTN_Y - CARRIER_T, D.z); b.add(s);
      for (const [x, z] of deckPosts(D)) { const so = brassStandoff(BTN_Y - CARRIER_T); so.position.set(x, 0, z); b.add(so); screwHead(x, BTN_Y, z); }
    }
    CHORDS.forEach((_, k) => {
      const m = buttonModule(); m.position.set(CHORD_X[k], BTN_Y, BTN_PCB_Z); b.add(m);
      m.userData.cap.mesh.userData.control = { kind: 'key', id: 'c' + k };
      this.caps['c' + k] = { g: m.userData.cap.g, y0: m.userData.cap.g.position.y, cur: 0 };
    });
    // REC e PLAY: mesmo berço dos acordes, no canto da frente à esquerda
    for (const f of FN) {
      const B = DIM.btn, x = FN_X[f.id];
      const m = buttonModule(); m.position.set(x, BTN_Y, FN_PCB_Z); b.add(m);
      m.userData.cap.mesh.userData.control = { kind: 'key', id: f.id };
      this.caps[f.id] = { g: m.userData.cap.g, y0: m.userData.cap.g.position.y, cur: 0 };
    }
    // cérebro: pedestal impresso, placa de expansão e o ESP32 acima do vidro
    const E = DIM.exp;
    for (const [x, z] of BOARD_HOLES) { const so = brassStandoff(BOARD_Y, [10, 8]); so.position.set(x, 0, z); b.add(so); }
    const eb = expansionBoard(); eb.position.set(BOARD.x, BOARD_Y, BOARD.z); b.add(eb);
    const esp = esp32Dev(); esp.position.set(BOARD.x, BOARD_Y + E.pcb + E.sock + 2.5, ESP_Z); b.add(esp);
    // joystick em 4 pilares, conector virado pro cérebro (−z)
    const J = DIM.joy;
    for (const [lx, lz] of [[-10.5, -14], [10.5, -14], [-10.5, 10], [10.5, 10]]) { const p = brassStandoff(J.pcbY); p.position.set(JOY_PCB.x - lx, 0, JOY_PCB.z - lz); b.add(p); }
    const joy = joystickKY023(); joy.position.set(JOY_PCB.x, J.pcbY, JOY_PCB.z); joy.rotation.y = Math.PI; b.add(joy);
    this.stick = joy.userData.stick;
    const cap = joyCap(); cap.position.y = 32 - (J.pcbY + J.pcb + 9); this.stick.add(cap); this.joyCap = cap;
    cap.traverse((o) => { if (o.isMesh) o.userData.control = { kind: 'joy' }; });
    // alto-falante num anel de 3 pernas, terminais virados pra borda (+x)
    const S = POS.speaker, rimY = LID_Y - 1;
    const ringSh = new THREE.Shape(); ringSh.absarc(0, 0, 21.2, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, 18.4, 0, Math.PI * 2, true); ringSh.holes.push(hole);
    const rg = new THREE.ExtrudeGeometry(ringSh, { depth: 1.5, bevelEnabled: false, curveSegments: 64 }); rg.rotateX(-Math.PI / 2);
    // anel de acrílico preto que prende o alto-falante embaixo da tampa (3 parafusos M3 com porca)
    const ringSh2 = new THREE.Shape(); ringSh2.absarc(0, 0, 23.6, 0, Math.PI * 2, false);
    const hole2 = new THREE.Path(); hole2.absarc(0, 0, 18.4, 0, Math.PI * 2, true); ringSh2.holes.push(hole2);
    const rg2 = new THREE.ExtrudeGeometry(ringSh2, { depth: 3, bevelEnabled: false, curveSegments: 48 }); rg2.rotateX(-Math.PI / 2);
    const cr = mesh(rg2, M.acrylicBlack); cr.position.set(S.x, LID_Y - 4.4, S.z); b.add(cr);   // aperta a aba do alto-falante contra a tampa
    for (const [x, z] of SPK_POSTS) { const sc = cyl(1.5, 4.4, M.steel, 12); sc.position.set(S.x + x, LID_Y - 2.2, S.z + z); b.add(sc); const nut = cyl(3.1, 2.4, M.steel, 6); nut.position.set(S.x + x, LID_Y - 5.6, S.z + z); b.add(nut); }
    const spk = speaker40(); spk.position.set(S.x, rimY, S.z); spk.rotation.y = Math.PI; b.add(spk);
    // amplificador num degrau, embaixo do knob EFEITO
    const L = DIM.lm;
    for (const sx of [-1, 1]) { const so = brassStandoff(L.pad); so.position.set(POS.lm.x + sx * 14, 0, POS.lm.z); b.add(so); }
    const amp = lm386Module(); amp.position.set(POS.lm.x, L.pad, POS.lm.z); b.add(amp);
  }

  buildTop(oledTex) {
    const t = this.top;
    this.lid = lidPlate(lidHoles()); this.lid.position.y = LID_Y; this.lid.renderOrder = 2; t.add(this.lid);
    this.print = this.makePrint(); this.print.position.y = LID_TOP + 0.03; t.add(this.print);
    this.screws = BOX.posts.map(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, LID_TOP, z);
      const h = mesh(new THREE.SphereGeometry(2.8, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.steel); h.scale.y = 0.55; g.add(h);
      for (const r of [0, Math.PI / 2]) { const slot = mesh(new THREE.BoxGeometry(2.6, 0.5, 0.45), M.steelDark, false); slot.rotation.y = r; slot.position.y = 1.35; g.add(slot); }   // fenda Phillips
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
  }

  makePrint() {
    const { w, d } = BOX, ppm = 12;
    const tex = canvasTex(w, d, ppm, () => {});
    const INK = 'rgba(246,246,242,0.96)', SOFT = 'rgba(246,246,242,0.55)';   // impressão UV branca no acrílico fumê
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
      ctx.strokeStyle = INK; ctx.lineWidth = 0.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const line = (pts, lw = 0.3, color = INK) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.stroke(); };
      const ring = (x, z, r, lw = 0.3, color = INK) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); ctx.stroke(); };
      // tipografia: rótulos em caixa-alta espaçada, pequenos e no mesmo tamanho — o desenho principal é a pauta
      const label = (t, x, z, { align = 'center', size = 2.4, color = INK, spacing = 0.18 } = {}) => {
        ctx.save(); ctx.font = `500 ${size}px "Inter", "Space Mono", sans-serif`; ctx.letterSpacing = `${size * spacing}px`;
        ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, z); ctx.restore();
      };
      // ── marca ──
      txt('FAÍSCA-01', -BOX.w / 2 + 8, -22, 11, { font: 'Doto', weight: 900, rot: -Math.PI / 2 });
      txt('atrito', BOX.w / 2 - 26, BOX.d / 2 - 10, 13, { font: 'Instrument Serif', weight: 400, italic: true });
      {  // mini logo: uma maçã de traço fino espetada de alfinetes
        const ax = BOX.w / 2 - 47, az = BOX.d / 2 - 10.5, r = 4.2;
        ctx.strokeStyle = INK; ctx.lineWidth = 0.32; ctx.beginPath();
        ctx.moveTo(ax, az - r * 0.62);
        ctx.bezierCurveTo(ax - r * 0.5, az - r * 1.05, ax - r * 1.25, az - r * 0.75, ax - r * 1.1, az + r * 0.1);
        ctx.bezierCurveTo(ax - r * 0.95, az + r * 0.9, ax - r * 0.35, az + r * 1.15, ax, az + r * 0.9);
        ctx.bezierCurveTo(ax + r * 0.35, az + r * 1.15, ax + r * 0.95, az + r * 0.9, ax + r * 1.1, az + r * 0.1);
        ctx.bezierCurveTo(ax + r * 1.25, az - r * 0.75, ax + r * 0.5, az - r * 1.05, ax, az - r * 0.62);
        ctx.stroke();
        line([[ax, az - r * 0.62], [ax + r * 0.15, az - r * 1.25]], 0.3);                       // cabinho
        ctx.beginPath(); ctx.ellipse(ax + r * 0.5, az - r * 1.15, r * 0.32, r * 0.14, -0.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();   // folha
        [[-0.6, -0.2, -2.3], [0.1, 0.3, -1.6], [0.6, -0.1, -0.9], [-0.2, 0.55, 2.6], [0.75, 0.45, 0.4]].forEach(([dx, dz, ang]) => {   // alfinetes
          const px = ax + dx * r, pz = az + dz * r, ex = px + Math.cos(ang) * r * 0.75, ez = pz + Math.sin(ang) * r * 0.75;
          line([[px, pz], [ex, ez]], 0.16); dot(ex, ez, 0.42);
        });
      }
      // ── pauta leve: linhas finíssimas, clave pequena e só as cabeças das notas de cada acorde ──
      const sp = 1.4, z0 = CAP_Z - 13.5, sx0 = CHORD_X[0] - 10, sx1 = CHORD_X[6] + 8;
      for (let i = 0; i < 5; i++) line([[sx0, z0 - i * sp], [sx1, z0 - i * sp]], 0.12, SOFT);
      {
        const cx = sx0 + 2.2, cz = z0 - sp, P = (x, y) => [cx + x * sp, cz - y * sp];
        const c = (a2, b2, d) => ctx.bezierCurveTo(...P(...a2), ...P(...b2), ...P(...d));
        ctx.strokeStyle = SOFT; ctx.lineWidth = 0.24; ctx.beginPath(); ctx.moveTo(...P(0.3, 0.1));
        c([-0.2, 0.5], [-0.7, -0.1], [-0.2, -0.6]); c([0.4, -1.1], [1.3, -0.5], [1.1, 0.4]); c([0.9, 1.3], [-0.3, 1.6], [-0.9, 0.9]);
        c([-1.6, 0.0], [-0.9, -1.5], [0.2, -1.5]); c([0.9, -1.5], [0.6, 2.2], [0.5, 3.0]); c([0.4, 3.8], [1.0, 4.6], [0.6, 4.9]);
        c([0.2, 5.2], [-0.4, 4.3], [-0.1, 3.3]); c([0.2, 1.8], [0.4, -0.4], [0.4, -1.9]);
        ctx.stroke();
      }
      CHORDS.forEach((_, k) => {
        const x = CHORD_X[k];
        [k - 2, k, k + 2].forEach((st) => { const z = z0 - st * sp / 2; if (st <= -2) line([[x - 1.4, z0 + sp], [x + 1.4, z0 + sp]], 0.14, SOFT); ctx.save(); ctx.translate(x, z); ctx.rotate(-0.35); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, 0.56 * sp, 0.38 * sp, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
        line([[x + 0.52 * sp, z0 - (k - 2) * sp / 2], [x + 0.52 * sp, z0 - (k + 2) * sp / 2 - 2.6 * sp]], 0.13);   // haste fina
      });
      // ── como tocar, discreto no canto ──
      label('COMO TOCAR', -BOX.w / 2 + 18, -2, { align: 'left', size: 2 });
      ['gire PISTA', 'REC e toque', 'ela repete', 'grave a próxima'].forEach((t, i) => txt(`${i + 1}  ${t}`, -BOX.w / 2 + 18, 2.4 + i * 3, 1.8, { align: 'left', font: 'Inter', weight: 400, color: i ? SOFT : INK }));
      {  // o desenho das 4 camadas: cada pista uma linha, os blocos gravados e a agulha passando
        const lx = -BOX.w / 2 + 50, lz = 0.4, L = 20, lanes = [[0, 1], [0.25, 0.75], [0, 0.5], [0.5, 1]];
        lanes.forEach(([a2, b2], i) => { const z = lz + i * 3; line([[lx, z], [lx + L, z]], 0.15, SOFT); ctx.fillStyle = INK; ctx.fillRect(lx + a2 * L, z - 0.75, (b2 - a2) * L - 0.4, 1.5); });
        line([[lx + L * 0.68, lz - 2], [lx + L * 0.68, lz + 3 * 3 + 2]], 0.22);
      }
      // ── REC e PLAY: só o símbolo e o nome ──
      for (const f of FN) label(f.label, FN_X[f.id], FN_CAP_Z + 9.4);
      dot(FN_X.rec, FN_CAP_Z - 9.6, 1.2);
      { const x = FN_X.play, z = FN_CAP_Z - 9.6; ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x - 1.1, z - 1.35); ctx.lineTo(x + 1.35, z); ctx.lineTo(x - 1.1, z + 1.35); ctx.closePath(); ctx.fill(); }
      // ── joystick: um anel e 8 tracinhos; o nome do humor aparece na tela quando você empurra ──
      const J = POS.joy;
      ring(J.x, J.z, 14.6, 0.2, SOFT);
      MOOD_DIRS.forEach((_, i) => { const a = (i / 8) * Math.PI * 2, sx = Math.sin(a), sz = -Math.cos(a); line([[J.x + sx * 14.6, J.z + sz * 14.6], [J.x + sx * 16.4, J.z + sz * 16.4]], i % 2 ? 0.2 : 0.3); });
      label('MOOD', J.x, J.z + 21);
      // ── knobs: 12 pontinhos em volta e o nome embaixo ──
      for (const k of KNOBS) {
        const R = (k.big ? DIM.knobBig.d : DIM.knob.d) / 2 + 2.6;
        if (k.id === 'pista') {
          [0, 1, 2, 3].forEach((i) => { const a = (225 + i * 30) * Math.PI / 180; txt(String(i + 1), k.x + Math.sin(a) * (R + 1.2), k.z - Math.cos(a) * (R + 1.2), 2.2, { font: 'Inter', weight: 500 }); });
        } else for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; dot(k.x + Math.sin(a) * R, k.z - Math.cos(a) * R, i % 3 ? 0.22 : 0.4); }
        label(k.id === 'tempo' ? 'TEMPO' : k.label, k.x, k.z + R + 4.2);
      }
      // ── alto-falante e cabos ──
      ring(POS.speaker.x, POS.speaker.z, 18.6, 0.2, SOFT);
      const seen = new Set();
      for (const c of CABLES) for (const wi of c.wires) {
        const e = wi.b; if (e.t !== 'board') continue;
        const key = `${Math.sign(e.x)}:${e.z.toFixed(2)}`; if (seen.has(key)) continue; seen.add(key);
        const sx = Math.sign(e.x - BOARD.x);
        txt(String(c.n), BOARD.x + sx * (NOTCH.w / 2 + 3.4), e.z, 1.9, { font: 'Inter', weight: 500, color: SOFT });
      }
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
      const mats = {}; for (const k of ['black', 'red', 'white']) mats[k] = new THREE.MeshPhysicalMaterial({ color: WIRE_HEX[k], roughness: k === 'white' ? 0.5 : 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.3, sheenRoughness: 0.6 });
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
      const tube = mesh(new THREE.TubeGeometry(curve, Math.min(140, Math.max(24, Math.round(pts.length / 2.5))), DIM.wire / 2, 7), entry.mats[w.color], true);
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
    this.knobs.pista.rotation.y = -((225 + engine.sel * 30) * Math.PI) / 180;   // o risco aponta pro número impresso
    this.knobs.fx.rotation.y = turn(engine.knobValue('fx'));
  }
}
