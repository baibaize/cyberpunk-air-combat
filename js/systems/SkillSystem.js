/**
 * 技能系统
 * 管理玩家技能的冷却、激活和效果
 */

class SkillSystem {
    constructor(config = {}) {
        // 玩家引用
        this.player = config.player || null;

        // 技能配置
        this.skills = this.initSkills();

        // 激活的技能效果
        this.activeEffects = new Map();

        // 冷却管理器
        this.cooldownManager = new Map();

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化技能冷却状态
        this.initCooldowns();

        console.log('技能系统初始化完成');
    }

    /**
     * 初始化技能配置
     * @returns {Map} 技能配置映射
     */
    initSkills() {
        const skills = new Map();

        // 从游戏配置加载技能
        for (const [skillKey, skillConfig] of Object.entries(GameConfig.SKILLS)) {
            const skill = {
                key: skillKey.toLowerCase(),
                name: skillConfig.name,
                icon: skillConfig.icon,
                description: skillConfig.description,
                cooldown: skillConfig.cooldown || 0,
                duration: skillConfig.duration || 0,
                energyCost: skillConfig.energyCost || 0,
                color: skillConfig.color || '#ffffff',
                radius: skillConfig.radius || 0,
                damage: skillConfig.damage || 0,
                bulletCount: skillConfig.bulletCount || 0,
                spreadAngle: skillConfig.spreadAngle || 0,

                // 状态
                isActive: false,
                cooldownRemaining: 0,
                activeTimeRemaining: 0,

                // 事件
                onActivate: skillConfig.onActivate,
                onUpdate: skillConfig.onUpdate,
                onDeactivate: skillConfig.onDeactivate
            };

            skills.set(skill.key, skill);
        }

        return skills;
    }

    /**
     * 初始化技能冷却
     */
    initCooldowns() {
        for (const [skillKey, skill] of this.skills) {
            this.cooldownManager.set(skillKey, {
                ready: true,
                remaining: 0,
                total: skill.cooldown
            });
        }
    }

    /**
     * 设置玩家引用
     * @param {Player} player - 玩家实例
     */
    setPlayer(player) {
        this.player = player;
    }

    /**
     * 更新技能系统
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        // 更新技能冷却
        this.updateCooldowns(deltaTime);

        // 更新激活的技能效果
        this.updateActiveEffects(deltaTime);

        // 更新技能持续时间
        this.updateSkillDurations(deltaTime);
    }

    /**
     * 更新技能冷却
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateCooldowns(deltaTime) {
        for (const [skillKey, cooldown] of this.cooldownManager) {
            if (!cooldown.ready) {
                cooldown.remaining -= deltaTime * 1000; // 转换为毫秒

                if (cooldown.remaining <= 0) {
                    cooldown.ready = true;
                    cooldown.remaining = 0;

                    // 触发冷却完成事件
                    this.emit('cooldownComplete', { skill: skillKey });
                }
            }
        }
    }

    /**
     * 更新激活的技能效果
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateActiveEffects(deltaTime) {
        for (const [effectId, effect] of this.activeEffects) {
            if (effect.update) {
                effect.update(deltaTime);
            }

            // 检查效果是否结束
            if (effect.duration) {
                effect.timeRemaining -= deltaTime * 1000;
                if (effect.timeRemaining <= 0) {
                    this.removeEffect(effectId);
                }
            }
        }
    }

    /**
     * 更新技能持续时间
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateSkillDurations(deltaTime) {
        for (const [skillKey, skill] of this.skills) {
            if (skill.isActive && skill.duration > 0) {
                skill.activeTimeRemaining -= deltaTime * 1000;

                if (skill.activeTimeRemaining <= 0) {
                    this.deactivateSkill(skillKey);
                }
            }
        }
    }

    /**
     * 激活技能
     * @param {string} skillKey - 技能键
     * @param {Object} options - 激活选项
     * @returns {boolean} 是否成功激活
     */
    activateSkill(skillKey, options = {}) {
        // 检查玩家是否存在
        if (!this.player) {
            console.warn('技能系统：玩家不存在');
            return false;
        }

        // 获取技能
        const skill = this.skills.get(skillKey.toLowerCase());
        if (!skill) {
            console.warn(`技能系统：未知技能 ${skillKey}`);
            return false;
        }

        // 检查冷却
        const cooldown = this.cooldownManager.get(skill.key);
        if (!cooldown.ready) {
            console.warn(`技能系统：技能 ${skill.name} 仍在冷却中`);
            return false;
        }

        // 检查能量
        if (skill.energyCost > 0 && this.player.energy < skill.energyCost) {
            console.warn(`技能系统：能量不足，需要 ${skill.energyCost} 能量`);
            return false;
        }

        // 消耗能量
        if (skill.energyCost > 0) {
            this.player.energy -= skill.energyCost;
        }

        // 开始冷却
        this.startCooldown(skill.key);

        // 激活技能
        skill.isActive = true;
        skill.activeTimeRemaining = skill.duration;

        // 执行技能效果
        const success = this.executeSkillEffect(skill, options);

        if (success) {
            // 触发技能激活事件
            this.emit('skillActivated', {
                skill: skill.key,
                name: skill.name,
                player: this.player,
                options
            });

            // 游戏事件
            if (this.player.game) {
                this.player.game.emit('skillActivated', {
                    skill: skill.key,
                    name: skill.name,
                    player: this.player,
                    options
                });
            }

            console.log(`技能激活: ${skill.name}`);
        }

        return success;
    }

