/**
 * 对象池工具
 * 用于高效管理游戏对象的创建和销毁
 */
class ObjectPool {
    /**
     * 构造函数
     * @param {Function} createFunc - 创建对象的函数
     * @param {Function} resetFunc - 重置对象的函数
     * @param {number} initialSize - 初始池大小
     * @param {number} maxSize - 最大池大小
     */
    constructor(createFunc, resetFunc = null, initialSize = 10, maxSize = 100) {
        this.createFunc = createFunc;
        this.resetFunc = resetFunc;
        this.maxSize = maxSize;

        // 对象池
        this.pool = [];
        this.activeObjects = new Set();

        // 统计信息
        this.stats = {
            totalCreated: 0,
            totalReused: 0,
            poolHits: 0,
            poolMisses: 0,
            currentPoolSize: 0,
            currentActiveCount: 0
        };

        // 初始化对象池
        this.expand(initialSize);
    }

    /**
     * 扩展对象池
     * @param {number} count - 扩展数量
     */
    expand(count) {
        for (let i = 0; i < count && this.pool.length < this.maxSize; i++) {
            const obj = this.createFunc();
            obj._poolId = `pool_${this.stats.totalCreated}`;
            obj._isInPool = true;
            this.pool.push(obj);
            this.stats.totalCreated++;
        }
        this.stats.currentPoolSize = this.pool.length;
    }

    /**
     * 获取对象
     * @param {...any} args - 传递给重置函数的参数
     * @returns {Object} 对象
     */
    acquire(...args) {
        let obj;

        if (this.pool.length > 0) {
            // 从池中获取
            obj = this.pool.pop();
            this.stats.poolHits++;
            this.stats.totalReused++;
        } else if (this.activeObjects.size < this.maxSize) {
            // 创建新对象
            obj = this.createFunc();
            obj._poolId = `pool_${this.stats.totalCreated}`;
            this.stats.totalCreated++;
            this.stats.poolMisses++;
        } else {
            // 池已满，返回null
            console.warn('ObjectPool: Pool is full, cannot create new object');
            return null;
        }

        // 重置对象
        obj._isInPool = false;
        if (this.resetFunc) {
            this.resetFunc(obj, ...args);
        }

        // 添加到活跃集合
        this.activeObjects.add(obj);

        // 更新统计
        this.stats.currentPoolSize = this.pool.length;
        this.stats.currentActiveCount = this.activeObjects.size;

        return obj;
    }

    /**
     * 释放对象
     * @param {Object} obj - 要释放的对象
     */
    release(obj) {
        if (!obj || obj._isInPool) {
            return;
        }

        // 从活跃集合移除
        this.activeObjects.delete(obj);

        // 清理对象
        this.cleanupObject(obj);

        // 如果池未满，放回池中
        if (this.pool.length < this.maxSize) {
            obj._isInPool = true;
            this.pool.push(obj);
        } else {
            // 池已满，丢弃对象
            this.destroyObject(obj);
        }

        // 更新统计
        this.stats.currentPoolSize = this.pool.length;
        this.stats.currentActiveCount = this.activeObjects.size;
    }

    /**
     * 清理对象
     * @param {Object} obj - 要清理的对象
     */
    cleanupObject(obj) {
        // 默认清理方法
        if (typeof obj.reset === 'function') {
            obj.reset();
        }

        // 清理常见属性
        if (obj.active !== undefined) obj.active = false;
        if (obj.visible !== undefined) obj.visible = false;
        if (obj.x !== undefined) obj.x = 0;
        if (obj.y !== undefined) obj.y = 0;
        if (obj.vx !== undefined) obj.vx = 0;
        if (obj.vy !== undefined) obj.vy = 0;
        if (obj.rotation !== undefined) obj.rotation = 0;
        if (obj.scale !== undefined) obj.scale = 1;
        if (obj.opacity !== undefined) obj.opacity = 1;
        if (obj.age !== undefined) obj.age = 0;
        if (obj.lifetime !== undefined) obj.lifetime = 0;
    }

    /**
     * 销毁对象
     * @param {Object} obj - 要销毁的对象
     */
    destroyObject(obj) {
        if (typeof obj.destroy === 'function') {
            obj.destroy();
        }
        obj._isInPool = false;
    }

    /**
     * 释放所有活跃对象
     */
    releaseAll() {
        const objects = Array.from(this.activeObjects);
        for (const obj of objects) {
            this.release(obj);
        }
    }

