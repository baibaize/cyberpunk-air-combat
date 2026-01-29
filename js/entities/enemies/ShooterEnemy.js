/**
 * 发射型敌机
 * 继承自Enemy，具有远程攻击能力
 */
class ShooterEnemy extends Enemy {
    constructor(config = {}) {
        super({
            type: 'shooter',
            behavior: 'shooter',
            ...config
        });

        // 发射型敌机特有属性
        this.bulletPattern = config.bulletPattern || 'single'; // single, spread, burst
        this.burstCount = config.burstCount || 3;
        this.burstDelay = config.burstDelay || 200; // 毫秒
        this.burstIndex = 0;
        this.burstCooldown = 0;

        this.spreadAngle = config.spreadAngle || 30; // 度
        this.homingBullets = config.homingBullets || false;
        this.homingStrength = config.homingStrength || 0.05;

        // 瞄准系统
        this.aimAccuracy = config.aimAccuracy || 0.8; // 0-1，1为完美瞄准
        this.leadTarget = config.leadTarget || true; // 是否预测目标移动
        this.aimTime = 0;
        this.lockedOn = false;

        // 视觉效果
        this.turretAngle = 0;
        this.aimingEffect = null;
        this.muzzleFlash = null;
        this.muzzleFlashTime = 0;
    }

    /**
     * 更新发射型敌机
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        // 更新父类
        super.update(deltaTime);

        // 更新瞄准
        this.updateAiming(deltaTime);

        // 更新连发
        this.updateBurst(deltaTime);

        // 更新视觉效果
        this.updateVisualEffects(deltaTime);
    }

    /**
     * 更新瞄准
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateAiming(deltaTime) {
        if (!this.target || !this.target.isAlive) {
            this.lockedOn = false;
            this.aimTime = 0;
            return;
        }

        const targetCenter = this.target.getCenter();
        const selfCenter = this.getCenter();

        // 计算目标方向
        let dx = targetCenter.x - selfCenter.x;
        let dy = targetCenter.y - selfCenter.y;

        // 预测目标移动（如果启用）
        if (this.leadTarget && this.target.vx !== undefined && this.target.vy !== undefined) {
            const distance = Math.sqrt(dx * dx + dy * dy);
            const timeToTarget = distance / this.bulletSpeed;
            dx += this.target.vx * timeToTarget;
            dy += this.target.vy * timeToTarget;
        }

        // 计算目标角度
        const targetAngle = Math.atan2(dy, dx);

        // 添加瞄准误差
        let aimAngle = targetAngle;
        if (this.aimAccuracy < 1) {
            const maxError = (1 - this.aimAccuracy) * Math.PI / 4;
            aimAngle += (Math.random() * 2 - 1) * maxError;
        }

        // 平滑旋转炮塔
        const angleDiff = aimAngle - this.turretAngle;
        const maxRotation = Math.PI * deltaTime; // 每秒180度
        this.turretAngle += Math.max(-maxRotation, Math.min(maxRotation, angleDiff));

        // 更新瞄准时间
        const angleError = Math.abs(angleDiff);
        if (angleError < 0.1) { // 约5.7度
            this.aimTime += deltaTime * 1000;
            if (this.aimTime > 500 && !this.lockedOn) { // 瞄准0.5秒后锁定
                this.lockedOn = true;
                this.emit('lockedOn');
            }
        } else {
            this.aimTime = Math.max(0, this.aimTime - deltaTime * 1000);
            this.lockedOn = false;
        }
    }

    /**
     * 更新连发
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateBurst(deltaTime) {
        if (this.burstCooldown > 0) {
            this.burstCooldown -= deltaTime * 1000;
        }

        // 检查是否可以开始新的连发
        if (this.burstIndex === 0 && this.lockedOn && this.burstCooldown <= 0) {
            this.startBurst();
        }

        // 执行连发
        if (this.burstIndex > 0) {
            const currentTime = Date.now();
            if (currentTime - this.lastShootTime >= this.burstDelay) {
                this.shoot();
                this.lastShootTime = currentTime;
                this.burstIndex--;

                if (this.burstIndex === 0) {
                    this.burstCooldown = this.shootInterval;
                }
            }
        }
    }

    /**
     * 开始连发
     */
    startBurst() {
        this.burstIndex = this.burstCount;
        this.lastShootTime = Date.now() - this.burstDelay; // 立即发射第一发

        // 触发连发开始事件
        this.emit('burstStart', {
            count: this.burstCount,
            delay: this.burstDelay
        });
    }

    /**
     * 射击（重写以支持不同弹幕模式）
     */
    shoot() {
        if (!this.target || !this.target.isAlive) return;

        const selfCenter = this.getCenter();

        switch (this.bulletPattern) {
            case 'single':
                this.fireSingleBullet(selfCenter);
                break;
            case 'spread':
                this.fireSpreadBullets(selfCenter);
                break;
            case 'burst':
                this.fireBurstBullets(selfCenter);
                break;
            case 'circle':
                this.fireCircleBullets(selfCenter);
                break;
        }

        // 显示枪口火焰
        this.showMuzzleFlash();

        // 触发射击事件
        this.emit('shooterFired', {
            pattern: this.bulletPattern,
            burstIndex: this.burstCount - this.burstIndex
        });
    }

