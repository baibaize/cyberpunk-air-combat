/**
 * 碰撞检测系统
 * 使用空间分区优化碰撞检测性能
 */

class CollisionSystem {
    constructor(config = {}) {
        // 配置
        this.gridSize = config.gridSize || 100;
        this.broadPhase = config.broadPhase !== undefined ? config.broadPhase : true;
        this.debug = config.debug || false;

        // 实体管理
        this.entities = new Map(); // id -> entity
        this.grid = new Map(); // 空间分区网格
        this.gridBuckets = new Map(); // 网格桶：gridKey -> Set(entityId)

        // 碰撞对缓存
        this.collisionPairs = new Set();

        // 性能统计
        this.stats = {
            totalEntities: 0,
            activeEntities: 0,
            gridCells: 0,
            collisionsChecked: 0,
            collisionsFound: 0,
            broadPhaseTime: 0,
            narrowPhaseTime: 0,
            updateTime: 0
        };

        // 调试绘制
        this.debugDrawEnabled = false;

        console.log('碰撞检测系统初始化完成');
    }

    /**
     * 添加实体
     * @param {Entity} entity - 要添加的实体
     */
    addEntity(entity) {
        if (!entity || !entity.collidable) return;

        this.entities.set(entity.id, entity);

        if (this.broadPhase) {
            this.addToGrid(entity);
        }

        this.updateStats();
    }

    /**
     * 移除实体
     * @param {Entity} entity - 要移除的实体
     */
    removeEntity(entity) {
        if (!entity) return;

        this.entities.delete(entity.id);

        if (this.broadPhase) {
            this.removeFromGrid(entity);
        }

        // 从碰撞对缓存中移除相关项
        this.removeCollisionPairs(entity.id);

        this.updateStats();
    }

    /**
     * 更新实体位置（用于移动的实体）
     * @param {Entity} entity - 要更新的实体
     */
    updateEntity(entity) {
        if (!entity || !this.broadPhase) return;

        // 检查实体是否在网格中移动
        const oldGridKey = this.getEntityGridKey(entity, true);
        this.removeFromGrid(entity);
        this.addToGrid(entity);
        const newGridKey = this.getEntityGridKey(entity, true);

        // 如果网格位置变化，更新所有相关实体的网格位置
        if (oldGridKey !== newGridKey) {
            // 重新计算受影响网格中的实体
            this.updateAffectedEntities(entity);
        }
    }

    /**
     * 更新受影响实体
     * @param {Entity} movedEntity - 移动的实体
     */
    updateAffectedEntities(movedEntity) {
        // 获取移动实体所在的网格
        const gridKeys = this.getEntityGridKeys(movedEntity);

        // 收集所有受影响的实体
        const affectedEntities = new Set();
        for (const gridKey of gridKeys) {
            const bucket = this.gridBuckets.get(gridKey);
            if (bucket) {
                for (const entityId of bucket) {
                    affectedEntities.add(entityId);
                }
            }
        }

        // 重新检查这些实体的碰撞
        for (const entityId of affectedEntities) {
            const entity = this.entities.get(entityId);
            if (entity && entity !== movedEntity) {
                this.checkCollision(movedEntity, entity);
            }
        }
    }

    /**
     * 添加实体到网格
     * @param {Entity} entity - 实体
     */
    addToGrid(entity) {
        const gridKeys = this.getEntityGridKeys(entity);

        for (const gridKey of gridKeys) {
            if (!this.gridBuckets.has(gridKey)) {
                this.gridBuckets.set(gridKey, new Set());
            }

            const bucket = this.gridBuckets.get(gridKey);
            bucket.add(entity.id);

            // 记录实体所在的网格
            if (!this.grid.has(entity.id)) {
                this.grid.set(entity.id, new Set());
            }
            this.grid.get(entity.id).add(gridKey);
        }
    }

