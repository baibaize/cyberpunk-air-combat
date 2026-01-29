/**
 * 玩家实体类
 * 继承自Entity，包含玩家特有功能
 */
class Player extends Entity {
    constructor(config = {}) {
        super({
            type: 'player',
            tag: 'player',
            width: GameConfig.PLAYER.WIDTH,
            height: GameConfig.PLAYER.HEIGHT,
            color: '#00ffff',
            glowColor: '#00ffff',
            glowIntensity: 0.8,
            health: GameConfig.PLAYER.MAX_HEALTH,
            maxHealth: GameConfig.PLAYER.MAX_HEALTH,
            speed: GameConfig.PLAYER.SPEED,
            maxSpeed: GameConfig.PLAYER.SPEED * 1.5,
            friction: 0.9,
            collisionGroup: 'player',
            collisionMask: ['enemy', 'enemy_bullet', 'powerup'],
            ...config
        });

        // 玩家特有属性
        this.score = config.score || 0;
        this.energy = config.energy || GameConfig.PLAYER.MAX_ENERGY;
        this.maxEnergy = GameConfig.PLAYER.MAX_ENERGY;
        this.energyRegen = GameConfig.PLAYER.ENERGY_REGEN;

        // 射击相关
        this.shootInterval = GameConfig.PLAYER.SHOOT_INTERVAL;
        this.lastShootTime = 0;
        this.isShooting = false;
        this.bulletDamage = GameConfig.PLAYER.BULLET_DAMAGE;
        this.bulletSpeed = GameConfig.PLAYER.BULLET_SPEED;
        this.multiShot = false;
        this.multiShotEndTime = 0;

        // 技能相关
        this.skills = {
            shield: {
                active: false,
                endTime: 0,
                cooldownEnd: 0
            },
            hack: {
                active: false,
                endTime: 0,
                cooldownEnd: 0
            },
            emp: {
                cooldownEnd: 0
            },
            multi: {
                cooldownEnd: 0
            }
        };

        // 升级相关
        this.upgrades = {
            damage: 0,
            fireRate: 0,
            health: 0,
            shield: 0,
            cooldown: 0,
            energy: 0
        };

        // 输入状态
        this.input = {
            up: false,
            down: false,
            left: false,
            right: false
        };

        // 视觉效果
        this.trailParticles = [];
        this.engineGlow = 0;
        this.shieldEffect = null;
    }

    /**
     * 更新玩家
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.active || !this.isAlive) return;

        // 更新父类
        super.update(deltaTime);

        // 处理移动输入
        this.handleMovement(deltaTime);

        // 处理射击
        this.handleShooting(deltaTime);

        // 更新能量
        this.updateEnergy(deltaTime);

        // 更新技能状态
        this.updateSkills(deltaTime);

        // 更新视觉效果
        this.updateVisualEffects(deltaTime);

        // 限制边界
        this.constrainToBounds();
    }

    /**
     * 处理移动输入
     * @param {number} deltaTime - 时间增量（秒）
     */
    handleMovement(deltaTime) {
        let moveX = 0;
        let moveY = 0;

        if (this.input.left) moveX -= 1;
        if (this.input.right) moveX += 1;
        if (this.input.up) moveY -= 1;
        if (this.input.down) moveY += 1;

        // 标准化对角线移动
        if (moveX !== 0 && moveY !== 0) {
            const length = Math.sqrt(moveX * moveX + moveY * moveY);
            moveX /= length;
            moveY /= length;
        }

        // 应用移动
        const speed = this.speed * (this.multiShot ? 0.8 : 1); // 多重射击时减速
        this.vx = moveX * speed;
        this.vy = moveY * speed;

        // 更新引擎光效
        if (moveX !== 0 || moveY !== 0) {
            this.engineGlow = Math.min(1, this.engineGlow + deltaTime * 5);
        } else {
            this.engineGlow = Math.max(0, this.engineGlow - deltaTime * 3);
        }
    }

    /**
     * 处理射击
     * @param {number} deltaTime - 时间增量（秒）
     */
    handleShooting(deltaTime) {
        const currentTime = Date.now();

        if (this.isShooting && currentTime - this.lastShootTime >= this.shootInterval) {
            this.shoot();
            this.lastShootTime = currentTime;
        }

        // 检查多重射击结束
        if (this.multiShot && currentTime >= this.multiShotEndTime) {
            this.multiShot = false;
            this.emit('multiShotEnd');
        }
    }