    /**
     * 执行技能效果
     * @param {Object} skill - 技能对象
     * @param {Object} options - 激活选项
     * @returns {boolean} 是否成功执行
     */
    executeSkillEffect(skill, options) {
        switch (skill.key) {
            case 'shield':
                return this.activateShield(skill, options);
            case 'hack':
                return this.activateHack(skill, options);
            case 'emp':
                return this.activateEMP(skill, options);
            case 'multi':
                return this.activateMultiShot(skill, options);
            default:
                console.warn(`技能系统：未实现的技能效果 ${skill.key}`);
                return false;
        }
    }

    /**
     * 激活能量护盾
     * @param {Object} skill - 技能对象
     * @param {Object} options - 激活选项
     * @returns {boolean} 是否成功
     */
    activateShield(skill, options) {
        if (!this.player) return false;

        // 设置玩家无敌状态
        this.player.setInvincible(skill.duration);

        // 创建护盾视觉效果
        const shieldEffect = {
            type: 'shield',
            radius: Math.max(this.player.width, this.player.height) / 2 + 20,
            color: skill.color,
            opacity: 0.3,
            timeRemaining: skill.duration,
            update: (deltaTime) => {
                // 护盾脉动效果
                const pulse = Math.sin(Date.now() / 200) * 0.1 + 0.9;
                this.player.shieldOpacity = skill.opacity * pulse;
            },
            onRemove: () => {
                this.player.shieldOpacity = 0;
            }
        };

        this.addEffect('shield', shieldEffect);

        return true;
    }

    /**
     * 激活黑客攻击
     * @param {Object} skill - 技能对象
     * @param {Object} options - 激活选项
     * @returns {boolean} 是否成功
     */
    activateHack(skill, options) {
        if (!this.player || !this.player.game) return false;

        const game = this.player.game;

        // 获取范围内的敌机
        const playerCenter = this.player.getCenter();
        const enemies = game.collisionSystem.getEntitiesInArea(
            playerCenter.x,
            playerCenter.y,
            skill.radius,
            'enemy'
        );

        // 瘫痪敌机
        for (const enemy of enemies) {
            // 设置敌机瘫痪状态
            enemy.setParalyzed(skill.duration);

            // 创建网络连接视觉效果
            this.createHackConnection(this.player, enemy, skill);
        }

        // 创建黑客攻击视觉效果
        const hackEffect = {
            type: 'hack',
            radius: skill.radius,
            color: skill.color,
            timeRemaining: skill.duration,
            update: (deltaTime) => {
                // 黑客攻击波动效果
                const progress = 1 - (this.timeRemaining / skill.duration);
                this.hackRadius = skill.radius * (0.8 + 0.2 * Math.sin(progress * Math.PI * 2));
            },
            onRemove: () => {
                // 清理效果
            }
        };

        this.addEffect('hack', hackEffect);

        return true;
    }

