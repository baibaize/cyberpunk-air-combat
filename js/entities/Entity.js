/**
 * 基础实体类
 * 所有游戏对象的基类
 */
class Entity {
    constructor(config = {}) {
        // 基础属性
        this.id = config.id || `entity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.type = config.type || 'entity';
        this.tag = config.tag || '';

        // 位置和尺寸
        this.x = config.x || 0;
        this.y = config.y || 0;
        this.width = config.width || 50;
        this.height = config.height || 50;
        this.rotation = config.rotation || 0;
        this.scale = config.scale || 1;

        // 移动属性
        this.vx = config.vx || 0;
        this.vy = config.vy || 0;
        this.speed = config.speed || 0;
        this.maxSpeed = config.maxSpeed || 10;
        this.acceleration = config.acceleration || 0;
        this.friction = config.friction || 0.95;

        // 生命属性
        this.health = config.health || 100;
        this.maxHealth = config.maxHealth || 100;
        this.isAlive = true;
        this.invincible = config.invincible || false;
        this.invincibleTime = 0;

        // 渲染属性
        this.color = config.color || '#ffffff';
        this.glowColor = config.glowColor || this.color;
        this.glowIntensity = config.glowIntensity || 0;
        this.opacity = config.opacity || 1;
        this.visible = config.visible !== undefined ? config.visible : true;

        // 碰撞属性
        this.collidable = config.collidable !== undefined ? config.collidable : true;
        this.collisionRadius = config.collisionRadius || Math.max(this.width, this.height) / 2;
        this.collisionGroup = config.collisionGroup || 'default';
        this.collisionMask = config.collisionMask || ['default'];

        // 状态
        this.active = config.active !== undefined ? config.active : true;
        this.persistent = config.persistent || false;

        // 时间相关
        this.lifetime = config.lifetime || 0; // 0表示无限
        this.age = 0;

        // 自定义数据
        this.data = config.data || {};

        // 组件系统
        this.components = new Map();

        // 事件系统
        this.eventListeners = new Map();
    }

    /**
     * 更新实体
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.active || !this.isAlive) return;

        // 更新位置
        this.x += this.vx * deltaTime * 60; // 转换为帧率独立
        this.y += this.vy * deltaTime * 60;

        // 应用摩擦力
        if (this.friction > 0) {
            this.vx *= Math.pow(this.friction, deltaTime * 60);
            this.vy *= Math.pow(this.friction, deltaTime * 60);

            // 速度过小时停止
            if (Math.abs(this.vx) < 0.01) this.vx = 0;
            if (Math.abs(this.vy) < 0.01) this.vy = 0;
        }

        // 限制最大速度
        const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (currentSpeed > this.maxSpeed) {
            const ratio = this.maxSpeed / currentSpeed;
            this.vx *= ratio;
            this.vy *= ratio;
        }

        // 更新无敌时间
        if (this.invincibleTime > 0) {
            this.invincibleTime -= deltaTime * 1000;
            if (this.invincibleTime <= 0) {
                this.invincible = false;
                this.invincibleTime = 0;
            }
        }

        // 更新生命周期
        if (this.lifetime > 0) {
            this.age += deltaTime * 1000;
            if (this.age >= this.lifetime) {
                this.destroy();
            }
        }

        // 更新所有组件
        for (const component of this.components.values()) {
            if (component.update) {
                component.update(deltaTime);
            }
        }
    }

    /**
     * 渲染实体
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    render(ctx) {
        if (!this.visible) return;

        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        ctx.scale(this.scale, this.scale);
        ctx.translate(-this.width / 2, -this.height / 2);

        // 设置全局透明度
        ctx.globalAlpha = this.opacity;

        // 绘制光晕效果
        if (this.glowIntensity > 0) {
            ctx.shadowColor = this.glowColor;
            ctx.shadowBlur = 10 * this.glowIntensity;
        }

        // 绘制实体（子类应重写此方法）
        this.draw(ctx);

        // 重置阴影
        ctx.shadowBlur = 0;

        ctx.restore();

        // 渲染所有组件
        for (const component of this.components.values()) {
            if (component.render) {
                component.render(ctx);
            }
        }
    }

    /**
     * 绘制实体（子类实现）
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    draw(ctx) {
        // 默认绘制一个矩形
        ctx.fillStyle = this.color;
        ctx.fillRect(0, 0, this.width, this.height);

        // 绘制边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, this.width, this.height);
    }

    /**
     * 设置位置
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }

    /**
     * 设置速度
     * @param {number} vx - X方向速度
     * @param {number} vy - Y方向速度
     */
    setVelocity(vx, vy) {
        this.vx = vx;
        this.vy = vy;
    }

    /**
     * 设置速度方向
     * @param {number} angle - 角度（弧度）
     * @param {number} speed - 速度大小
     */
    setVelocityFromAngle(angle, speed) {
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    /**
     * 获取中心点
     * @returns {Object} 中心点坐标
     */
    getCenter() {
        return {
            x: this.x + this.width / 2,
            y: this.y + this.height / 2
        };
    }

    /**
     * 获取边界框
     * @returns {Object} 边界框
     */
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            right: this.x + this.width,
            bottom: this.y + this.height
        };
    }

    /**
     * 检查是否与另一个实体碰撞
     * @param {Entity} other - 另一个实体
     * @returns {boolean} 是否碰撞
     */
    collidesWith(other) {
        if (!this.collidable || !other.collidable) return false;

        // 检查碰撞组
        if (!this.collisionMask.includes(other.collisionGroup) &&
            !other.collisionMask.includes(this.collisionGroup)) {
            return false;
        }

        // AABB碰撞检测
        const bounds1 = this.getBounds();
        const bounds2 = other.getBounds();

        return bounds1.x < bounds2.right &&
               bounds1.right > bounds2.x &&
               bounds1.y < bounds2.bottom &&
               bounds1.bottom > bounds2.y;
    }

    /**
     * 检查点是否在实体内部
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {boolean} 是否在内部
     */
    containsPoint(x, y) {
        return x >= this.x &&
               x <= this.x + this.width &&
               y >= this.y &&
               y <= this.y + this.height;
    }

    /**
     * 受到伤害
     * @param {number} damage - 伤害值
     * @param {Entity} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        if (!this.isAlive || this.invincible) return;

        this.health -= damage;

        // 触发受伤事件
        this.emit('damage', { damage, source, entity: this });

        if (this.health <= 0) {
            this.health = 0;
            this.die(source);
        }
    }

    /**
     * 治疗
     * @param {number} amount - 治疗量
     */
    heal(amount) {
        if (!this.isAlive) return;

        this.health = Math.min(this.maxHealth, this.health + amount);

        // 触发治疗事件
        this.emit('heal', { amount, entity: this });
    }

    /**
     * 死亡
     * @param {Entity} killer - 击杀者
     */
    die(killer = null) {
        if (!this.isAlive) return;

        this.isAlive = false;
        this.active = false;

        // 触发死亡事件
        this.emit('death', { killer, entity: this });
    }

    /**
     * 销毁实体
     */
    destroy() {
        this.active = false;
        this.isAlive = false;

        // 触发销毁事件
        this.emit('destroy', { entity: this });

        // 清理所有组件
        for (const component of this.components.values()) {
            if (component.destroy) {
                component.destroy();
            }
        }
        this.components.clear();

        // 清理所有事件监听器
        this.eventListeners.clear();
    }

    /**
     * 设置无敌状态
     * @param {number} duration - 持续时间（毫秒）
     */
    setInvincible(duration) {
        this.invincible = true;
        this.invincibleTime = duration;
    }

    /**
     * 添加组件
     * @param {string} name - 组件名称
     * @param {Object} component - 组件对象
     */
    addComponent(name, component) {
        component.entity = this;
        this.components.set(name, component);

        if (component.init) {
            component.init();
        }
    }

    /**
     * 获取组件
     * @param {string} name - 组件名称
     * @returns {Object} 组件对象
     */
    getComponent(name) {
        return this.components.get(name);
    }

    /**
     * 移除组件
     * @param {string} name - 组件名称
     */
    removeComponent(name) {
        const component = this.components.get(name);
        if (component) {
            if (component.destroy) {
                component.destroy();
            }
            this.components.delete(name);
        }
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
                callback({ ...data, entity: this });
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        }
    }

    /**
     * 克隆实体
     * @returns {Entity} 克隆的实体
     */
    clone() {
        const config = {
            id: `clone_${this.id}`,
            type: this.type,
            tag: this.tag,
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            rotation: this.rotation,
            scale: this.scale,
            vx: this.vx,
            vy: this.vy,
            speed: this.speed,
            maxSpeed: this.maxSpeed,
            acceleration: this.acceleration,
            friction: this.friction,
            health: this.health,
            maxHealth: this.maxHealth,
            color: this.color,
            glowColor: this.glowColor,
            glowIntensity: this.glowIntensity,
            opacity: this.opacity,
            visible: this.visible,
            collidable: this.collidable,
            collisionRadius: this.collisionRadius,
            collisionGroup: this.collisionGroup,
            collisionMask: [...this.collisionMask],
            active: this.active,
            persistent: this.persistent,
            lifetime: this.lifetime,
            data: { ...this.data }
        };

        return new Entity(config);
    }

    /**
     * 转换为字符串
     * @returns {string} 字符串表示
     */
    toString() {
        return `Entity[${this.id}](${this.type}) at (${this.x.toFixed(1)}, ${this.y.toFixed(1)})`;
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Entity;
} else {
    window.Entity = Entity;
}