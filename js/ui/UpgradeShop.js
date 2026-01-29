/**
 * 升级商店界面管理
 * 负责升级项目的显示、购买和状态更新
 */

class UpgradeShop {
    constructor(config = {}) {
        // 配置
        this.game = config.game || null;
        this.upgradeSystem = config.upgradeSystem || null;
        this.containerId = config.containerId || 'upgradeScreen';

        // UI元素引用
        this.elements = {
            container: null,
            upgradePoints: null,
            closeButton: null,
            upgradeGrid: null
        };

        // 升级项目映射
        this.upgradeItems = new Map();

        // 状态
        this.isVisible = false;
        this.updateInterval = 200; // 更新间隔（毫秒）
        this.lastUpdateTime = 0;

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化
        this.init();

        console.log('升级商店初始化完成');
    }

    /**
     * 初始化升级商店
     */
    init() {
        this.cacheElements();
        this.cacheUpgradeItems();
        this.bindEvents();
        this.hide();
    }

    /**
     * 缓存UI元素引用
     */
    cacheElements() {
        this.elements.container = document.getElementById(this.containerId);
        this.elements.upgradePoints = document.getElementById('upgradePoints');
        this.elements.closeButton = document.getElementById('closeUpgrade');
        this.elements.upgradeGrid = document.querySelector('.upgrade-grid');
    }

