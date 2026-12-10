// Miniaturas das peças pros quadros "o que você precisa" do manual (estilo LEGO).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as P from './parts.js';
import { WIRE_COLORS, BB_PARTS } from '../data/layout.js';

let R = null, scene, cam;
const cache = new Map();

function setup() {
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.setSize(220, 220, false);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.85;
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(-1, 2, 1.5); scene.add(d);
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 5000);
}

function wireThumb(color, kind) {
  const g = new THREE.Group();
  const a = new THREE.Vector3(-14, 0, 0), b = new THREE.Vector3(14, 0, 0);
  const curve = new THREE.CubicBezierCurve3(a, new THREE.Vector3(-14, 18, 6), new THREE.Vector3(14, 18, -6), b);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.8, 8), new THREE.MeshStandardMaterial({ color: WIRE_COLORS[color], roughness: 0.55 })));
  [[a, kind[0] === 'M'], [b, kind[1] === 'M']].forEach(([p, male]) => {
    const h = P.dupontEnd(male);
    h.rotation.x = Math.PI; h.position.copy(p);
    g.add(h);
  });
  return g;
}

function build(ref) {
  if (ref.startsWith('wire:')) { const [, color, kind] = ref.split(':'); return wireThumb(color, kind); }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  switch (ref) {
    case 'feet': return P.foot();
    case 'standoff': return P.standoff();
    case 'standoffscrew': return P.capScrew();
    case 'base': case 'top': { const m = P.plate([]); m.material = m.material.clone(); m.material.opacity = 0.55; m.material.color.set(0xa9d8f5); return m; }
    case 'cradle': return P.cradle();
    case 'esp32': return P.esp32();
    case 'bb': return P.breadboard170();
    case 'lm386': return P.lm386();
    case 'spkcradle': return P.speakerCradle();
    case 'speaker': return P.speaker();
    case 'pot': return P.potModule();
    case 'knob': return P.knob();
    case 'matrix': return P.matrixModule();
    case 'screw': return P.touchScrew();
    case 'cap': return P.capacitor(V(-2.54, 0, 0), V(2.54, 0, 0));
    case 'r10k': case 'r2k2': return P.resistor(V(-5.08, 0, 0), V(5.08, 0, 0), BB_PARTS.find((p) => p.id === ref).bands);
    case 'spkwire': return wireThumb('red', 'FF');
    default: return new THREE.Group();
  }
}

export function thumb(ref) {
  if (cache.has(ref)) return cache.get(ref);
  if (!R) setup();
  const obj = build(ref);
  obj.position.set(0, 0, 0);
  scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());
  cam.position.copy(center).add(new THREE.Vector3(0.75, 0.85, 1).normalize().multiplyScalar(size * 1.55));
  cam.lookAt(center);
  R.render(scene, cam);
  const url = R.domElement.toDataURL('image/png');
  scene.remove(obj);
  cache.set(ref, url);
  return url;
}

export const PART_NAMES = {
  feet: 'pé', standoff: 'espaçador M3×32', standoffscrew: 'parafuso M3', base: 'base', top: 'tampa impressa',
  cradle: 'berço', esp32: 'ESP32', bb: 'mini protoboard', lm386: 'amplificador', spkcradle: 'berço do falante', speaker: 'alto-falante 40 mm',
  pot: 'potenciômetro', knob: 'knob', matrix: 'matriz 32×8', screw: 'parafuso de toque',
  cap: 'capacitor 10 µF', r10k: 'resistor 10 kΩ', r2k2: 'resistor 2,2 kΩ', spkwire: 'fio do falante',
};
export function partName(ref) {
  if (ref.startsWith('wire:')) {
    const [, color, kind] = ref.split(':');
    const c = { red: 'vermelho', black: 'preto', orange: 'laranja', yellow: 'amarelo', green: 'verde', blue: 'azul', purple: 'roxo', gray: 'cinza', white: 'branco', brown: 'marrom', pink: 'rosa' }[color];
    const k = { MM: 'macho-macho', MF: 'macho-fêmea', FF: 'fêmea-fêmea' }[kind];
    return `jumper ${c} · ${k}`;
  }
  return PART_NAMES[ref] || ref;
}
