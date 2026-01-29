/**
 * 粒子系统
 * 管理游戏中的所有粒子效果
 */
class ParticleSystem {
    constructor(config = {}) {
        this.config = {
            maxParticles: config.maxParticles || GameConfig.PARTICLE_SYSTEM.MAX_PARTICLES,
            autoCleanup: config.autoCleanup !== undefined ? config.autoCleanup : true,
            ...config
        };

        // 粒子池
        this.particles = [];
        this.particlePool = [];
        this.particleTypes = new Map();

        // 性能统计
        this.stats = {
            totalCreated: 0,
            totalDestroyed: 0,
            activeParticles: 0,
            poolSize: 0
        };

        // 注册默认粒子类型
        this.registerDefaultTypes();

        // 事件监听
        this.eventListeners = new Map();
    }

    /**
     * 注册默认粒子类型
     */
    registerDefaultTypes() {
        this.registerType('explosion', this.createExplosionParticle.bind(this));
        this.registerType('spark', this.createSparkParticle.bind(this));
        this.registerType('smoke', this.createSmokeParticle.bind(this));
        this.registerType('fire', this.createFireParticle.bind(this));
        this.registerType('energy', this.createEnergyParticle.bind(this));
        this.registerType('star', this.createStarParticle.bind(this));
        this.registerType('trail', this.createTrailParticle.bind(this));
        this.registerType('hit', this.createHitParticle.bind(this));
        this.registerType('shield', this.createShieldParticle.bind(this));
        this.registerType('emp', this.createEMPParticle.bind(this));
    }

    /**
     * 注册粒子类型
     * @param {string} type - 粒子类型
     * @param {Function} creator - 创建函数
     */
    registerType(type, creator) {
        this.particleTypes.set(type, creator);
    }

    /**
     * 更新粒子系统
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        // 更新所有活跃粒子
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];

            if (particle.active) {
                particle.update(deltaTime);
            }

            // 自动清理失效粒子
            if (this.config.autoCleanup && !particle.active) {
                this.destroyParticle(i);
            }
        }

        // 更新统计
        this.stats.activeParticles = this.particles.length;
        this.stats.poolSize = this.particlePool.length;
    }

    /**
     * 渲染所有粒子
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    render(ctx) {
        for (const particle of this.particles) {
            if (particle.visible && particle.opacity > 0) {
                particle.render(ctx);
            }
        }
    }

    /**
     * 创建粒子
     * @param {string} type - 粒子类型
     * @param {Object} config - 粒子配置
     * @returns {Particle} 创建的粒子
     */
    createParticle(type, config = {}) {
        // 检查粒子数量限制
        if (this.particles.length >= this.config.maxParticles) {
            this.cleanupOldestParticles(10); // 清理最老的10个粒子
        }

        let particle;

        // 尝试从对象池获取
        if (this.particlePool.length > 0) {
            particle = this.particlePool.pop();
            this.resetParticle(particle, type, config);
        } else {
            // 创建新粒子
            const creator = this.particleTypes.get(type);
            if (creator) {
                particle = creator(config);
            } else {
                particle = new Particle({ particleType: type, ...config });
            }
        }

        // 添加到活跃粒子列表
        this.particles.push(particle);
        particle.active = true;

        // 更新统计
        this.stats.totalCreated++;
        this.stats.activeParticles = this.particles.length;

        // 触发创建事件
        this.emit('particleCreated', { particle, type });

        return particle;
    }

    /**
     * 创建爆炸粒子
     * @param {Object} config - 配置
     * @returns {Particle} 爆炸粒子
     */
    createExplosionParticle(config) {
        return new Particle({
            particleType: 'explosion',
            color: config.color || '#ff6600',
            glowColor: config.glowColor || '#ff9900',
            startSize: config.size || 8 + Math.random() * 8,
            endSize: 0,
            lifetime: config.lifetime || 500 + Math.random() * 500,
            gravity: config.gravity || 0.1,
            drag: config.drag || 0.95,
            ...config
        });
    }

    /**
     * 创建火花粒子
     * @param {Object} config - 配置
     * @returns {Particle} 火花粒子
     */
    createSparkParticle(config) {
        return new Particle({
            particleType: 'spark',
            color: config.color || '#ffff00',
            glowColor: config.glowColor || '#ffff00',
            startSize: config.size || 2 + Math.random() * 3,
            endSize: 0,
            lifetime: config.lifetime || 300 + Math.random() * 200,
            gravity: config.gravity || 0.2,
            drag: config.drag || 0.9,
            ...config
        });
    }

