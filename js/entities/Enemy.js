/**
 * 敌机基类
 * 继承自Entity，包含敌机特有功能
 */
class Enemy extends Entity {
    constructor(config = {}) {
        const enemyType = config.type || 'fast';
        const typeConfig = GameConfig.ENEMY_TYPES[enemyType.toUpperCase()] || GameConfig.ENEMY_TYPES.FAST;

        super({
            type: 'enemy',
            tag: `enemy_${enemyType}`,
            width: typeConfig.width,
            height: typeConfig.height,
            color: typeConfig.color,
            glowColor: typeConfig.color,
            glowIntensity: 0.5,
            health: typeConfig.health,
            maxHealth: typeConfig.health,
            speed: typeConfig.speed,
            collisionGroup: 'enemy',
            collisionMask: ['player', 'player_bullet'],
            ...config
        });

        // 敌机类型特定属性
        this.enemyType = enemyType;
        this.typeConfig = typeConfig;
        this.behavior = config.behavior || typeConfig.behavior;
        this.scoreValue = config.score || typeConfig.score;

        // 移动模式
        this.movePattern = config.movePattern || 'straight';
        this.moveTime = 0;
        this.amplitude = config.amplitude || 50; // 正弦波幅度
        this.frequency = config.frequency || 0.01; // 正弦波频率

        // 射击相关（针对发射型敌机）
        this.canShoot = enemyType === 'shooter';
        this.shootInterval = typeConfig.shootInterval || 2000;
        this.lastShootTime = 0;
        this.bulletSpeed = typeConfig.bulletSpeed || 4;
        this.bulletDamage = typeConfig.bulletDamage || 15;

        // 目标追踪
        this.target = config.target || null;
        this.trackingSpeed = config.trackingSpeed || 0.05;

        // 视觉效果
        this.hitEffectTime = 0;
        this.trailParticles = [];
        this.spawnEffect = true;
        this.spawnTime = Date.now();

        // 难度调整
        this.difficultyMultiplier = config.difficultyMultiplier || 1;
        this.applyDifficulty();
    }

    /**
     * 应用难度调整
     */
    applyDifficulty() {
        this.health *= this.difficultyMultiplier;
        this.maxHealth = this.health;
        this.speed *= this.difficultyMultiplier;
        this.scoreValue = Math.floor(this.scoreValue * this.difficultyMultiplier);
    }

    /**
     * 更新敌机
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.active || !this.isAlive) return;

        // 更新父类
        super.update(deltaTime);

        // 更新移动模式
        this.updateMovement(deltaTime);

        // 更新射击
        this.updateShooting(deltaTime);

        // 更新视觉效果
        this.updateVisualEffects(deltaTime);

        // 检查是否移出屏幕
        this.checkBounds();

        // 更新生成效果
        if (this.spawnEffect && Date.now() - this.spawnTime > 1000) {
            this.spawnEffect = false;
        }
    }

    /**
     * 更新移动模式
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateMovement(deltaTime) {
        this.moveTime += deltaTime * 60;

        switch (this.behavior) {
            case 'sine':
                this.sineWaveMovement(deltaTime);
                break;
            case 'circle':
                this.circleMovement(deltaTime);
                break;
            case 'zigzag':
                this.zigzagMovement(deltaTime);
                break;
            case 'targeted':
                this.targetedMovement(deltaTime);
                break;
            case 'shooter':
                this.shooterMovement(deltaTime);
                break;
            default:
                this.straightMovement(deltaTime);
        }
    }

    /**
     * 直线移动
     * @param {number} deltaTime - 时间增量（秒）
     */
    straightMovement(deltaTime) {
        this.vy = this.speed;
    }

    /**
     * 正弦波移动
     * @param {number} deltaTime - 时间增量（秒）
     */
    sineWaveMovement(deltaTime) {
        this.vy = this.speed;
        this.vx = Math.sin(this.moveTime * this.frequency) * this.amplitude * this.frequency;
    }

    /**
     * 圆形移动
     * @param {number} deltaTime - 时间增量（秒）
     */
    circleMovement(deltaTime) {
        const radius = 100;
        const angularSpeed = 0.02;

        this.x = 400 + Math.cos(this.moveTime * angularSpeed) * radius;
        this.y += this.speed * 0.5;
    }