    /**
     * 从网格中移除实体
     * @param {Entity} entity - 实体
     */
    removeFromGrid(entity) {
        const gridKeys = this.grid.get(entity.id);
        if (!gridKeys) return;

        for (const gridKey of gridKeys) {
            const bucket = this.gridBuckets.get(gridKey);
            if (bucket) {
                bucket.delete(entity.id);

                // 如果桶为空，删除桶
                if (bucket.size === 0) {
                    this.gridBuckets.delete(gridKey);
                }
            }
        }

        this.grid.delete(entity.id);
    }

    /**
     * 获取实体所在的网格键
     * @param {Entity} entity - 实体
     * @returns {string[]} 网格键数组
     */
    getEntityGridKeys(entity) {
        const keys = new Set();

        // 获取实体边界框覆盖的网格范围
        const bounds = entity.getBounds();
        const startX = Math.floor(bounds.x / this.gridSize);
        const startY = Math.floor(bounds.y / this.gridSize);
        const endX = Math.floor(bounds.right / this.gridSize);
        const endY = Math.floor(bounds.bottom / this.gridSize);

        // 生成所有网格键
        for (let x = startX; x <= endX; x++) {
            for (let y = startY; y <= endY; y++) {
                keys.add(`${x},${y}`);
            }
        }

        return Array.from(keys);
    }

    /**
     * 获取实体主网格键（用于快速查找）
     * @param {Entity} entity - 实体
     * @param {boolean} useCenter - 是否使用中心点
     * @returns {string} 网格键
     */
    getEntityGridKey(entity, useCenter = false) {
        if (useCenter) {
            const center = entity.getCenter();
            const gridX = Math.floor(center.x / this.gridSize);
            const gridY = Math.floor(center.y / this.gridSize);
            return `${gridX},${gridY}`;
        } else {
            const bounds = entity.getBounds();
            const gridX = Math.floor(bounds.x / this.gridSize);
            const gridY = Math.floor(bounds.y / this.gridSize);
            return `${gridX},${gridY}`;
        }
    }

    /**
     * 更新碰撞检测系统
     */
    update() {
        const startTime = performance.now();

        // 重置碰撞对缓存
        this.collisionPairs.clear();
        this.stats.collisionsChecked = 0;
        this.stats.collisionsFound = 0;

        if (this.broadPhase) {
            // 使用空间分区的宽阶段检测
            this.broadPhaseDetection();
        } else {
            // 朴素检测（所有实体两两检查）
            this.naiveDetection();
        }

        // 处理碰撞事件
        this.handleCollisions();

        this.stats.updateTime = performance.now() - startTime;
        this.updateStats();
    }

    /**
     * 宽阶段碰撞检测（空间分区）
     */
    broadPhaseDetection() {
        const broadPhaseStart = performance.now();

        // 遍历所有网格桶
        for (const [gridKey, bucket] of this.gridBuckets) {
            const entityIds = Array.from(bucket);

            // 检查桶内实体的碰撞
            for (let i = 0; i < entityIds.length; i++) {
                for (let j = i + 1; j < entityIds.length; j++) {
                    const entityA = this.entities.get(entityIds[i]);
                    const entityB = this.entities.get(entityIds[j]);

                    if (entityA && entityB && this.shouldCheckCollision(entityA, entityB)) {
                        this.stats.collisionsChecked++;

                        // 快速拒绝测试（AABB）
                        if (this.checkAABBCollision(entityA, entityB)) {
                            const pairKey = this.getCollisionPairKey(entityA.id, entityB.id);
                            this.collisionPairs.add(pairKey);
                            this.stats.collisionsFound++;
                        }
                    }
                }
            }
        }

        this.stats.broadPhaseTime = performance.now() - broadPhaseStart;
    }

    /**
     * 朴素碰撞检测
     */
    naiveDetection() {
        const narrowPhaseStart = performance.now();

        const entityArray = Array.from(this.entities.values());

        for (let i = 0; i < entityArray.length; i++) {
            for (let j = i + 1; j < entityArray.length; j++) {
                const entityA = entityArray[i];
                const entityB = entityArray[j];

                if (this.shouldCheckCollision(entityA, entityB)) {
                    this.stats.collisionsChecked++;

                    if (this.checkAABBCollision(entityA, entityB)) {
                        const pairKey = this.getCollisionPairKey(entityA.id, entityB.id);
                        this.collisionPairs.add(pairKey);
                        this.stats.collisionsFound++;
                    }
                }
            }
        }

        this.stats.narrowPhaseTime = performance.now() - narrowPhaseStart;
    }