    /**
     * 创建烟雾粒子
     * @param {Object} config - 配置
     * @returns {Particle} 烟雾粒子
     */
    createSmokeParticle(config) {
        return new Particle({
            particleType: 'smoke',
            color: config.color || '#888888',
            startSize: config.size || 8 + Math.random() * 8,
            endSize: config.endSize || 16 + Math.random() * 8,
            startOpacity: 0.8,
            endOpacity: 0,
            lifetime: config.lifetime || 1000 + Math.random() * 1000,
            drag: config.drag || 0.99,
            ...config
        });
    }

    /**
     * 创建火焰粒子
     * @param {Object} config - 配置
     * @returns {Particle} 火焰粒子
     */
    createFireParticle(config) {
        return new Particle({
            particleType: 'fire',
            color: '#ffff00',
            startSize: config.size || 6 + Math.random() * 4,
            endSize: 0,
            lifetime: config.lifetime || 400 + Math.random() * 300,
            gravity: -0.1, // 火焰向上
            drag: 0.98,
            ...config
        });
    }

    /**
     * 创建能量粒子
     * @param {Object} config - 配置
     * @returns {Particle} 能量粒子
     */
    createEnergyParticle(config) {
        return new Particle({
            particleType: 'energy',
            color: config.color || '#00ffff',
            glowColor: config.glowColor || '#00ffff',
            glowIntensity: 0.8,
            startSize: config.size || 4 + Math.random() * 3,
            endSize: 0,
            lifetime: config.lifetime || 600 + Math.random() * 400,
            drag: 0.97,
            ...config
        });
    }

    /**
     * 创建星星粒子
     * @param {Object} config - 配置
     * @returns {Particle} 星星粒子
     */
    createStarParticle(config) {
        return new Particle({
            particleType: 'star',
            color: config.color || '#ffffff',
            glowColor: config.glowColor || '#ffffff',
            startSize: config.size || 3 + Math.random() * 2,
            endSize: 0,
            lifetime: config.lifetime || 800 + Math.random() * 400,
            rotationSpeed: 0.5,
            drag: 0.99,
            ...config
        });
    }

    /**
     * 创建轨迹粒子
     * @param {Object} config - 配置
     * @returns {Particle} 轨迹粒子
     */
    createTrailParticle(config) {
        return new Particle({
            particleType: 'star',
            color: config.color || '#00ffff',
            glowColor: config.glowColor || '#00ffff',
            startSize: config.size || 2 + Math.random() * 2,
            endSize: 0,
            lifetime: config.lifetime || 200 + Math.random() * 100,
            drag: 0.95,
            trail: true,
            ...config
        });
    }

    /**
     * 创建击中粒子
     * @param {Object} config - 配置
     * @returns {Particle} 击中粒子
     */
    createHitParticle(config) {
        return new Particle({
            particleType: 'spark',
            color: config.color || '#ffffff',
            glowColor: config.glowColor || '#ffffff',
            startSize: config.size || 3 + Math.random() * 2,
            endSize: 0,
            lifetime: config.lifetime || 150 + Math.random() * 100,
            drag: 0.9,
            ...config
        });
    }

    /**
     * 创建护盾粒子
     * @param {Object} config - 配置
     * @returns {Particle} 护盾粒子
     */
    createShieldParticle(config) {
        return new Particle({
            particleType: 'energy',
            color: config.color || '#00ffff',
            glowColor: config.glowColor || '#00ffff',
            glowIntensity: 1,
            startSize: config.size || 5 + Math.random() * 3,
            endSize: 0,
            lifetime: config.lifetime || 700 + Math.random() * 300,
            drag: 0.96,
            ...config
        });
    }

    /**
     * 创建EMP粒子
     * @param {Object} config - 配置
     * @returns {Particle} EMP粒子
     */
    createEMPParticle(config) {
        return new Particle({
            particleType: 'energy',
            color: config.color || '#ff00ff',
            glowColor: config.glowColor || '#ff00ff',
            glowIntensity: 1,
            startSize: config.size || 6 + Math.random() * 4,
            endSize: config.endSize || 12 + Math.random() * 6,
            startOpacity: 0.9,
            endOpacity: 0,
            lifetime: config.lifetime || 800 + Math.random() * 400,
            drag: 0.94,
            ...config
        });
    }