    /**
     * 清理对象池
     * @param {number} keepSize - 保留的对象数量
     */
    cleanup(keepSize = this.maxSize / 2) {
        // 释放多余的对象
        while (this.pool.length > keepSize) {
            const obj = this.pool.pop();
            this.destroyObject(obj);
        }

        // 更新统计
        this.stats.currentPoolSize = this.pool.length;
    }

    /**
     * 预分配对象
     * @param {number} count - 预分配数量
     */
    preallocate(count) {
        const needed = Math.min(count, this.maxSize) - this.pool.length;
        if (needed > 0) {
            this.expand(needed);
        }
    }

    /**
     * 获取活跃对象列表
     * @returns {Array} 活跃对象数组
     */
    getActiveObjects() {
        return Array.from(this.activeObjects);
    }

    /**
     * 获取统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            ...this.stats,
            utilization: this.activeObjects.size / this.maxSize,
            reuseRate: this.stats.totalReused / this.stats.totalCreated
        };
    }

    /**
     * 重置统计信息
     */
    resetStats() {
        this.stats = {
            totalCreated: this.stats.totalCreated,
            totalReused: this.stats.totalReused,
            poolHits: 0,
            poolMisses: 0,
            currentPoolSize: this.pool.length,
            currentActiveCount: this.activeObjects.size
        };
    }

    /**
     * 销毁对象池
     */
    destroy() {
        // 销毁所有对象
        for (const obj of this.pool) {
            this.destroyObject(obj);
        }
        for (const obj of this.activeObjects) {
            this.destroyObject(obj);
        }

        // 清空集合
        this.pool = [];
        this.activeObjects.clear();

        // 重置统计
        this.stats = {
            totalCreated: 0,
            totalReused: 0,
            poolHits: 0,
            poolMisses: 0,
            currentPoolSize: 0,
            currentActiveCount: 0
        };
    }

    /**
     * 创建实体对象池
     * @param {Function} entityClass - 实体类
     * @param {number} initialSize - 初始大小
     * @param {number} maxSize - 最大大小
     * @returns {ObjectPool} 对象池实例
     */
    static createEntityPool(entityClass, initialSize = 20, maxSize = 200) {
        const createFunc = () => new entityClass();
        const resetFunc = (entity, config = {}) => {
            // 重置实体属性
            if (entity.reset) {
                entity.reset();
            }

            // 应用新配置
            if (config) {
                Object.assign(entity, config);
            }

            entity.active = true;
            entity.visible = true;
        };

        return new ObjectPool(createFunc, resetFunc, initialSize, maxSize);
    }

    /**
     * 创建粒子对象池
     * @param {Function} particleClass - 粒子类
     * @param {number} initialSize - 初始大小
     * @param {number} maxSize - 最大大小
     * @returns {ObjectPool} 对象池实例
     */
    static createParticlePool(particleClass, initialSize = 50, maxSize = 500) {
        const createFunc = () => new particleClass();
        const resetFunc = (particle, config = {}) => {
            // 重置粒子
            if (particle.reset) {
                particle.reset();
            }

            // 应用新配置
            Object.assign(particle, {
                x: config.x || 0,
                y: config.y || 0,
                vx: config.vx || 0,
                vy: config.vy || 0,
                color: config.color || '#ffffff',
                startSize: config.size || 4,
                endSize: config.endSize || 0,
                lifetime: config.lifetime || 1000,
                age: 0,
                active: true,
                visible: true,
                opacity: 1
            });

            particle.currentSize = particle.startSize;
            particle.width = particle.currentSize;
            particle.height = particle.currentSize;
        };

        return new ObjectPool(createFunc, resetFunc, initialSize, maxSize);
    }

    /**
     * 创建子弹对象池
     * @param {Function} bulletClass - 子弹类
     * @param {number} initialSize - 初始大小
     * @param {number} maxSize - 最大大小
     * @returns {ObjectPool} 对象池实例
     */
    static createBulletPool(bulletClass, initialSize = 30, maxSize = 150) {
        const createFunc = () => new bulletClass();
        const resetFunc = (bullet, config = {}) => {
            // 重置子弹
            if (bullet.reset) {
                bullet.reset();
            }

            // 应用新配置
            Object.assign(bullet, {
                x: config.x || 0,
                y: config.y || 0,
                vx: config.vx || 0,
                vy: config.vy || 0,
                damage: config.damage || 10,
                color: config.color || '#00ffff',
                collisionGroup: config.collisionGroup || 'bullet',
                collisionMask: config.collisionMask || [],
                lifetime: config.lifetime || 3000,
                age: 0,
                active: true,
                visible: true
            });
        };

        return new ObjectPool(createFunc, resetFunc, initialSize, maxSize);
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ObjectPool;
} else {
    window.ObjectPool = ObjectPool;
}