    /**
     * 检查是否应该检测这两个实体的碰撞
     * @param {Entity} entityA - 实体A
     * @param {Entity} entityB - 实体B
     * @returns {boolean} 是否应该检测
     */
    shouldCheckCollision(entityA, entityB) {
        // 检查碰撞组和碰撞掩码
        const groupA = entityA.collisionGroup;
        const groupB = entityB.collisionGroup;
        const maskA = entityA.collisionMask;
        const maskB = entityB.collisionMask;

        // 只要有一方包含另一方的组，就检测碰撞
        return maskA.includes(groupB) || maskB.includes(groupA);
    }

    /**
     * 检查AABB碰撞
     * @param {Entity} entityA - 实体A
     * @param {Entity} entityB - 实体B
     * @returns {boolean} 是否碰撞
     */
    checkAABBCollision(entityA, entityB) {
        const boundsA = entityA.getBounds();
        const boundsB = entityB.getBounds();

        return boundsA.x < boundsB.right &&
               boundsA.right > boundsB.x &&
               boundsA.y < boundsB.bottom &&
               boundsA.bottom > boundsB.y;
    }

    /**
     * 获取碰撞对键
     * @param {string} idA - 实体A的ID
     * @param {string} idB - 实体B的ID
     * @returns {string} 碰撞对键
     */
    getCollisionPairKey(idA, idB) {
        // 确保键的顺序一致（id小的在前）
        return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
    }

    /**
     * 从碰撞对缓存中移除实体相关的碰撞对
     * @param {string} entityId - 实体ID
     */
    removeCollisionPairs(entityId) {
        const pairsToRemove = [];

        for (const pairKey of this.collisionPairs) {
            const [idA, idB] = pairKey.split('|');
            if (idA === entityId || idB === entityId) {
                pairsToRemove.push(pairKey);
            }
        }

        for (const pairKey of pairsToRemove) {
            this.collisionPairs.delete(pairKey);
        }
    }

    /**
     * 处理碰撞事件
     */
    handleCollisions() {
        for (const pairKey of this.collisionPairs) {
            const [idA, idB] = pairKey.split('|');
            const entityA = this.entities.get(idA);
            const entityB = this.entities.get(idB);

            if (entityA && entityB) {
                // 触发实体碰撞事件
                entityA.emit('collision', { other: entityB, entity: entityA });
                entityB.emit('collision', { other: entityA, entity: entityB });

                // 处理碰撞响应（伤害等）
                this.handleCollisionResponse(entityA, entityB);
            }
        }
    }

    /**
     * 处理碰撞响应
     * @param {Entity} entityA - 实体A
     * @param {Entity} entityB - 实体B
     */
    handleCollisionResponse(entityA, entityB) {
        // 根据实体类型处理不同的碰撞响应

        // 子弹与敌机碰撞
        if (entityA.type === 'bullet' && entityB.type === 'enemy') {
            this.handleBulletEnemyCollision(entityA, entityB);
        } else if (entityA.type === 'enemy' && entityB.type === 'bullet') {
            this.handleBulletEnemyCollision(entityB, entityA);
        }

        // 玩家与敌机碰撞
        else if (entityA.type === 'player' && entityB.type === 'enemy') {
            this.handlePlayerEnemyCollision(entityA, entityB);
        } else if (entityA.type === 'enemy' && entityB.type === 'player') {
            this.handlePlayerEnemyCollision(entityB, entityA);
        }

        // 敌机与敌机碰撞（避免堆叠）
        else if (entityA.type === 'enemy' && entityB.type === 'enemy') {
            this.handleEnemyEnemyCollision(entityA, entityB);
        }
    }