    /**
     * 之字形移动
     * @param {number} deltaTime - 时间增量（秒）
     */
    zigzagMovement(deltaTime) {
        this.vy = this.speed;

        if (this.moveTime % 60 < 30) {
            this.vx = this.speed * 0.5;
        } else {
            this.vx = -this.speed * 0.5;
        }
    }

    /**
     * 目标追踪移动
     * @param {number} deltaTime - 时间增量（秒）
     */
    targetedMovement(deltaTime) {
        if (!this.target || !this.target.isAlive) {
            this.straightMovement(deltaTime);
            return;
        }

        const targetCenter = this.target.getCenter();
        const selfCenter = this.getCenter();

        const dx = targetCenter.x - selfCenter.x;
        const dy = targetCenter.y - selfCenter.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            this.vx = (dx / distance) * this.speed;
            this.vy = (dy / distance) * this.speed;
        }
    }

    /**
     * 发射型敌机移动
     * @param {number} deltaTime - 时间增量（秒）
     */
    shooterMovement(deltaTime) {
        this.vy = this.speed * 0.5;

        // 在水平方向缓慢移动
        this.vx = Math.sin(this.moveTime * 0.01) * this.speed * 0.3;
    }

    /**
     * 更新射击
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateShooting(deltaTime) {
        if (!this.canShoot) return;

        const currentTime = Date.now();
        if (currentTime - this.lastShootTime >= this.shootInterval) {
            this.shoot();
            this.lastShootTime = currentTime;
        }
    }

    /**
     * 射击
     */
    shoot() {
        if (!this.target || !this.target.isAlive) return;

        const selfCenter = this.getCenter();
        const targetCenter = this.target.getCenter();

        const dx = targetCenter.x - selfCenter.x;
        const dy = targetCenter.y - selfCenter.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance === 0) return;

        const bulletConfig = {
            x: selfCenter.x - 10,
            y: selfCenter.y + this.height / 2,
            vx: (dx / distance) * this.bulletSpeed,
            vy: (dy / distance) * this.bulletSpeed,
            damage: this.bulletDamage,
            color: this.typeConfig.color,
            glowColor: this.typeConfig.color,
            glowIntensity: 0.7,
            collisionGroup: 'enemy_bullet',
            collisionMask: ['player'],
            lifetime: 3000 // 3秒后自动消失
        };

        // 触发创建子弹事件
        this.emit('shoot', bulletConfig);
    }

    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateVisualEffects(deltaTime) {
        // 更新击中效果
        if (this.hitEffectTime > 0) {
            this.hitEffectTime -= deltaTime * 1000;
            this.color = this.hitEffectTime > 0 ? '#ffffff' : this.typeConfig.color;
        }

        // 创建轨迹粒子
        if (Math.random() < 0.2) {
            this.createTrailParticle();
        }

        // 更新轨迹粒子
        for (let i = this.trailParticles.length - 1; i >= 0; i--) {
            const particle = this.trailParticles[i];
            particle.lifetime -= deltaTime * 1000;
            particle.opacity = particle.lifetime / 300;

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
            x: center.x + (Math.random() - 0.5) * 5,
            y: this.y + this.height,
            size: 2 + Math.random() * 3,
            color: this.typeConfig.color,
            speed: this.speed * 0.5,
            lifetime: 300,
            opacity: 0.7
        });
    }

    /**
     * 检查边界
     */
    checkBounds() {
        // 如果移出屏幕底部，销毁敌机
        if (this.y > 600) { // 临时值，实际应从游戏实例获取
            this.destroy();
            this.emit('outOfBounds');
        }
    }

    /**
     * 绘制敌机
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

        // 绘制主体
        ctx.fillStyle = this.color;

        switch (this.enemyType) {
            case 'fast':
                this.drawFastEnemy(ctx, centerX, centerY);
                break;
            case 'heavy':
                this.drawHeavyEnemy(ctx, centerX, centerY);
                break;
            case 'shooter':
                this.drawShooterEnemy(ctx, centerX, centerY);
                break;
            default:
                this.drawBasicEnemy(ctx, centerX, centerY);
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
    }

    /**
     * 绘制快速型敌机
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawFastEnemy(ctx, centerX, centerY) {
        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(this.width, this.height);
        ctx.lineTo(0, this.height);
        ctx.closePath();
        ctx.fill();

        // 绘制细节
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(centerX - 3, 5, 6, 10);
    }

    /**
     * 绘制重型敌机
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawHeavyEnemy(ctx, centerX, centerY) {
        // 主体
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, centerX, centerY, 0, 0, Math.PI * 2);
        ctx.fill();

        // 装甲板
        ctx.fillStyle = '#ff8888';
        ctx.fillRect(10, 10, this.width - 20, 10);
        ctx.fillRect(10, this.height - 20, this.width - 20, 10);
        ctx.fillRect(10, 10, 10, this.height - 20);
        ctx.fillRect(this.width - 20, 10, 10, this.height - 20);
    }

    /**
     * 绘制发射型敌机
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawShooterEnemy(ctx, centerX, centerY) {
        // 主体
        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(this.width, centerY);
        ctx.lineTo(centerX, this.height);
        ctx.lineTo(0, centerY);
        ctx.closePath();
        ctx.fill();

        // 炮塔
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 10, 0, Math.PI * 2);
        ctx.fill();

        // 炮管
        if (this.target && this.target.isAlive) {
            const targetCenter = this.target.getCenter();
            const selfCenter = this.getCenter();
            const angle = Math.atan2(
                targetCenter.y - selfCenter.y,
                targetCenter.x - selfCenter.x
            );

            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(
                centerX + Math.cos(angle) * 20,
                centerY + Math.sin(angle) * 20
            );
            ctx.stroke();
        }
    }

    /**
     * 绘制基础敌机
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawBasicEnemy(ctx, centerX, centerY) {
        ctx.fillRect(0, 0, this.width, this.height);

        // 绘制十字线
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(centerX, this.height);
        ctx.moveTo(0, centerY);
        ctx.lineTo(this.width, centerY);
        ctx.stroke();
    }

    /**
     * 绘制生命值条
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawHealthBar(ctx) {
        const barWidth = this.width;
        const barHeight = 4;
        const barX = 0;
        const barY = -10;

        // 背景
        ctx.fillStyle = '#333333';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // 生命值
        const healthPercent = this.health / this.maxHealth;
        let healthColor;
        if (healthPercent > 0.6) healthColor = '#00ff00';
        else if (healthPercent > 0.3) healthColor = '#ffff00';
        else healthColor = '#ff0000';

        ctx.fillStyle = healthColor;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

        // 边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    /**
     * 受到伤害
     * @param {number} damage - 伤害值
     * @param {Entity} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        super.takeDamage(damage, source);

        // 显示击中效果
        this.hitEffectTime = 100;

        // 触发击中事件
        this.emit('hit', {
            damage,
            source,
            remainingHealth: this.health
        });
    }

    /**
     * 死亡
     * @param {Entity} killer - 击杀者
     */
    die(killer = null) {
        super.die(killer);

        // 如果被玩家击杀，给玩家加分
        if (killer && killer.type === 'player') {
            killer.addScore(this.scoreValue);
        }

        // 触发死亡事件（用于爆炸效果等）
        this.emit('enemyDied', {
            enemy: this,
            killer,
            score: this.scoreValue,
            position: this.getCenter()
        });
    }

    /**
     * 设置目标
     * @param {Entity} target - 目标实体
     */
    setTarget(target) {
        this.target = target;
    }

    /**
     * 克隆敌机
     * @returns {Enemy} 克隆的敌机
     */
    clone() {
        const config = {
            type: this.enemyType,
            behavior: this.behavior,
            amplitude: this.amplitude,
            frequency: this.frequency,
            target: this.target,
            difficultyMultiplier: this.difficultyMultiplier,
            x: this.x,
            y: this.y,
            health: this.health,
            maxHealth: this.maxHealth
        };

        return new Enemy(config);
    }

    /**
     * 转换为字符串
     * @returns {string} 字符串表示
     */
    toString() {
        return `Enemy[${this.id}](${this.enemyType}) HP: ${this.health}/${this.maxHealth} Score: ${this.scoreValue}`;
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Enemy;
} else {
    window.Enemy = Enemy;
}