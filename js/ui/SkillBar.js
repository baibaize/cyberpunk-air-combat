/**
 * 技能栏管理
 * 负责技能按钮的显示、冷却状态和交互
 */

class SkillBar {
    constructor(config = {}) {
        // 配置
        this.game = config.game || null;
        this.player = config.player || null;
        this.containerId = config.containerId || 'gameUI';

        // 技能按钮引用
        this.skillButtons = new Map();

        // 技能配置
        this.skills = this.initSkills();

        // 状态
        this.isVisible = true;
        this.updateInterval = 100; // 更新间隔（毫秒）
        this.lastUpdateTime = 0;

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化
        this.init();

        console.log('技能栏初始化完成');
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
                keybind: skillConfig.key || '0',

                // 状态
                isActive: false,
                cooldownRemaining: 0,
                activeTimeRemaining: 0,

                // UI元素
                element: null,
                cooldownElement: null,
                iconElement: null
            };

            skills.set(skill.key, skill);
        }

        return skills;
    }

    /**
     * 初始化技能栏
     */
    init() {
        this.cacheSkillButtons();
        this.bindEvents();
        this.updateAllSkillButtons();
        this.setVisible(true);
    }

    /**
     * 缓存技能按钮引用
     */
    cacheSkillButtons() {
        // 技能按钮（桌面端）
        const skillElements = document.querySelectorAll('.skill');
        skillElements.forEach((element, index) => {
            const skillId = element.id;
            const skillKey = element.dataset.skill;

            if (skillKey && this.skills.has(skillKey)) {
                const skill = this.skills.get(skillKey);

                skill.element = element;
                skill.cooldownElement = element.querySelector('.skill-cooldown');
                skill.iconElement = element.querySelector('.skill-icon');

                this.skillButtons.set(skillId, skill);
            }
        });

        // 移动端技能按钮
        const mobileSkillButtons = document.querySelectorAll('.skill-btn');
        mobileSkillButtons.forEach((button, index) => {
            const skillId = button.id;
            const skillKey = ['shield', 'hack', 'emp', 'multi'][index];

            if (skillKey && this.skills.has(skillKey)) {
                const skill = this.skills.get(skillKey);
                skill.mobileElement = button;

                // 绑定移动端按钮事件
                button.addEventListener('click', () => {
                    this.onSkillButtonClick(skillKey);
                });
            }
        });

        // 射击按钮（移动端）
        const shootButton = document.getElementById('shootButton');
        if (shootButton) {
            shootButton.addEventListener('click', () => {
                this.onShootButtonClick();
            });

            // 触摸开始/结束事件
            shootButton.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.onShootStart();
            });

            shootButton.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.onShootEnd();
            });
        }
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 技能按钮点击事件
        for (const [skillId, skill] of this.skillButtons) {
            if (skill.element) {
                skill.element.addEventListener('click', () => {
                    this.onSkillButtonClick(skill.key);
                });
            }
        }

        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.handleKeydown(e);
        });

        document.addEventListener('keyup', (e) => {
            this.handleKeyup(e);
        });
    }

    /**
     * 设置游戏引用
     * @param {Game} game - 游戏实例
     */
    setGame(game) {
        this.game = game;
        if (game && game.player) {
            this.player = game.player;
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
     * 更新技能栏
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        const currentTime = Date.now();

        // 限制更新频率
        if (currentTime - this.lastUpdateTime < this.updateInterval) {
            return;
        }

        this.lastUpdateTime = currentTime;

        // 更新所有技能按钮状态
        this.updateAllSkillButtons();
    }

    /**
     * 更新所有技能按钮状态
     */
    updateAllSkillButtons() {
        for (const [skillKey, skill] of this.skills) {
            this.updateSkillButton(skill);
        }
    }

    /**
     * 更新单个技能按钮状态
     * @param {Object} skill - 技能对象
     */
    updateSkillButton(skill) {
        // 获取冷却状态
        const cooldownInfo = this.getSkillCooldown(skill.key);

        // 更新按钮状态
        if (skill.element) {
            this.updateSkillButtonState(skill.element, cooldownInfo);
        }

        // 更新移动端按钮状态
        if (skill.mobileElement) {
            this.updateMobileSkillButtonState(skill.mobileElement, cooldownInfo);
        }

        // 更新冷却显示
        if (skill.cooldownElement) {
            this.updateCooldownDisplay(skill.cooldownElement, cooldownInfo);
        }

        // 更新技能激活状态
        if (skill.isActive && skill.duration > 0) {
            this.updateActiveSkillState(skill);
        }
    }

    /**
     * 获取技能冷却信息
     * @param {string} skillKey - 技能键
     * @returns {Object} 冷却信息
     */
    getSkillCooldown(skillKey) {
        if (!this.player) {
            return { ready: true, remaining: 0 };
        }

        return this.player.getSkillCooldown(skillKey) || { ready: true, remaining: 0 };
    }

    /**
     * 更新技能按钮状态
     * @param {HTMLElement} button - 技能按钮元素
     * @param {Object} cooldownInfo - 冷却信息
     */
    updateSkillButtonState(button, cooldownInfo) {
        if (cooldownInfo.ready) {
            button.classList.remove('cooldown');
            button.classList.remove('disabled');
            button.classList.add('ready');
        } else {
            button.classList.add('cooldown');
            button.classList.remove('ready');

            // 禁用按钮
            if (!button.classList.contains('disabled')) {
                button.classList.add('disabled');
            }
        }

        // 检查能量是否足够
        if (this.player) {
            const skillKey = button.dataset.skill;
            const skill = this.skills.get(skillKey);

            if (skill && skill.energyCost > 0 && this.player.energy < skill.energyCost) {
                button.classList.add('no-energy');
            } else {
                button.classList.remove('no-energy');
            }
        }
    }

    /**
     * 更新移动端技能按钮状态
     * @param {HTMLElement} button - 移动端按钮
     * @param {Object} cooldownInfo - 冷却信息
     */
    updateMobileSkillButtonState(button, cooldownInfo) {
        if (cooldownInfo.ready) {
            button.classList.remove('cooldown');
            button.disabled = false;
        } else {
            button.classList.add('cooldown');
            button.disabled = true;

            // 显示剩余时间
            const seconds = Math.ceil(cooldownInfo.remaining / 1000);
            button.textContent = seconds;
        }
    }

    /**
     * 更新冷却显示
     * @param {HTMLElement} element - 冷却显示元素
     * @param {Object} cooldownInfo - 冷却信息
     */
    updateCooldownDisplay(element, cooldownInfo) {
        if (cooldownInfo.ready) {
            element.textContent = '就绪';
            element.classList.remove('active');
        } else {
            const seconds = Math.ceil(cooldownInfo.remaining / 1000);
            element.textContent = `${seconds}s`;
            element.classList.add('active');
        }
    }

    /**
     * 更新激活技能状态
     * @param {Object} skill - 技能对象
     */
    updateActiveSkillState(skill) {
        if (!skill.isActive || skill.duration <= 0) return;

        // 计算剩余时间百分比
        const percentRemaining = skill.activeTimeRemaining / skill.duration;

        // 更新激活指示器
        if (skill.element) {
            const indicator = skill.element.querySelector('.active-indicator') ||
                            this.createActiveIndicator(skill.element);

            indicator.style.height = `${percentRemaining * 100}%`;
            indicator.style.backgroundColor = skill.color;
        }
    }

    /**
     * 创建激活指示器
     * @param {HTMLElement} skillElement - 技能元素
     * @returns {HTMLElement} 指示器元素
     */
    createActiveIndicator(skillElement) {
        const indicator = document.createElement('div');
        indicator.className = 'active-indicator';
        skillElement.appendChild(indicator);
        return indicator;
    }

    /**
     * 事件处理函数
     */

    /**
     * 处理技能按钮点击
     * @param {string} skillKey - 技能键
     */
    onSkillButtonClick(skillKey) {
        if (!this.player) return;

        // 获取冷却状态
        const cooldownInfo = this.getSkillCooldown(skillKey);
        if (!cooldownInfo.ready) {
            this.showCooldownFeedback(skillKey);
            return;
        }

        // 检查能量
        const skill = this.skills.get(skillKey);
        if (skill && skill.energyCost > 0 && this.player.energy < skill.energyCost) {
            this.showNoEnergyFeedback(skillKey);
            return;
        }

        // 激活技能
        this.activateSkill(skillKey);

        // 触发点击事件
        this.emit('skillActivated', {
            skill: skillKey,
            player: this.player
        });
    }

    /**
     * 激活技能
     * @param {string} skillKey - 技能键
     */
    activateSkill(skillKey) {
        if (!this.player) return;

        switch (skillKey) {
            case 'shield':
                this.player.activateShield();
                break;
            case 'hack':
                this.player.activateHack();
                break;
            case 'emp':
                this.player.activateEMP();
                break;
            case 'multi':
                this.player.activateMultiShot();
                break;
        }

        // 视觉反馈
        this.showActivationFeedback(skillKey);
    }

    /**
     * 处理射击按钮点击
     */
    onShootButtonClick() {
        this.emit('shootClicked');

        if (this.game && this.game.inputManager) {
            this.game.inputManager.setShootPressed(true);
        }
    }

    /**
     * 处理射击开始（触摸）
     */
    onShootStart() {
        if (this.game && this.game.inputManager) {
            this.game.inputManager.setShootPressed(true);
        }
    }

    /**
     * 处理射击结束（触摸）
     */
    onShootEnd() {
        if (this.game && this.game.inputManager) {
            this.game.inputManager.setShootPressed(false);
        }
    }

    /**
     * 处理键盘按下
     * @param {KeyboardEvent} e - 键盘事件
     */
    handleKeydown(e) {
        // 技能快捷键
        if (e.key >= '1' && e.key <= '4') {
            const skillIndex = parseInt(e.key) - 1;
            const skills = ['shield', 'hack', 'emp', 'multi'];

            if (skillIndex >= 0 && skillIndex < skills.length) {
                this.onSkillButtonClick(skills[skillIndex]);
            }
        }

        // 空格键射击
        if (e.key === ' ' || e.key === 'Spacebar') {
            if (this.game && this.game.inputManager) {
                this.game.inputManager.setShootPressed(true);
            }
        }
    }

    /**
     * 处理键盘释放
     * @param {KeyboardEvent} e - 键盘事件
     */
    handleKeyup(e) {
        // 空格键停止射击
        if (e.key === ' ' || e.key === 'Spacebar') {
            if (this.game && this.game.inputManager) {
                this.game.inputManager.setShootPressed(false);
            }
        }
    }

    /**
     * 显示冷却反馈
     * @param {string} skillKey - 技能键
     */
    showCooldownFeedback(skillKey) {
        const skill = this.skills.get(skillKey);
        if (!skill || !skill.element) return;

        // 按钮抖动效果
        skill.element.classList.add('shake');
        setTimeout(() => {
            skill.element.classList.remove('shake');
        }, 300);

        // 声音反馈（如果有音频系统）
        if (this.game && this.game.audioManager) {
            this.game.audioManager.play('error');
        }
    }

    /**
     * 显示能量不足反馈
     * @param {string} skillKey - 技能键
     */
    showNoEnergyFeedback(skillKey) {
        const skill = this.skills.get(skillKey);
        if (!skill || !skill.element) return;

        // 按钮闪烁效果
        skill.element.classList.add('no-energy-feedback');
        setTimeout(() => {
            skill.element.classList.remove('no-energy-feedback');
        }, 500);

        // 显示能量不足提示
        this.showNotification(`能量不足！需要 ${skill.energyCost} 能量`, 'warning');
    }

    /**
     * 显示激活反馈
     * @param {string} skillKey - 技能键
     */
    showActivationFeedback(skillKey) {
        const skill = this.skills.get(skillKey);
        if (!skill || !skill.element) return;

        // 按钮发光效果
        skill.element.classList.add('activated');
        setTimeout(() => {
            skill.element.classList.remove('activated');
        }, 300);

        // 技能图标动画
        if (skill.iconElement) {
            skill.iconElement.classList.add('pulse');
            setTimeout(() => {
                skill.iconElement.classList.remove('pulse');
            }, 500);
        }
    }

    /**
     * 显示通知
     * @param {string} message - 消息
     * @param {string} type - 类型
     */
    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `skill-notification notification-${type}`;
        notification.textContent = message;

        // 添加到技能栏容器
        const container = document.querySelector('.skill-bar') || document.getElementById(this.containerId);
        if (container) {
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
            }, 2000);
        }
    }

    /**
     * 设置技能栏可见性
     * @param {boolean} visible - 是否可见
     */
    setVisible(visible) {
        this.isVisible = visible;

        const skillBar = document.querySelector('.skill-bar');
        if (skillBar) {
            skillBar.style.display = visible ? 'flex' : 'none';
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
     * 根据设备类型更新控制显示
     * @param {boolean} isMobile - 是否是移动设备
     */
    updateControlsForDevice(isMobile) {
        this.setVisible(!isMobile);
        this.showMobileControls(isMobile);
    }

    /**
     * 获取技能信息
     * @param {string} skillKey - 技能键
     * @returns {Object} 技能信息
     */
    getSkillInfo(skillKey) {
        const skill = this.skills.get(skillKey);
        if (!skill) return null;

        const cooldownInfo = this.getSkillCooldown(skillKey);

        return {
            key: skill.key,
            name: skill.name,
            description: skill.description,
            cooldown: skill.cooldown,
            energyCost: skill.energyCost,
            duration: skill.duration,
            isActive: skill.isActive,
            cooldownRemaining: cooldownInfo.remaining,
            cooldownReady: cooldownInfo.ready,
            element: skill.element ? true : false,
            mobileElement: skill.mobileElement ? true : false
        };
    }

    /**
     * 获取所有技能信息
     * @returns {Array} 技能信息数组
     */
    getAllSkillsInfo() {
        const skillsInfo = [];

        for (const [skillKey, skill] of this.skills) {
            skillsInfo.push(this.getSkillInfo(skillKey));
        }

        return skillsInfo;
    }

    /**
     * 获取技能栏状态
     * @returns {Object} 技能栏状态
     */
    getStatus() {
        return {
            isVisible: this.isVisible,
            skillsCount: this.skills.size,
            buttonsCount: this.skillButtons.size,
            lastUpdateTime: this.lastUpdateTime
        };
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
                callback({ ...data, skillBar: this });
            } catch (error) {
                console.error(`技能栏事件错误 ${event}:`, error);
            }
        }
    }

    /**
     * 清理技能栏
     */
    clear() {
        this.eventListeners.clear();
        console.log('技能栏已清理');
    }

    /**
     * 销毁技能栏
     */
    destroy() {
        this.clear();
        this.game = null;
        this.player = null;
        console.log('技能栏已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SkillBar;
} else {
    window.SkillBar = SkillBar;
}