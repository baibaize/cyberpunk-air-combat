/**
 * 升级系统
 * 管理玩家属性升级、技能解锁和商店系统
 */

class UpgradeSystem {
    constructor(config = {}) {
        // 玩家引用
        this.player = config.player || null;

        // 升级配置
        this.upgrades = this.initUpgrades();

        // 已购买的升级
        this.purchasedUpgrades = new Map();

        // 升级点数
        this.upgradePoints = 0;

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化升级状态
        this.initUpgradeStates();

        console.log('升级系统初始化完成');
    }

    /**
     * 初始化升级配置
     * @returns {Map} 升级配置映射
     */
    initUpgrades() {
        const upgrades = new Map();

        // 从游戏配置加载升级
        for (const [upgradeKey, upgradeConfig] of Object.entries(GameConfig.UPGRADES)) {
            const upgrade = {
                key: upgradeKey.toLowerCase(),
                name: upgradeConfig.name,
                description: upgradeConfig.description,
                baseCost: upgradeConfig.baseCost || 100,
                costIncrease: upgradeConfig.costIncrease || 1.5,
                maxLevel: upgradeConfig.maxLevel || 5,
                effect: upgradeConfig.effect || ((level) => 1 + level * 0.1),

                // 状态
                level: 0,
                currentCost: upgradeConfig.baseCost,
                isUnlocked: false,
                isMaxed: false,

                // 应用效果函数
                applyEffect: this.getApplyEffectFunction(upgradeKey)
            };

            upgrades.set(upgrade.key, upgrade);
        }

        return upgrades;
    }

    /**
     * 获取应用效果函数
     * @param {string} upgradeKey - 升级键
     * @returns {Function} 应用效果函数
     */
    getApplyEffectFunction(upgradeKey) {
        switch (upgradeKey.toLowerCase()) {
            case 'damage':
                return this.applyDamageUpgrade.bind(this);
            case 'fire_rate':
                return this.applyFireRateUpgrade.bind(this);
            case 'health':
                return this.applyHealthUpgrade.bind(this);
            case 'shield':
                return this.applyShieldUpgrade.bind(this);
            case 'cooldown':
                return this.applyCooldownUpgrade.bind(this);
            case 'energy':
                return this.applyEnergyUpgrade.bind(this);
            default:
                return this.applyDefaultUpgrade.bind(this);
        }
    }