    /**
     * 发射单发子弹
     * @param {Object} position - 发射位置
     */
    fireSingleBullet(position) {
        const bulletConfig = {
            x: position.x - 5,
            y: position.y + this.height / 2,
            vx: Math.cos(this.turretAngle) * this.bulletSpeed,
            vy: Math.sin(this.turretAngle) * this.bulletSpeed,
            damage: this.bulletDamage,
            color: this.typeConfig.color,
            glowColor: this.typeConfig.color,
            glowIntensity: 0.8,
            collisionGroup: 'enemy_bullet',
            collisionMask: ['player'],
            lifetime: 4000,
            homing: this.homingBullets,
            homingStrength: this.homingStrength,
            target: this.target
        };

        this.emit('createBullet', bulletConfig);
    }

    /**
     * 发射散射子弹
     * @param {Object} position - 发射位置
     */
    fireSpreadBullets(position) {
        const bulletCount = 5;
        const spreadRad = this.spreadAngle * (Math.PI / 180);
        const angleStep = spreadRad / (bulletCount - 1);
        const startAngle = this.turretAngle - spreadRad / 2;

        for (let i = 0; i < bulletCount; i++) {
            const angle = startAngle + i * angleStep;
            const bulletConfig = {
                x: position.x - 5,
                y: position.y + this.height / 2,
                vx: Math.cos(angle) * this.bulletSpeed * 0.8,
                vy: Math.sin(angle) * this.bulletSpeed * 0.8,
                damage: this.bulletDamage * 0.7,
                color: this.typeConfig.color,
                glowColor: this.typeConfig.color,
                glowIntensity: 0.7,
                collisionGroup: 'enemy_bullet',
                collisionMask: ['player'],
                lifetime: 3000
            };

            this.emit('createBullet', bulletConfig);
        }
    }

    /**
     * 发射连发子弹
     * @param {Object} position - 发射位置
     */
    fireBurstBullets(position) {
        // 连发模式已经在updateBurst中处理
        this.fireSingleBullet(position);
    }

    /**
     * 发射圆形弹幕
     * @param {Object} position - 发射位置
     */
    fireCircleBullets(position) {
        const bulletCount = 8;
        const angleStep = (Math.PI * 2) / bulletCount;

        for (let i = 0; i < bulletCount; i++) {
            const angle = i * angleStep;
            const bulletConfig = {
                x: position.x - 5,
                y: position.y + this.height / 2,
                vx: Math.cos(angle) * this.bulletSpeed * 0.6,
                vy: Math.sin(angle) * this.bulletSpeed * 0.6,
                damage: this.bulletDamage * 0.5,
                color: this.typeConfig.color,
                glowColor: this.typeConfig.color,
                glowIntensity: 0.6,
                collisionGroup: 'enemy_bullet',
                collisionMask: ['player'],
                lifetime: 2500
            };

            this.emit('createBullet', bulletConfig);
        }
    }

    /**
     * 显示枪口火焰
     */
    showMuzzleFlash() {
        const flashDistance = 25;
        const flashX = Math.cos(this.turretAngle) * flashDistance;
        const flashY = Math.sin(this.turretAngle) * flashDistance;

        this.muzzleFlash = {
            x: flashX,
            y: flashY,
            size: 15,
            maxSize: 20,
            time: 0,
            duration: 100 // 毫秒
        };
        this.muzzleFlashTime = Date.now();
    }

    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateVisualEffects(deltaTime) {
        // 更新枪口火焰
        if (this.muzzleFlash) {
            const elapsed = Date.now() - this.muzzleFlashTime;
            const progress = elapsed / this.muzzleFlash.duration;

            if (progress >= 1) {
                this.muzzleFlash = null;
            } else {
                this.muzzleFlash.size = this.muzzleFlash.maxSize * (1 - progress);
            }
        }

        // 更新瞄准效果
        if (this.lockedOn) {
            if (!this.aimingEffect) {
                this.aimingEffect = {
                    intensity: 0,
                    pulseSpeed: 0.01
                };
            }
            this.aimingEffect.intensity = 0.5 + 0.3 * Math.sin(Date.now() * this.aimingEffect.pulseSpeed);
        } else {
            this.aimingEffect = null;
        }

        // 根据瞄准状态更新颜色
        if (this.lockedOn) {
            this.glowColor = '#ff0000';
            this.glowIntensity = 0.8;
        } else if (this.aimTime > 0) {
            const aimProgress = this.aimTime / 500; // 0-1
            this.glowColor = this.interpolateColor(
                this.typeConfig.color,
                '#ff0000',
                aimProgress
            );
            this.glowIntensity = 0.3 + 0.5 * aimProgress;
        } else {
            this.glowColor = this.typeConfig.color;
            this.glowIntensity = 0.3;
        }
    }

