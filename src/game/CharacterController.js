import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

export class CharacterController {
  constructor({ scene, url, side, onMissing }) {
    this.scene = scene; this.url = url; this.side = side; this.onMissing = onMissing;
    this.root = new THREE.Group(); this.root.position.x = side === 'player' ? -2.1 : 2.1;
    this.root.rotation.y = side === 'player' ? Math.PI / 2 : -Math.PI / 2;
    this.scene.add(this.root); this.mixer = null; this.actions = {}; this.activeAction = null;
    this.velocity = new THREE.Vector3(); this.health = 100; this.chakra = 35;
    this.loaded = false; this.model = null; this.canMove = true;
  }
  async load() {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(this.url);
      this.model = cloneSkeleton(gltf.scene);
      this.model.traverse(o => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material = o.material.clone(); o.material.roughness = Math.max(.35, o.material.roughness ?? .7); } }
      });
      this.root.add(this.model);
      const box = new THREE.Box3().setFromObject(this.model);
      const size = box.getSize(new THREE.Vector3());
      if (size.y > 0) this.model.scale.setScalar(1.75 / size.y);
      this.model.position.y = -box.min.y * (1.75 / Math.max(size.y, .001));
      this.mixer = new THREE.AnimationMixer(this.model);
      for (const clip of gltf.animations || []) {
        const key = clip.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        this.actions[key] = this.mixer.clipAction(clip);
      }
      this.play('idle');
      this.loaded = true;
      return true;
    } catch (error) {
      this.onMissing?.(this.url, error);
      return false;
    }
  }
  play(name, fade = .18) {
    if (!this.mixer) return;
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const next = this.actions[key] || this.actions[Object.keys(this.actions).find(k => k.includes(key))];
    if (!next || next === this.activeAction) return;
    next.reset().fadeIn(fade).play();
    this.activeAction?.fadeOut(fade);
    this.activeAction = next;
  }
  move(direction, delta) {
    if (!this.loaded || !this.canMove) return;
    const speed = 3.6;
    this.root.position.x += direction.x * speed * delta;
    this.root.position.z += direction.z * speed * delta;
    this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, -5.5, 5.5);
    this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, -4.3, 4.3);
    if (direction.lengthSq() > .01) {
      const target = Math.atan2(direction.x, direction.z);
      const angle = this.root.rotation.y;
      this.root.rotation.y = THREE.MathUtils.damp(angle, target, 12, delta);
      this.play('run');
    } else this.play('idle');
  }
  update(delta) { this.mixer?.update(delta); }
  damage(amount) { this.health = Math.max(0, this.health - amount); }
  spendChakra(amount) { if (this.chakra < amount) return false; this.chakra -= amount; return true; }
  dispose() { this.scene.remove(this.root); this.mixer?.stopAllAction(); }
}