    /**
     * 初始化升级状态
     */
    initUpgradeStates() {
        for (const [upgradeKey, upgrade] of this.upgrades) {
            upgrade.currentCost = upgrade.baseCost;
            upgrade.level = 0;
            upgrade.isUnlocked = false;
            upgrade.isMaxed = false;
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
     * 更新升级系统
     */
    update() {
        // 更新升级点数显示
        this.updateUpgradePoints();

        // 检查可用的升级
        this.checkAvailableUpgrades();
    }

    /**
     * 更新升级点数
     */
    updateUpgradePoints() {
        if (this.player) {
            this.upgradePoints = this.player.score;
        }
    }

    /**
     * 检查可用的升级
     */
    checkAvailableUpgrades() {
        for (const [upgradeKey, upgrade] of this.upgrades) {
            upgrade.isUnlocked = upgrade.level < upgrade.maxLevel && this.upgradePoints >= upgrade.currentCost;
        }
    }

    /**
     * 购买并应用升级
     * @param {string} upgradeKey - 升级键
     * @returns {boolean} 是否成功购买
     */
    applyUpgrade(upgradeKey) {
        const upgrade = this.upgrades.get(upgradeKey.toLowerCase());
        if (!upgrade) {
            console.warn(`升级系统：未知升级 ${upgradeKey}`);
            return false;
        }

        // 检查是否已达到最大等级
        if (upgrade.isMaxed) {
            console.warn(`升级系统：${upgrade.name} 已达到最大等级`);
            return false;
        }

        // 检查是否有足够的点数
        if (this.upgradePoints < upgrade.currentCost) {
            console.warn(`升级系统：点数不足，需要 ${upgrade.currentCost}，当前 ${this.upgradePoints}`);
            return false;
        }

        // 扣除点数
        this.upgradePoints -= upgrade.currentCost;
        if (this.player) {
            this.player.score = this.upgradePoints;
        }

        // 增加等级
        upgrade.level++;
        upgrade.isUnlocked = false;

        // 检查是否达到最大等级
        if (upgrade.level >= upgrade.maxLevel) {
            upgrade.isMaxed = true;
            upgrade.isUnlocked = false;
        } else {
            // 计算下一级成本
            upgrade.currentCost = Math.floor(upgrade.baseCost * Math.pow(upgrade.costIncrease, upgrade.level));
        }

        // 应用升级效果
        const success = upgrade.applyEffect(upgrade.level, upgrade);

        if (success) {
            // 记录购买
            this.recordPurchase(upgradeKey, upgrade.level, upgrade.currentCost);

            // 触发升级事件
            this.emit('upgradeApplied', {
                upgrade: upgrade.key,
                name: upgrade.name,
                level: upgrade.level,
                cost: upgrade.currentCost,
                player: this.player
            });

            // 游戏事件
            if (this.player && this.player.game) {
                this.player.game.emit('upgradeApplied', {
                    upgrade: upgrade.key,
                    name: upgrade.name,
                    level: upgrade.level
                });
            }

            console.log(`升级应用: ${upgrade.name} Lv.${upgrade.level}`);
            console.log(`效果: ${upgrade.effect(upgrade.level)}`);
            console.log(`下一级成本: ${upgrade.currentCost} 点数`);
        }

        // 更新UI
        this.updateUpgradeUI(upgradeKey);

        return success;
    }

    /**
     * 记录购买
     * @param {string} upgradeKey - 升级键
     * @param {number} level - 等级
     * @param {number} cost - 成本
     */
    recordPurchase(upgradeKey, level, cost) {
        const purchaseRecord = {
            upgradeKey,
            level,
            cost,
            timestamp: Date.now()
        };

        if (!this.purchasedUpgrades.has(upgradeKey)) {
            this.purchasedUpgrades.set(upgradeKey, []);
        }

        this.purchasedUpgrades.get(upgradeKey).push(purchaseRecord);
    }

    /**
     * 应用伤害升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyDamageUpgrade(level, upgrade) {
        if (!this.player) return false;

        const multiplier = upgrade.effect(level);
        this.player.bulletDamage = Math.floor(GameConfig.PLAYER.BULLET_DAMAGE * multiplier);

        console.log(`伤害升级: ${GameConfig.PLAYER.BULLET_DAMAGE} -> ${this.player.bulletDamage}`);

        return true;
    }

    /**
     * 应用射速升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyFireRateUpgrade(level, upgrade) {
        if (!this.player) return false;

        const multiplier = upgrade.effect(level);
        this.player.shootInterval = Math.max(50, Math.floor(GameConfig.PLAYER.SHOOT_INTERVAL * multiplier));

        console.log(`射速升级: ${GameConfig.PLAYER.SHOOT_INTERVAL}ms -> ${this.player.shootInterval}ms`);

        return true;
    }

    /**
     * 应用生命值升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyHealthUpgrade(level, upgrade) {
        if (!this.player) return false;

        const multiplier = upgrade.effect(level);
        const oldMaxHealth = this.player.maxHealth;
        this.player.maxHealth = Math.floor(GameConfig.PLAYER.MAX_HEALTH * multiplier);

        // 按比例恢复当前生命值
        const healthRatio = this.player.health / oldMaxHealth;
        this.player.health = Math.floor(this.player.maxHealth * healthRatio);

        console.log(`生命值升级: ${oldMaxHealth} -> ${this.player.maxHealth}`);

        return true;
    }

    /**
     * 应用护盾升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyShieldUpgrade(level, upgrade) {
        if (!this.player) return false;

        const multiplier = upgrade.effect(level);
        const shieldSkill = GameConfig.SKILLS.SHIELD;
        shieldSkill.duration = Math.floor(shieldSkill.duration * multiplier);

        console.log(`护盾升级: 持续时间增加 ${multiplier}x`);

        return true;
    }

    /**
     * 应用冷却缩减升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyCooldownUpgrade(level, upgrade) {
        if (!this.player) return false;

        const multiplier = upgrade.effect(level);

        // 更新所有技能的冷却时间
        for (const [skillKey, skill] of Object.entries(GameConfig.SKILLS)) {
            if (skill.cooldown) {
                skill.cooldown = Math.floor(skill.cooldown * multiplier);
            }
        }

        console.log(`冷却缩减升级: 所有技能冷却减少 ${(1 - multiplier) * 100}%`);

        return true;
    }

    /**
     * 应用能量恢复升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyEnergyUpgrade(level, upgrade) {
        if (!this.player) return false;

        const multiplier = upgrade.effect(level);
        this.player.energyRegen = GameConfig.PLAYER.ENERGY_REGEN * multiplier;

        console.log(`能量恢复升级: ${GameConfig.PLAYER.ENERGY_REGEN}/s -> ${this.player.energyRegen}/s`);

        return true;
    }

    /**
     * 应用默认升级
     * @param {number} level - 等级
     * @param {Object} upgrade - 升级对象
     * @returns {boolean} 是否成功
     */
    applyDefaultUpgrade(level, upgrade) {
        console.log(`应用默认升级: ${upgrade.name} Lv.${level}`);
        console.log(`效果倍数: ${upgrade.effect(level)}`);
        return true;
    }

    /**
     * 获取升级信息
     * @param {string} upgradeKey - 升级键
     * @returns {Object|null} 升级信息
     */
    getUpgradeInfo(upgradeKey) {
        const upgrade = this.upgrades.get(upgradeKey.toLowerCase());
        if (!upgrade) return null;

        const nextCost = upgrade.isMaxed ? 0 : upgrade.currentCost;
        const nextEffect = upgrade.isMaxed ? upgrade.effect(upgrade.level) : upgrade.effect(upgrade.level + 1);
        const currentEffect = upgrade.effect(upgrade.level);

        return {
            key: upgrade.key,
            name: upgrade.name,
            description: upgrade.description,
            level: upgrade.level,
            maxLevel: upgrade.maxLevel,
            currentCost: upgrade.currentCost,
            nextCost: nextCost,
            isUnlocked: upgrade.isUnlocked,
            isMaxed: upgrade.isMaxed,
            currentEffect: currentEffect,
            nextEffect: nextEffect,
            effectDescription: this.getEffectDescription(upgrade.key, currentEffect, nextEffect)
        };
    }

    /**
     * 获取效果描述
     * @param {string} upgradeKey - 升级键
     * @param {number} currentEffect - 当前效果
     * @param {number} nextEffect - 下一级效果
     * @returns {string} 效果描述
     */
    getEffectDescription(upgradeKey, currentEffect, nextEffect) {
        switch (upgradeKey.toLowerCase()) {
            case 'damage':
                return `伤害: ${(currentEffect * 100).toFixed(0)}% → ${(nextEffect * 100).toFixed(0)}%`;
            case 'fire_rate':
                return `射速: ${(currentEffect * 100).toFixed(0)}% → ${(nextEffect * 100).toFixed(0)}%`;
            case 'health':
                return `生命值: ${(currentEffect * 100).toFixed(0)}% → ${(nextEffect * 100).toFixed(0)}%`;
            case 'shield':
                return `护盾时间: ${(currentEffect * 100).toFixed(0)}% → ${(nextEffect * 100).toFixed(0)}%`;
            case 'cooldown':
                return `冷却缩减: ${(currentEffect * 100).toFixed(0)}% → ${(nextEffect * 100).toFixed(0)}%`;
            case 'energy':
                return `能量恢复: ${(currentEffect * 100).toFixed(0)}% → ${(nextEffect * 100).toFixed(0)}%`;
            default:
                return `效果: ${currentEffect.toFixed(2)} → ${nextEffect.toFixed(2)}`;
        }
    }

    /**
     * 获取所有升级信息
     * @returns {Array} 升级信息数组
     */
    getAllUpgradesInfo() {
        const upgradesInfo = [];

        for (const [upgradeKey, upgrade] of this.upgrades) {
            const info = this.getUpgradeInfo(upgradeKey);
            if (info) {
                upgradesInfo.push(info);
            }
        }

        // 按类别排序
        upgradesInfo.sort((a, b) => {
            const order = ['damage', 'fire_rate', 'health', 'shield', 'cooldown', 'energy'];
            const indexA = order.indexOf(a.key);
            const indexB = order.indexOf(b.key);
            return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB);
        });

        return upgradesInfo;
    }

    /**
     * 获取玩家属性汇总
     * @returns {Object} 属性汇总
     */
    getPlayerStats() {
        if (!this.player) return {};

        const stats = {
            damage: this.player.bulletDamage || GameConfig.PLAYER.BULLET_DAMAGE,
            fireRate: this.player.shootInterval || GameConfig.PLAYER.SHOOT_INTERVAL,
            health: this.player.health,
            maxHealth: this.player.maxHealth,
            energy: this.player.energy,
            maxEnergy: this.player.maxEnergy,
            energyRegen: this.player.energyRegen || GameConfig.PLAYER.ENERGY_REGEN,
            speed: this.player.speed || GameConfig.PLAYER.SPEED
        };

        // 计算升级加成
        for (const [upgradeKey, upgrade] of this.upgrades) {
            if (upgrade.level > 0) {
                const effect = upgrade.effect(upgrade.level);
                switch (upgradeKey) {
                    case 'damage':
                        stats.damageMultiplier = effect;
                        break;
                    case 'fire_rate':
                        stats.fireRateMultiplier = effect;
                        break;
                    case 'health':
                        stats.healthMultiplier = effect;
                        break;
                    case 'shield':
                        stats.shieldMultiplier = effect;
                        break;
                    case 'cooldown':
                        stats.cooldownMultiplier = effect;
                        break;
                    case 'energy':
                        stats.energyRegenMultiplier = effect;
                        break;
                }
            }
        }

        return stats;
    }

    /**
     * 获取总升级花费
     * @returns {number} 总花费
     */
    getTotalSpent() {
        let total = 0;

        for (const purchases of this.purchasedUpgrades.values()) {
            for (const purchase of purchases) {
                total += purchase.cost;
            }
        }

        return total;
    }

    /**
     * 获取升级统计
     * @returns {Object} 升级统计
     */
    getUpgradeStats() {
        let totalLevels = 0;
        let maxedUpgrades = 0;
        let availableUpgrades = 0;

        for (const [upgradeKey, upgrade] of this.upgrades) {
            totalLevels += upgrade.level;
            if (upgrade.isMaxed) maxedUpgrades++;
            if (upgrade.isUnlocked) availableUpgrades++;
        }

        return {
            totalUpgrades: this.upgrades.size,
            totalLevels: totalLevels,
            maxedUpgrades: maxedUpgrades,
            availableUpgrades: availableUpgrades,
            totalSpent: this.getTotalSpent(),
            upgradePoints: this.upgradePoints
        };
    }

    /**
     * 重置所有升级
     */
    resetAllUpgrades() {
        for (const [upgradeKey, upgrade] of this.upgrades) {
            upgrade.level = 0;
            upgrade.currentCost = upgrade.baseCost;
            upgrade.isUnlocked = false;
            upgrade.isMaxed = false;
        }

        this.purchasedUpgrades.clear();

        // 重置玩家属性
        if (this.player) {
            this.resetPlayerStats();
        }

        console.log('所有升级已重置');
    }

    /**
     * 重置玩家属性
     */
    resetPlayerStats() {
        if (!this.player) return;

        // 重置玩家属性到基础值
        this.player.bulletDamage = GameConfig.PLAYER.BULLET_DAMAGE;
        this.player.shootInterval = GameConfig.PLAYER.SHOOT_INTERVAL;
        this.player.maxHealth = GameConfig.PLAYER.MAX_HEALTH;
        this.player.health = this.player.maxHealth;
        this.player.maxEnergy = GameConfig.PLAYER.MAX_ENERGY;
        this.player.energy = this.player.maxEnergy;
        this.player.energyRegen = GameConfig.PLAYER.ENERGY_REGEN;

        console.log('玩家属性已重置');
    }

    /**
     * 更新升级UI
     * @param {string} upgradeKey - 升级键
     */
    updateUpgradeUI(upgradeKey) {
        // 更新单个升级按钮
        const button = document.querySelector(`.upgrade-btn[data-upgrade="${upgradeKey}"]`);
        if (button) {
            const info = this.getUpgradeInfo(upgradeKey);
            if (info) {
                const levelElement = button.querySelector('.level');
                const costElement = button.querySelector('.cost');
                const descElement = button.querySelector('.description');

                if (levelElement) {
                    levelElement.textContent = `Lv.${info.level}`;
                }

                if (costElement) {
                    if (info.isMaxed) {
                        costElement.textContent = '已满级';
                    } else {
                        costElement.textContent = `${info.nextCost}积分`;
                    }
                }

                if (descElement) {
                    descElement.textContent = info.effectDescription;
                }

                // 更新按钮状态
                button.disabled = info.isMaxed || !info.isUnlocked;
                button.classList.toggle('maxed', info.isMaxed);
                button.classList.toggle('available', info.isUnlocked && !info.isMaxed);
            }
        }

        // 更新升级点数显示
        const pointsElement = document.getElementById('upgradePoints');
        if (pointsElement) {
            pointsElement.textContent = this.upgradePoints;
        }

        // 更新玩家属性显示
        this.updatePlayerStatsDisplay();
    }

    /**
     * 更新玩家属性显示
     */
    updatePlayerStatsDisplay() {
        const stats = this.getPlayerStats();
        const statsElement = document.getElementById('playerStats');

        if (statsElement) {
            statsElement.innerHTML = `
                <div class="stat-row">
                    <span class="stat-label">攻击力:</span>
                    <span class="stat-value">${stats.damage}</span>
                    ${stats.damageMultiplier ? `<span class="stat-multiplier">(${(stats.damageMultiplier * 100).toFixed(0)}%)</span>` : ''}
                </div>
                <div class="stat-row">
                    <span class="stat-label">射速:</span>
                    <span class="stat-value">${1000 / stats.fireRate}发/秒</span>
                    ${stats.fireRateMultiplier ? `<span class="stat-multiplier">(${(stats.fireRateMultiplier * 100).toFixed(0)}%)</span>` : ''}
                </div>
                <div class="stat-row">
                    <span class="stat-label">生命值:</span>
                    <span class="stat-value">${stats.health}/${stats.maxHealth}</span>
                    ${stats.healthMultiplier ? `<span class="stat-multiplier">(${(stats.healthMultiplier * 100).toFixed(0)}%)</span>` : ''}
                </div>
                <div class="stat-row">
                    <span class="stat-label">能量恢复:</span>
                    <span class="stat-value">${stats.energyRegen}/秒</span>
                    ${stats.energyRegenMultiplier ? `<span class="stat-multiplier">(${(stats.energyRegenMultiplier * 100).toFixed(0)}%)</span>` : ''}
                </div>
            `;
        }
    }

    /**
     * 显示升级界面
     */
    showUpgradeScreen() {
        const screen = document.getElementById('upgradeScreen');
        if (!screen) return;

        // 更新所有升级信息
        this.updateAllUpgradeButtons();

        // 更新玩家属性
        this.updatePlayerStatsDisplay();

        // 显示界面
        screen.style.display = 'block';
    }

    /**
     * 隐藏升级界面
     */
    hideUpgradeScreen() {
        const screen = document.getElementById('upgradeScreen');
        if (screen) {
            screen.style.display = 'none';
        }
    }

    /**
     * 更新所有升级按钮
     */
    updateAllUpgradeButtons() {
        for (const [upgradeKey] of this.upgrades) {
            this.updateUpgradeUI(upgradeKey);
        }
    }

    /**
     * 事件系统
     */

    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }

    off(event, callback) {
        if (!this.eventListeners.has(event)) return;

        const listeners = this.eventListeners.get(event);
        const index = listeners.indexOf(callback);
        if (index > -1) {
            listeners.splice(index, 1);
        }
    }

    emit(event, data = {}) {
        if (!this.eventListeners.has(event)) return;

        const listeners = this.eventListeners.get(event);
        for (const callback of listeners) {
            try {
                callback({ ...data, system: this });
            } catch (error) {
                console.error(`升级系统事件错误 ${event}:`, error);
            }
        }
    }

    /**
     * 获取系统统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            upgradeStats: this.getUpgradeStats(),
            playerStats: this.getPlayerStats(),
            allUpgrades: this.getAllUpgradesInfo()
        };
    }

    /**
     * 清理系统
     */
    clear() {
        this.eventListeners.clear();
        console.log('升级系统已清理');
    }

    /**
     * 销毁系统
     */
    destroy() {
        this.clear();
        this.player = null;
        console.log('升级系统已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UpgradeSystem;
} else {
    window.UpgradeSystem = UpgradeSystem;
}