    /**
     * 重置粒子
     * @param {Particle} particle - 粒子
     * @param {string} type - 粒子类型
     * @param {Object} config - 配置
     */
    resetParticle(particle, type, config) {
        const creator = this.particleTypes.get(type);
        if (creator) {
            const newParticle = creator(config);

            // 复制属性
            Object.assign(particle, {
                x: newParticle.x,
                y: newParticle.y,
                vx: newParticle.vx,
                vy: newParticle.vy,
                color: newParticle.color,
                glowColor: newParticle.glowColor,
                glowIntensity: newParticle.glowIntensity,
                startSize: newParticle.startSize,
                endSize: newParticle.endSize,
                startOpacity: newParticle.startOpacity,
                endOpacity: newParticle.endOpacity,
                lifetime: newParticle.lifetime,
                age: 0,
                active: true,
                visible: true,
                opacity: newParticle.startOpacity,
                particleType: type,
                gravity: newParticle.gravity,
                drag: newParticle.drag,
                rotation: 0,
                scale: 1
            });

            particle.currentSize = particle.startSize;
            particle.currentColor = particle.color;
            particle.currentOpacity = particle.startOpacity;
            particle.width = particle.currentSize;
            particle.height = particle.currentSize;
        }
    }

    /**
     * 销毁粒子
     * @param {number} index - 粒子索引
     */
    destroyParticle(index) {
        const particle = this.particles[index];

        if (particle) {
            // 触发销毁事件
            this.emit('particleDestroyed', { particle });

            // 重置粒子
            particle.active = false;
            particle.visible = false;

            // 移动到对象池
            this.particlePool.push(particle);

            // 从活跃列表移除
            this.particles.splice(index, 1);

            // 更新统计
            this.stats.totalDestroyed++;
            this.stats.activeParticles = this.particles.length;
            this.stats.poolSize = this.particlePool.length;
        }
    }

    /**
     * 清理最老的粒子
     * @param {number} count - 清理数量
     */
    cleanupOldestParticles(count) {
        const toRemove = Math.min(count, this.particles.length);
        for (let i = 0; i < toRemove; i++) {
            this.destroyParticle(0); // 总是移除第一个（最老的）
        }
    }

    /**
     * 创建爆炸效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     */
    createExplosion(x, y, options = {}) {
        const count = options.count || GameConfig.PARTICLE_SYSTEM.EXPLOSION_PARTICLES;
        const color = options.color || '#ff6600';
        const size = options.size || 10;
        const speed = options.speed || 5;

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const particleSpeed = speed * (0.5 + Math.random() * 0.5);
            const particleSize = size * (0.5 + Math.random() * 0.5);

            this.createParticle('explosion', {
                x: x,
                y: y,
                vx: Math.cos(angle) * particleSpeed,
                vy: Math.sin(angle) * particleSpeed,
                color: color,
                size: particleSize,
                lifetime: 500 + Math.random() * 500
            });
        }

