/**
 * 子弹实体类
 * 继承自Entity，用于玩家和敌机的子弹
 */
class Bullet extends Entity {
    constructor(config = {}) {
        super({
            type: 'bullet',
            width: config.width || GameConfig.BULLET.WIDTH,
            height: config.height || GameConfig.BULLET.HEIGHT,
            color: config.color || GameConfig.BULLET.COLOR,
            glowColor: config.glowColor || GameConfig.BULLET.GLOW_COLOR,
            glowIntensity: config.glowIntensity || 0.8,
            speed: config.speed || 0,
            maxSpeed: config.maxSpeed || 20,
            health: 1, // 子弹只有1点生命值
            maxHealth: 1,
            collidable: true,
            collisionGroup: config.collisionGroup || 'bullet',
            collisionMask: config.collisionMask || [],
            lifetime: config.lifetime || 3000, // 3秒后自动消失
            ...config
        });

        // 子弹特有属性
        this.damage = config.damage || 10;
        this.piercing = config.piercing || 0; // 穿透次数
        this.piercedCount = 0;
        this.explosive = config.explosive || false;
        this.explosionRadius = config.explosionRadius || 50;
        this.homing = config.homing || false;
        this.homingStrength = config.homingStrength || 0.05;
        this.target = config.target || null;

        // 视觉效果
        this.trail = [];
        this.trailLength = config.trailLength || GameConfig.BULLET.TRAIL_LENGTH;
        this.trailFade = config.trailFade || GameConfig.BULLET.TRAIL_FADE;
        this.sparkleChance = config.sparkleChance || 0.1;
        this.pulseSpeed = config.pulseSpeed || 0;

        // 特殊效果
        this.effect = config.effect || null; // 'fire', 'ice', 'lightning', etc.
        this.effectDuration = config.effectDuration || 0;
    }

    /**
     * 更新子弹
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.active || !this.isAlive) return;

        // 更新父类
        super.update(deltaTime);

        // 更新制导
        if (this.homing && this.target && this.target.isAlive) {
            this.updateHoming(deltaTime);
        }

        // 更新轨迹
        this.updateTrail(deltaTime);

        // 更新视觉效果
        this.updateVisualEffects(deltaTime);

        // 检查边界
        this.checkBounds();

        // 添加火花效果
        if (Math.random() < this.sparkleChance * deltaTime * 60) {
            this.createSparkle();
        }
    }

    /**
     * 更新制导
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateHoming(deltaTime) {
        const targetCenter = this.target.getCenter();
        const selfCenter = this.getCenter();

        const dx = targetCenter.x - selfCenter.x;
        const dy = targetCenter.y - selfCenter.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            // 计算转向力
            const desiredVx = (dx / distance) * this.maxSpeed;
            const desiredVy = (dy / distance) * this.maxSpeed;

            const steerX = desiredVx - this.vx;
            const steerY = desiredVy - this.vy;

            // 应用制导力
            this.vx += steerX * this.homingStrength * deltaTime * 60;
            this.vy += steerY * this.homingStrength * deltaTime * 60;

            // 限制速度
            const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            if (currentSpeed > this.maxSpeed) {
                const ratio = this.maxSpeed / currentSpeed;
                this.vx *= ratio;
                this.vy *= ratio;
            }
        }
    }

    /**
     * 更新轨迹
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateTrail(deltaTime) {
        const center = this.getCenter();

        // 添加新的轨迹点
        this.trail.unshift({
            x: center.x,
            y: center.y,
            size: this.width / 2,
            opacity: 1,
            color: this.color
        });

        // 限制轨迹长度
        if (this.trail.length > this.trailLength) {
            this.trail.pop();
        }

        // 更新轨迹点透明度
        for (let i = 0; i < this.trail.length; i++) {
            const age = i / this.trail.length;
            this.trail[i].opacity = 1 - age;
            this.trail[i].size = (this.width / 2) * (1 - age * 0.5);
        }
    }

    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateVisualEffects(deltaTime) {
        // 脉冲效果
        if (this.pulseSpeed > 0) {
            const pulse = 0.5 + 0.5 * Math.sin(Date.now() * this.pulseSpeed);
            this.glowIntensity = 0.5 + pulse * 0.5;
        }

        // 特效持续时间
        if (this.effectDuration > 0) {
            this.effectDuration -= deltaTime * 1000;
            if (this.effectDuration <= 0) {
                this.effect = null;
            }
        }
    }

    /**
     * 检查边界
     */
    checkBounds() {
        // 如果移出屏幕，销毁子弹
        if (this.y < -this.height ||
            this.y > 600 + this.height ||
            this.x < -this.width ||
            this.x > 800 + this.width) {
            this.destroy();
            this.emit('outOfBounds');
        }
    }

    /**
     * 创建火花
     */
    createSparkle() {
        const center = this.getCenter();
        const angle = Math.atan2(this.vy, this.vx) + Math.PI; // 反向

        this.emit('createSparkle', {
            x: center.x + Math.cos(angle) * this.width / 2,
            y: center.y + Math.sin(angle) * this.height / 2,
            vx: Math.cos(angle + (Math.random() - 0.5) * 0.5) * 2,
            vy: Math.sin(angle + (Math.random() - 0.5) * 0.5) * 2,
            size: 1 + Math.random() * 2,
            color: this.color,
            lifetime: 200 + Math.random() * 100
        });
    }