    /**
     * 处理子弹与敌机碰撞
     * @param {Entity} bullet - 子弹
     * @param {Entity} enemy - 敌机
     */
    handleBulletEnemyCollision(bullet, enemy) {
        // 子弹造成伤害
        if (bullet.damage) {
            enemy.takeDamage(bullet.damage, bullet);

            // 子弹命中后消失
            bullet.destroy();
        }
    }

    /**
     * 处理玩家与敌机碰撞
     * @param {Entity} player - 玩家
     * @param {Entity} enemy - 敌机
     */
    handlePlayerEnemyCollision(player, enemy) {
        // 玩家受到伤害
        if (enemy.damage) {
            player.takeDamage(enemy.damage, enemy);
        }

        // 敌机受到反弹伤害（可选）
        if (player.collisionDamage) {
            enemy.takeDamage(player.collisionDamage, player);
        }
    }

    /**
     * 处理敌机与敌机碰撞
     * @param {Entity} enemy1 - 敌机1
     * @param {Entity} enemy2 - 敌机2
     */
    handleEnemyEnemyCollision(enemy1, enemy2) {
        // 简单的排斥力，避免敌机堆叠
        const center1 = enemy1.getCenter();
        const center2 = enemy2.getCenter();

        const dx = center2.x - center1.x;
        const dy = center2.y - center1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            const minDistance = (enemy1.width + enemy2.width) / 2;
            const overlap = minDistance - distance;

            if (overlap > 0) {
                // 计算排斥力
                const forceX = (dx / distance) * overlap * 0.5;
                const forceY = (dy / distance) * overlap * 0.5;

                // 应用排斥力
                enemy1.x -= forceX;
                enemy1.y -= forceY;
                enemy2.x += forceX;
                enemy2.y += forceY;
            }
        }
    }

    /**
     * 检查射线与实体碰撞
     * @param {number} x1 - 起点X
     * @param {number} y1 - 起点Y
     * @param {number} x2 - 终点X
     * @param {number} y2 - 终点Y
     * @param {string} collisionGroup - 碰撞组
     * @returns {Array} 碰撞结果数组
     */
    raycast(x1, y1, x2, y2, collisionGroup = 'default') {
        const results = [];

        // 简化的射线检测：检查线段与实体边界框的相交
        for (const entity of this.entities.values()) {
            if (!entity.collidable || !entity.collisionMask.includes(collisionGroup)) {
                continue;
            }

            const bounds = entity.getBounds();
            const hit = this.lineIntersectsRect(x1, y1, x2, y2, bounds);

            if (hit) {
                results.push({
                    entity,
                    point: hit.point,
                    distance: hit.distance
                });
            }
        }

        // 按距离排序
        results.sort((a, b) => a.distance - b.distance);

        return results;
    }

    /**
     * 检查线段与矩形是否相交
     * @param {number} x1 - 起点X
     * @param {number} y1 - 起点Y
     * @param {number} x2 - 终点X
     * @param {number} y2 - 终点Y
     * @param {Object} rect - 矩形边界框
     * @returns {Object|null} 交点信息或null
     */
    lineIntersectsRect(x1, y1, x2, y2, rect) {
        // Liang-Barsky线段裁剪算法
        let t0 = 0;
        let t1 = 1;

        const dx = x2 - x1;
        const dy = y2 - y1;

        const p = [-dx, dx, -dy, dy];
        const q = [x1 - rect.x, rect.right - x1, y1 - rect.y, rect.bottom - y1];

        for (let i = 0; i < 4; i++) {
            if (p[i] === 0) {
                if (q[i] < 0) return null; // 线段平行且在矩形外部
            } else {
                const t = q[i] / p[i];
                if (p[i] < 0) {
                    if (t > t1) return null;
                    if (t > t0) t0 = t;
                } else {
                    if (t < t0) return null;
                    if (t < t1) t1 = t;
                }
            }
        }

        if (t0 > t1) return null;

        // 计算交点
        const intersectX = x1 + t0 * dx;
        const intersectY = y1 + t0 * dy;

        return {
            point: { x: intersectX, y: intersectY },
            distance: t0 * Math.sqrt(dx * dx + dy * dy)
        };
    }

    /**
     * 获取区域内的实体
     * @param {number} x - 区域中心X
     * @param {number} y - 区域中心Y
     * @param {number} radius - 区域半径
     * @param {string} filterType - 过滤类型
     * @returns {Array} 实体数组
     */
    getEntitiesInArea(x, y, radius, filterType = null) {
        const entitiesInArea = [];

        for (const entity of this.entities.values()) {
            const center = entity.getCenter();
            const dx = center.x - x;
            const dy = center.y - y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance <= radius) {
                if (!filterType || entity.type === filterType) {
                    entitiesInArea.push(entity);
                }
            }
        }

        return entitiesInArea;
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        this.stats.totalEntities = this.entities.size;
        this.stats.activeEntities = this.entities.size; // 简化
        this.stats.gridCells = this.gridBuckets.size;
    }

    /**
     * 获取统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * 渲染调试信息
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderDebug(ctx) {
        if (!this.debug || !this.debugDrawEnabled) return;

        // 保存上下文状态
        ctx.save();

        // 绘制网格
        if (GameConfig.DEBUG.SHOW_GRID) {
            this.renderGrid(ctx);
        }

        // 绘制碰撞框
        if (GameConfig.DEBUG.SHOW_HITBOXES) {
            this.renderHitboxes(ctx);
        }

        // 绘制碰撞对
        this.renderCollisionPairs(ctx);

        // 恢复上下文状态
        ctx.restore();
    }

    /**
     * 渲染网格
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderGrid(ctx) {
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
        ctx.lineWidth = 1;

        const width = ctx.canvas.width;
        const height = ctx.canvas.height;

        // 绘制垂直线
        for (let x = 0; x <= width; x += this.gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }

        // 绘制水平线
        for (let y = 0; y <= height; y += this.gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        // 绘制网格统计
        ctx.fillStyle = '#00ff00';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`网格数: ${this.gridBuckets.size}`, width - 10, 20);
    }

    /**
     * 渲染碰撞框
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderHitboxes(ctx) {
        for (const entity of this.entities.values()) {
            if (!entity.collidable) continue;

            const bounds = entity.getBounds();

            // 绘制碰撞框
            ctx.strokeStyle = entity.invincible ? '#ffff00' : '#00ff00';
            ctx.lineWidth = 1;
            ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

            // 绘制碰撞半径（圆形）
            const center = entity.getCenter();
            ctx.beginPath();
            ctx.arc(center.x, center.y, entity.collisionRadius, 0, Math.PI * 2);
            ctx.strokeStyle = '#ff00ff';
            ctx.lineWidth = 1;
            ctx.stroke();

            // 绘制碰撞组标签
            ctx.fillStyle = '#ffffff';
            ctx.font = '8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(entity.collisionGroup, center.x, center.y - 10);
        }
    }

    /**
     * 渲染碰撞对
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderCollisionPairs(ctx) {
        if (this.collisionPairs.size === 0) return;

        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;

        for (const pairKey of this.collisionPairs) {
            const [idA, idB] = pairKey.split('|');
            const entityA = this.entities.get(idA);
            const entityB = this.entities.get(idB);

            if (entityA && entityB) {
                const centerA = entityA.getCenter();
                const centerB = entityB.getCenter();

                // 绘制连接线
                ctx.beginPath();
                ctx.moveTo(centerA.x, centerA.y);
                ctx.lineTo(centerB.x, centerB.y);
                ctx.stroke();
            }
        }
    }

    /**
     * 清理系统
     */
    clear() {
        this.entities.clear();
        this.grid.clear();
        this.gridBuckets.clear();
        this.collisionPairs.clear();

        console.log('碰撞检测系统已清理');
    }

    /**
     * 销毁系统
     */
    destroy() {
        this.clear();
        console.log('碰撞检测系统已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CollisionSystem;
} else {
    window.CollisionSystem = CollisionSystem;
}