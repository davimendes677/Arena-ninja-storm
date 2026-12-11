export class CombatSystem {
  constructor(player, enemy, onUpdate = () => {}) {
    this.player = player; this.enemy = enemy; this.onUpdate = onUpdate;
    this.cooldowns = { attack: 0, jutsu: 0, ultimate: 0, enemy: 0 };
    this.guard = false; this.combo = 0; this.comboTimer = 0;
  }
  update(dt) {
    for (const key of Object.keys(this.cooldowns)) this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (!this.comboTimer) this.combo = 0;
    this.onUpdate(this.player, this.enemy);
  }
  attack() {
    if (!this.player.loaded || !this.enemy.loaded || this.cooldowns.attack > 0) return false;
    this.cooldowns.attack = .34; this.combo = this.comboTimer > 0 ? this.combo + 1 : 1; this.comboTimer = 1.05;
    const distance = this.player.root.position.distanceTo(this.enemy.root.position);
    if (distance < 3.1) this.enemy.damage(this.combo >= 3 ? 13 : 7);
    return true;
  }
  jutsu() {
    if (!this.player.loaded || !this.enemy.loaded || this.cooldowns.jutsu > 0 || !this.player.spendChakra(22)) return false;
    this.cooldowns.jutsu = 2.2;
    if (this.player.root.position.distanceTo(this.enemy.root.position) < 8) this.enemy.damage(19);
    return true;
  }
  ultimate() {
    if (!this.player.loaded || !this.enemy.loaded || this.cooldowns.ultimate > 0 || !this.player.spendChakra(65)) return false;
    this.cooldowns.ultimate = 9;
    if (this.player.root.position.distanceTo(this.enemy.root.position) < 10) this.enemy.damage(38);
    return true;
  }
  charge(dt) { if (this.player.loaded) this.player.chakra = Math.min(100, this.player.chakra + 18 * dt); }
  defend(value) { this.guard = value; }
}