    /**
     * 射击
     */
    shoot() {
        const currentTime = Date.now();

        if (this.multiShot) {
            // 多重射击模式
            const bulletCount = GameConfig.SKILLS.MULTI.bulletCount;
            const spreadAngle = GameConfig.SKILLS.MULTI.spreadAngle * (Math.PI / 180);
            const angleStep = spreadAngle / (bulletCount - 1);
            const startAngle = -spreadAngle / 2;

            for (let i = 0; i < bulletCount; i++) {
                const angle = startAngle + (i * angleStep);
                this.createBullet(angle);
            }
        } else {
            // 普通射击
            this.createBullet(0);
        }

        // 触发射击事件
        this.emit('shoot', {
            multiShot: this.multiShot,
            time: currentTime
        });
    }

    /**
     * 创建子弹
     * @param {number} angleOffset - 角度偏移（弧度）
     */
    createBullet(angleOffset = 0) {
        const center = this.getCenter();
        const bulletConfig = {
            x: center.x - GameConfig.BULLET.WIDTH / 2,
            y: this.y - GameConfig.BULLET.HEIGHT,
            vx: Math.sin(angleOffset) * 2, // 轻微的水平偏移
            vy: -this.bulletSpeed,
            damage: this.bulletDamage * (1 + this.upgrades.damage * 0.2),
            color: this.multiShot ? GameConfig.SKILLS.MULTI.color : GameConfig.BULLET.COLOR,
            glowColor: this.multiShot ? GameConfig.SKILLS.MULTI.color : GameConfig.BULLET.GLOW_COLOR,
            glowIntensity: 1,
            collisionGroup: 'player_bullet',
            collisionMask: ['enemy']
        };

        // 触发创建子弹事件
        this.emit('createBullet', bulletConfig);
    }

    /**
     * 更新能量
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateEnergy(deltaTime) {
        // 能量恢复
        const regenRate = this.energyRegen * (1 + this.upgrades.energy * 0.2);
        this.energy = Math.min(this.maxEnergy, this.energy + regenRate * deltaTime);

        // 技能消耗能量
        if (this.skills.shield.active) {
            this.energy -= 5 * deltaTime;
            if (this.energy <= 0) {
                this.deactivateShield();
            }
        }
    }

    /**
     * 更新技能状态
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateSkills(deltaTime) {
        const currentTime = Date.now();

        // 检查护盾结束
        if (this.skills.shield.active && currentTime >= this.skills.shield.endTime) {
            this.deactivateShield();
        }

        // 检查黑客攻击结束
        if (this.skills.hack.active && currentTime >= this.skills.hack.endTime) {
            this.deactivateHack();
        }
    }

    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateVisualEffects(deltaTime) {
        // 创建轨迹粒子
        if (this.engineGlow > 0.1 && Math.random() < 0.3) {
            this.createTrailParticle();
        }

        // 更新轨迹粒子
        for (let i = this.trailParticles.length - 1; i >= 0; i--) {
            const particle = this.trailParticles[i];
            particle.lifetime -= deltaTime * 1000;
            particle.opacity = particle.lifetime / 500;

            if (particle.lifetime <= 0) {
                this.trailParticles.splice(i, 1);
            }
        }
    }

    /**
     * 创建轨迹粒子
     */
    createTrailParticle() {
        const center = this.getCenter();
        this.trailParticles.push({
            x: center.x + (Math.random() - 0.5) * 10,
            y: this.y + this.height,
            size: 3 + Math.random() * 4,
            color: '#00ffff',
            speed: 1 + Math.random() * 2,
            lifetime: 500,
            opacity: 1
        });
    }

    /**
     * 限制边界
     */
    constrainToBounds() {
        // 这里假设游戏区域是canvas大小
        // 实际使用时应该从游戏实例获取边界
        const gameWidth = 800; // 临时值
        const gameHeight = 600; // 临时值

        this.x = Math.max(0, Math.min(gameWidth - this.width, this.x));
        this.y = Math.max(0, Math.min(gameHeight - this.height, this.y));
    }