    /**
     * 插值颜色
     * @param {string} color1 - 起始颜色
     * @param {string} color2 - 结束颜色
     * @param {number} t - 插值系数 (0-1)
     * @returns {string} 插值后的颜色
     */
    interpolateColor(color1, color2, t) {
        // 简化实现，实际应该解析十六进制颜色
        return t < 0.5 ? color1 : color2;
    }

    /**
     * 绘制发射型敌机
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

        // 绘制主体 - 菱形设计
        ctx.fillStyle = this.color;

        // 主体
        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(this.width, centerY);
        ctx.lineTo(centerX, this.height);
        ctx.lineTo(0, centerY);
        ctx.closePath();
        ctx.fill();

        // 绘制炮塔
        this.drawTurret(ctx, centerX, centerY);

        // 绘制瞄准效果
        if (this.aimingEffect) {
            this.drawAimingEffect(ctx, centerX, centerY);
        }

        // 绘制枪口火焰
        if (this.muzzleFlash) {
            this.drawMuzzleFlash(ctx, centerX, centerY);
        }

        // 绘制锁定指示器
        if (this.lockedOn) {
            this.drawLockIndicator(ctx, centerX, centerY);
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

        // 绘制生命值条
        if (this.health < this.maxHealth) {
            this.drawHealthBar(ctx);
        }

        // 重置变换
        if (this.spawnEffect) {
            ctx.scale(1/progress, 1/progress);
            ctx.globalAlpha = 1;
        }
    }

    /**
     * 绘制炮塔
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawTurret(ctx, centerX, centerY) {
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(this.turretAngle);

        // 炮塔底座
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        // 炮管
        ctx.fillStyle = '#666666';
        ctx.fillRect(-3, -5, 20, 10);

        // 炮管细节
        ctx.fillStyle = '#888888';
        ctx.fillRect(15, -3, 5, 6);

        ctx.restore();
    }

    /**
     * 绘制瞄准效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawAimingEffect(ctx, centerX, centerY) {
        const aimLength = 60;
        const aimEndX = centerX + Math.cos(this.turretAngle) * aimLength;
        const aimEndY = centerY + Math.sin(this.turretAngle) * aimLength;

        // 瞄准线
        ctx.strokeStyle = `rgba(255, 0, 0, ${0.3 + 0.2 * this.aimingEffect.intensity})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(aimEndX, aimEndY);
        ctx.stroke();
        ctx.setLineDash([]);

        // 瞄准点
        ctx.fillStyle = `rgba(255, 0, 0, ${0.5 * this.aimingEffect.intensity})`;
        ctx.beginPath();
        ctx.arc(aimEndX, aimEndY, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 绘制枪口火焰
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawMuzzleFlash(ctx, centerX, centerY) {
        const flashX = centerX + this.muzzleFlash.x;
        const flashY = centerY + this.muzzleFlash.y;

        // 火焰核心
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(flashX, flashY, this.muzzleFlash.size * 0.6, 0, Math.PI * 2);
        ctx.fill();

        // 火焰外圈
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.arc(flashX, flashY, this.muzzleFlash.size, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 绘制锁定指示器
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawLockIndicator(ctx, centerX, centerY) {
        const time = Date.now() / 1000;
        const radius = 25 + 5 * Math.sin(time * 5);

        // 锁定环
        ctx.strokeStyle = `rgba(255, 0, 0, ${0.7})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // 扫描线
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, time % (Math.PI * 2), (time + 0.5) % (Math.PI * 2));
        ctx.stroke();

        // 中心点
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 受到伤害（重写以增加反应）
     * @param {number} damage - 伤害值
     * @param {Entity} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        super.takeDamage(damage, source);

        // 受到伤害时中断瞄准
        if (this.aimTime > 0) {
            this.aimTime = Math.max(0, this.aimTime - 200); // 减少0.2秒瞄准时间
            this.lockedOn = false;

            // 触发瞄准中断事件
            this.emit('aimInterrupted', {
                damage,
                source
            });
        }
    }

    /**
     * 死亡（重写以增强效果）
     * @param {Entity} killer - 击杀者
     */
    die(killer = null) {
        // 触发发射型敌机死亡效果
        this.emit('shooterEnemyDied', {
            enemy: this,
            killer,
            score: this.scoreValue,
            position: this.getCenter(),
            wasLocked: this.lockedOn
        });

        // 调用父类方法
        super.die(killer);
    }

    /**
     * 克隆发射型敌机
     * @returns {ShooterEnemy} 克隆的敌机
     */
    clone() {
        const config = {
            bulletPattern: this.bulletPattern,
            burstCount: this.burstCount,
            burstDelay: this.burstDelay,
            spreadAngle: this.spreadAngle,
            homingBullets: this.homingBullets,
            homingStrength: this.homingStrength,
            aimAccuracy: this.aimAccuracy,
            leadTarget: this.leadTarget,
            x: this.x,
            y: this.y,
            health: this.health,
            maxHealth: this.maxHealth,
            difficultyMultiplier: this.difficultyMultiplier
        };

        return new ShooterEnemy(config);
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ShooterEnemy;
} else {
    window.ShooterEnemy = ShooterEnemy;
}