    /**
     * 创建黑客连接效果
     * @param {Entity} source - 源实体
     * @param {Entity} target - 目标实体
     * @param {Object} skill - 技能对象
     */
    createHackConnection(source, target, skill) {
        if (!source.game) return;

        const connectionEffect = {
            type: 'hack_connection',
            source,
            target,
            color: skill.color,
            timeRemaining: skill.duration,
            update: (deltaTime) => {
                // 连接线动画
            },
            render: (ctx) => {
                const sourceCenter = source.getCenter();
                const targetCenter = target.getCenter();

                // 绘制连接线
                ctx.strokeStyle = skill.color;
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 3]);
                ctx.beginPath();
                ctx.moveTo(sourceCenter.x, sourceCenter.y);
                ctx.lineTo(targetCenter.x, targetCenter.y);
                ctx.stroke();
                ctx.setLineDash([]);

                // 绘制数据包动画
                const progress = (Date.now() % 1000) / 1000;
                const x = sourceCenter.x + (targetCenter.x - sourceCenter.x) * progress;
                const y = sourceCenter.y + (targetCenter.y - sourceCenter.y) * progress;

                ctx.fillStyle = skill.color;
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const effectId = `hack_connection_${source.id}_${target.id}`;
        this.addEffect(effectId, connectionEffect);
    }

    /**
     * 激活EMP冲击
     * @param {Object} skill - 技能对象
     * @param {Object} options - 激活选项
     * @returns {boolean} 是否成功
     */
    activateEMP(skill, options) {
        if (!this.player || !this.player.game) return false;

        const game = this.player.game;

        // 获取范围内的所有实体
        const playerCenter = this.player.getCenter();
        const entities = game.collisionSystem.getEntitiesInArea(
            playerCenter.x,
            playerCenter.y,
            skill.radius
        );

        // 对范围内的敌机造成伤害
        for (const entity of entities) {
            if (entity.type === 'enemy' && entity.isAlive) {
                entity.takeDamage(skill.damage, this.player);
            }
        }

        // 创建EMP冲击视觉效果
        const empEffect = {
            type: 'emp',
            radius: skill.radius,
            color: skill.color,
            timeRemaining: 1000, // 1秒视觉效果
            update: (deltaTime) => {
                // EMP波动扩散效果
                const progress = 1 - (this.timeRemaining / 1000);
                this.empRadius = skill.radius * progress;
            },
            render: (ctx) => {
                const center = this.player.getCenter();

                // 绘制EMP冲击波
                ctx.strokeStyle = skill.color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(center.x, center.y, this.empRadius, 0, Math.PI * 2);
                ctx.stroke();

                // 绘制内圈
                ctx.strokeStyle = skill.color.replace(')', ', 0.5)').replace('rgb', 'rgba');
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(center.x, center.y, this.empRadius * 0.7, 0, Math.PI * 2);
                ctx.stroke();
            }
        };

        this.addEffect('emp', empEffect);

        return true;
    }

    /**
     * 激活多重射击
     * @param {Object} skill - 技能对象
     * @param {Object} options - 激活选项
     * @returns {boolean} 是否成功
     */
    activateMultiShot(skill, options) {
        if (!this.player) return false;

        // 设置玩家多重射击状态
        this.player.multiShotActive = true;
        this.player.multiShotCount = skill.bulletCount;
        this.player.multiShotSpread = skill.spreadAngle;

        // 创建多重射击效果
        const multiShotEffect = {
            type: 'multi_shot',
            timeRemaining: skill.duration,
            update: (deltaTime) => {
                // 检查是否仍在持续时间内
            },
            onRemove: () => {
                this.player.multiShotActive = false;
            }
        };

        this.addEffect('multi_shot', multiShotEffect);

        return true;
    }

    /**
     * 停用技能
     * @param {string} skillKey - 技能键
     */
    deactivateSkill(skillKey) {
        const skill = this.skills.get(skillKey.toLowerCase());
        if (!skill || !skill.isActive) return;

        skill.isActive = false;
        skill.activeTimeRemaining = 0;

        // 执行停用逻辑
        switch (skill.key) {
            case 'multi':
                if (this.player) {
                    this.player.multiShotActive = false;
                }
                break;
            // 其他技能的停用逻辑
        }

        // 触发技能停用事件
        this.emit('skillDeactivated', {
            skill: skill.key,
            name: skill.name
        });

        console.log(`技能停用: ${skill.name}`);
    }

    /**
     * 开始技能冷却
     * @param {string} skillKey - 技能键
     */
    startCooldown(skillKey) {
        const skill = this.skills.get(skillKey);
        if (!skill) return;

        const cooldown = this.cooldownManager.get(skillKey);
        if (!cooldown) return;

        cooldown.ready = false;
        cooldown.remaining = skill.cooldown;
        cooldown.total = skill.cooldown;

        // 触发冷却开始事件
        this.emit('cooldownStarted', {
            skill: skillKey,
            duration: skill.cooldown
        });
    }

