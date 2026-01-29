/**
 * 重型敌机
 * 继承自Enemy，具有高生命值和装甲
 */
class HeavyEnemy extends Enemy {
    constructor(config = {}) {
        super({
            type: 'heavy',
            behavior: 'straight',
            ...config
        });

        // 重型敌机特有属性
        this.armor = config.armor || 10; // 伤害减免
        this.shield = config.shield || 0; // 能量护盾
        this.maxShield = config.maxShield || 50;
        this.shieldRegen = config.shieldRegen || 1; // 每秒恢复
        this.shieldRegenDelay = 3000; // 护盾恢复延迟（毫秒）
        this.lastDamageTime = 0;

        // 攻击模式
        this.attackPhase = 0; // 0: 移动, 1: 准备攻击, 2: 攻击
        this.attackCooldown = 0;
        this.attackPattern = config.attackPattern || 'charge';

        // 视觉效果
        this.armorPlates = this.generateArmorPlates();
        this.shieldEffect = null;
        this.chargeEffect = 0;
    }

    /**
     * 生成装甲板位置
     * @returns {Array} 装甲板数组
     */
    generateArmorPlates() {
        const plates = [];
        const plateCount = 6;

        for (let i = 0; i < plateCount; i++) {
            const angle = (i / plateCount) * Math.PI * 2;
            const distance = Math.min(this.width, this.height) / 2 - 5;
            plates.push({
                x: Math.cos(angle) * distance,
                y: Math.sin(angle) * distance,
                width: 15,
                height: 8,
                angle: angle,
                health: 20,
                maxHealth: 20
            });
        }

        return plates;
    }

    /**
     * 更新重型敌机
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        // 更新父类
        super.update(deltaTime);

        // 更新护盾
        this.updateShield(deltaTime);

        // 更新攻击模式
        this.updateAttack(deltaTime);

        // 更新装甲板
        this.updateArmorPlates(deltaTime);

        // 更新视觉效果
        this.updateVisualEffects(deltaTime);
    }

    /**
     * 更新护盾
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateShield(deltaTime) {
        const currentTime = Date.now();

        // 护盾恢复
        if (this.shield < this.maxShield && currentTime - this.lastDamageTime > this.shieldRegenDelay) {
            this.shield = Math.min(this.maxShield, this.shield + this.shieldRegen * deltaTime);
        }

        // 更新护盾效果
        if (this.shield > 0) {
            if (!this.shieldEffect) {
                this.shieldEffect = {
                    intensity: 0.5,
                    pulseSpeed: 0.003
                };
            }
            this.shieldEffect.intensity = 0.3 + 0.2 * Math.sin(currentTime * this.shieldEffect.pulseSpeed);
        } else {
            this.shieldEffect = null;
        }
    }

    /**
     * 更新攻击模式
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateAttack(deltaTime) {
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime * 1000;
            return;
        }

        // 根据攻击模式更新
        switch (this.attackPattern) {
            case 'charge':
                this.updateChargeAttack(deltaTime);
                break;
            case 'mortar':
                this.updateMortarAttack(deltaTime);
                break;
            case 'beam':
                this.updateBeamAttack(deltaTime);
                break;
        }
    }

    /**
     * 更新冲锋攻击
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateChargeAttack(deltaTime) {
        if (!this.target || !this.target.isAlive) return;

        switch (this.attackPhase) {
            case 0: // 移动阶段
                if (this.y > 150) { // 到达指定位置
                    this.attackPhase = 1;
                    this.chargeEffect = 0;
                }
                break;

            case 1: // 准备阶段
                this.chargeEffect += deltaTime * 2;
                if (this.chargeEffect >= 1) {
                    this.attackPhase = 2;
                    this.chargeEffect = 1;

                    // 锁定目标方向
                    const targetCenter = this.target.getCenter();
                    const selfCenter = this.getCenter();
                    const dx = targetCenter.x - selfCenter.x;
                    const dy = targetCenter.y - selfCenter.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance > 0) {
                        this.vx = (dx / distance) * this.speed * 3; // 冲锋速度
                        this.vy = (dy / distance) * this.speed * 3;
                    }
                }
                break;

            case 2: // 攻击阶段
                this.chargeEffect -= deltaTime;
                if (this.chargeEffect <= 0 || this.y > 600) {
                    this.resetAttack();
                }
                break;
        }
    }

    /**
     * 更新迫击炮攻击
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateMortarAttack(deltaTime) {
        // 实现迫击炮攻击逻辑
        if (this.attackPhase === 0 && this.y > 200) {
            this.attackPhase = 1;
            this.attackCooldown = 1000; // 准备时间
        }

        if (this.attackPhase === 1 && this.attackCooldown <= 0) {
            this.fireMortar();
            this.attackPhase = 0;
            this.attackCooldown = 3000; // 攻击冷却
        }
    }

    /**
     * 更新光束攻击
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateBeamAttack(deltaTime) {
        // 实现光束攻击逻辑
        // 简化实现
    }

    /**
     * 发射迫击炮
     */
    fireMortar() {
        if (!this.target) return;

        const selfCenter = this.getCenter();
        const targetCenter = this.target.getCenter();

        // 计算抛物线轨迹
        const dx = targetCenter.x - selfCenter.x;
        const gravity = 0.1;
        const timeToTarget = 2; // 秒
        const requiredVy = (targetCenter.y - selfCenter.y) / timeToTarget - 0.5 * gravity * timeToTarget;

        this.emit('fireMortar', {
            x: selfCenter.x,
            y: selfCenter.y,
            vx: dx / timeToTarget,
            vy: requiredVy,
            damage: 30,
            explosionRadius: 60
        });
    }

