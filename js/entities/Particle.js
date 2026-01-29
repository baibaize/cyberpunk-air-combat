/**
 * 粒子实体类
 * 用于各种视觉效果：爆炸、轨迹、火花等
 */
class Particle extends Entity {
    constructor(config = {}) {
        super({
            type: 'particle',
            width: config.size || 4,
            height: config.size || 4,
            color: config.color || '#ffffff',
            glowColor: config.glowColor || config.color || '#ffffff',
            glowIntensity: config.glowIntensity || 0.5,
            speed: config.speed || 0,
            maxSpeed: config.maxSpeed || 10,
            health: 1,
            maxHealth: 1,
            collidable: false,
            lifetime: config.lifetime || 1000, // 默认1秒
            ...config
        });

        // 粒子特有属性
        this.particleType = config.particleType || 'spark';
        this.startSize = config.startSize || this.width;
        this.endSize = config.endSize || 0;
        this.startColor = config.startColor || this.color;
        this.endColor = config.endColor || this.color;
        this.startOpacity = config.startOpacity || 1;
        this.endOpacity = config.endOpacity || 0;
        this.gravity = config.gravity || 0;
        this.wind = config.wind || 0;
        this.rotationSpeed = config.rotationSpeed || 0;
        this.scaleSpeed = config.scaleSpeed || 0;
        this.colorSpeed = config.colorSpeed || 0;
        this.fadeSpeed = config.fadeSpeed || 1;

        // 物理属性
        this.drag = config.drag || 0.98;
        this.bounce = config.bounce || 0;
        this.groundY = config.groundY || Infinity;

        // 轨迹
        this.trail = config.trail || false;
        this.trailPoints = [];

        // 初始化
        this.currentSize = this.startSize;
        this.currentOpacity = this.startOpacity;
        this.currentColor = this.startColor;
        this.width = this.currentSize;
        this.height = this.currentSize;
    }

    /**
     * 更新粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.active) return;

        // 更新父类
        super.update(deltaTime);

        // 应用物理
        this.applyPhysics(deltaTime);

        // 更新生命周期
        this.updateLifecycle(deltaTime);

        // 更新视觉效果
        this.updateVisuals(deltaTime);

        // 更新轨迹
        if (this.trail) {
            this.updateTrail(deltaTime);
        }

        // 检查边界和地面
        this.checkBounds();
    }

    /**
     * 应用物理
     * @param {number} deltaTime - 时间增量（秒）
     */
    applyPhysics(deltaTime) {
        // 应用重力
        this.vy += this.gravity * deltaTime * 60;

        // 应用风力
        this.vx += this.wind * deltaTime * 60;

        // 应用阻力
        this.vx *= Math.pow(this.drag, deltaTime * 60);
        this.vy *= Math.pow(this.drag, deltaTime * 60);

        // 应用旋转
        this.rotation += this.rotationSpeed * deltaTime * 60;

        // 地面碰撞
        if (this.bounce > 0 && this.y + this.height >= this.groundY) {
            this.y = this.groundY - this.height;
            this.vy = -this.vy * this.bounce;
        }
    }