    /**
     * 绘制玩家
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    draw(ctx) {
        const centerX = this.width / 2;
        const centerY = this.height / 2;

        // 绘制主体
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(this.width, this.height);
        ctx.lineTo(0, this.height);
        ctx.closePath();
        ctx.fill();

        // 绘制细节
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(centerX - 5, 10, 10, 15);

        // 绘制引擎光效
        if (this.engineGlow > 0) {
            ctx.fillStyle = `rgba(0, 255, 255, ${this.engineGlow * 0.5})`;
            ctx.beginPath();
            ctx.moveTo(centerX - 10, this.height);
            ctx.lineTo(centerX + 10, this.height);
            ctx.lineTo(centerX, this.height + 20 * this.engineGlow);
            ctx.closePath();
            ctx.fill();
        }

        // 绘制轨迹粒子
        for (const particle of this.trailParticles) {
            ctx.globalAlpha = particle.opacity;
            ctx.fillStyle = particle.color;
            ctx.beginPath();
            ctx.arc(particle.x - this.x - centerX, particle.y - this.y - centerY,
                   particle.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 绘制护盾效果
        if (this.skills.shield.active && this.shieldEffect) {
            this.drawShield(ctx);
        }

        // 绘制无敌闪烁效果
        if (this.invincible) {
            const blink = Math.sin(Date.now() / 100) > 0;
            if (blink) {
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, this.width, this.height);
                ctx.globalAlpha = 1;
            }
        }
    }

    /**
     * 绘制护盾
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawShield(ctx) {
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        const radius = Math.max(this.width, this.height) / 2 + 10;
        const time = Date.now() / 1000;

        ctx.strokeStyle = GameConfig.SKILLS.SHIELD.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time * 3);

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // 绘制能量流动效果
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, time % (Math.PI * 2), (time + 1) % (Math.PI * 2));
        ctx.stroke();

        ctx.globalAlpha = 1;
    }

    /**
     * 激活能量护盾
     */
    activateShield() {
        const currentTime = Date.now();
        const skillConfig = GameConfig.SKILLS.SHIELD;

        if (currentTime < this.skills.shield.cooldownEnd) return false;
        if (this.energy < skillConfig.energyCost) return false;

        this.skills.shield.active = true;
        this.skills.shield.endTime = currentTime + skillConfig.duration * (1 + this.upgrades.shield * 0.5);
        this.skills.shield.cooldownEnd = currentTime + skillConfig.cooldown * (1 - this.upgrades.cooldown * 0.1);
        this.energy -= skillConfig.energyCost;
        this.invincible = true;

        // 创建护盾效果
        this.shieldEffect = {
            radius: Math.max(this.width, this.height) / 2 + 10,
            startTime: currentTime
        };

        this.emit('skillActivated', {
            skill: 'shield',
            duration: skillConfig.duration
        });

        return true;
    }

    /**
     * 停用能量护盾
     */
    deactivateShield() {
        this.skills.shield.active = false;
        this.invincible = false;
        this.shieldEffect = null;

        this.emit('skillDeactivated', {
            skill: 'shield'
        });
    }

    /**
     * 激活黑客攻击
     */
    activateHack() {
        const currentTime = Date.now();
        const skillConfig = GameConfig.SKILLS.HACK;

        if (currentTime < this.skills.hack.cooldownEnd) return false;
        if (this.energy < skillConfig.energyCost) return false;

        this.skills.hack.active = true;
        this.skills.hack.endTime = currentTime + skillConfig.duration;
        this.skills.hack.cooldownEnd = currentTime + skillConfig.cooldown * (1 - this.upgrades.cooldown * 0.1);
        this.energy -= skillConfig.energyCost;

        this.emit('skillActivated', {
            skill: 'hack',
            radius: skillConfig.radius,
            duration: skillConfig.duration
        });

        return true;
    }

    /**
     * 停用黑客攻击
     */
    deactivateHack() {
        this.skills.hack.active = false;

        this.emit('skillDeactivated', {
            skill: 'hack'
        });
    }

    /**
     * 激活EMP冲击
     */
    activateEMP() {
        const currentTime = Date.now();
        const skillConfig = GameConfig.SKILLS.EMP;

        if (currentTime < this.skills.emp.cooldownEnd) return false;
        if (this.energy < skillConfig.energyCost) return false;

        this.skills.emp.cooldownEnd = currentTime + skillConfig.cooldown * (1 - this.upgrades.cooldown * 0.1);
        this.energy -= skillConfig.energyCost;

        this.emit('skillActivated', {
            skill: 'emp',
            radius: skillConfig.radius,
            damage: skillConfig.damage
        });

        return true;
    }

