import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
const $=s=>document.querySelector(s),ui={menu:$('#menu'),setup:$('#setup'),hud:$('#hud'),touch:$('#touch'),result:$('#result'),loading:$('#loading')};
const roster=[
{name:'Naruto Uzumaki',short:'NARUTO',coat:0xe66b24,hair:0xf0b52d},{name:'Sasuke Uchiha',short:'SASUKE',coat:0x343d50,hair:0x171b25},{name:'Sakura Haruno',short:'SAKURA',coat:0xb83e58,hair:0xd98b9a},{name:'Kakashi Hatake',short:'KAKASHI',coat:0x526a70,hair:0xbfc4c9},{name:'Itachi Uchiha',short:'ITACHI',coat:0x24232b,hair:0x171820},{name:'Madara Uchiha',short:'MADARA',coat:0x873e35,hair:0x211b27},{name:'Gaara',short:'GAARA',coat:0x8e4938,hair:0x8b3834},{name:'Rock Lee',short:'ROCK LEE',coat:0x287b4e,hair:0x151a1c},{name:'Minato Namikaze',short:'MINATO',coat:0xd7d2c4,hair:0xe4bd42},{name:'Pain',short:'PAIN',coat:0x25202b,hair:0xb34c3e},{name:'Boruto Uzumaki',short:'BORUTO',coat:0x347ca0,hair:0xe6c34d},{name:'Sarada Uchiha',short:'SARADA',coat:0x9d354c,hair:0x1d1720},{name:'Mitsuki',short:'MITSUKI',coat:0x8b9a9c,hair:0xd8d9d3},{name:'Kawaki',short:'KAWAKI',coat:0x6c3f38,hair:0xb78b4b},{name:'Hinata Hyuga',short:'HINATA',coat:0x4d526f,hair:0x242b3b},{name:'Hashirama Senju',short:'HASHIRAMA',coat:0x426d57,hair:0x252a31},{name:'Naruto Modo Bárion',short:'BÁRION',coat:0xb83b27,hair:0xf2c66a},{name:'Naruto Hokage',short:'HOKAGE',coat:0xe2d7c5,hair:0xe9b94a},{name:'Naruto Clássico',short:'NARUTO CLÁSSICO',coat:0xe56d27,hair:0xe7b94a},{name:'Sasuke Hebi',short:'SASUKE HEBI',coat:0x5c6274,hair:0x1a1b26}];
const arenas=['Vila Oculta da Folha','Vale do Fim','Floresta da Morte','Campo da Grande Guerra','Vila da Areia','Vila da Chuva','Konoha Destruída','Esconderijo da Akatsuki'];const keys={};const stick={x:0,y:0,pointer:null};let scene,camera,renderer,clock,hero,rival,active=false,effects=[],arenaGroup,ambientPoints,shake=0,gameMode='battle',comboCount=0,comboTimer=0,aiDifficulty='normal',graphicsQuality='high',supportGauge=100,supportCooldown=0,substitutionGauge=100;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.82});
const gltfLoader=new GLTFLoader();
const modelCache=new Map(),arenaCache=new Map();
const arenaFiles=['vila-da-folha','vale-do-fim','floresta-da-morte','campo-da-grande-guerra','vila-da-areia','vila-da-chuva','konoha-destruida','esconderijo-akatsuki'];
function assetSlug(name){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function cachedGLTF(url,cache){if(!cache.has(url))cache.set(url,gltfLoader.loadAsync(url).catch(err=>{cache.delete(url);throw err}));return cache.get(url);}
function normalizeImportedModel(model,targetHeight=2.85){
 model.updateMatrixWorld(true);let box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 model.scale.setScalar(targetHeight/Math.max(size.y,.001));model.updateMatrixWorld(true);
 box=new THREE.Box3().setFromObject(model);center=box.getCenter(new THREE.Vector3());
 model.position.x-=center.x;model.position.z-=center.z;model.position.y-=box.min.y;
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
}
function loadExternalFighter(fighter){
 const url='./assets/models/'+assetSlug(fighter.data.name)+'.glb';
 cachedGLTF(url,modelCache).then(gltf=>{
  if(!fighter.root||!fighter.root.parent)return;
  const model=cloneSkinned(gltf.scene);
  let hasSkinnedMesh=false;model.traverse(o=>{if(o.isSkinnedMesh)hasSkinnedMesh=true;});
  if(!hasSkinnedMesh||!gltf.animations?.length){
   console.warn('[Arena Ninja Storm] GLB ignorado: o lutador precisa de malha skinned e animações:',url);
   return;
  }
  normalizeImportedModel(model,2.85);
  fighter.root.add(model);fighter.body.visible=false;fighter.externalModel=model;
  {
   fighter.mixer=new THREE.AnimationMixer(model);fighter.modelActions={};
   for(const clip of gltf.animations){
    const action=fighter.mixer.clipAction(clip),name=clip.name.toLowerCase();
    if(/idle|stand|wait/.test(name))fighter.modelActions.idle=action;
    else if(/run|sprint/.test(name))fighter.modelActions.run=action;
    else if(/walk|move/.test(name))fighter.modelActions.move=action;
    else if(/kick/.test(name))fighter.modelActions.kick=action;
    else if(/punch|combo|attack/.test(name))fighter.modelActions.attack=action;
    else if(/guard|block|defend/.test(name))fighter.modelActions.guard=action;
    else if(/dodge|evade|substitute/.test(name))fighter.modelActions.dodge=action;
    else if(/jutsu|skill|special/.test(name))fighter.modelActions.jutsu=action;
    else if(/ultimate|super/.test(name))fighter.modelActions.ultimate=action;
    else if(/hit|damage|hurt/.test(name))fighter.modelActions.hit=action;
    else if(/land/.test(name))fighter.modelActions.land=action;
    else if(/jump|air|fall/.test(name))fighter.modelActions.jump=action;
   }
   fighter.modelActions.fallback=fighter.mixer.clipAction(gltf.animations[0]);
   (fighter.modelActions.idle||fighter.modelActions.fallback).play();
  }
 }).catch(error=>{fighter.externalModel=null;console.warn('[Arena Ninja Storm] Modelo GLB indisponível:',url,error);});
}
function loadExternalArena(index,targetGroup){
 const url='./assets/arenas/'+arenaFiles[index]+'.glb';
 cachedGLTF(url,arenaCache).then(gltf=>{
  if(arenaGroup!==targetGroup)return;
  const model=cloneSkinned(gltf.scene);model.updateMatrixWorld(true);
  let box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  model.scale.setScalar(66/Math.max(size.x,size.z,.001));model.updateMatrixWorld(true);
  box=new THREE.Box3().setFromObject(model);center=box.getCenter(new THREE.Vector3());
  model.position.set(-center.x,-box.min.y,-center.z);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  targetGroup.clear();targetGroup.add(model);
  targetGroup.add(new THREE.HemisphereLight(0xdceaff,0x51483d,1.8));
  const sun=new THREE.DirectionalLight(0xffe4bd,2.1);sun.position.set(-12,28,16);sun.castShadow=true;const shadowSize={low:512,medium:768,high:1536,ultra:2048}[graphicsQuality]||1536;sun.shadow.mapSize.set(shadowSize,shadowSize);targetGroup.add(sun);
 }).catch(error=>{console.warn('[Arena Ninja Storm] Arena GLB indisponível; mantendo cenário procedural:',url,error);});
}

function mesh(p,g,m,pos,scale){const o=new THREE.Mesh(g,m);o.position.set(...pos);if(scale)o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function createArenaAtmosphere(index){
 if(ambientPoints){scene.remove(ambientPoints);ambientPoints.geometry.dispose();ambientPoints.material.dispose();ambientPoints=null;}
 const count=index===2?190:index===5?150:index===4?110:90,positions=new Float32Array(count*3);
 for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*62;positions[i*3+1]=Math.random()*15+.5;positions[i*3+2]=(Math.random()-.5)*62;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const color=index===4?0xe8c58a:index===5?0x9fc9e8:index===7?0x9b8ac9:0xd8d7c8;
 const material=new THREE.PointsMaterial({color,size:index===4?.09:.055,transparent:true,opacity:index===5?.58:.34,depthWrite:false});
 ambientPoints=new THREE.Points(geo,material);scene.add(ambientPoints);
}
function buildArena(n){
 if(arenaGroup)scene.remove(arenaGroup);
 arenaGroup=new THREE.Group();scene.add(arenaGroup);createArenaAtmosphere(n);
 const groundColors=[0x71815d,0x77756d,0x425d3f,0x656b70,0xb79a70,0x596d78,0x625e59,0x353743];
 const ground=mesh(arenaGroup,new THREE.PlaneGeometry(76,76,1,1),mat(groundColors[n]||0x68745a),[0,-.08,0]);ground.rotation.x=-Math.PI/2;
 const edgeMat=mat(0x343a3c),stone=mat(n===4?0xb69a72:0x777b78),darkStone=mat(0x454d50),wood=mat(0x70503a),leaf=mat(n===4?0x68734b:0x315b3d),leaf2=mat(0x52784a),roof=mat(n===0?0x9c5541:0x56504b),wall=mat(n===7?0x3d3546:0xc0aa88),water= new THREE.MeshStandardMaterial({color:0x397f9a,roughness:.24,metalness:.15});
 const addBox=(x,y,z,w,h,d,m,rot=0)=>{const o=mesh(arenaGroup,new THREE.BoxGeometry(w,h,d),m,[x,y,z]);o.rotation.y=rot;return o};
 const addTree=(x,z,s=1)=>{const trunk=mesh(arenaGroup,new THREE.CylinderGeometry(.22*s,.38*s,2.5*s,9),wood,[x,1.25*s,z]);trunk.rotation.z=Math.sin(x+z)*.06;for(let j=0;j<3;j++)mesh(arenaGroup,new THREE.IcosahedronGeometry((1.15-j*.12)*s,1),j%2?leaf:leaf2,[x+(j-1)*.18*s,2.6*s+j*.62*s,z],[1.05,.9,1.0]);};
 const addHouse=(x,z,s=1,color=wall)=>{addBox(x,1.35*s,z,3.8*s,2.7*s,3*s,color);const r=mesh(arenaGroup,new THREE.ConeGeometry(2.9*s,1.55*s,4),roof,[x,3.45*s,z]);r.rotation.y=Math.PI/4;addBox(x,1.05*s,z+1.53*s,.8*s,1.8*s,.08*s,wood);for(const dx of [-1.1,1.1])addBox(x+dx*s,1.8*s,z+1.56*s,.42*s,.62*s,.1*s,wood);};
 // Arena central fighting ground, engraved rings and boundary stones.
 const ring=mesh(arenaGroup,new THREE.RingGeometry(7.8,8.05,72),new THREE.MeshStandardMaterial({color:0xd5c6a0,roughness:.8}),[0,.012,0]);ring.rotation.x=-Math.PI/2;
 const inner=mesh(arenaGroup,new THREE.RingGeometry(13.8,14.02,72),new THREE.MeshStandardMaterial({color:0x41484a,roughness:.9}),[0,.01,0]);inner.rotation.x=-Math.PI/2;
 for(let i=0;i<32;i++){const a=i/32*Math.PI*2,x=Math.cos(a)*29,z=Math.sin(a)*29;const b=mesh(arenaGroup,new THREE.BoxGeometry(1.05,1.1,1.05),edgeMat,[x,.52,z]);b.rotation.y=a;}
 // Arena-specific landmarks and environmental silhouettes.
 if(n===0||n===6){
  for(let i=0;i<9;i++){const x=-24+i*6;addHouse(x,-22-(i%2)*3,.8+(i%3)*.08);if(i%2===0)addTree(x+3,-14,.8);}
  for(let i=0;i<5;i++){const x=-17+i*8;addBox(x,2.4,20,5,4.8,4,stone);addBox(x,5.1,20,5.5,.45,4.5,roof);}
  // Monument ridge and carved cliff silhouettes behind the village.
  for(let i=0;i<7;i++){const x=-24+i*8;const cliff=mesh(arenaGroup,new THREE.ConeGeometry(5.5,13,5),stone,[x,6,-34]);cliff.rotation.z=(i-3)*-.045;mesh(arenaGroup,new THREE.SphereGeometry(1.7,12,8),darkStone,[x,11,-30],[1.5,.8,.5]);}
  if(n===6){for(let i=0;i<12;i++){const x=-18+i*3.3,z=-8+(i%4)*5;const rubble=mesh(arenaGroup,new THREE.DodecahedronGeometry(1.2+(i%3)*.5,1),darkStone,[x,.65,z]);rubble.rotation.set(i*.4,i*.7,i*.2);}for(let i=0;i<5;i++)addBox(-18+i*9,.55,4+(i%2)*3,1.2,1.1,1.1,wood,i*.3);}
 }else if(n===1){
  for(const s of [-1,1]){const cliff=mesh(arenaGroup,new THREE.ConeGeometry(11,26,7),stone,[s*19,12,-15]);cliff.rotation.z=s*.12;const statue=mesh(arenaGroup,new THREE.CylinderGeometry(2.3,3.1,9,8),darkStone,[s*14,4,-9]);statue.rotation.z=s*.15;mesh(arenaGroup,new THREE.SphereGeometry(2.8,12,10),stone,[s*14,9,-9],[1,.85,.7]);}
  const river=mesh(arenaGroup,new THREE.PlaneGeometry(12,54),water,[0,.015,-3]);river.rotation.x=-Math.PI/2;for(let i=0;i<6;i++)mesh(arenaGroup,new THREE.ConeGeometry(2.4,6,5),leaf,[Math.cos(i)*25,3,10-i*7]);
 }else if(n===2){
  for(let i=0;i<54;i++){const a=i*2.399,r=12+(i%7)*2.2;addTree(Math.cos(a)*r,Math.sin(a)*r,.75+(i%4)*.14);}
  for(let i=0;i<12;i++){const x=-20+i*3.7,z=-24+(i%4)*12;const rock=mesh(arenaGroup,new THREE.DodecahedronGeometry(2+(i%3),1),stone,[x,1.1,z]);rock.rotation.set(i*.2,i*.4,0);}
 }else if(n===3){
  for(let i=0;i<14;i++){const x=-25+i*3.8,z=-22+(i%3)*5;addBox(x,1.2,z,2.8,2.4,2.4,i%2?stone:darkStone);const spear=mesh(arenaGroup,new THREE.ConeGeometry(.35,4,6),wood,[x,4,z]);spear.rotation.z=.15;}
  for(let i=0;i<8;i++){const flag=addBox(-20+i*5,4,16,.12,7,.12,wood);mesh(arenaGroup,new THREE.PlaneGeometry(2.3,1.5),mat(i%2?0x8b3434:0x454d6b),[-19+i*5,6.1,16.1]);}
 }else if(n===4){
  for(let i=0;i<22;i++){const x=-24+(i%8)*6,z=-25+Math.floor(i/8)*12;const dune=mesh(arenaGroup,new THREE.SphereGeometry(5,16,10),mat(0xc4a477),[x,-1.1,z],[1.7,.28,1]);}
  for(let i=0;i<10;i++)addHouse(-18+(i%5)*9,-19+Math.floor(i/5)*9,.72,mat(0xc6aa82));
  for(let i=0;i<12;i++)mesh(arenaGroup,new THREE.ConeGeometry(1.1,5+i%3,5),mat(0x927d5c),[-23+i*4,2.5,23-(i%3)*5]);
 }else if(n===5){
  for(let i=0;i<12;i++){const x=-22+i*4,z=-22+(i%4)*11;addBox(x,3,z,2.8,6,2.8,stone);addBox(x,6.2,z,3.5,.5,3.5,roof);for(let k=0;k<2;k++)addBox(x+(k?1:-1),1.5,z+1.45,.55,2.8,.12,wood);}
  for(let i=0;i<6;i++){const pole=mesh(arenaGroup,new THREE.CylinderGeometry(.12,.18,10,7),wood,[-20+i*8,5,17]);mesh(arenaGroup,new THREE.BoxGeometry(3.5,1.8,.08),mat(0x465a69),[-18+i*8,7,17]);}
  const canal=mesh(arenaGroup,new THREE.PlaneGeometry(7,45),water,[0,.02,0]);canal.rotation.x=-Math.PI/2;
 }else{
  for(let i=0;i<9;i++){const x=-20+i*5,z=-19-(i%2)*5;addBox(x,2.5,z,4,5,4,darkStone);addBox(x,5.2,z,4.6,.55,4.6,roof);mesh(arenaGroup,new THREE.ConeGeometry(1.8,2.6,5),mat(0x4d2631),[x,7,z]);}
  for(let i=0;i<8;i++){const pillar=mesh(arenaGroup,new THREE.CylinderGeometry(.55,.75,7,8),stone,[-22+i*6,3.5,17]);mesh(arenaGroup,new THREE.CylinderGeometry(.9,.9,.5,8),roof,[-22+i*6,7.1,17]);}
 }
 // Acabamento de cenário: placas de pedra, marcas de combate, lanternas e portais.
 const tileMat=mat(n===4?0x9d8058:n===7?0x373342:0x626568);
 for(let i=-3;i<=3;i++){
  const line=mesh(arenaGroup,new THREE.BoxGeometry(.045,.018,42),tileMat,[i*3,.012,0]);
  const cross=mesh(arenaGroup,new THREE.BoxGeometry(42,.018,.045),tileMat,[0,.013,i*3]);
 }
 for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2,x=Math.cos(a)*19,z=Math.sin(a)*19;
  const plinth=mesh(arenaGroup,new THREE.CylinderGeometry(.48,.62,.7,8),darkStone,[x,.35,z]);
  mesh(arenaGroup,new THREE.CylinderGeometry(.28,.35,.8,8),wood,[x,.95,z]);
  mesh(arenaGroup,new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:n===7?0x82baff:0xffb85a}),[x,1.42,z]);
 }
 // Portão monumental muda de linguagem visual conforme a arena.
 if(n===0||n===4||n===5){
  const gateColor=n===4?mat(0x9d4937):n===5?mat(0x485d70):mat(0x8e3029);
  for(const side of [-1,1]){
   mesh(arenaGroup,new THREE.CylinderGeometry(.28,.38,7,10),gateColor,[side*5,3.5,-27]);
   mesh(arenaGroup,new THREE.BoxGeometry(13,.65,1.1),gateColor,[0,7.1,-27]);
   mesh(arenaGroup,new THREE.BoxGeometry(10,.28,1.35),mat(0x302d2b),[0,6.55,-27]);
  }
 }
 // Pedras rachadas e placas de borda dão escala ao piso de batalha.
 for(let i=0;i<24;i++){
  const a=i/24*Math.PI*2,r=16+(i%3)*.65,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const shard=mesh(arenaGroup,new THREE.BoxGeometry(.75,.09,1.2),i%2?stone:darkStone,[x,.045,z]);
  shard.rotation.y=-a;
 }
 // Distant skyline gives the arena a horizon instead of an empty void.
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=43,x=Math.cos(a)*r,z=Math.sin(a)*r;const hill=mesh(arenaGroup,new THREE.ConeGeometry(7,11+(i%4)*2,6),n===4?mat(0x9c855f):mat(0x52645d),[x,4,z]);hill.rotation.z=Math.cos(a)*.18;}
 const hemi=new THREE.HemisphereLight(n===7?0xb4b4d8:0xd8e8ff,0x494039,n===7?1.55:1.9);arenaGroup.add(hemi);
 const sun=new THREE.DirectionalLight(n===7?0xb7c7ff:0xffe4bd,2.35);sun.position.set(-12,24,14);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-34;sun.shadow.camera.right=34;sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;arenaGroup.add(sun);
 loadExternalArena(n,arenaGroup);applyGraphicsQuality(graphicsQuality);
}
function makeFighter(data,player){
 const root=new THREE.Group();scene.add(root);const body=new THREE.Group();root.add(body);
 const skin=mat(0xd9a77f),cloth=mat(data.coat),dark=mat(0x20242d),hair=mat(data.hair),metal=mat(0x9aa7ad),eye=mat(0x17191e),seam=mat(0x252a31),accent=mat(data.name.includes('Naruto')?0xe9c34d:data.name.includes('Sasuke')?0x566c9b:0xc8bba0);
 const cloth2=mat(new THREE.Color(data.coat).multiplyScalar(.72)),skinLight=mat(0xe9bb98);
 // Rig procedural: quadril, joelho e tornozelo independentes.
 const rig={arms:{},legs:{}};
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.21,.94,0);body.add(hip);
  mesh(hip,new THREE.CylinderGeometry(.19,.145,.55,12),cloth2,[0,-.27,0]);
  const knee=new THREE.Group();knee.position.y=-.54;hip.add(knee);
  mesh(knee,new THREE.CylinderGeometry(.15,.17,.43,12),cloth2,[0,-.21,0]);
  mesh(knee,new THREE.TorusGeometry(.16,.025,6,14),seam,[0,-.08,0]);
  const ankle=new THREE.Group();ankle.position.y=-.43;knee.add(ankle);
  mesh(ankle,new THREE.CylinderGeometry(.16,.18,.18,12),dark,[0,-.08,0]);
  mesh(ankle,new THREE.BoxGeometry(.29,.15,.43),dark,[0,-.16,.12]);
  mesh(ankle,new THREE.BoxGeometry(.3,.07,.32),cloth,[0,-.1,.15]);
  rig.legs[side]={hip,knee,ankle};
 }
 // Torso with layered jacket, collar, belt and chest details.
 mesh(body,new THREE.CylinderGeometry(.39,.48,.93,14),cloth,[0,1.35,0]);
 mesh(body,new THREE.SphereGeometry(.43,18,14),cloth,[0,1.72,0],[1.08,.58,.82]);
 mesh(body,new THREE.BoxGeometry(.16,.48,.12),cloth2,[0,1.48,.39]);
 mesh(body,new THREE.TorusGeometry(.405,.065,8,20),dark,[0,.91,0]);
 mesh(body,new THREE.BoxGeometry(.78,.12,.12),accent,[0,.91,.43]);
 mesh(body,new THREE.BoxGeometry(.19,.2,.1),metal,[0,.91,.51]);
 // Ombros, cotovelos e pulsos articulados.
 for(const side of [-1,1]){
  mesh(body,new THREE.SphereGeometry(.24,12,10),cloth2,[side*.43,1.73,0],[1.1,.85,1]);
  const shoulder=new THREE.Group();shoulder.position.set(side*.45,1.72,0);body.add(shoulder);
  mesh(shoulder,new THREE.CylinderGeometry(.19,.145,.42,12),cloth,[0,-.2,0]);
  const elbow=new THREE.Group();elbow.position.y=-.41;shoulder.add(elbow);
  mesh(elbow,new THREE.CylinderGeometry(.16,.13,.37,12),skin,[0,-.18,.025]);
  const wrist=new THREE.Group();wrist.position.y=-.37;elbow.add(wrist);
  mesh(wrist,new THREE.TorusGeometry(.145,.04,7,16),dark,[0,-.04,.025]);
  mesh(wrist,new THREE.SphereGeometry(.145,12,10),skinLight,[0,-.17,.05],[.95,.8,.8]);
  mesh(shoulder,new THREE.BoxGeometry(.12,.3,.06),accent,[side*.015,-.2,.17]);
  rig.arms[side]={shoulder,elbow,wrist};
 }
 // Neck, face, ears, jaw and nose.
 mesh(body,new THREE.CylinderGeometry(.14,.17,.24,12),skin,[0,1.95,0]);
 mesh(body,new THREE.SphereGeometry(.33,24,18),skin,[0,2.23,.015],[.88,1,.82]);
 for(const s of [-1,1])mesh(body,new THREE.SphereGeometry(.075,10,8),skin,[s*.3,2.23,0],[.7,1,.55]);
 mesh(body,new THREE.SphereGeometry(.045,8,6),skinLight,[0,2.18,.285],[.65,.65,.8]);
 // Eyes, eyebrows and cheek marks.
 for(const s of [-1,1]){
  mesh(body,new THREE.SphereGeometry(.055,10,8),eye,[s*.145,2.27,.285],[1,.7,.5]);
  mesh(body,new THREE.BoxGeometry(.14,.035,.025),hair,[s*.145,2.34,.29]).rotation.z=s*-.08;
 }
 if(data.name.includes('Naruto'))for(let s of [-1,1])for(let k=0;k<3;k++)mesh(body,new THREE.BoxGeometry(.13,.018,.012),dark,[s*.22,2.12-k*.055,.29]).rotation.z=s*.16;
 // Forehead protector with cloth band and metal plate.
 mesh(body,new THREE.BoxGeometry(.62,.13,.12),cloth2,[0,2.49,.02]);
 mesh(body,new THREE.BoxGeometry(.36,.18,.055),metal,[0,2.49,.095]);
 mesh(body,new THREE.BoxGeometry(.22,.025,.012),dark,[0,2.49,.128]);
 mesh(body,new THREE.CircleGeometry(.035,12),dark,[0,2.49,.138]);
 // Layered hair cap and sculpted spikes around the silhouette.
 mesh(body,new THREE.SphereGeometry(.35,18,14),hair,[0,2.52,-.035],[1.08,.72,1.02]);
 const spikeCount=data.name.includes('Naruto')?11:data.name.includes('Rock Lee')?0:9;
 for(let i=0;i<spikeCount;i++){
  const a=i/spikeCount*Math.PI*2,x=Math.cos(a)*.25,z=-.02+Math.sin(a)*.19;
  const spike=mesh(body,new THREE.ConeGeometry(.115+(i%3)*.018,.42+(i%4)*.08,6),hair,[x,2.76+(i%3)*.025,z]);
  spike.rotation.z=Math.cos(a)*.62;spike.rotation.x=Math.sin(a)*.45;
 }
 if(data.name.includes('Rock Lee')){mesh(body,new THREE.SphereGeometry(.36,16,12),hair,[0,2.53,-.02],[1.15,.62,1]);}
 // Character-specific silhouette accessories.
 if(data.name.includes('Kakashi')||data.name.includes('Itachi')||data.name.includes('Pain')){
  const mask=mesh(body,new THREE.BoxGeometry(.53,.36,.08),cloth2,[0,2.05,.22]);mask.position.y=2.05;
 }
 if(data.name.includes('Itachi')||data.name.includes('Pain')){
  const cloak=mesh(body,new THREE.CylinderGeometry(.52,.68,1.08,12,1,true),dark,[0,1.45,-.02]);cloak.material.side=THREE.DoubleSide;
  for(let y=1.08;y<1.9;y+=.28)mesh(body,new THREE.TorusGeometry(.48,.025,6,18),mat(0xb13b35),[0,y,0]);
 }
 if(data.name.includes('Gaara'))mesh(body,new THREE.SphereGeometry(.38,14,12),mat(0x8a4934),[.52,1.48,-.28],[.8,1.15,.8]);
 if(data.name.includes('Minato')){const cape=mesh(body,new THREE.ConeGeometry(.68,1.25,4),mat(0xe8e3d6),[0,1.3,-.34]);cape.rotation.x=-.18;}
 if(data.name.includes('Hinata'))for(const s of [-1,1])mesh(body,new THREE.SphereGeometry(.065,10,8),mat(0x9a9bd5),[s*.145,2.27,.29],[1,.75,.5]);
 // Detalhamento de alta leitura: íris, pupilas, brilho dos olhos e costuras.
 for(const side of [-1,1]){
  mesh(body,new THREE.SphereGeometry(.027,10,8),mat(data.name.includes('Hinata')?'#a9b7e8':'#6b91a4'),[side*.145,2.27,.318],[1,.8,.45]);
  mesh(body,new THREE.SphereGeometry(.012,8,6),eye,[side*.145,2.27,.337]);
  mesh(body,new THREE.SphereGeometry(.009,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),[side*.132,2.286,.345]);
  // Costura vertical nas laterais do casaco e pequenos vincos no tecido.
  mesh(body,new THREE.BoxGeometry(.018,.56,.018),seam,[side*.34,1.42,.29]);
  for(let j=0;j<3;j++){
   const fold=mesh(body,new THREE.BoxGeometry(.12,.018,.018),cloth2,[side*(.22+j*.045),1.18-j*.12,.405]);
   fold.rotation.z=side*.18;
  }
 }
 // Cinto utilitário, bolsas de kunai e tiras diagonais de equipamento.
 for(const side of [-1,1]){
  const pouch=mesh(body,new THREE.BoxGeometry(.2,.25,.18),cloth2,[side*.37,1.02,.12]);
  pouch.rotation.z=side*-.12;
  mesh(body,new THREE.BoxGeometry(.14,.06,.035),metal,[side*.37,1.08,.22]);
  mesh(body,new THREE.BoxGeometry(.055,.3,.055),dark,[side*.29,1.42,.34]).rotation.z=side*.32;
 }
 // As faixas dos antebraços fazem parte dos grupos articulados dos pulsos.
 // Identidade visual extra por personagem, sem trocar o elenco nem os controles.
 if(data.name.includes('Sasuke')){
  mesh(body,new THREE.BoxGeometry(.52,.12,.08),cloth2,[0,1.94,-.02]);
  mesh(body,new THREE.ConeGeometry(.16,.55,5),hair,[.28,2.72,-.08]).rotation.z=-.75;
 }
 if(data.name.includes('Naruto')){
  for(let side of [-1,1]){
   mesh(body,new THREE.BoxGeometry(.12,.09,.035),mat(0xd94b27),[side*.28,1.7,.34]);
   mesh(body,new THREE.SphereGeometry(.045,8,6),mat(0xf0bd48),[side*.28,1.7,.37]);
  }
 }
 if(data.name.includes('Kakashi')){
  mesh(body,new THREE.BoxGeometry(.62,.1,.08),dark,[0,2.43,.08]).rotation.z=-.22;
  mesh(body,new THREE.BoxGeometry(.4,.13,.04),metal,[0,2.42,.12]).rotation.z=-.22;
 }
 if(data.name.includes('Gaara')){
  const strap=mesh(body,new THREE.TorusGeometry(.48,.045,7,20),cloth2,[0,1.48,-.08]);
  strap.rotation.x=Math.PI/2;
 }
 if(data.name.includes('Rock Lee')){
  mesh(body,new THREE.TorusGeometry(.24,.045,8,16),mat(0x24272a),[0,2.5,.03]);
  for(const side of [-1,1])mesh(body,new THREE.BoxGeometry(.12,.08,.08),mat(0x24272a),[side*.23,2.5,.04]);
 }
 // Ground shadow remains separate from the animated body.
 mesh(root,new THREE.CircleGeometry(.72,28),new THREE.MeshBasicMaterial({color:0x080a0c,transparent:true,opacity:.32,depthWrite:false}),[0,.035,0]).rotation.x=-Math.PI/2;
 const fighter={root,body,rig,data,hp:100,chakra:35,attack:0,attackDuration:0,attackElapsed:0,attackTarget:null,attackKind:null,hitTriggered:false,stun:0,guard:false,jump:0,dodge:0,aiTimer:0,player,mixer:null,modelActions:null,externalModel:null,currentModelAction:null};
 loadExternalFighter(fighter);
 return fighter;
}
function applyGraphicsQuality(value){graphicsQuality=value;const p={low:{dpr:1,shadows:false,size:512,antialias:false},medium:{dpr:1.2,shadows:true,size:768,antialias:false},high:{dpr:1.6,shadows:true,size:1536,antialias:true},ultra:{dpr:2,shadows:true,size:2048,antialias:true}}[value]||{dpr:1.6,shadows:true,size:1536,antialias:true};if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio,p.dpr));renderer.shadowMap.enabled=p.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setSize(innerWidth,innerHeight);scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)o.shadow.mapSize.set(p.size,p.size)});}}
function init(){scene=new THREE.Scene();scene.background=new THREE.Color(0x8ba1a8);scene.fog=new THREE.Fog(0x8ba1a8,35,75);camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,150);camera.position.set(0,8,15);renderer=new THREE.WebGLRenderer({canvas:$('#world'),antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;clock=new THREE.Clock();buildArena(0);applyGraphicsQuality($('#quality')?.value||'high');addEventListener('resize',resize);fillSelectors();bindUI();animate();ui.loading.classList.add('hidden')}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyGraphicsQuality(graphicsQuality)}
function fillSelectors(){roster.forEach((c,i)=>{const a=document.createElement('option');a.value=i;a.textContent=c.name;$('#hero').append(a);$('#rival').append(a.cloneNode(true))});$('#hero').value=0;$('#rival').value=1;$('#difficulty').value='normal';$('#quality').value='high';arenas.forEach((a,i)=>{const o=document.createElement('option');o.value=i;o.textContent=a;$('#arena').append(o)})}
function bindUI(){document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{gameMode=b.dataset.mode;ui.menu.classList.add('hidden');ui.setup.classList.remove('hidden');$('#setup h2').textContent=({battle:'Batalha livre · escolha seu confronto',training:'Treinamento · pratique suas técnicas',story:'Aventura suprema · capítulo 1',survival:'Sobrevivência · resista às ondas',tournament:'Torneio · chave de batalhas'})[gameMode]||'Monte seu confronto';});$('#backMenu').onclick=()=>{ui.setup.classList.add('hidden');ui.menu.classList.remove('hidden')};$('#start').onclick=startFight;$('#exitFight').onclick=exitFight;$('#again').onclick=()=>{ui.result.classList.add('hidden');startFight()};$('#resultMenu').onclick=()=>{ui.result.classList.add('hidden');ui.menu.classList.remove('hidden')};$('#hero').onchange=updatePreview;$('#rival').onchange=updatePreview;$('#arena').onchange=updatePreview;$('#difficulty').onchange=()=>aiDifficulty=$('#difficulty').value;$('#quality').onchange=()=>applyGraphicsQuality($('#quality').value);updatePreview();addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);bindTouchControls()}
function bindTouchControls(){
 const root=$('#touch'),joy=$('#joystick'),knob=$('#stickKnob');
 const resetStick=()=>{stick.x=0;stick.y=0;stick.pointer=null;knob.style.transform='translate(0px,0px)'};
 const moveStick=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy)||1,scale=Math.min(1,max/len);stick.x=dx/r.width*2*scale;stick.y=dy/r.height*2*scale;knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)'};
 joy.addEventListener('pointerdown',e=>{if(!active)return;e.preventDefault();stick.pointer=e.pointerId;joy.setPointerCapture(e.pointerId);moveStick(e)});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===stick.pointer){e.preventDefault();moveStick(e)}});
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joy.addEventListener(ev,e=>{if(e.pointerId===stick.pointer)resetStick()}));
 root.querySelectorAll('[data-key]').forEach(b=>{
  const k=b.dataset.key;
  b.addEventListener('pointerdown',e=>{if(!active)return;e.preventDefault();keys[k]=true;b.classList.add('is-pressed');try{b.setPointerCapture(e.pointerId)}catch{}});
  const release=e=>{e.preventDefault?.();keys[k]=false;b.classList.remove('is-pressed')};
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,release));
  b.addEventListener('contextmenu',e=>e.preventDefault());
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k of Object.keys(keys))keys[k]=false;resetStick()}});
}
function updatePreview(){$('#fighterPreview').textContent=roster[$('#hero').value].short+' VS '+roster[$('#rival').value].short+' · '+arenas[$('#arena').value].toUpperCase()}
function startFight(){comboCount=0;comboTimer=0;supportGauge=100;supportCooldown=0;substitutionGauge=100;aiDifficulty=$('#difficulty').value||'normal';$('#comboDisplay').textContent='';if(hero){scene.remove(hero.root);scene.remove(rival.root)}buildArena(Number($('#arena').value));hero=makeFighter(roster[Number($('#hero').value)],true);rival=makeFighter(roster[Number($('#rival').value)],false);hero.root.position.set(-3,0,0);rival.root.position.set(3,0,0);ui.setup.classList.add('hidden');ui.menu.classList.add('hidden');ui.result.classList.add('hidden');ui.hud.classList.remove('hidden');ui.touch.classList.remove('hidden');ui.touch.style.display='flex';$('#game').classList.add('combat-active');active=true;$('#heroName').textContent=hero.data.short;$('#rivalName').textContent=rival.data.short;$('#message').textContent=gameMode==='story'?'AVENTURA SUPREMA · PRÓLOGO':gameMode==='training'?'TREINAMENTO LIVRE':gameMode==='survival'?'MODO SOBREVIVÊNCIA':gameMode==='tournament'?'TORNEIO NINJA':'BATALHA LIVRE';setTimeout(()=>{if($('#message').textContent)$('#message').textContent=''},1600)}
function exitFight(){active=false;ui.hud.classList.add('hidden');ui.touch.classList.add('hidden');ui.touch.style.display='none';$('#game').classList.remove('combat-active');for(const k of Object.keys(keys))keys[k]=false;stick.x=0;stick.y=0;ui.menu.classList.remove('hidden');if(hero){scene.remove(hero.root);scene.remove(rival.root);hero=null;rival=null}}
function burst(pos,color,size=1){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(size,1),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,wireframe:true}));m.position.copy(pos);scene.add(m);effects.push({mesh:m,life:.45,max:.45})}
function spawnWoodSubstitution(position){
 const wood=new THREE.MeshStandardMaterial({color:0x8b5735,roughness:.9});
 const bark=new THREE.MeshStandardMaterial({color:0x4c2e20,roughness:1});
 const log=new THREE.Mesh(new THREE.CylinderGeometry(.17,.22,1.35,10),wood);
 log.position.copy(position);log.position.y+=.95;log.rotation.z=Math.PI/2;log.rotation.x=.18;
 scene.add(log);effects.push({mesh:log,life:.62,max:.62,velocity:new THREE.Vector3(0,1.8,0)});
 for(const side of [-1,1]){
  const cut=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.035,10),bark);
  cut.position.copy(log.position);cut.position.x+=side*.67;cut.rotation.z=Math.PI/2;scene.add(cut);
  effects.push({mesh:cut,life:.5,max:.5,velocity:new THREE.Vector3(side*1.4,1.1,0)});
 }
 for(let i=0;i<7;i++){
  const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(.16+Math.random()*.12,1),new THREE.MeshBasicMaterial({color:0xdce8ee,transparent:true,opacity:.5}));
  puff.position.copy(position).add(new THREE.Vector3((Math.random()-.5)*1.2,.8+Math.random(),(Math.random()-.5)*1.2));
  scene.add(puff);effects.push({mesh:puff,life:.38+Math.random()*.2,max:.58,velocity:new THREE.Vector3((Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2)});
 }
}
function hit(a,b,damage,kind){if(b.dodge>0)return;if(b.guard){damage*=b.player?.18:aiDifficulty==='hard'?.32:.18;b.chakra=clamp(b.chakra+4,0,100)}else b.stun=.22;b.hp=clamp(b.hp-damage,0,100);a.chakra=clamp(a.chakra+(kind==='ultimate'?0:5),0,100);a.attack=.22;shake=.18;const p=b.root.position.clone();p.y+=1.5;burst(p,kind==='ultimate'?0xffd36b:0x7adfff,kind==='ultimate'?1.8:.8);if(b.hp<=0){active=false;$('#resultTitle').textContent=a.player?'VITÓRIA':'DERROTA';$('#resultText').textContent=a.data.name+' venceu o confronto.';setTimeout(()=>{ui.hud.classList.add('hidden');ui.touch.classList.add('hidden');ui.result.classList.remove('hidden')},700)}}
function skillProfile(f){
 const n=f.data.name;
 const profiles=[[/Naruto/i,0xff8a24,22,42],[/Sasuke/i,0x55c9ff,24,40],[/Sakura/i,0xff6c9a,25,44],[/Kakashi/i,0x9eeaff,24,40],[/Itachi/i,0x9d3c35,23,42],[/Madara/i,0xb83c32,25,46],[/Gaara/i,0xc99a55,20,38],[/Rock Lee/i,0x75d47e,18,36],[/Minato/i,0xffdf75,25,43],[/Pain/i,0xd9a8ff,22,41],[/Boruto/i,0x63cfff,23,40],[/Sarada/i,0xff6b91,22,39],[/Mitsuki/i,0xa9e6d9,21,39],[/Kawaki/i,0xd89b79,23,42],[/Hinata/i,0xb5baff,20,38],[/Hashirama/i,0x7fbd82,23,43]];
 const p=profiles.find(x=>x[0].test(n))||[/./,0x67cfff,20,38];
 return {color:p[1],jutsu:p[2],ultimate:p[3]};
}
function attack(a,b,kind){
 if(a.attack>0||a.stun>0)return;
 const dist=a.root.position.distanceTo(b.root.position),cost=kind==='jutsu'?18:kind==='ultimate'?55:0;
 if(a.chakra<cost)return;if(cost)a.chakra-=cost;
 const skill=skillProfile(a),damage=kind==='ultimate'?skill.ultimate:kind==='jutsu'?skill.jutsu:kind==='heavy'?14:8;
 a.attackDuration=kind==='ultimate'?1.35:kind==='jutsu'?.78:kind==='heavy'?.62:.48;
 a.attack=a.attackDuration;a.attackElapsed=0;a.attackTarget=b;a.attackKind=kind;a.hitTriggered=false;
 if(kind==='jutsu'||kind==='ultimate'){
  spawnCharacterPower(a,b,kind,skill);
 }else{
  a.pendingDamage=damage;
  a.pendingRange=kind==='heavy'?3.25:2.85;
  a.pendingImpact=kind==='heavy'?.34:.19;
 }
}
function spawnCharacterPower(a,b,kind,skill){
 const n=a.data.name.toLowerCase(),origin=a.root.position.clone().add(new THREE.Vector3(0,1.48,0));
 let color=skill.color,geo=new THREE.IcosahedronGeometry(kind==='ultimate'?.7:.42,2),life=kind==='ultimate'?1.45:1.1;
 if(n.includes('naruto'))geo=new THREE.SphereGeometry(kind==='ultimate'?.72:.48,24,18);
 else if(n.includes('sasuke')||n.includes('kakashi'))geo=new THREE.OctahedronGeometry(kind==='ultimate'?.78:.5,2);
 else if(n.includes('gaara'))geo=new THREE.DodecahedronGeometry(kind==='ultimate'?.72:.48,2);
 else if(n.includes('rock lee'))geo=new THREE.TorusGeometry(kind==='ultimate'?.55:.38,.16,10,24);
 else if(n.includes('itachi'))geo=new THREE.IcosahedronGeometry(kind==='ultimate'?.68:.4,1);
 else if(n.includes('pain'))geo=new THREE.TorusKnotGeometry(kind==='ultimate'?.42:.28,.12,64,8);
 if(n.includes('sasuke')||n.includes('kakashi'))color=0x55cfff;
 if(n.includes('gaara'))color=0xc99a55;
 if(n.includes('rock lee'))color=0x72df83;
 const orb=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,wireframe:n.includes('sasuke')||n.includes('kakashi')||n.includes('pain')}));
 orb.position.copy(origin);scene.add(orb);
 const glow=new THREE.PointLight(color,kind==='ultimate'?5:2.5,8);glow.position.copy(origin);scene.add(glow);
 const projectile={mesh:orb,glow,life,max:life,velocity:new THREE.Vector3(),target:b,damage:kind==='ultimate'?skill.ultimate:skill.jutsu,source:a,kind,charge:true};effects.push(projectile);
 burst(origin,color,kind==='ultimate'?1.5:1);
 if(n.includes('naruto'))burst(origin,0xffa32a,.9);
 if(n.includes('sakura')){const shock=new THREE.Mesh(new THREE.RingGeometry(.25,1.25,32),new THREE.MeshBasicMaterial({color:0xff82b0,side:THREE.DoubleSide,transparent:true,opacity:.8}));shock.position.copy(origin);shock.rotation.x=Math.PI/2;scene.add(shock);effects.push({mesh:shock,life:.48,max:.48,spin:true});}
 if(n.includes('itachi')){const flame=new THREE.Mesh(new THREE.TorusGeometry(.55,.09,8,28),new THREE.MeshBasicMaterial({color:0x17151b,transparent:true,opacity:.95}));flame.position.copy(origin);scene.add(flame);effects.push({mesh:flame,life:.75,max:.75,spin:true});}
 if(n.includes('pain')){const gravity=new THREE.Mesh(new THREE.SphereGeometry(.9,18,14),new THREE.MeshBasicMaterial({color:0x171c2c,transparent:true,opacity:.62,wireframe:true}));gravity.position.copy(origin);scene.add(gravity);effects.push({mesh:gravity,life:.72,max:.72,spin:true});}
 if(n.includes('sasuke')||n.includes('kakashi'))for(let i=0;i<7;i++){const bolt=new THREE.Mesh(new THREE.TorusGeometry(.28+i*.035,.025,5,10),new THREE.MeshBasicMaterial({color:0x9ceaff}));bolt.position.copy(origin);bolt.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);scene.add(bolt);effects.push({mesh:bolt,life:.28,max:.28,velocity:new THREE.Vector3((Math.random()-.5)*3,(Math.random()-.5)*3,(Math.random()-.5)*3)});}
 if(n.includes('gaara'))for(let i=0;i<9;i++){const sand=new THREE.Mesh(new THREE.DodecahedronGeometry(.16,1),new THREE.MeshStandardMaterial({color:0xc6a06a}));sand.position.copy(origin);scene.add(sand);effects.push({mesh:sand,life:.65,max:.65,velocity:new THREE.Vector3((Math.random()-.5)*5,Math.random()*4,(Math.random()-.5)*5)});}
 if(n.includes('naruto')){
  const spin=new THREE.Mesh(new THREE.TorusGeometry(.38,.075,10,36),new THREE.MeshBasicMaterial({color:0xb9edff}));
  spin.position.copy(origin);spin.rotation.set(.7,.4,.2);scene.add(spin);effects.push({mesh:spin,life:.8,max:.8,spin:true});
  const core=new THREE.Mesh(new THREE.SphereGeometry(.25,18,14),new THREE.MeshBasicMaterial({color:0x5ccfff}));core.position.copy(origin);scene.add(core);effects.push({mesh:core,life:.8,max:.8});
 }
 if(n.includes('sasuke')||n.includes('kakashi')){
  for(let i=0;i<5;i++){const arc=new THREE.Mesh(new THREE.TorusGeometry(.3+i*.09,.018,5,18),new THREE.MeshBasicMaterial({color:i%2?0x9ceaff:0x398cff}));arc.position.copy(origin);arc.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);scene.add(arc);effects.push({mesh:arc,life:.42,max:.42,spin:true});}
 }
 if(n.includes('rock lee')){
  const aura=new THREE.Mesh(new THREE.TorusGeometry(.8,.09,8,28),new THREE.MeshBasicMaterial({color:0x63db77,transparent:true,opacity:.8}));aura.position.copy(origin);aura.rotation.x=Math.PI/2;scene.add(aura);effects.push({mesh:aura,life:.7,max:.7,spin:true});
 }
 if(kind==='ultimate'){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.07,8,36),new THREE.MeshBasicMaterial({color}));ring.position.copy(origin);ring.rotation.x=Math.PI/2;scene.add(ring);effects.push({mesh:ring,life:.6,max:.6});}
 const dir=new THREE.Vector3().subVectors(b.root.position,a.root.position).normalize();
 orb.position.addScaledVector(dir,1.0);
 projectile.velocity=dir.multiplyScalar(kind==='ultimate'?15:12);
}
function spawnRanged(a,b,kind){
 const dir=new THREE.Vector3().subVectors(b.root.position,a.root.position).normalize();
 const color=kind==='shuriken'?0xcbd8e3:skillProfile(a).color;
 const geo=kind==='shuriken'?new THREE.OctahedronGeometry(.2,0):new THREE.IcosahedronGeometry(.34,1);
 const orb=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,wireframe:kind==='shuriken'}));
 orb.position.copy(a.root.position).add(new THREE.Vector3(0,1.55,0));scene.add(orb);
 const life=kind==='shuriken'?.85:1.05,damage=kind==='shuriken'?4:10;
 effects.push({mesh:orb,life,max:life,velocity:dir.multiplyScalar(kind==='shuriken'?24:17),target:b,damage,source:a,kind});
}
function useSupport(){
 if(supportCooldown>0||supportGauge<25)return;
 supportGauge-=25;supportCooldown=2.4;
 const direction=new THREE.Vector3().subVectors(rival.root.position,hero.root.position).normalize();
 const origin=hero.root.position.clone().add(new THREE.Vector3(0,1.25,0));
 burst(origin,0x8bdfff,.85);
 const distance=hero.root.position.distanceTo(rival.root.position);
 if(distance<8){hit(hero,rival,10,'support');burst(rival.root.position.clone().add(new THREE.Vector3(0,1.5,0)),0x9fe8ff,1.1);}
 else spawnRanged(hero,rival,'support');
}
function playerUpdate(dt){
 const p=hero.root.position,d=new THREE.Vector3((keys.d?1:0)-(keys.a?1:0)+stick.x,0,(keys.s?1:0)-(keys.w?1:0)+stick.y);
 if(d.lengthSq())d.normalize();
 if(keys.e){useSupport();keys.e=false;}
 if(keys.q&&hero.dodge<=0&&substitutionGauge>=25){
  substitutionGauge-=25;hero.dodge=.58;
  const oldPosition=p.clone();spawnWoodSubstitution(oldPosition);
  const away=new THREE.Vector3().subVectors(oldPosition,rival.root.position).normalize();
  p.copy(rival.root.position).addScaledVector(away,1.75);
  burst(p.clone().add(new THREE.Vector3(0,1,0)),0xb9edff,1.05);
  burst(oldPosition.clone().add(new THREE.Vector3(0,1,0)),0xffffff,.72);
  keys.q=false;
 }
 if(keys.i)hero.chakra=clamp(hero.chakra+34*dt,0,100);
 else hero.chakra=clamp(hero.chakra+2.2*dt,0,100);
 hero.guard=!!keys.u;
 if(hero.stun<=0){
  const chakraDash=!!keys.shift&&!keys.u&&hero.chakra>8;
  if(chakraDash){
   const lock=new THREE.Vector3().subVectors(rival.root.position,p);lock.y=0;
   if(lock.lengthSq()>.001)lock.normalize();
   p.addScaledVector(lock,17.5*dt);
   hero.chakra=clamp(hero.chakra-24*dt,0,100);
   if(Math.random()<.16)burst(p.clone().add(new THREE.Vector3(0,1.15,0)),0x6edcff,.28);
  }else p.addScaledVector(d,(keys.u?2.3:6.3)*dt);
  if(keys[' ']&&hero.jump<=0)hero.jump=.65;
  if(keys.j){comboTimer=1.05;comboCount=comboTimer>0?Math.min(comboCount+1,8):1;attack(hero,rival,'normal');if(comboCount>=3&&hero.attack>0)burst(hero.root.position.clone().add(new THREE.Vector3(0,1.5,0)),0xffa34a,.65);keys.j=false;}
  if(keys.f){attack(hero,rival,'heavy');keys.f=false;}
  if(keys.r){spawnRanged(hero,rival,'shuriken');keys.r=false;}
  if(keys.k){attack(hero,rival,'jutsu');keys.k=false;}
  if(keys.l){attack(hero,rival,'ultimate');keys.l=false;}
 }
 p.x=clamp(p.x,-23,23);p.z=clamp(p.z,-23,23);
 supportCooldown=Math.max(0,supportCooldown-dt);
 supportGauge=clamp(supportGauge+5*dt,0,100);
 substitutionGauge=clamp(substitutionGauge+8*dt,0,100);
}
function aiUpdate(dt){
 const d=new THREE.Vector3().subVectors(hero.root.position,rival.root.position),dist=d.length();
 const cfg=aiDifficulty==='easy'?{speed:2.8,think:1.05,guard:.025,ultimate:.04,jutsu:.2}:aiDifficulty==='hard'?{speed:5.4,think:.38,guard:.22,ultimate:.24,jutsu:.62}:{speed:4.3,think:.68,guard:.09,ultimate:.14,jutsu:.42};
 if(gameMode==='training'){rival.guard=false;rival.aiTimer-=dt;return;}
 if(dist>2.15){d.normalize();rival.root.position.addScaledVector(d,Math.min(cfg.speed*dt,dist-2.05));}
 else if(dist<1.45){d.normalize();rival.root.position.addScaledVector(d,-cfg.speed*.38*dt);}
 rival.guard=dist<4&&Math.random()<cfg.guard;
 if(aiDifficulty==='hard'&&hero.attack>0&&dist<3.4&&Math.random()<.12&&rival.chakra>=10){rival.chakra-=10;rival.dodge=.2;}
 rival.aiTimer-=dt;
 if(rival.aiTimer<=0){rival.aiTimer=cfg.think+Math.random()*.45;
  if(dist<3.4){if(rival.chakra>55&&Math.random()<cfg.ultimate)attack(rival,hero,'ultimate');else if(Math.random()<.28)attack(rival,hero,'heavy');else attack(rival,hero,'normal');}
  else if(dist<8&&rival.chakra>18&&Math.random()<cfg.jutsu)attack(rival,hero,'jutsu');
 }
 rival.chakra=clamp(rival.chakra+(aiDifficulty==='hard'?3.2:2)*dt,0,100);
}
function updateFighter(f,dt){
 f.attack=Math.max(0,f.attack-dt);f.attackElapsed+=dt;
 if(f.attack>0&&!f.hitTriggered&&f.pendingDamage&&f.attackElapsed>=f.pendingImpact){
  const target=f.attackTarget;
  if(target&&f.root.position.distanceTo(target.root.position)<f.pendingRange)hit(f,target,f.pendingDamage,f.attackKind);
  f.hitTriggered=true;f.pendingDamage=0;
 }
 if(f.mixer){
  const moving=f.player?(keys.w||keys.a||keys.s||keys.d||Math.abs(stick.x)>.08||Math.abs(stick.y)>.08):f.root.position.distanceTo(hero.root.position)>2.4;
  const a=f.modelActions||{},kind=f.attackKind,desired=f.stun>0?(a.hit||a.fallback):f.guard?(a.guard||a.fallback):f.dodge>0?(a.dodge||a.fallback):f.attack>0?(kind==='ultimate'?(a.ultimate||a.jutsu||a.attack||a.fallback):kind==='jutsu'?(a.jutsu||a.attack||a.fallback):kind==='heavy'?(a.kick||a.attack||a.fallback):(a.attack||a.fallback)):f.jump>0?(a.jump||a.fallback):moving?(keys.shift?(a.run||a.move||a.fallback):(a.move||a.run||a.fallback)):(a.idle||a.fallback);
  if(desired&&f.currentModelAction!==desired){if(f.currentModelAction)f.currentModelAction.fadeOut(.14);desired.reset().fadeIn(.14).play();f.currentModelAction=desired;}
  f.mixer.update(dt);
 }
 f.stun=Math.max(0,f.stun-dt);f.jump=Math.max(0,f.jump-dt);f.dodge=Math.max(0,f.dodge-dt);
 const moving=f.player?(keys.w||keys.a||keys.s||keys.d||Math.abs(stick.x)>.08||Math.abs(stick.y)>.08):f.root.position.distanceTo(hero.root.position)>2.4;
 const t=performance.now()*.001,speed=moving?(keys.shift?1.65:1):0,phase=t*(moving?10:2.2)+(f.player?0:Math.PI);
 const stride=Math.sin(phase)*speed;
 f.body.position.y=f.jump>0?Math.sin((.65-f.jump)/.65*Math.PI)*1.25:Math.sin(t*2.2+(f.player?0:1))*.018;
 f.body.rotation.z=moving?Math.sin(phase)*.035:Math.sin(t*1.5)*.012;
 f.body.rotation.x=f.guard?-.12:f.attack>0?-.09:0;
 for(const side of [-1,1]){
  const leg=f.rig.legs[side],arm=f.rig.arms[side];
  let legSwing=stride*side,armSwing=-stride*side*.72;
  if(f.jump>0){legSwing=side*.42;armSwing=-side*.55;}
  if(f.guard){arm.shoulder.rotation.x=-.9;arm.shoulder.rotation.z=side*.5;arm.elbow.rotation.x=-1.05;}
  else if(f.attack>0){
   const p=clamp(f.attackElapsed/Math.max(.01,f.attackDuration),0,1),wave=Math.sin(p*Math.PI);
   arm.shoulder.rotation.x=-.25-wave*(f.attackKind==='ultimate'?1.2:.95);
   arm.shoulder.rotation.z=side*(.12+wave*.3);arm.elbow.rotation.x=-wave*.85;
   leg.hip.rotation.x=side===1?-wave*.18:wave*.12;
  }else{
   arm.shoulder.rotation.x=armSwing;arm.shoulder.rotation.z=side*.08+Math.sin(t*2)*.025;
   arm.elbow.rotation.x=moving?-.18+Math.max(0,-armSwing)*.35:Math.sin(t*1.8)*.025;
  }
  if(!f.guard&&f.attack<=0){leg.hip.rotation.x=legSwing;leg.knee.rotation.x=moving?Math.max(0,-legSwing)*.72:Math.sin(t*1.7+side)*.025;leg.ankle.rotation.x=-leg.knee.rotation.x*.35;}
  arm.wrist.rotation.x=f.attack>0?-.25:0;
 }
 if(f.stun>0){f.body.rotation.z=Math.sin(t*35)*.09;f.body.rotation.x=.2;}
 if(f.dodge>0){f.body.rotation.z+=.24;f.body.rotation.x=-.18;}
 const other=f.player?rival:hero,look=other.root.position.clone().sub(f.root.position);f.root.rotation.y=Math.atan2(look.x,look.z);
}
function updateHud(){$('#heroHp').style.width=hero.hp+'%';$('#rivalHp').style.width=rival.hp+'%';$('#heroChakra').style.width=hero.chakra+'%';$('#rivalChakra').style.width=rival.chakra+'%';$('#comboDisplay').textContent=comboCount>=2?comboCount+' HITS COMBO':'';$('#supportDisplay').textContent='SUPORTE '+Math.round(supportGauge)+'% · SUB '+Math.round(substitutionGauge)+'%';}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.035);comboTimer=Math.max(0,comboTimer-dt);if(comboTimer===0)comboCount=0;if(active&&hero&&rival){playerUpdate(dt);aiUpdate(dt);updateFighter(hero,dt);updateFighter(rival,dt);updateHud();const mid=hero.root.position.clone().add(rival.root.position).multiplyScalar(.5),separation=hero.root.position.distanceTo(rival.root.position),desired=new THREE.Vector3(mid.x,7+Math.min(2,separation*.12),Math.max(11,separation*1.05+8));camera.position.lerp(desired,.075);camera.lookAt(mid.x,1.15,mid.z)}if(ambientPoints){const a=ambientPoints.geometry.attributes.position.array;for(let i=1;i<a.length;i+=3){a[i]-=dt*(graphicsQuality==='low'?1.2:2.1);if(a[i]<.15)a[i]=12+Math.random()*5;}ambientPoints.geometry.attributes.position.needsUpdate=true;}for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;if(e.velocity){e.mesh.position.addScaledVector(e.velocity,dt);if(e.glow)e.glow.position.copy(e.mesh.position);if(e.target&&e.mesh.position.distanceTo(e.target.root.position.clone().add(new THREE.Vector3(0,1.5,0)))<1){hit(e.source,e.target,e.damage,e.kind);e.life=0}}else if(e.glow)e.glow.position.copy(e.mesh.position);const t=clamp(e.life/e.max,0,1);if(e.spin){e.mesh.rotation.x+=dt*7;e.mesh.rotation.y+=dt*9;}e.mesh.scale.setScalar(.4+(1-t)*1.8);if(e.mesh.material.opacity!==undefined)e.mesh.material.opacity=t;if(e.life<=0){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();if(e.glow)scene.remove(e.glow);effects.splice(i,1)}}if(shake>0){camera.position.x+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt)}renderer.render(scene,camera)}
init();