    /**
     * 更新生命周期
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateLifecycle(deltaTime) {
        const lifeProgress = this.age / this.lifetime;

        // 更新大小
        if (this.startSize !== this.endSize) {
            this.currentSize = this.startSize + (this.endSize - this.startSize) * lifeProgress;
            this.width = this.currentSize;
            this.height = this.currentSize;
        }

        // 更新透明度
        if (this.startOpacity !== this.endOpacity) {
            this.currentOpacity = this.startOpacity + (this.endOpacity - this.startOpacity) * lifeProgress;
            this.opacity = this.currentOpacity;
        }

        // 更新颜色
        if (this.startColor !== this.endColor) {
            this.currentColor = this.interpolateColor(this.startColor, this.endColor, lifeProgress);
            this.color = this.currentColor;
        }

        // 更新缩放
        if (this.scaleSpeed !== 0) {
            this.scale += this.scaleSpeed * deltaTime * 60;
        }
    }

    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateVisuals(deltaTime) {
        // 根据粒子类型更新
        switch (this.particleType) {
            case 'spark':
                this.updateSpark(deltaTime);
                break;
            case 'explosion':
                this.updateExplosion(deltaTime);
                break;
            case 'smoke':
                this.updateSmoke(deltaTime);
                break;
            case 'fire':
                this.updateFire(deltaTime);
                break;
            case 'energy':
                this.updateEnergy(deltaTime);
                break;
            case 'star':
                this.updateStar(deltaTime);
                break;
        }
    }

    /**
     * 更新火花粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateSpark(deltaTime) {
        // 火花快速衰减
        this.fadeSpeed = 2;
        this.glowIntensity = 0.8 * (1 - this.age / this.lifetime);
    }

    /**
     * 更新爆炸粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateExplosion(deltaTime) {
        // 爆炸粒子先膨胀后收缩
        const halfLife = this.lifetime / 2;
        if (this.age < halfLife) {
            this.currentSize = this.startSize * (1 + this.age / halfLife);
        } else {
            this.currentSize = this.startSize * (2 - this.age / halfLife);
        }
        this.width = this.currentSize;
        this.height = this.currentSize;

        this.glowIntensity = 1 - this.age / this.lifetime;
    }

    /**
     * 更新烟雾粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateSmoke(deltaTime) {
        // 烟雾缓慢上升并扩散
        this.vy -= 0.5 * deltaTime * 60; // 上升
        this.currentSize = this.startSize * (1 + this.age / this.lifetime * 2); // 扩散
        this.width = this.currentSize;
        this.height = this.currentSize;
        this.opacity = 0.7 * (1 - this.age / this.lifetime);
    }

    /**
     * 更新火焰粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateFire(deltaTime) {
        // 火焰闪烁效果
        const flicker = 0.7 + 0.3 * Math.sin(this.age * 0.01);
        this.glowIntensity = flicker * (1 - this.age / this.lifetime);

        // 火焰颜色变化
        const colorProgress = this.age / this.lifetime;
        if (colorProgress < 0.3) {
            this.color = '#ffff00'; // 黄色
        } else if (colorProgress < 0.6) {
            this.color = '#ff6600'; // 橙色
        } else {
            this.color = '#ff0000'; // 红色
        }
    }

    /**
     * 更新能量粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateEnergy(deltaTime) {
        // 能量脉冲效果
        const pulse = 0.5 + 0.5 * Math.sin(this.age * 0.02);
        this.glowIntensity = pulse;
        this.currentSize = this.startSize * (0.8 + 0.2 * pulse);
        this.width = this.currentSize;
        this.height = this.currentSize;
    }

    /**
     * 更新星星粒子
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateStar(deltaTime) {
        // 星星闪烁
        const twinkle = 0.3 + 0.7 * Math.sin(this.age * 0.005);
        this.opacity = twinkle;
        this.glowIntensity = twinkle * 0.5;

        // 缓慢旋转
        this.rotation += 0.5 * deltaTime * 60;
    }

    /**
     * 更新轨迹
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateTrail(deltaTime) {
        const center = this.getCenter();

        // 添加轨迹点
        this.trailPoints.unshift({
            x: center.x,
            y: center.y,
            size: this.currentSize * 0.5,
            opacity: this.currentOpacity * 0.7,
            color: this.color
        });

        // 限制轨迹长度
        if (this.trailPoints.length > 10) {
            this.trailPoints.pop();
        }

        // 更新轨迹点透明度
        for (let i = 0; i < this.trailPoints.length; i++) {
            const age = i / this.trailPoints.length;
            this.trailPoints[i].opacity *= (1 - age * 0.5);
            this.trailPoints[i].size *= (1 - age * 0.3);
        }
    }

    /**
     * 检查边界
     */
    checkBounds() {
        // 如果移出屏幕，销毁粒子
        if (this.y < -100 ||
            this.y > 700 ||
            this.x < -100 ||
            this.x > 900) {
            this.destroy();
        }
    }