        // 添加烟雾效果
        this.createSmoke(x, y, {
            count: Math.floor(count * 0.7),
            color: '#444444'
        });
    }

    /**
     * 创建火花效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     */
    createSparks(x, y, options = {}) {
        const count = options.count || GameConfig.PARTICLE_SYSTEM.HIT_PARTICLES;
        const color = options.color || '#ffff00';
        const angle = options.angle || -Math.PI / 2;
        const spread = options.spread || Math.PI / 4;

        for (let i = 0; i < count; i++) {
            const sparkAngle = angle + (Math.random() - 0.5) * spread;
            const speed = 3 + Math.random() * 4;
            const size = 2 + Math.random() * 3;

            this.createParticle('spark', {
                x: x,
                y: y,
                vx: Math.cos(sparkAngle) * speed,
                vy: Math.sin(sparkAngle) * speed,
                color: color,
                size: size,
                lifetime: 300 + Math.random() * 200
            });
        }
    }

    /**
     * 创建烟雾效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     */
    createSmoke(x, y, options = {}) {
        const count = options.count || 10;
        const color = options.color || '#888888';

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 0.5 + Math.random() * 1;
            const size = 8 + Math.random() * 8;

            this.createParticle('smoke', {
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: -speed * (0.5 + Math.random() * 0.5),
                color: color,
                size: size,
                lifetime: 1000 + Math.random() * 1000
            });
        }
    }

    /**
     * 创建轨迹效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 选项
     */
    createTrail(x, y, options = {}) {
        const count = options.count || GameConfig.PARTICLE_SYSTEM.TRAIL_PARTICLES;
        const color = options.color || '#00ffff';

        for (let i = 0; i < count; i++) {
            const offsetX = (Math.random() - 0.5) * 10;
            const offsetY = (Math.random() - 0.5) * 10;
            const size = 2 + Math.random() * 2;

            this.createParticle('trail', {
                x: x + offsetX,
                y: y + offsetY,
                vx: (Math.random() - 0.5) * 1,
                vy: (Math.random() - 0.5) * 1,
                color: color,
                size: size,
                lifetime: 200 + Math.random() * 100
            });
        }
    }

    /**
     * 创建护盾效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} radius - 半径
     * @param {Object} options - 选项
     */
    createShieldEffect(x, y, radius, options = {}) {
        const count = options.count || 20;
        const color = options.color || '#00ffff';

        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const offset = radius * (0.8 + Math.random() * 0.4);
            const particleX = x + Math.cos(angle) * offset;
            const particleY = y + Math.sin(angle) * offset;

            // 切线速度
            const tangentAngle = angle + Math.PI / 2;
            const speed = 1 + Math.random() * 2;

            this.createParticle('shield', {
                x: particleX,
                y: particleY,
                vx: Math.cos(tangentAngle) * speed,
                vy: Math.sin(tangentAngle) * speed,
                color: color,
                size: 3 + Math.random() * 2,
                lifetime: 500 + Math.random() * 300
            });
        }
    }

    /**
     * 创建EMP效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} radius - 半径
     * @param {Object} options - 选项
     */
    createEMPEffect(x, y, radius, options = {}) {
        const rings = 3;
        const particlesPerRing = 15;

        for (let ring = 0; ring < rings; ring++) {
            const ringRadius = radius * (0.3 + ring * 0.3);
            const ringDelay = ring * 100; // 每环延迟100ms

            for (let i = 0; i < particlesPerRing; i++) {
                const angle = (i / particlesPerRing) * Math.PI * 2;
                const particleX = x + Math.cos(angle) * ringRadius;
                const particleY = y + Math.sin(angle) * ringRadius;

                // 径向向外
                const speed = 2 + ring * 1;
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;

                setTimeout(() => {
                    this.createParticle('emp', {
                        x: particleX,
                        y: particleY,
                        vx: vx,
                        vy: vy,
                        color: '#ff00ff',
                        size: 4 + ring * 2,
                        lifetime: 400 + ring * 100
                    });
                }, ringDelay);
            }
        }
    }

    /**
     * 清除所有粒子
     */
    clear() {
        // 将所有活跃粒子移到对象池
        for (const particle of this.particles) {
            particle.active = false;
            particle.visible = false;
            this.particlePool.push(particle);
        }

        this.particles = [];
        this.stats.activeParticles = 0;
        this.stats.poolSize = this.particlePool.length;
    }

    /**
     * 获取统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * 添加事件监听器
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }

    /**
     * 移除事件监听器
     * @param {string} event - 事件名称
     * @param {Function} callback - 回调函数
     */
    off(event, callback) {
        if (!this.eventListeners.has(event)) return;

        const listeners = this.eventListeners.get(event);
        const index = listeners.indexOf(callback);
        if (index > -1) {
            listeners.splice(index, 1);
        }
    }

    /**
     * 触发事件
     * @param {string} event - 事件名称
     * @param {Object} data - 事件数据
     */
    emit(event, data = {}) {
        if (!this.eventListeners.has(event)) return;

        const listeners = this.eventListeners.get(event);
        for (const callback of listeners) {
            try {
                callback({ ...data, system: this });
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        }
    }

    /**
     * 销毁系统
     */
    destroy() {
        this.clear();
        this.particlePool = [];
        this.particleTypes.clear();
        this.eventListeners.clear();
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ParticleSystem;
} else {
    window.ParticleSystem = ParticleSystem;
}