    /**
     * 添加效果
     * @param {string} effectId - 效果ID
     * @param {Object} effect - 效果对象
     */
    addEffect(effectId, effect) {
        this.activeEffects.set(effectId, effect);

        // 初始化效果
        if (effect.init) {
            effect.init();
        }
    }

    /**
     * 移除效果
     * @param {string} effectId - 效果ID
     */
    removeEffect(effectId) {
        const effect = this.activeEffects.get(effectId);
        if (!effect) return;

        // 执行移除逻辑
        if (effect.onRemove) {
            effect.onRemove();
        }

        this.activeEffects.delete(effectId);
    }

    /**
     * 获取技能冷却状态
     * @param {string} skillKey - 技能键
     * @returns {Object|null} 冷却状态
     */
    getSkillCooldown(skillKey) {
        return this.cooldownManager.get(skillKey.toLowerCase()) || null;
    }

    /**
     * 获取技能信息
     * @param {string} skillKey - 技能键
     * @returns {Object|null} 技能信息
     */
    getSkillInfo(skillKey) {
        const skill = this.skills.get(skillKey.toLowerCase());
        if (!skill) return null;

        const cooldown = this.getSkillCooldown(skillKey);
        const skillCopy = { ...skill };

        // 添加冷却信息
        skillCopy.cooldownInfo = cooldown;

        return skillCopy;
    }

    /**
     * 获取所有技能信息
     * @returns {Array} 技能信息数组
     */
    getAllSkillsInfo() {
        const skillsInfo = [];

        for (const [skillKey, skill] of this.skills) {
            const cooldown = this.getSkillCooldown(skillKey);
            skillsInfo.push({
                key: skill.key,
                name: skill.name,
                icon: skill.icon,
                description: skill.description,
                isActive: skill.isActive,
                cooldown: skill.cooldown,
                cooldownRemaining: cooldown ? cooldown.remaining : 0,
                cooldownReady: cooldown ? cooldown.ready : true,
                energyCost: skill.energyCost,
                duration: skill.duration,
                activeTimeRemaining: skill.activeTimeRemaining
            });
        }

        return skillsInfo;
    }

    /**
     * 重置所有技能冷却
     */
    resetAllCooldowns() {
        for (const [skillKey, cooldown] of this.cooldownManager) {
            cooldown.ready = true;
            cooldown.remaining = 0;
        }

        console.log('所有技能冷却已重置');
    }

    /**
     * 减少所有技能冷却时间
     * @param {number} amount - 减少的毫秒数
     */
    reduceAllCooldowns(amount) {
        for (const [skillKey, cooldown] of this.cooldownManager) {
            if (!cooldown.ready) {
                cooldown.remaining = Math.max(0, cooldown.remaining - amount);

                if (cooldown.remaining <= 0) {
                    cooldown.ready = true;
                    cooldown.remaining = 0;
                }
            }
        }
    }

    /**
     * 渲染技能效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderEffects(ctx) {
        for (const [effectId, effect] of this.activeEffects) {
            if (effect.render) {
                effect.render(ctx);
            }
        }
    }

    /**
     * 事件系统
     */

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
                console.error(`技能系统事件错误 ${event}:`, error);
            }
        }
    }

    /**
     * 获取系统统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        let activeEffectsCount = 0;
        let activeSkillsCount = 0;

        for (const [skillKey, skill] of this.skills) {
            if (skill.isActive) activeSkillsCount++;
        }

        return {
            totalSkills: this.skills.size,
            activeSkills: activeSkillsCount,
            activeEffects: this.activeEffects.size,
            skills: this.getAllSkillsInfo()
        };
    }

    /**
     * 清理系统
     */
    clear() {
        // 清理所有效果
        for (const [effectId, effect] of this.activeEffects) {
            if (effect.onRemove) {
                effect.onRemove();
            }
        }
        this.activeEffects.clear();

        // 重置所有技能状态
        for (const [skillKey, skill] of this.skills) {
            skill.isActive = false;
            skill.activeTimeRemaining = 0;
        }

        // 重置冷却
        this.initCooldowns();

        console.log('技能系统已清理');
    }

    /**
     * 销毁系统
     */
    destroy() {
        this.clear();
        this.eventListeners.clear();
        this.player = null;

        console.log('技能系统已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SkillSystem;
} else {
    window.SkillSystem = SkillSystem;
}