    /**
     * 重置攻击
     */
    resetAttack() {
        this.attackPhase = 0;
        this.attackCooldown = 2000;
        this.chargeEffect = 0;
        this.vx = 0;
        this.vy = this.speed;
    }

    /**
     * 更新装甲板
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateArmorPlates(deltaTime) {
        // 移除被摧毁的装甲板
        for (let i = this.armorPlates.length - 1; i >= 0; i--) {
            if (this.armorPlates[i].health <= 0) {
                this.armorPlates.splice(i, 1);
                this.emit('armorDestroyed', { plateIndex: i });
            }
        }
    }

    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateVisualEffects(deltaTime) {
        // 更新冲锋效果
        if (this.chargeEffect > 0) {
            this.glowIntensity = 0.5 + this.chargeEffect * 0.5;
            this.glowColor = '#ff4444';
        } else {
            this.glowIntensity = 0.3;
            this.glowColor = this.typeConfig.color;
        }
    }

    /**
     * 绘制重型敌机
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    draw(ctx) {
        const centerX = this.width / 2;
        const centerY = this.height / 2;

        // 绘制生成效果
        if (this.spawnEffect) {
            const progress = (Date.now() - this.spawnTime) / 1000;
            ctx.globalAlpha = progress;
            ctx.scale(progress, progress);
        }

        // 绘制护盾
        if (this.shieldEffect) {
            this.drawShield(ctx, centerX, centerY);
        }

        // 绘制主体 - 圆形设计
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(centerX, centerY, Math.min(centerX, centerY) - 5, 0, Math.PI * 2);
        ctx.fill();

        // 绘制装甲板
        this.drawArmorPlates(ctx, centerX, centerY);

        // 绘制核心
        ctx.fillStyle = '#ff4444';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 12, 0, Math.PI * 2);
        ctx.fill();

        // 绘制细节
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 15, 0, Math.PI * 2);
        ctx.stroke();

        // 绘制冲锋效果
        if (this.chargeEffect > 0) {
            this.drawChargeEffect(ctx, centerX, centerY);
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

        // 绘制生命值条和护盾条
        this.drawHealthAndShieldBars(ctx);

        // 重置变换
        if (this.spawnEffect) {
            ctx.scale(1/progress, 1/progress);
            ctx.globalAlpha = 1;
        }
    }

    /**
     * 绘制护盾
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawShield(ctx, centerX, centerY) {
        const shieldRadius = Math.min(centerX, centerY) + 10;
        const time = Date.now() / 1000;

        ctx.strokeStyle = `rgba(0, 150, 255, ${this.shieldEffect.intensity})`;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.6;

        // 外圈护盾
        ctx.beginPath();
        ctx.arc(centerX, centerY, shieldRadius, 0, Math.PI * 2);
        ctx.stroke();

        // 能量流动效果
        ctx.beginPath();
        ctx.arc(centerX, centerY, shieldRadius,
               time % (Math.PI * 2), (time + 1.5) % (Math.PI * 2));
        ctx.stroke();

        ctx.globalAlpha = 1;
    }

    /**
     * 绘制装甲板
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawArmorPlates(ctx, centerX, centerY) {
        ctx.fillStyle = '#888888';
        ctx.strokeStyle = '#aaaaaa';
        ctx.lineWidth = 1;

        for (const plate of this.armorPlates) {
            ctx.save();
            ctx.translate(centerX + plate.x, centerY + plate.y);
            ctx.rotate(plate.angle);

            // 绘制装甲板
            ctx.fillRect(-plate.width / 2, -plate.height / 2, plate.width, plate.height);
            ctx.strokeRect(-plate.width / 2, -plate.height / 2, plate.width, plate.height);

            // 绘制装甲板生命值
            if (plate.health < plate.maxHealth) {
                const healthPercent = plate.health / plate.maxHealth;
                ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' :
                               healthPercent > 0.2 ? '#ffff00' : '#ff0000';
                ctx.fillRect(-plate.width / 2 + 1, -plate.height / 2 + 1,
                           (plate.width - 2) * healthPercent, 2);
            }

            ctx.restore();
            ctx.fillStyle = '#888888'; // 重置颜色
        }
    }

    /**
     * 绘制冲锋效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawChargeEffect(ctx, centerX, centerY) {
        const effectRadius = Math.min(centerX, centerY) + 15 + this.chargeEffect * 20;

        // 冲锋光环
        ctx.strokeStyle = `rgba(255, 100, 100, ${0.7 * this.chargeEffect})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, effectRadius, 0, Math.PI * 2);
        ctx.stroke();

        // 能量聚集效果
        ctx.fillStyle = `rgba(255, 50, 50, ${0.5 * this.chargeEffect})`;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2 + Date.now() / 200;
            const distance = effectRadius * (0.8 + 0.2 * Math.sin(Date.now() / 100 + i));
            const x = centerX + Math.cos(angle) * distance;
            const y = centerY + Math.sin(angle) * distance;

            ctx.beginPath();
            ctx.arc(x, y, 3 + 2 * this.chargeEffect, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    /**
     * 绘制生命值和护盾条
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawHealthAndShieldBars(ctx) {
        const barWidth = this.width;
        const barHeight = 4;
        const barSpacing = 2;
        const totalHeight = (this.shield > 0 ? 2 : 1) * (barHeight + barSpacing);
        const startY = -10 - totalHeight;

        // 护盾条
        if (this.shield > 0) {
            const shieldPercent = this.shield / this.maxShield;

            // 背景
            ctx.fillStyle = 'rgba(0, 100, 200, 0.3)';
            ctx.fillRect(0, startY, barWidth, barHeight);

            // 护盾值
            ctx.fillStyle = 'rgba(0, 150, 255, 0.8)';
            ctx.fillRect(0, startY, barWidth * shieldPercent, barHeight);

            // 边框
            ctx.strokeStyle = 'rgba(0, 200, 255, 0.8)';
            ctx.lineWidth = 1;
            ctx.strokeRect(0, startY, barWidth, barHeight);
        }

        // 生命值条
        const healthY = startY + (this.shield > 0 ? barHeight + barSpacing : 0);
        const healthPercent = this.health / this.maxHealth;

        // 背景
        ctx.fillStyle = '#333333';
        ctx.fillRect(0, healthY, barWidth, barHeight);

        // 生命值
        let healthColor;
        if (healthPercent > 0.6) healthColor = '#00ff00';
        else if (healthPercent > 0.3) healthColor = '#ffff00';
        else healthColor = '#ff0000';

        ctx.fillStyle = healthColor;
        ctx.fillRect(0, healthY, barWidth * healthPercent, barHeight);

        // 边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, healthY, barWidth, barHeight);
    }

    /**
     * 受到伤害（重写以处理装甲和护盾）
     * @param {number} damage - 伤害值
     * @param {Entity} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        this.lastDamageTime = Date.now();

        let actualDamage = damage;

        // 先计算护盾伤害
        if (this.shield > 0) {
            const shieldDamage = Math.min(this.shield, damage);
            this.shield -= shieldDamage;
            actualDamage -= shieldDamage;

            // 护盾被击破效果
            if (this.shield <= 0 && shieldDamage > 0) {
                this.emit('shieldBroken');
            }
        }

        // 应用装甲减免
        if (actualDamage > 0) {
            actualDamage = Math.max(1, actualDamage - this.armor);

            // 随机命中装甲板
            if (this.armorPlates.length > 0 && Math.random() < 0.7) {
                const plateIndex = Math.floor(Math.random() * this.armorPlates.length);
                const plate = this.armorPlates[plateIndex];
                const plateDamage = Math.min(plate.health, actualDamage * 0.5);
                plate.health -= plateDamage;
                actualDamage -= plateDamage;

                this.emit('armorHit', {
                    plateIndex,
                    damage: plateDamage,
                    remainingHealth: plate.health
                });
            }
        }

        // 剩余伤害作用于生命值
        if (actualDamage > 0) {
            super.takeDamage(actualDamage, source);
        } else if (damage > 0) {
            // 触发被击中事件（即使没有造成生命值伤害）
            this.emit('hit', {
                damage,
                actualDamage: 0,
                source,
                blockedBy: this.shield > 0 ? 'shield' : 'armor'
            });
        }
    }

    /**
     * 死亡（重写以增强效果）
     * @param {Entity} killer - 击杀者
     */
    die(killer = null) {
        // 触发重型敌机死亡效果
        this.emit('heavyEnemyDied', {
            enemy: this,
            killer,
            score: this.scoreValue,
            position: this.getCenter(),
            armorPlates: this.armorPlates.length
        });

        // 调用父类方法
        super.die(killer);
    }

    /**
     * 克隆重型敌机
     * @returns {HeavyEnemy} 克隆的敌机
     */
    clone() {
        const config = {
            armor: this.armor,
            shield: this.shield,
            maxShield: this.maxShield,
            shieldRegen: this.shieldRegen,
            attackPattern: this.attackPattern,
            x: this.x,
            y: this.y,
            health: this.health,
            maxHealth: this.maxHealth,
            difficultyMultiplier: this.difficultyMultiplier
        };

        return new HeavyEnemy(config);
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HeavyEnemy;
} else {
    window.HeavyEnemy = HeavyEnemy;
}