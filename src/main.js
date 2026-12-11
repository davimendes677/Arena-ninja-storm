import * as THREE from 'three';
import { CharacterController } from './game/CharacterController.js';
import { CombatSystem } from './game/CombatSystem.js';

const canvas = document.querySelector('#game-canvas');
const toast = document.querySelector('#toast');
const screens = [...document.querySelectorAll('.screen')];
let scene, camera, renderer, clock, player, enemy, combat, arenaGroup;
let gameStarted = false, selectedFighter = 'naruto', selectedMode = 'free';
const keys = new Set();
const joystick = { x: 0, z: 0 };
const actions = { attack: false, jump: false, guard: false, chakra: false, jutsu: false, ultimate: false };

function notify(message) {
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(notify.timer); notify.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function showScreen(id) {
  screens.forEach(s => s.classList.toggle('active', s.id === id));
}
function makeArena() {
  arenaGroup = new THREE.Group(); scene.add(arenaGroup);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x777d7e, roughness: .92 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10.2, .55, 96), floorMat);
  floor.position.y = -.28; floor.receiveShadow = true; arenaGroup.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(8.8, .055, 8, 120), new THREE.MeshStandardMaterial({ color: 0xd5a34d, metalness: .45, roughness: .45 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = .015; arenaGroup.add(ring);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(8.8, 96), new THREE.MeshStandardMaterial({ color: 0x777b77, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = .005; ground.receiveShadow = true; arenaGroup.add(ground);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x626b70, roughness: .94 });
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    const h = 1.2 + (i % 4) * .48;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.65 + (i % 3) * .25, 1), stoneMat);
    rock.position.set(Math.cos(a) * (10.1 + (i % 2) * .7), h * .32, Math.sin(a) * (10.1 + (i % 2) * .7));
    rock.scale.set(1.2, h, .9); rock.rotation.set(i * .4, i * .8, i * .2); rock.castShadow = true; arenaGroup.add(rock);
  }
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x777b7b, roughness: .82 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.32, .5, 3.8, 8), pillarMat);
    pillar.position.set(Math.cos(a) * 12.4, 1.8, Math.sin(a) * 12.4); pillar.castShadow = true; arenaGroup.add(pillar);
  }
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x303d4a, roughness: 1 });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(2.3 + (i % 3), 5 + (i % 4), 7), mountainMat);
    mountain.position.set(Math.cos(a) * 19, 1.1, Math.sin(a) * 19); mountain.rotation.z = (i % 2 ? .12 : -.12); arenaGroup.add(mountain);
  }
  const dustGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) { positions[i*3] = (Math.random()-.5)*42; positions[i*3+1] = Math.random()*7; positions[i*3+2] = (Math.random()-.5)*42; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xe3c99a, size: .035, transparent: true, opacity: .38 }));
  arenaGroup.add(dust);
}
function init3D() {
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ba9b2); scene.fog = new THREE.FogExp2(0x9ba9b2, .019);
  camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 120);
  camera.position.set(0, 7.2, 15.5); camera.lookAt(0, 1, 0);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  scene.add(new THREE.HemisphereLight(0xdceaff, 0x34302a, 2.0));
  const sun = new THREE.DirectionalLight(0xffe2bd, 3.1); sun.position.set(-8, 15, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-22; sun.shadow.camera.right=22; sun.shadow.camera.top=22; sun.shadow.camera.bottom=-22; scene.add(sun);
  const fill = new THREE.DirectionalLight(0x7aa8e8, 1.25); fill.position.set(8, 7, -9); scene.add(fill);
  makeArena(); clock = new THREE.Clock();
  addEventListener('resize', onResize); animate();
}
function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight);
}
async function startBattle() {
  if (!scene) init3D();
  showScreen('main-menu'); document.querySelector('#battle-hud').classList.remove('hidden');
  document.querySelector('#asset-warning').classList.add('hidden');
  if (player) { player.dispose(); enemy.dispose(); }
  const playerFile = selectedFighter === 'naruto' ? 'naruto' : 'sasuke';
  const enemyFile = playerFile === 'naruto' ? 'sasuke' : 'naruto';
  const missing = new Set();
  player = new CharacterController({ scene, url: `./assets/models/characters/${playerFile}.glb`, side: 'player', onMissing: url => missing.add(url) });
  enemy = new CharacterController({ scene, url: `./assets/models/characters/${enemyFile}.glb`, side: 'enemy', onMissing: url => missing.add(url) });
  const results = await Promise.all([player.load(), enemy.load()]);
  combat = new CombatSystem(player, enemy, updateHud);
  gameStarted = true;
  if (!results.every(Boolean)) {
    document.querySelector('#asset-warning').classList.remove('hidden');
    notify('A arena carregou. Os arquivos GLB dos lutadores ainda não estão no projeto.');
  } else notify('Batalha carregada. Use os controles para lutar.');
}
function updateHud(p, e) {
  document.querySelector('#player-health').style.width = p.health + '%';
  document.querySelector('#enemy-health').style.width = e.health + '%';
  document.querySelector('#player-chakra').style.width = p.chakra + '%';
  document.querySelector('#enemy-chakra').style.width = e.chakra + '%';
  if (e.health <= 0) notify('Vitória! O adversário foi derrotado.');
}
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock?.getDelta() || 0, .04);
  if (gameStarted && player && enemy) {
    const x = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + joystick.x;
    const z = (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0) + joystick.z;
    const direction = new THREE.Vector3(x, 0, z);
    if (direction.lengthSq() > 1) direction.normalize();
    player.move(direction, dt);
    player.update(dt); enemy.update(dt); combat?.update(dt);
    if (actions.chakra) combat?.charge(dt);
    if (enemy.loaded && player.loaded) {
      const toPlayer = new THREE.Vector3().subVectors(player.root.position, enemy.root.position); toPlayer.y = 0;
      if (toPlayer.length() > 2.4) enemy.move(toPlayer.normalize(), dt);
      else { enemy.play('idle'); if (Math.random() < .006) enemy.damage(0); }
    }
    const mid = new THREE.Vector3().addVectors(player.root.position, enemy.root.position).multiplyScalar(.5);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, mid.x * .18, 2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 15 + Math.abs(player.root.position.x-enemy.root.position.x)*.24, 2, dt);
    camera.lookAt(mid.x, 1.15, mid.z);
  }
  renderer?.render(scene, camera);
}
function performAction(action) {
  if (!combat) return;
  if (action === 'attack') combat.attack();
  if (action === 'jutsu') combat.jutsu();
  if (action === 'ultimate') combat.ultimate();
  if (action === 'chakra') actions.chakra = true;
  if (action === 'guard') combat.defend(true);
}
document.querySelector('#start-battle').addEventListener('click', startBattle);
document.querySelectorAll('[data-screen]').forEach(b => b.addEventListener('click', () => showScreen(b.dataset.screen)));
document.querySelectorAll('[data-fighter]').forEach(b => b.addEventListener('click', () => {
  if (b.classList.contains('locked')) return;
  document.querySelectorAll('[data-fighter]').forEach(x => x.classList.remove('selected'));
  b.classList.add('selected'); selectedFighter = b.dataset.fighter;
}));
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
  if (b.classList.contains('disabled')) return;
  document.querySelectorAll('[data-mode]').forEach(x => x.classList.remove('selected')); b.classList.add('selected'); selectedMode = b.dataset.mode;
}));
document.querySelector('#exit-battle').addEventListener('click', () => { gameStarted = false; document.querySelector('#battle-hud').classList.add('hidden'); showScreen('main-menu'); });
document.querySelector('#quality').addEventListener('change', e => {
  if (!renderer) return;
  const q = e.target.value; renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'high' ? 1.7 : q === 'medium' ? 1.25 : .85));
  renderer.shadowMap.enabled = q !== 'low'; notify('Qualidade gráfica atualizada.');
});
addEventListener('keydown', e => {
  const key = e.key.toLowerCase(); keys.add(key);
  if (key === 'j') performAction('attack'); if (key === 'k') performAction('jutsu'); if (key === 'l') performAction('ultimate');
  if (key === 'shift') actions.chakra = true;
});
addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); if (e.key === 'Shift') actions.chakra = false; });
document.querySelectorAll('[data-action]').forEach(b => {
  const a = b.dataset.action;
  b.addEventListener('pointerdown', e => { e.preventDefault(); performAction(a); });
  b.addEventListener('pointerup', () => { if (a === 'chakra') actions.chakra = false; if (a === 'guard') combat?.defend(false); });
  b.addEventListener('pointercancel', () => { if (a === 'chakra') actions.chakra = false; if (a === 'guard') combat?.defend(false); });
});
const stick = document.querySelector('#virtual-stick'); let stickPointer = null;
stick.addEventListener('pointerdown', e => { stickPointer = e.pointerId; stick.setPointerCapture(stickPointer); updateStick(e); });
stick.addEventListener('pointermove', e => { if (e.pointerId === stickPointer) updateStick(e); });
function updateStick(e) {
  const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left+r.width/2), dy = e.clientY - (r.top+r.height/2);
  const len = Math.max(1, Math.hypot(dx,dy)), scale = Math.min(1, len/(r.width*.35));
  joystick.x = dx/len*scale; joystick.z = dy/len*scale;
  stick.querySelector('span').style.transform = `translate(${joystick.x*24}px,${joystick.z*24}px)`;
}
function resetStick() { stickPointer = null; joystick.x=0; joystick.z=0; stick.querySelector('span').style.transform=''; }
stick.addEventListener('pointerup', resetStick); stick.addEventListener('pointercancel', resetStick);
init3D();
