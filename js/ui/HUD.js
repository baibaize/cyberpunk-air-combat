/**
 * 游戏界面（HUD）管理
 * 负责更新游戏状态显示：生命值、能量、积分、波次等
 */

class HUD {
    constructor(config = {}) {
        // 配置
        this.game = config.game || null;
        this.containerId = config.containerId || 'gameUI';

        // UI元素引用
        this.elements = {
            healthFill: null,
            healthText: null,
            energyFill: null,
            energyText: null,
            scoreValue: null,
            waveValue: null,
            fpsCounter: null,
            entityCount: null,
            memoryUsage: null
        };

        // 状态
        this.isVisible = true;
        this.lastUpdateTime = 0;
        this.updateInterval = 100; // 更新间隔（毫秒）

        // 动画
        this.animations = new Map();

        // 初始化
        this.init();

        console.log('HUD初始化完成');
    }

    /**
     * 初始化HUD
     */
    init() {
        this.cacheElements();
        this.bindEvents();
        this.setVisible(true);
    }

    /**
     * 缓存UI元素引用
     */
    cacheElements() {
        this.elements.healthFill = document.getElementById('healthFill');
        this.elements.healthText = document.getElementById('healthText');
        this.elements.energyFill = document.getElementById('energyFill');
        this.elements.energyText = document.getElementById('energyText');
        this.elements.scoreValue = document.getElementById('scoreValue');
        this.elements.waveValue = document.getElementById('waveValue');
        this.elements.fpsCounter = document.getElementById('fpsCounter');
        this.elements.entityCount = document.getElementById('entityCount');
        this.elements.memoryUsage = document.getElementById('memoryUsage');
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 调试信息切换
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F3') {
                this.toggleDebugInfo();
            }
        });
    }

    /**
     * 设置游戏引用
     * @param {Game} game - 游戏实例
     */
    setGame(game) {
        this.game = game;
    }

    /**
     * 更新HUD
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        const currentTime = Date.now();

        // 限制更新频率
        if (currentTime - this.lastUpdateTime < this.updateInterval) {
            return;
        }

        this.lastUpdateTime = currentTime;

        // 更新玩家状态
        this.updatePlayerStatus();

        // 更新游戏状态
        this.updateGameStatus();

        // 更新调试信息
        this.updateDebugInfo();

        // 运行动画
        this.updateAnimations(deltaTime);
    }

    /**
     * 更新玩家状态
     */
    updatePlayerStatus() {
        if (!this.game || !this.game.player) return;

        const player = this.game.player;

        // 更新生命值
        this.updateHealth(player.health, player.maxHealth);

        // 更新能量
        this.updateEnergy(player.energy, player.maxEnergy);

        // 更新技能冷却
        this.updateSkillCooldowns();
    }

    /**
     * 更新生命值显示
     * @param {number} current - 当前生命值
     * @param {number} max - 最大生命值
     */
    updateHealth(current, max) {
        if (!this.elements.healthFill || !this.elements.healthText) return;

        const percent = Math.max(0, current / max);
        const percentDisplay = Math.floor(percent * 100);

        // 更新进度条
        this.elements.healthFill.style.width = `${percent * 100}%`;

        // 更新文本
        this.elements.healthText.textContent = `${Math.round(current)}`;

        // 根据生命值改变颜色
        this.updateHealthBarColor(percent);
    }

    /**
     * 更新生命值条颜色
     * @param {number} percent - 生命值百分比
     */
    updateHealthBarColor(percent) {
        if (!this.elements.healthFill) return;

        let color;
        if (percent > 0.6) {
            color = GameConfig.UI.HEALTH_BAR_COLORS.HIGH; // 绿色
        } else if (percent > 0.3) {
            color = GameConfig.UI.HEALTH_BAR_COLORS.MEDIUM; // 黄色
        } else {
            color = GameConfig.UI.HEALTH_BAR_COLORS.LOW; // 红色

            // 低生命值闪烁效果
            if (percent > 0) {
                const blink = Math.sin(Date.now() / 200) > 0;
                this.elements.healthFill.style.opacity = blink ? 1 : 0.5;
            }
        }

        this.elements.healthFill.style.backgroundColor = color;
    }

    /**
     * 更新能量显示
     * @param {number} current - 当前能量
     * @param {number} max - 最大能量
     */
    updateEnergy(current, max) {
        if (!this.elements.energyFill || !this.elements.energyText) return;

        const percent = Math.max(0, current / max);
        const percentDisplay = Math.floor(percent * 100);

        // 更新进度条
        this.elements.energyFill.style.width = `${percent * 100}%`;

        // 更新文本
        this.elements.energyText.textContent = `${Math.round(current)}`;

        // 能量条颜色
        this.elements.energyFill.style.backgroundColor = GameConfig.UI.ENERGY_BAR_COLOR;

        // 低能量闪烁效果
        if (percent < 0.3) {
            const blink = Math.sin(Date.now() / 300) > 0;
            this.elements.energyFill.style.opacity = blink ? 1 : 0.3;
        } else {
            this.elements.energyFill.style.opacity = 1;
        }
    }

    /**
     * 更新技能冷却
     */
    updateSkillCooldowns() {
        if (!this.game || !this.game.player) return;

        const skills = ['shield', 'hack', 'emp', 'multi'];

        for (let i = 0; i < skills.length; i++) {
            const skillName = skills[i];
            const cooldown = this.game.player.getSkillCooldown(skillName);
            const element = document.getElementById(`cooldown${i + 1}`);

            if (element && cooldown) {
                if (cooldown.ready) {
                    element.textContent = '就绪';
                    element.parentElement.classList.remove('cooldown');
                } else {
                    const seconds = Math.ceil(cooldown.remaining / 1000);
                    element.textContent = `${seconds}s`;
                    element.parentElement.classList.add('cooldown');
                }
            }
        }
    }

    /**
     * 更新游戏状态
     */
    updateGameStatus() {
        if (!this.game) return;

        // 更新积分
        if (this.elements.scoreValue) {
            this.elements.scoreValue.textContent = this.game.score;
        }

        // 更新波次
        if (this.elements.waveValue) {
            this.elements.waveValue.textContent = this.game.wave;
        }
    }

    /**
     * 更新调试信息
     */
    updateDebugInfo() {
        if (!this.game) return;

        // 只在调试模式显示
        if (!this.game.config.debug) return;

        // 更新FPS
        if (this.elements.fpsCounter && this.game.fps !== undefined) {
            this.elements.fpsCounter.textContent = Math.round(this.game.fps);
        }

        // 更新实体计数
        if (this.elements.entityCount) {
            this.elements.entityCount.textContent = this.game.entities.size;
        }

        // 更新内存使用（如果可用）
        if (this.elements.memoryUsage && performance.memory) {
            const memoryMB = performance.memory.usedJSHeapSize / 1024 / 1024;
            this.elements.memoryUsage.textContent = memoryMB.toFixed(1);
        }
    }

    /**
     * 更新动画
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateAnimations(deltaTime) {
        for (const [id, animation] of this.animations) {
            if (animation.update) {
                animation.update(deltaTime);

                // 检查动画是否结束
                if (animation.duration) {
                    animation.elapsedTime += deltaTime * 1000;
                    if (animation.elapsedTime >= animation.duration) {
                        this.removeAnimation(id);
                    }
                }
            }
        }
    }

    /**
     * 显示通知消息
     * @param {string} message - 消息内容
     * @param {string} type - 消息类型 ('info', 'warning', 'success', 'error')
     * @param {number} duration - 显示时长（毫秒）
     */
    showNotification(message, type = 'info', duration = GameConfig.UI.NOTIFICATION_DURATION) {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        // 添加到容器
        const container = document.getElementById(this.containerId) || document.body;
        container.appendChild(notification);

        // 显示动画
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);

        // 自动移除
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);

        return notification;
    }

    /**
     * 显示伤害数字
     * @param {number} damage - 伤害值
     * @param {number} x - X坐标（屏幕位置）
     * @param {number} y - Y坐标（屏幕位置）
     * @param {string} color - 颜色
     */
    showDamageNumber(damage, x, y, color = '#ff0000') {
        const id = `damage_${Date.now()}_${Math.random()}`;

        const damageElement = document.createElement('div');
        damageElement.id = id;
        damageElement.className = 'damage-number';
        damageElement.textContent = Math.round(damage);
        damageElement.style.color = color;
        damageElement.style.left = `${x}px`;
        damageElement.style.top = `${y}px`;

        // 添加到容器
        const container = document.getElementById(this.containerId) || document.body;
        container.appendChild(damageElement);

        // 创建动画
        const animation = {
            element: damageElement,
            startX: x,
            startY: y,
            startTime: Date.now(),
            duration: 1000, // 1秒

            update: () => {
                const elapsed = Date.now() - animation.startTime;
                const progress = elapsed / animation.duration;

                if (progress >= 1) {
                    return;
                }

                // 向上飘动
                const newY = animation.startY - progress * 50;
                const opacity = 1 - progress;

                damageElement.style.top = `${newY}px`;
                damageElement.style.opacity = opacity;
            },

            onComplete: () => {
                if (damageElement.parentNode) {
                    damageElement.parentNode.removeChild(damageElement);
                }
            }
        };

        this.addAnimation(id, animation);

        // 自动移除
        setTimeout(() => {
            this.removeAnimation(id);
        }, animation.duration);
    }

    /**
     * 显示连击计数
     * @param {number} combo - 连击数
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    showCombo(combo, x, y) {
        const id = `combo_${Date.now()}`;

        const comboElement = document.createElement('div');
        comboElement.id = id;
        comboElement.className = 'combo-display';
        comboElement.textContent = `连击 x${combo}`;
        comboElement.style.left = `${x}px`;
        comboElement.style.top = `${y}px`;

        // 根据连击数改变样式
        if (combo >= 10) {
            comboElement.classList.add('combo-gold');
        } else if (combo >= 5) {
            comboElement.classList.add('combo-silver');
        }

        // 添加到容器
        const container = document.getElementById(this.containerId) || document.body;
        container.appendChild(comboElement);

        // 创建动画
        const animation = {
            element: comboElement,
            duration: 1500,

            update: () => {
                // 放大缩小效果
                const scale = 1 + Math.sin(Date.now() / 200) * 0.1;
                comboElement.style.transform = `scale(${scale})`;
            },

            onComplete: () => {
                if (comboElement.parentNode) {
                    comboElement.parentNode.removeChild(comboElement);
                }
            }
        };

        this.addAnimation(id, animation);

        // 自动移除
        setTimeout(() => {
            this.removeAnimation(id);
        }, animation.duration);
    }

    /**
     * 显示波次开始提示
     * @param {number} wave - 波次数
     * @param {boolean} isBossWave - 是否是BOSS波
     */
    showWaveStart(wave, isBossWave = false) {
        const message = isBossWave ? `⚡ BOSS战 第 ${wave} 波 ⚡` : `第 ${wave} 波`;
        const type = isBossWave ? 'warning' : 'info';

        this.showNotification(message, type, 3000);

        // BOSS波额外效果
        if (isBossWave) {
            this.createBossWaveEffect();
        }
    }

    /**
     * 创建BOSS波特效
     */
    createBossWaveEffect() {
        // 屏幕闪烁效果
        const overlay = document.createElement('div');
        overlay.className = 'boss-wave-overlay';
        document.body.appendChild(overlay);

        // 移除闪烁层
        setTimeout(() => {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
            }
        }, 1000);

        // 震动效果
        this.shakeScreen(15, 500);
    }

    /**
     * 屏幕震动效果
     * @param {number} intensity - 震动强度
     * @param {number} duration - 持续时间（毫秒）
     */
    shakeScreen(intensity, duration) {
        const container = document.getElementById('gameContainer');
        if (!container) return;

        const originalTransform = container.style.transform;
        const startTime = Date.now();

        const shakeAnimation = {
            update: () => {
                const elapsed = Date.now() - startTime;
                if (elapsed >= duration) {
                    container.style.transform = originalTransform;
                    return;
                }

                // 随时间衰减的震动
                const progress = elapsed / duration;
                const currentIntensity = intensity * (1 - progress);

                const x = (Math.random() - 0.5) * 2 * currentIntensity;
                const y = (Math.random() - 0.5) * 2 * currentIntensity;

                container.style.transform = `translate(${x}px, ${y}px)`;
            },

            onComplete: () => {
                container.style.transform = originalTransform;
            }
        };

        this.addAnimation('screen_shake', shakeAnimation);

        // 自动移除
        setTimeout(() => {
            this.removeAnimation('screen_shake');
        }, duration);
    }

    /**
     * 添加动画
     * @param {string} id - 动画ID
     * @param {Object} animation - 动画对象
     */
    addAnimation(id, animation) {
        animation.elapsedTime = 0;
        this.animations.set(id, animation);
    }

    /**
     * 移除动画
     * @param {string} id - 动画ID
     */
    removeAnimation(id) {
        const animation = this.animations.get(id);
        if (animation) {
            if (animation.onComplete) {
                animation.onComplete();
            }
            this.animations.delete(id);
        }
    }

    /**
     * 设置HUD可见性
     * @param {boolean} visible - 是否可见
     */
    setVisible(visible) {
        this.isVisible = visible;

        const container = document.getElementById(this.containerId);
        if (container) {
            container.style.display = visible ? 'block' : 'none';
        }
    }

    /**
     * 切换HUD可见性
     */
    toggleVisibility() {
        this.setVisible(!this.isVisible);
    }

    /**
     * 切换调试信息
     */
    toggleDebugInfo() {
        const debugInfo = document.getElementById('debugInfo');
        if (debugInfo) {
            const isVisible = debugInfo.style.display !== 'none';
            debugInfo.style.display = isVisible ? 'none' : 'block';
        }
    }

    /**
     * 显示/隐藏技能栏
     * @param {boolean} show - 是否显示
     */
    showSkillBar(show) {
        const skillBar = document.querySelector('.skill-bar');
        if (skillBar) {
            skillBar.style.display = show ? 'flex' : 'none';
        }
    }

    /**
     * 显示/隐藏移动端控制
     * @param {boolean} show - 是否显示
     */
    showMobileControls(show) {
        const mobileControls = document.querySelector('.mobile-controls');
        if (mobileControls) {
            mobileControls.style.display = show ? 'flex' : 'none';
        }
    }

    /**
     * 更新移动端控制状态
     * @param {boolean} isMobile - 是否是移动设备
     */
    updateMobileControls(isMobile) {
        this.showSkillBar(!isMobile);
        this.showMobileControls(isMobile);
    }

    /**
     * 获取HUD状态
     * @returns {Object} HUD状态
     */
    getStatus() {
        return {
            isVisible: this.isVisible,
            animationsCount: this.animations.size,
            lastUpdateTime: this.lastUpdateTime
        };
    }

    /**
     * 清理HUD
     */
    clear() {
        // 清理所有动画
        for (const [id, animation] of this.animations) {
            if (animation.onComplete) {
                animation.onComplete();
            }
        }
        this.animations.clear();

        console.log('HUD已清理');
    }

    /**
     * 销毁HUD
     */
    destroy() {
        this.clear();
        this.game = null;

        console.log('HUD已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HUD;
} else {
    window.HUD = HUD;
}