    /**
     * 绘制粒子
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    draw(ctx) {
        if (!this.visible || this.opacity <= 0) return;

        const centerX = this.currentSize / 2;
        const centerY = this.currentSize / 2;

        // 绘制轨迹
        if (this.trail && this.trailPoints.length > 0) {
            this.drawTrail(ctx);
        }

        ctx.save();
        ctx.translate(this.x + centerX, this.y + centerY);
        ctx.rotate(this.rotation);
        ctx.scale(this.scale, this.scale);
        ctx.translate(-centerX, -centerY);

        // 设置全局透明度
        ctx.globalAlpha = this.opacity;

        // 设置光晕
        if (this.glowIntensity > 0) {
            ctx.shadowColor = this.glowColor;
            ctx.shadowBlur = 10 * this.glowIntensity;
        }

        // 根据粒子类型绘制
        switch (this.particleType) {
            case 'spark':
                this.drawSpark(ctx, centerX, centerY);
                break;
            case 'explosion':
                this.drawExplosion(ctx, centerX, centerY);
                break;
            case 'smoke':
                this.drawSmoke(ctx, centerX, centerY);
                break;
            case 'fire':
                this.drawFire(ctx, centerX, centerY);
                break;
            case 'energy':
                this.drawEnergy(ctx, centerX, centerY);
                break;
            case 'star':
                this.drawStar(ctx, centerX, centerY);
                break;
            default:
                this.drawCircle(ctx, centerX, centerY);
        }

        // 重置阴影
        ctx.shadowBlur = 0;
        ctx.restore();
    }

    /**
     * 绘制轨迹
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawTrail(ctx) {
        for (let i = this.trailPoints.length - 1; i >= 0; i--) {
            const point = this.trailPoints[i];

            ctx.globalAlpha = point.opacity;
            ctx.fillStyle = point.color;

            ctx.beginPath();
            ctx.arc(point.x, point.y, point.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    /**
     * 绘制火花
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawSpark(ctx, centerX, centerY) {
        // 细长形状
        ctx.fillStyle = this.color;
        ctx.fillRect(centerX - 1, 0, 2, this.currentSize);

        // 头部亮点
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(centerX, this.currentSize * 0.3, this.currentSize * 0.2, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 绘制爆炸
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawExplosion(ctx, centerX, centerY) {
        // 不规则形状
        const spikes = 8;
        const outerRadius = this.currentSize / 2;
        const innerRadius = outerRadius * 0.5;

        ctx.fillStyle = this.color;
        ctx.beginPath();

        for (let i = 0; i < spikes; i++) {
            const angle = (i / spikes) * Math.PI * 2;
            const outerX = centerX + Math.cos(angle) * outerRadius;
            const outerY = centerY + Math.sin(angle) * outerRadius;
            const innerX = centerX + Math.cos(angle + Math.PI / spikes) * innerRadius;
            const innerY = centerY + Math.sin(angle + Math.PI / spikes) * innerRadius;

            if (i === 0) {
                ctx.moveTo(outerX, outerY);
            } else {
                ctx.lineTo(outerX, outerY);
            }
            ctx.lineTo(innerX, innerY);
        }

        ctx.closePath();
        ctx.fill();
    }

    /**
     * 绘制烟雾
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawSmoke(ctx, centerX, centerY) {
        // 模糊圆形
        const radius = this.currentSize / 2;

        // 创建径向渐变
        const gradient = ctx.createRadialGradient(
            centerX, centerY, 0,
            centerX, centerY, radius
        );
        gradient.addColorStop(0, `rgba(255, 255, 255, ${this.opacity * 0.8})`);
        gradient.addColorStop(0.5, `rgba(200, 200, 200, ${this.opacity * 0.4})`);
        gradient.addColorStop(1, `rgba(150, 150, 150, 0)`);

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 绘制火焰
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawFire(ctx, centerX, centerY) {
        // 火焰形状
        const height = this.currentSize;
        const width = this.currentSize * 0.7;

        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - height / 2);
        ctx.bezierCurveTo(
            centerX + width / 2, centerY - height / 4,
            centerX + width / 3, centerY + height / 2,
            centerX, centerY + height / 2
        );
        ctx.bezierCurveTo(
            centerX - width / 3, centerY + height / 2,
            centerX - width / 2, centerY - height / 4,
            centerX, centerY - height / 2
        );
        ctx.closePath();
        ctx.fill();
    }

    /**
     * 绘制能量
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawEnergy(ctx, centerX, centerY) {
        // 能量球
        const radius = this.currentSize / 2;

        // 创建径向渐变
        const gradient = ctx.createRadialGradient(
            centerX, centerY, 0,
            centerX, centerY, radius
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.5, this.color);
        gradient.addColorStop(1, `rgba(0, 0, 0, 0)`);

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();

        // 能量环
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.7, 0, Math.PI * 2);
        ctx.stroke();
    }

    /**
     * 绘制星星
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawStar(ctx, centerX, centerY) {
        // 五角星
        const spikes = 5;
        const outerRadius = this.currentSize / 2;
        const innerRadius = outerRadius * 0.4;

        ctx.fillStyle = this.color;
        ctx.beginPath();

        for (let i = 0; i < spikes * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.closePath();
        ctx.fill();
    }

    /**
     * 绘制圆形
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} centerX - 中心X坐标
     * @param {number} centerY - 中心Y坐标
     */
    drawCircle(ctx, centerX, centerY) {
        const radius = this.currentSize / 2;

        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 颜色插值
     * @param {string} color1 - 起始颜色
     * @param {string} color2 - 结束颜色
     * @param {number} t - 插值系数 (0-1)
     * @returns {string} 插值后的颜色
     */
    interpolateColor(color1, color2, t) {
        // 简化实现 - 实际应该解析十六进制颜色
        // 这里返回混合色
        return t < 0.5 ? color1 : color2;
    }

    /**
     * 创建爆炸粒子组
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     * @returns {Array} 粒子数组
     */
    static createExplosion(x, y, options = {}) {
        const particles = [];
        const count = options.count || 20;
        const color = options.color || '#ff6600';
        const size = options.size || 10;
        const speed = options.speed || 5;

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const particleSpeed = speed * (0.5 + Math.random() * 0.5);
            const lifetime = 500 + Math.random() * 500;

            particles.push(new Particle({
                x: x,
                y: y,
                vx: Math.cos(angle) * particleSpeed,
                vy: Math.sin(angle) * particleSpeed,
                particleType: 'explosion',
                color: color,
                startSize: size * (0.5 + Math.random() * 0.5),
                endSize: 0,
                lifetime: lifetime,
                gravity: 0.1,
                drag: 0.95
            }));
        }

        return particles;
    }

