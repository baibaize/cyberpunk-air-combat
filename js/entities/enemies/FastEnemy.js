/**
 * 快速型敌机
 * 继承自Enemy，具有高速移动和正弦波移动模式
 */
class FastEnemy extends Enemy {
    constructor(config = {}) {
        super({
            type: 'fast',
            behavior: 'sine',
            amplitude: config.amplitude || 80,
            frequency: config.frequency || 0.015,
            ...config
        });

        // 快速型敌机特有属性
        this.dodgeChance = config.dodgeChance || 0.3; // 躲避子弹的几率
        this.dodgeCooldown = 0;
        this.lastDodgeTime = 0;

        // 增强视觉效果
        this.glowIntensity = 0.7;
        this.pulseSpeed = 0.05;
        this.pulseTime = 0;
    }

    /**
     * 更新快速型敌机
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        // 更新父类
        super.update(deltaTime);

        // 更新躲避冷却
        if (this.dodgeCooldown > 0) {
            this.dodgeCooldown -= deltaTime * 1000;
        }

        // 更新脉冲效果
        this.pulseTime += deltaTime;
        this.glowIntensity = 0.5 + 0.3 * Math.sin(this.pulseTime * this.pulseSpeed * Math.PI * 2);
    }

    /**
     * 正弦波移动（重写以增加变化）
     * @param {number} deltaTime - 时间增量（秒）
     */
    sineWaveMovement(deltaTime) {
        // 基础正弦波移动
        this.vy = this.speed * 1.2; // 比普通敌机快20%

        // 增加频率变化
        const variedFrequency = this.frequency * (0.8 + 0.4 * Math.sin(this.moveTime * 0.001));
        this.vx = Math.sin(this.moveTime * variedFrequency) * this.amplitude * variedFrequency;

        // 随机躲避
        if (this.dodgeCooldown <= 0 && Math.random() < this.dodgeChance * deltaTime * 60) {
            this.dodge();
        }
    }

    /**
     * 躲避动作
     */
    dodge() {
        const currentTime = Date.now();
        if (currentTime - this.lastDodgeTime < 1000) return; // 至少1秒冷却

        // 随机选择躲避方向
        const dodgeDirection = Math.random() > 0.5 ? 1 : -1;
        const dodgeStrength = 5 + Math.random() * 5;

        this.vx += dodgeDirection * dodgeStrength;
        this.dodgeCooldown = 1500; // 1.5秒冷却
        this.lastDodgeTime = currentTime;

        // 触发躲避事件
        this.emit('dodge', {
            direction: dodgeDirection,
            strength: dodgeStrength
        });
    }

    /**
     * 受到伤害（重写以增加躲避反应）
     * @param {number} damage - 伤害值
     * @param {Entity} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        // 受到伤害时增加躲避几率
        this.dodgeChance = Math.min(0.8, this.dodgeChance + 0.1);

        // 调用父类方法
        super.takeDamage(damage, source);

        // 如果生命值低于30%，增加移动速度
        if (this.health / this.maxHealth < 0.3) {
            this.speed *= 1.3;
            this.glowColor = '#ff4444'; // 变为红色警告色
        }
    }

    /**
     * 绘制快速型敌机（重写以增强视觉效果）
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

        // 绘制主体 - 流线型设计
        ctx.fillStyle = this.color;

        // 主翼
        ctx.beginPath();
        ctx.moveTo(centerX, 5);
        ctx.lineTo(this.width - 5, centerY);
        ctx.lineTo(centerX, this.height - 5);
        ctx.lineTo(5, centerY);
        ctx.closePath();
        ctx.fill();

        // 核心
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
        ctx.fill();

        // 引擎喷口
        ctx.fillStyle = '#00ffff';
        const engineSize = 3 + 2 * Math.sin(this.pulseTime * 10);
        ctx.beginPath();
        ctx.arc(centerX, this.height - 5, engineSize, 0, Math.PI * 2);
        ctx.fill();

        // 细节线条
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(centerX, 10);
        ctx.lineTo(centerX, this.height - 10);
        ctx.moveTo(10, centerY);
        ctx.lineTo(this.width - 10, centerY);
        ctx.stroke();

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
     * 创建轨迹粒子（重写以增强效果）
     */
    createTrailParticle() {
        const center = this.getCenter();
        const particleCount = 2; // 每次创建2个粒子

        for (let i = 0; i < particleCount; i++) {
            this.trailParticles.push({
                x: center.x + (Math.random() - 0.5) * 8,
                y: this.y + this.height + Math.random() * 5,
                size: 1 + Math.random() * 2,
                color: i === 0 ? this.color : '#00ffff',
                speed: this.speed * (0.3 + Math.random() * 0.4),
                lifetime: 200 + Math.random() * 100,
                opacity: 0.8
            });
        }
    }

    /**
     * 死亡（重写以增强效果）
     * @param {Entity} killer - 击杀者
     */
    die(killer = null) {
        // 触发特殊死亡效果
        this.emit('fastEnemyDied', {
            enemy: this,
            killer,
            score: this.scoreValue,
            position: this.getCenter(),
            speed: this.speed
        });

        // 调用父类方法
        super.die(killer);
    }

    /**
     * 克隆快速型敌机
     * @returns {FastEnemy} 克隆的敌机
     */
    clone() {
        const config = {
            amplitude: this.amplitude,
            frequency: this.frequency,
            dodgeChance: this.dodgeChance,
            x: this.x,
            y: this.y,
            health: this.health,
            maxHealth: this.maxHealth,
            difficultyMultiplier: this.difficultyMultiplier
        };

        return new FastEnemy(config);
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FastEnemy;
} else {
    window.FastEnemy = FastEnemy;
}