    /**
     * 缓存升级项目
     */
    cacheUpgradeItems() {
        const upgradeItems = document.querySelectorAll('.upgrade-item');

        upgradeItems.forEach(item => {
            const upgradeKey = item.dataset.upgrade;
            if (upgradeKey) {
                this.upgradeItems.set(upgradeKey, {
                    element: item,
                    infoElement: item.querySelector('.upgrade-info'),
                    buyButton: item.querySelector('.upgrade-buy'),
                    costElement: item.querySelector('.upgrade-cost span'),
                    nameElement: item.querySelector('h4'),
                    descElement: item.querySelector('p')
                });
            }
        });
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 关闭按钮
        if (this.elements.closeButton) {
            this.elements.closeButton.addEventListener('click', () => {
                this.onCloseClick();
            });
        }

        // 升级购买按钮
        for (const [upgradeKey, item] of this.upgradeItems) {
            if (item.buyButton) {
                item.buyButton.addEventListener('click', () => {
                    this.onUpgradeBuyClick(upgradeKey);
                });
            }

            // 悬停提示
            if (item.element) {
                item.element.addEventListener('mouseenter', () => {
                    this.onUpgradeHover(upgradeKey);
                });

                item.element.addEventListener('mouseleave', () => {
                    this.onUpgradeHoverEnd(upgradeKey);
                });
            }
        }

        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.handleKeydown(e);
        });
    }

    /**
     * 设置游戏引用
     * @param {Game} game - 游戏实例
     */
    setGame(game) {
        this.game = game;
        if (game && game.upgradeSystem) {
            this.upgradeSystem = game.upgradeSystem;
        }
    }

    /**
     * 设置升级系统引用
     * @param {UpgradeSystem} upgradeSystem - 升级系统
     */
    setUpgradeSystem(upgradeSystem) {
        this.upgradeSystem = upgradeSystem;
    }

    /**
     * 更新升级商店
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (!this.isVisible) return;

        const currentTime = Date.now();

        // 限制更新频率
        if (currentTime - this.lastUpdateTime < this.updateInterval) {
            return;
        }

        this.lastUpdateTime = currentTime;

        // 更新升级点数显示
        this.updateUpgradePoints();

        // 更新所有升级项目状态
        this.updateAllUpgradeItems();
    }

    /**
     * 更新升级点数显示
     */
    updateUpgradePoints() {
        if (!this.elements.upgradePoints) return;

        if (this.game && this.game.player) {
            this.elements.upgradePoints.textContent = this.game.player.score;
        } else if (this.upgradeSystem) {
            this.elements.upgradePoints.textContent = this.upgradeSystem.upgradePoints;
        }
    }

    /**
     * 更新所有升级项目状态
     */
    updateAllUpgradeItems() {
        if (!this.upgradeSystem) return;

        for (const [upgradeKey] of this.upgradeItems) {
            this.updateUpgradeItem(upgradeKey);
        }
    }

    /**
     * 更新单个升级项目
     * @param {string} upgradeKey - 升级键
     */
    updateUpgradeItem(upgradeKey) {
        const item = this.upgradeItems.get(upgradeKey);
        if (!item || !this.upgradeSystem) return;

        // 获取升级信息
        const upgradeInfo = this.upgradeSystem.getUpgradeInfo(upgradeKey);
        if (!upgradeInfo) return;

        // 更新UI
        this.updateUpgradeItemUI(item, upgradeInfo);
    }

    /**
     * 更新升级项目UI
     * @param {Object} item - 升级项目对象
     * @param {Object} upgradeInfo - 升级信息
     */
    updateUpgradeItemUI(item, upgradeInfo) {
        // 更新名称和描述
        if (item.nameElement) {
            item.nameElement.textContent = upgradeInfo.name;
        }

        if (item.descElement) {
            item.descElement.textContent = upgradeInfo.description;
        }

        // 更新成本显示
        if (item.costElement) {
            if (upgradeInfo.isMaxed) {
                item.costElement.textContent = '已满级';
                item.costElement.parentElement.classList.add('maxed');
            } else {
                item.costElement.textContent = `${upgradeInfo.nextCost} 积分`;
                item.costElement.parentElement.classList.remove('maxed');
            }
        }

        // 更新购买按钮状态
        if (item.buyButton) {
            if (upgradeInfo.isMaxed) {
                item.buyButton.textContent = '已满级';
                item.buyButton.disabled = true;
                item.buyButton.classList.add('maxed');
            } else if (upgradeInfo.isUnlocked) {
                item.buyButton.textContent = '购买';
                item.buyButton.disabled = false;
                item.buyButton.classList.remove('maxed');
                item.buyButton.classList.add('available');
            } else {
                item.buyButton.textContent = '点数不足';
                item.buyButton.disabled = true;
                item.buyButton.classList.remove('available');
            }

            // 更新按钮等级显示
            const levelText = item.buyButton.querySelector('.level') ||
                             this.createLevelElement(item.buyButton);
            levelText.textContent = `Lv.${upgradeInfo.level}`;
        }

        // 更新项目状态样式
        if (item.element) {
            item.element.classList.toggle('maxed', upgradeInfo.isMaxed);
            item.element.classList.toggle('available', upgradeInfo.isUnlocked && !upgradeInfo.isMaxed);
            item.element.classList.toggle('locked', !upgradeInfo.isUnlocked && !upgradeInfo.isMaxed);

            // 等级指示器
            this.updateLevelIndicator(item.element, upgradeInfo.level, upgradeInfo.maxLevel);
        }
    }

    /**
     * 创建等级元素
     * @param {HTMLElement} button - 按钮元素
     * @returns {HTMLElement} 等级元素
     */
    createLevelElement(button) {
        const levelElement = document.createElement('span');
        levelElement.className = 'level';
        button.appendChild(levelElement);
        return levelElement;
    }

    /**
     * 更新等级指示器
     * @param {HTMLElement} element - 升级项目元素
     * @param {number} level - 当前等级
     * @param {number} maxLevel - 最大等级
     */
    updateLevelIndicator(element, level, maxLevel) {
        // 查找或创建等级指示器
        let indicator = element.querySelector('.level-indicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'level-indicator';
            element.appendChild(indicator);
        }

        // 清空现有等级点
        indicator.innerHTML = '';

        // 创建等级点
        for (let i = 0; i < maxLevel; i++) {
            const dot = document.createElement('div');
            dot.className = 'level-dot';
            if (i < level) {
                dot.classList.add('filled');
            }
            indicator.appendChild(dot);
        }
    }

    /**
     * 事件处理函数
     */

    /**
     * 处理升级购买点击
     * @param {string} upgradeKey - 升级键
     */
    onUpgradeBuyClick(upgradeKey) {
        if (!this.upgradeSystem) return;

        // 购买升级
        const success = this.upgradeSystem.applyUpgrade(upgradeKey);

        if (success) {
            // 购买成功反馈
            this.showPurchaseFeedback(upgradeKey);

            // 触发购买事件
            this.emit('upgradePurchased', {
                upgrade: upgradeKey,
                upgradeSystem: this.upgradeSystem
            });

            // 更新UI
            this.updateUpgradeItem(upgradeKey);
            this.updateUpgradePoints();
        } else {
            // 购买失败反馈
            this.showPurchaseError(upgradeKey);
        }
    }

    /**
     * 处理升级悬停
     * @param {string} upgradeKey - 升级键
     */
    onUpgradeHover(upgradeKey) {
        if (!this.upgradeSystem) return;

        const upgradeInfo = this.upgradeSystem.getUpgradeInfo(upgradeKey);
        if (!upgradeInfo) return;

        // 显示详细信息工具提示
        this.showUpgradeTooltip(upgradeInfo);
    }

    /**
     * 处理升级悬停结束
     * @param {string} upgradeKey - 升级键
     */
    onUpgradeHoverEnd(upgradeKey) {
        // 隐藏工具提示
        this.hideUpgradeTooltip();
    }

    /**
     * 处理关闭点击
     */
    onCloseClick() {
        this.hide();

        // 触发关闭事件
        this.emit('shopClosed');

        // 游戏事件
        if (this.game) {
            this.game.hideUpgradeScreen();
        }
    }

    /**
     * 处理键盘事件
     * @param {KeyboardEvent} e - 键盘事件
     */
    handleKeydown(e) {
        // ESC键关闭商店
        if (e.key === 'Escape' && this.isVisible) {
            this.onCloseClick();
        }

        // 数字键快速购买（1-6对应升级项目）
        if (e.key >= '1' && e.key <= '6' && this.isVisible) {
            this.handleQuickPurchase(e.key);
        }
    }

    /**
     * 处理快速购买
     * @param {string} key - 按键
     */
    handleQuickPurchase(key) {
        const index = parseInt(key) - 1;
        const upgradeKeys = Array.from(this.upgradeItems.keys());

        if (index >= 0 && index < upgradeKeys.length) {
            const upgradeKey = upgradeKeys[index];
            this.onUpgradeBuyClick(upgradeKey);
        }
    }

    /**
     * 显示购买成功反馈
     * @param {string} upgradeKey - 升级键
     */
    showPurchaseFeedback(upgradeKey) {
        const item = this.upgradeItems.get(upgradeKey);
        if (!item || !item.element) return;

        // 元素发光效果
        item.element.classList.add('purchase-success');
        setTimeout(() => {
            item.element.classList.remove('purchase-success');
        }, 500);

        // 购买成功动画
        const feedback = document.createElement('div');
        feedback.className = 'purchase-feedback';
        feedback.textContent = '购买成功！';
        feedback.style.color = '#00ff00';

        item.element.appendChild(feedback);

        setTimeout(() => {
            feedback.classList.add('fade-out');
            setTimeout(() => {
                if (feedback.parentNode) {
                    feedback.parentNode.removeChild(feedback);
                }
            }, 300);
        }, 1000);

        // 声音反馈（如果有音频系统）
        if (this.game && this.game.audioManager) {
            this.game.audioManager.play('upgrade');
        }
    }

    /**
     * 显示购买失败反馈
     * @param {string} upgradeKey - 升级键
     */
    showPurchaseError(upgradeKey) {
        const item = this.upgradeItems.get(upgradeKey);
        if (!item || !item.element) return;

        // 元素抖动效果
        item.element.classList.add('purchase-error');
        setTimeout(() => {
            item.element.classList.remove('purchase-error');
        }, 500);

        // 错误提示
        this.showNotification('购买失败：点数不足或已达最大等级', 'error');

        // 声音反馈（如果有音频系统）
        if (this.game && this.game.audioManager) {
            this.game.audioManager.play('error');
        }
    }

    /**
     * 显示升级工具提示
     * @param {Object} upgradeInfo - 升级信息
     */
    showUpgradeTooltip(upgradeInfo) {
        // 移除现有的工具提示
        this.hideUpgradeTooltip();

        // 创建工具提示
        const tooltip = document.createElement('div');
        tooltip.id = 'upgradeTooltip';
        tooltip.className = 'upgrade-tooltip';

        // 构建工具提示内容
        tooltip.innerHTML = `
            <div class="tooltip-header">
                <h3>${upgradeInfo.name}</h3>
                <span class="tooltip-level">等级 ${upgradeInfo.level}/${upgradeInfo.maxLevel}</span>
            </div>
            <div class="tooltip-description">${upgradeInfo.description}</div>
            <div class="tooltip-effects">
                <div class="effect-current">
                    <span>当前效果：</span>
                    <span class="effect-value">${upgradeInfo.effectDescription}</span>
                </div>
                ${upgradeInfo.isMaxed ? '' : `
                <div class="effect-next">
                    <span>下一级效果：</span>
                    <span class="effect-value">${this.getNextEffectDescription(upgradeInfo)}</span>
                </div>
                `}
            </div>
            <div class="tooltip-cost">
                ${upgradeInfo.isMaxed ?
                    '<span class="cost-maxed">已满级</span>' :
                    `<span>升级需要：</span><span class="cost-value">${upgradeInfo.nextCost} 积分</span>`
                }
            </div>
        `;

        // 添加到文档
        document.body.appendChild(tooltip);

        // 定位工具提示
        this.positionTooltip(tooltip);

        // 鼠标移动时更新位置
        this.tooltipMouseMoveHandler = (e) => {
            this.positionTooltip(tooltip, e.clientX, e.clientY);
        };

        document.addEventListener('mousemove', this.tooltipMouseMoveHandler);
    }

    /**
     * 隐藏升级工具提示
     */
    hideUpgradeTooltip() {
        const tooltip = document.getElementById('upgradeTooltip');
        if (tooltip && tooltip.parentNode) {
            tooltip.parentNode.removeChild(tooltip);
        }

        if (this.tooltipMouseMoveHandler) {
            document.removeEventListener('mousemove', this.tooltipMouseMoveHandler);
            this.tooltipMouseMoveHandler = null;
        }
    }

    /**
     * 获取下一级效果描述
     * @param {Object} upgradeInfo - 升级信息
     * @returns {string} 效果描述
     */
    getNextEffectDescription(upgradeInfo) {
        return upgradeInfo.effectDescription.split('→')[1] || upgradeInfo.effectDescription;
    }

    /**
     * 定位工具提示
     * @param {HTMLElement} tooltip - 工具提示元素
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    positionTooltip(tooltip, x, y) {
        if (!x || !y) {
            // 默认位置：屏幕中央
            x = window.innerWidth / 2;
            y = window.innerHeight / 2;
        }

        const tooltipWidth = tooltip.offsetWidth;
        const tooltipHeight = tooltip.offsetHeight;

        // 确保工具提示在屏幕内
        let left = x + 15;
        let top = y + 15;

        if (left + tooltipWidth > window.innerWidth) {
            left = x - tooltipWidth - 15;
        }

        if (top + tooltipHeight > window.innerHeight) {
            top = y - tooltipHeight - 15;
        }

        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    /**
     * 显示通知
     * @param {string} message - 消息
     * @param {string} type - 类型
     */
    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `shop-notification notification-${type}`;
        notification.textContent = message;

        // 添加到商店容器
        if (this.elements.container) {
            this.elements.container.appendChild(notification);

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
            }, 3000);
        }
    }

    /**
     * 显示升级商店
     */
    show() {
        if (!this.elements.container) return;

        this.isVisible = true;
        this.elements.container.style.display = 'block';

        // 更新商店内容
        this.updateUpgradePoints();
        this.updateAllUpgradeItems();

        // 触发显示事件
        this.emit('shopShown');
    }

    /**
     * 隐藏升级商店
     */
    hide() {
        if (!this.elements.container) return;

        this.isVisible = false;
        this.elements.container.style.display = 'none';

        // 隐藏工具提示
        this.hideUpgradeTooltip();

        // 触发隐藏事件
        this.emit('shopHidden');
    }

    /**
     * 切换升级商店显示
     */
    toggle() {
        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }
    }

    /**
     * 获取升级商店状态
     * @returns {Object} 商店状态
     */
    getStatus() {
        return {
            isVisible: this.isVisible,
            upgradeItemsCount: this.upgradeItems.size,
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
                callback({ ...data, shop: this });
            } catch (error) {
                console.error(`升级商店事件错误 ${event}:`, error);
            }
        }
    }

    /**
     * 清理升级商店
     */
    clear() {
        this.hideUpgradeTooltip();
        this.eventListeners.clear();
        console.log('升级商店已清理');
    }

    /**
     * 销毁升级商店
     */
    destroy() {
        this.clear();
        this.game = null;
        this.upgradeSystem = null;
        console.log('升级商店已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UpgradeShop;
} else {
    window.UpgradeShop = UpgradeShop;
}