    /**
     * 创建火花粒子组
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     * @returns {Array} 粒子数组
     */
    static createSparks(x, y, options = {}) {
        const particles = [];
        const count = options.count || 10;
        const color = options.color || '#ffff00';
        const angle = options.angle || -Math.PI / 2;
        const spread = options.spread || Math.PI / 4;

        for (let i = 0; i < count; i++) {
            const sparkAngle = angle + (Math.random() - 0.5) * spread;
            const speed = 3 + Math.random() * 4;
            const size = 2 + Math.random() * 3;

            particles.push(new Particle({
                x: x,
                y: y,
                vx: Math.cos(sparkAngle) * speed,
                vy: Math.sin(sparkAngle) * speed,
                particleType: 'spark',
                color: color,
                startSize: size,
                endSize: 0,
                lifetime: 300 + Math.random() * 200,
                gravity: 0.2,
                drag: 0.9
            }));
        }

        return particles;
    }

    /**
     * 创建烟雾粒子组
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     * @returns {Array} 粒子数组
     */
    static createSmoke(x, y, options = {}) {
        const particles = [];
        const count = options.count || 15;
        const color = options.color || '#888888';

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 0.5 + Math.random() * 1;
            const size = 8 + Math.random() * 8;

            particles.push(new Particle({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: -speed * (0.5 + Math.random() * 0.5), // 向上
                particleType: 'smoke',
                color: color,
                startSize: size,
                endSize: size * 2,
                startOpacity: 0.8,
                endOpacity: 0,
                lifetime: 1000 + Math.random() * 1000,
                drag: 0.99
            }));
        }

        return particles;
    }

    /**
     * 克隆粒子
     * @returns {Particle} 克隆的粒子
     */
    clone() {
        const config = {
            particleType: this.particleType,
            startSize: this.startSize,
            endSize: this.endSize,
            startColor: this.startColor,
            endColor: this.endColor,
            startOpacity: this.startOpacity,
            endOpacity: this.endOpacity,
            gravity: this.gravity,
            wind: this.wind,
            rotationSpeed: this.rotationSpeed,
            scaleSpeed: this.scaleSpeed,
            colorSpeed: this.colorSpeed,
            fadeSpeed: this.fadeSpeed,
            drag: this.drag,
            bounce: this.bounce,
            groundY: this.groundY,
            trail: this.trail,
            x: this.x,
            y: this.y,
            vx: this.vx,
            vy: this.vy,
            lifetime: this.lifetime
        };

        return new Particle(config);
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Particle;
} else {
    window.Particle = Particle;
}