    /**
     * 激活多重射击
     */
    activateMultiShot() {
        const currentTime = Date.now();
        const skillConfig = GameConfig.SKILLS.MULTI;

        if (currentTime < this.skills.multi.cooldownEnd) return false;
        if (this.energy < skillConfig.energyCost) return false;

        this.multiShot = true;
        this.multiShotEndTime = currentTime + skillConfig.duration;
        this.skills.multi.cooldownEnd = currentTime + skillConfig.cooldown * (1 - this.upgrades.cooldown * 0.1);
        this.energy -= skillConfig.energyCost;

        this.emit('skillActivated', {
            skill: 'multi',
            duration: skillConfig.duration,
            bulletCount: skillConfig.bulletCount
        });

        return true;
    }

    /**
     * 添加积分
     * @param {number} amount - 积分数量
     */
    addScore(amount) {
        this.score += amount;
        this.emit('scoreChanged', {
            score: this.score,
            delta: amount
        });
    }

    /**
     * 应用升级
     * @param {string} upgradeType - 升级类型
     */
    applyUpgrade(upgradeType) {
        if (this.upgrades[upgradeType] !== undefined) {
            const upgradeConfig = GameConfig.UPGRADES[upgradeType.toUpperCase()];
            if (this.upgrades[upgradeType] < upgradeConfig.maxLevel) {
                this.upgrades[upgradeType]++;

                // 应用升级效果
                switch (upgradeType) {
                    case 'damage':
                        this.bulletDamage = GameConfig.PLAYER.BULLET_DAMAGE *
                                          upgradeConfig.effect(this.upgrades.damage);
                        break;
                    case 'fireRate':
                        this.shootInterval = GameConfig.PLAYER.SHOOT_INTERVAL *
                                           upgradeConfig.effect(this.upgrades.fireRate);
                        break;
                    case 'health':
                        const healthRatio = this.health / this.maxHealth;
                        this.maxHealth = GameConfig.PLAYER.MAX_HEALTH *
                                       upgradeConfig.effect(this.upgrades.health);
                        this.health = this.maxHealth * healthRatio;
                        break;
                    case 'energy':
                        this.energyRegen = GameConfig.PLAYER.ENERGY_REGEN *
                                         upgradeConfig.effect(this.upgrades.energy);
                        break;
                }

                this.emit('upgradeApplied', {
                    type: upgradeType,
                    level: this.upgrades[upgradeType]
                });

                return true;
            }
        }
        return false;
    }

    /**
     * 重置玩家状态
     */
    reset() {
        this.health = this.maxHealth;
        this.energy = this.maxEnergy;
        this.score = 0;
        this.isAlive = true;
        this.active = true;
        this.invincible = false;
        this.invincibleTime = 0;
        this.multiShot = false;
        this.trailParticles = [];
        this.engineGlow = 0;

        // 重置技能冷却
        const currentTime = Date.now();
        for (const skill in this.skills) {
            this.skills[skill].active = false;
            this.skills[skill].endTime = 0;
            this.skills[skill].cooldownEnd = 0;
        }

        // 重置输入
        for (const key in this.input) {
            this.input[key] = false;
        }
    }

    /**
     * 获取技能冷却状态
     * @param {string} skillName - 技能名称
     * @returns {Object} 冷却状态
     */
    getSkillCooldown(skillName) {
        const skill = this.skills[skillName];
        if (!skill) return null;

        const currentTime = Date.now();
        const cooldownRemaining = Math.max(0, skill.cooldownEnd - currentTime);
        const cooldownTotal = GameConfig.SKILLS[skillName.toUpperCase()].cooldown *
                            (1 - this.upgrades.cooldown * 0.1);

        return {
            remaining: cooldownRemaining,
            total: cooldownTotal,
            percent: cooldownRemaining / cooldownTotal,
            ready: cooldownRemaining <= 0
        };
    }

    /**
     * 转换为字符串
     * @returns {string} 字符串表示
     */
    toString() {
        return `Player[${this.id}] HP: ${this.health}/${this.maxHealth} Score: ${this.score}`;
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Player;
} else {
    window.Player = Player;
}