    /**
     * 绘制子弹
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    draw(ctx) {
        const centerX = this.width / 2;
        const centerY = this.height / 2;

        // 绘制轨迹
        this.drawTrail(ctx);

        // 绘制子弹主体
        ctx.save();
        ctx.translate(this.x + centerX, this.y + centerY);

        // 根据速度方向旋转子弹
        const angle = Math.atan2(this.vy, this.vx);
        ctx.rotate(angle);

        // 绘制子弹形状
        this.drawBulletShape(ctx, centerX, centerY);

        // 绘制特效
        if (this.effect) {
            this.drawEffect(ctx, centerX, centerY);
        }

        ctx.restore();
    }

    /**
     * 绘制轨迹
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawTrail(ctx) {
        for (let i = this.trail.length - 1; i >= 0; i--) {
            const point = this.trail[i];

            ctx.globalAlpha = point.opacity;
            ctx.fillStyle = point.color;

            ctx.beginPath();
            ctx.arc(point.x, point.y, point.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    /**
     * 绘制子弹形状
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawBulletShape(ctx, centerX, centerY) {
        // 基础子弹形状 - 胶囊形
        const length = this.width;
        const radius = this.height / 2;

        // 主体
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, radius, Math.PI / 2, Math.PI * 3 / 2);
        ctx.arc(length - radius, 0, radius, Math.PI * 3 / 2, Math.PI / 2);
        ctx.closePath();
        ctx.fill();

        // 头部
        ctx.fillStyle = this.glowColor;
        ctx.beginPath();
        ctx.arc(length - radius, 0, radius * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // 能量核心
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(radius * 0.5, 0, radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 绘制特效
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawEffect(ctx, centerX, centerY) {
        const time = Date.now() / 1000;
        const length = this.width;
        const radius = this.height / 2;

        switch (this.effect) {
            case 'fire':
                // 火焰特效
                ctx.fillStyle = '#ff6600';
                for (let i = 0; i < 3; i++) {
                    const offset = Math.sin(time * 10 + i) * 2;
                    ctx.beginPath();
                    ctx.arc(length - radius + offset, offset, radius * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'ice':
                // 冰霜特效
                ctx.strokeStyle = '#00ffff';
                ctx.lineWidth = 2;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.arc(0, 0, radius + 2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                break;

            case 'lightning':
                // 闪电特效
                ctx.strokeStyle = '#ffff00';
                ctx.lineWidth = 1;
                for (let i = 0; i < 2; i++) {
                    const phase = time * 20 + i * Math.PI;
                    ctx.beginPath();
                    for (let j = 0; j < length; j += 5) {
                        const x = j;
                        const y = Math.sin(phase + j * 0.1) * 3;
                        if (j === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                }
                break;

            case 'plasma':
                // 等离子特效
                const pulse = 0.5 + 0.5 * Math.sin(time * 20);
                ctx.fillStyle = `rgba(255, 0, 255, ${pulse * 0.5})`;
                ctx.beginPath();
                ctx.arc(length - radius, 0, radius * (1 + pulse * 0.2), 0, Math.PI * 2);
                ctx.fill();
                break;
        }
    }

    /**
     * 受到伤害（重写以处理穿透）
     * @param {number} damage - 伤害值
     * @param {Entity} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        // 子弹通常不会被伤害，而是穿透或爆炸
        if (this.piercing > 0) {
            this.piercedCount++;
            if (this.piercedCount > this.piercing) {
                super.takeDamage(damage, source);
            } else {
                // 触发穿透事件
                this.emit('pierced', {
                    count: this.piercedCount,
                    max: this.piercing,
                    source
                });
            }
        } else {
            super.takeDamage(damage, source);
        }
    }

    /**
     * 碰撞处理
     * @param {Entity} other - 碰撞的实体
     */
    onCollision(other) {
        // 触发碰撞事件
        this.emit('collision', {
            other,
            bullet: this,
            damage: this.damage
        });

        // 如果是爆炸性子弹，触发爆炸
        if (this.explosive) {
            this.explode();
        }

        // 如果不是穿透性子弹，销毁
        if (this.piercing === 0 || this.piercedCount >= this.piercing) {
            this.destroy();
        }
    }

    /**
     * 爆炸
     */
    explode() {
        this.emit('explode', {
            x: this.x + this.width / 2,
            y: this.y + this.height / 2,
            radius: this.explosionRadius,
            damage: this.damage
        });
    }

    /**
     * 设置目标
     * @param {Entity} target - 目标实体
     */
    setTarget(target) {
        this.target = target;
        this.homing = true;
    }

    /**
     * 添加特效
     * @param {string} effect - 特效类型
     * @param {number} duration - 持续时间（毫秒）
     */
    addEffect(effect, duration = 0) {
        this.effect = effect;
        this.effectDuration = duration;
    }

    /**
     * 克隆子弹
     * @returns {Bullet} 克隆的子弹
     */
    clone() {
        const config = {
            width: this.width,
            height: this.height,
            color: this.color,
            glowColor: this.glowColor,
            glowIntensity: this.glowIntensity,
            speed: this.speed,
            damage: this.damage,
            piercing: this.piercing,
            explosive: this.explosive,
            explosionRadius: this.explosionRadius,
            homing: this.homing,
            homingStrength: this.homingStrength,
            target: this.target,
            trailLength: this.trailLength,
            trailFade: this.trailFade,
            sparkleChance: this.sparkleChance,
            pulseSpeed: this.pulseSpeed,
            effect: this.effect,
            effectDuration: this.effectDuration,
            collisionGroup: this.collisionGroup,
            collisionMask: [...this.collisionMask],
            x: this.x,
            y: this.y,
            vx: this.vx,
            vy: this.vy
        };

        return new Bullet(config);
    }

    /**
     * 转换为字符串
     * @returns {string} 字符串表示
     */
    toString() {
        return `Bullet[${this.id}] Damage: ${this.damage} Speed: ${this.speed.toFixed(1)}`;
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Bullet;
} else {
    window.Bullet = Bullet;
}