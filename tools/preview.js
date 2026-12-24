// A development page: builds a venue and some figures and lets a script move the camera and pose them (used for the headless screenshots).
import * as THREE from 'three';
import { buildArena } from '../src/view.js';
import { buildFigure, dress, pose, uniform } from '../src/rigfigures.js';
import { buildBall } from '../src/ball.js';
import { venueById, COURT } from '../src/courts.js';
import { PLAYERS } from '../src/roster.js';
import { lookFor } from '../src/look.js';
import { CHAIR, BENCH } from '../src/view.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1280, 720, false); renderer.setPixelRatio(1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.3, 2400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1), sun = new THREE.DirectionalLight(0xffffff, 1.4); scene.add(hemi, sun, sun.target);
let arena = null, look = null; const figs = [];
function setLook() { scene.background = new THREE.Color(look.horizon); scene.fog = new THREE.Fog(look.fog, look.fogNear, look.fogFar); hemi.color.set(look.hemiSky); hemi.groundColor.set(look.hemiGround); hemi.intensity = look.hemi; sun.color.set(look.sunColor); sun.intensity = look.sun; sun.position.set(...look.sunDir); sun.target.position.set(0, 0, 0); }
window.__venue = (id, { time, weather = 'clear', shut } = {}) => {
  if (arena) { scene.remove(arena.group); arena.dispose(); }
  const v = venueById(id); arena = buildArena(v, { tier: 'standard', time: time || v.time, weather, aId: 'moretti', bId: 'ferrer', homeId: null, seed: 5, roofShut: shut });
  look = arena.look; scene.add(arena.group); setLook();
  for (const f of figs) f.rig.dispose(); figs.length = 0;
  const a = PLAYERS.find((p) => p.id === (q.get('a') || 'moretti')), b = PLAYERS.find((p) => p.id === (q.get('b') || 'vasquez'));
  for (const [p, z, rot] of [[a, 12, Math.PI], [b, -12, 0]]) { const f = buildFigure({ skin: p.look.skin, scale: p.look.scale, woman: p.draw === 'women' }, scene); dress(f, p.look, { whites: v.whites, woman: p.draw === 'women' }); f.root.position.set(0, 0, z); f.root.rotation.y = rot; figs.push(f); pose(f, 'ready', {}); }
  const ump = buildFigure({ skin: 1 }, scene); uniform(ump, { top: 0xffffff, bottom: 0x203040, cap: null }); ump.root.position.set(CHAIR.x, CHAIR.seatY + 0.1, CHAIR.z); ump.root.rotation.y = -Math.PI / 2; pose(ump, 'sit', {}); figs.push(ump);
  return true;
};
window.__pose = (i, mode, opts = {}) => { pose(figs[i], mode, opts); };
window.__at = (i, x, z, rotY) => { figs[i].root.position.set(x, 0, z); figs[i].root.rotation.y = rotY; };
window.__cam = (pos, lookAt, hfov = 40) => { camera.position.set(...pos); camera.lookAt(...lookAt); camera.fov = 2 * Math.atan(Math.tan(hfov * Math.PI / 360) / (16 / 9)) * 180 / Math.PI; camera.updateProjectionMatrix(); };
window.__render = (now = 1000) => { arena.step(now, { a: 0.1, b: 0, neutral: 0 }, -9, 0.016, camera); renderer.render(scene, camera); return true; };
window.__ready = true;
