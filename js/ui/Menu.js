/**
 * 游戏菜单管理
 * 负责开始界面、暂停界面、游戏结束界面的显示和交互
 */

class Menu {
    constructor(config = {}) {
        // 配置
        this.game = config.game || null;
        this.containerId = config.containerId || 'gameContainer';

        // 界面引用
        this.screens = {
            start: null,
            pause: null,
            gameOver: null,
            upgrade: null,
            break: null
        };

        // 按钮引用
        this.buttons = {};

        // 状态
        this.currentScreen = null;
        this.previousScreen = null;

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化
        this.init();

        console.log('菜单系统初始化完成');
    }

    /**
     * 初始化菜单
     */
    init() {
        this.cacheScreens();
        this.cacheButtons();
        this.bindEvents();
        this.hideAllScreens();

        // 显示开始界面
        this.showScreen('start');
    }

    /**
     * 缓存界面引用
     */
    cacheScreens() {
        this.screens.start = document.getElementById('startScreen');
        this.screens.pause = document.getElementById('pauseScreen');
        this.screens.gameOver = document.getElementById('gameOverScreen');
        this.screens.upgrade = document.getElementById('upgradeScreen');
        this.screens.break = document.getElementById('breakScreen');
    }

    /**
     * 缓存按钮引用
     */
    cacheButtons() {
        // 开始界面按钮
        this.buttons.start = document.getElementById('startButton');
        this.buttons.difficultySelect = document.getElementById('difficultySelect');

        // 暂停界面按钮
        this.buttons.resume = document.getElementById('resumeButton');
        this.buttons.upgrade = document.getElementById('upgradeButton');
        this.buttons.restart = document.getElementById('restartButton');
        this.buttons.quit = document.getElementById('quitButton');

        // 游戏结束界面按钮
        this.buttons.gameOverRestart = document.getElementById('gameOverRestart');
        this.buttons.gameOverUpgrade = document.getElementById('gameOverUpgrade');
        this.buttons.gameOverMenu = document.getElementById('gameOverMenu');

        // 升级界面按钮
        this.buttons.closeUpgrade = document.getElementById('closeUpgrade');

        // 休息界面按钮
        this.buttons.nextWave = document.getElementById('nextWaveButton');
        this.buttons.upgradeInBreak = document.getElementById('upgradeInBreak');
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 开始界面
        if (this.buttons.start) {
            this.buttons.start.addEventListener('click', () => {
                this.onStartClick();
            });
        }

        // 难度选择
        if (this.buttons.difficultySelect) {
            this.buttons.difficultySelect.addEventListener('change', (e) => {
                this.onDifficultyChange(e.target.value);
            });
        }

        // 暂停界面
        if (this.buttons.resume) {
            this.buttons.resume.addEventListener('click', () => {
                this.onResumeClick();
            });
        }

        if (this.buttons.upgrade) {
            this.buttons.upgrade.addEventListener('click', () => {
                this.onUpgradeClick();
            });
        }

        if (this.buttons.restart) {
            this.buttons.restart.addEventListener('click', () => {
                this.onRestartClick();
            });
        }

        if (this.buttons.quit) {
            this.buttons.quit.addEventListener('click', () => {
                this.onQuitClick();
            });
        }

        // 游戏结束界面
        if (this.buttons.gameOverRestart) {
            this.buttons.gameOverRestart.addEventListener('click', () => {
                this.onGameOverRestartClick();
            });
        }

        if (this.buttons.gameOverUpgrade) {
            this.buttons.gameOverUpgrade.addEventListener('click', () => {
                this.onGameOverUpgradeClick();
            });
        }

        if (this.buttons.gameOverMenu) {
            this.buttons.gameOverMenu.addEventListener('click', () => {
                this.onGameOverMenuClick();
            });
        }

        // 升级界面
        if (this.buttons.closeUpgrade) {
            this.buttons.closeUpgrade.addEventListener('click', () => {
                this.onCloseUpgradeClick();
            });
        }

        // 全局键盘事件
        document.addEventListener('keydown', (e) => {
            this.handleGlobalKeydown(e);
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
     * 显示指定界面
     * @param {string} screenName - 界面名称 ('start', 'pause', 'gameOver', 'upgrade', 'break')
     * @param {Object} data - 界面数据
     */
    showScreen(screenName, data = {}) {
        // 隐藏当前界面
        if (this.currentScreen && this.screens[this.currentScreen]) {
            this.hideScreen(this.currentScreen);
        }

        // 记录前一个界面
        this.previousScreen = this.currentScreen;
        this.currentScreen = screenName;

        // 显示新界面
        const screen = this.screens[screenName];
        if (screen) {
            screen.style.display = 'block';

            // 更新界面数据
            this.updateScreenData(screenName, data);

            // 触发界面显示事件
            this.emit('screenShown', {
                screen: screenName,
                previous: this.previousScreen,
                data: data
            });

            console.log(`显示界面: ${screenName}`);
        }
    }

    /**
     * 隐藏指定界面
     * @param {string} screenName - 界面名称
     */
    hideScreen(screenName) {
        const screen = this.screens[screenName];
        if (screen) {
            screen.style.display = 'none';

            // 触发界面隐藏事件
            this.emit('screenHidden', {
                screen: screenName
            });
        }
    }

    /**
     * 隐藏所有界面
     */
    hideAllScreens() {
        for (const screenName in this.screens) {
            this.hideScreen(screenName);
        }
        this.currentScreen = null;
    }

    /**
     * 更新界面数据
     * @param {string} screenName - 界面名称
     * @param {Object} data - 界面数据
     */
    updateScreenData(screenName, data) {
        switch (screenName) {
            case 'start':
                this.updateStartScreen(data);
                break;
            case 'pause':
                this.updatePauseScreen(data);
                break;
            case 'gameOver':
                this.updateGameOverScreen(data);
                break;
            case 'upgrade':
                this.updateUpgradeScreen(data);
                break;
            case 'break':
                this.updateBreakScreen(data);
                break;
        }
    }

    /**
     * 更新开始界面
     * @param {Object} data - 界面数据
     */
    updateStartScreen(data) {
        // 更新最高分
        if (data.highScore !== undefined) {
            const highScoreElement = document.getElementById('highScore');
            if (highScoreElement) {
                highScoreElement.textContent = data.highScore;
            }
        }

        // 更新版本号
        const versionElement = document.getElementById('gameVersion');
        if (versionElement) {
            versionElement.textContent = GameConfig.VERSION;
        }
    }

    /**
     * 更新暂停界面
     * @param {Object} data - 界面数据
     */
    updatePauseScreen(data) {
        // 更新统计信息
        if (this.game) {
            const stats = this.game.getStats();

            // 积分
            const scoreElement = document.getElementById('pauseScore');
            if (scoreElement) {
                scoreElement.textContent = stats.score;
            }

            // 波次
            const waveElement = document.getElementById('pauseWave');
            if (waveElement) {
                waveElement.textContent = stats.wave;
            }

            // 时间
            const timeElement = document.getElementById('pauseTime');
            if (timeElement) {
                timeElement.textContent = this.formatTime(stats.gameTime);
            }
        }
    }

    /**
     * 更新游戏结束界面
     * @param {Object} data - 界面数据
     */
    updateGameOverScreen(data) {
        if (!this.game) return;

        const stats = this.game.getStats();

        // 最终积分
        const finalScoreElement = document.getElementById('finalScore');
        if (finalScoreElement) {
            finalScoreElement.textContent = stats.score;
        }

        // 最高波次
        const finalWaveElement = document.getElementById('finalWave');
        if (finalWaveElement) {
            finalWaveElement.textContent = stats.wave;
        }

        // 生存时间
        const finalTimeElement = document.getElementById('finalTime');
        if (finalTimeElement) {
            finalTimeElement.textContent = this.formatTime(stats.gameTime);
        }

        // 击毁敌机
        const finalKillsElement = document.getElementById('finalKills');
        if (finalKillsElement) {
            finalKillsElement.textContent = stats.enemiesKilled;
        }

        // 游戏结束消息
        const messageElement = document.getElementById('gameOverMessage');
        if (messageElement) {
            // 根据分数显示不同消息
            if (stats.score >= 10000) {
                messageElement.textContent = '传奇飞行员！你的名字将被载入史册！';
            } else if (stats.score >= 5000) {
                messageElement.textContent = '精英飞行员！令人惊叹的表现！';
            } else if (stats.score >= 1000) {
                messageElement.textContent = '优秀的表现！继续努力！';
            } else {
                messageElement.textContent = '系统已重启，准备再次挑战！';
            }
        }
    }

    /**
     * 更新升级界面
     * @param {Object} data - 界面数据
     */
    updateUpgradeScreen(data) {
        // 升级界面的更新在UpgradeSystem中处理
        if (this.game && this.game.upgradeSystem) {
            this.game.upgradeSystem.showUpgradeScreen();
        }
    }

    /**
     * 更新休息界面
     * @param {Object} data - 界面数据
     */
    updateBreakScreen(data) {
        if (!this.game || !this.game.waveSystem) return;

        const waveInfo = this.game.waveSystem.getWaveInfo();

        // 波次数
        const waveElement = document.querySelector('.wave-number');
        if (waveElement) {
            waveElement.textContent = waveInfo.currentWave;
        }

        // 波次时间
        const timeElement = document.querySelector('.wave-time');
        if (timeElement) {
            timeElement.textContent = `${(waveInfo.waveTimer / 1000).toFixed(1)}秒`;
        }

        // 击毁敌机
        const killsElement = document.querySelector('.enemies-killed');
        if (killsElement) {
            const killed = waveInfo.enemiesRemaining - waveInfo.enemiesAlive;
            killsElement.textContent = killed;
        }

        // 下一波信息
        const nextWaveElement = document.querySelector('.next-wave-info');
        if (nextWaveElement) {
            const nextWave = waveInfo.currentWave + 1;
            let info = `第 ${nextWave} 波`;

            // 检查是否是BOSS波
            if (nextWave % 5 === 0) {
                info += ' + BOSS战';
            }

            nextWaveElement.textContent = info;
        }

        // 休息时间计时器
        this.startBreakTimer();
    }

    /**
     * 开始休息时间计时器
     */
    startBreakTimer() {
        if (!this.game || !this.game.waveSystem) return;

        const timerElement = document.querySelector('.break-timer');
        if (!timerElement) return;

        const updateTimer = () => {
            if (this.currentScreen !== 'break') return;

            const waveInfo = this.game.waveSystem.getWaveInfo();
            const remaining = Math.ceil((waveInfo.breakTime - waveInfo.breakTimer) / 1000);

            if (timerElement) {
                timerElement.textContent = `${remaining}秒`;
            }

            if (remaining > 0) {
                requestAnimationFrame(updateTimer);
            }
        };

        updateTimer();
    }

    /**
     * 格式化时间
     * @param {number} seconds - 秒数
     * @returns {string} 格式化时间
     */
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * 事件处理函数
     */

    /**
     * 处理开始按钮点击
     */
    onStartClick() {
        // 获取难度设置
        let difficulty = 'normal';
        if (this.buttons.difficultySelect) {
            difficulty = this.buttons.difficultySelect.value;
        }

        // 触发开始事件
        this.emit('startGame', { difficulty });

        // 游戏事件
        if (this.game) {
            // 设置难度
            this.game.setDifficulty(difficulty);

            // 开始游戏
            this.game.start();

            // 隐藏开始界面
            this.hideScreen('start');
            this.currentScreen = null;
        }
    }

    /**
     * 处理难度变更
     * @param {string} difficulty - 难度
     */
    onDifficultyChange(difficulty) {
        this.emit('difficultyChanged', { difficulty });

        if (this.game) {
            this.game.setDifficulty(difficulty);
        }
    }

    /**
     * 处理继续按钮点击
     */
    onResumeClick() {
        this.emit('resumeGame');

        if (this.game) {
            this.game.resume();
            this.hideScreen('pause');
            this.currentScreen = null;
        }
    }

    /**
     * 处理升级按钮点击
     */
    onUpgradeClick() {
        this.emit('showUpgrade');

        if (this.game) {
            this.showScreen('upgrade');
        }
    }

    /**
     * 处理重新开始按钮点击
     */
    onRestartClick() {
        this.emit('restartGame');

        if (this.game) {
            this.game.restart();
            this.hideScreen('pause');
            this.currentScreen = null;
        }
    }

    /**
     * 处理退出按钮点击
     */
    onQuitClick() {
        this.emit('quitGame');

        // 返回开始界面
        this.showScreen('start');

        if (this.game) {
            this.game.gameOver();
        }
    }

    /**
     * 处理游戏结束重新开始按钮点击
     */
    onGameOverRestartClick() {
        this.emit('gameOverRestart');

        if (this.game) {
            this.game.restart();
            this.hideScreen('gameOver');
            this.currentScreen = null;
        }
    }

    /**
     * 处理游戏结束升级按钮点击
     */
    onGameOverUpgradeClick() {
        this.emit('gameOverUpgrade');
        this.showScreen('upgrade');
    }

    /**
     * 处理游戏结束返回菜单按钮点击
     */
    onGameOverMenuClick() {
        this.emit('gameOverMenu');
        this.showScreen('start');
    }

    /**
     * 处理关闭升级界面按钮点击
     */
    onCloseUpgradeClick() {
        this.emit('closeUpgrade');

        if (this.game) {
            this.game.hideUpgradeScreen();
            this.hideScreen('upgrade');
            this.currentScreen = this.previousScreen;
        }
    }

    /**
     * 处理全局键盘事件
     * @param {KeyboardEvent} e - 键盘事件
     */
    handleGlobalKeydown(e) {
        // ESC键暂停/继续
        if (e.key === 'Escape' || e.key === 'Pause') {
            this.handlePauseKey();
        }

        // 数字键触发技能
        if (e.key >= '1' && e.key <= '4' && this.game && this.game.player) {
            this.handleSkillKey(e.key);
        }

        // U键打开升级界面
        if ((e.key === 'u' || e.key === 'U') && this.game && this.game.state === GameConfig.GAME_STATES.PLAYING) {
            this.handleUpgradeKey();
        }
    }

    /**
     * 处理暂停键
     */
    handlePauseKey() {
        if (!this.game) return;

        switch (this.game.state) {
            case GameConfig.GAME_STATES.PLAYING:
                // 游戏进行中 -> 暂停
                this.game.pause();
                this.showScreen('pause');
                break;

            case GameConfig.GAME_STATES.PAUSED:
                // 暂停中 -> 继续
                this.game.resume();
                this.hideScreen('pause');
                this.currentScreen = null;
                break;

            case GameConfig.GAME_STATES.UPGRADE:
                // 升级界面中 -> 关闭
                this.onCloseUpgradeClick();
                break;
        }
    }

    /**
     * 处理技能键
     * @param {string} key - 按键
     */
    handleSkillKey(key) {
        if (!this.game || !this.game.player) return;

        const skillIndex = parseInt(key) - 1;
        const skills = ['shield', 'hack', 'emp', 'multi'];

        if (skillIndex >= 0 && skillIndex < skills.length) {
            const skillName = skills[skillIndex];

            switch (skillName) {
                case 'shield':
                    this.game.player.activateShield();
                    break;
                case 'hack':
                    this.game.player.activateHack();
                    break;
                case 'emp':
                    this.game.player.activateEMP();
                    break;
                case 'multi':
                    this.game.player.activateMultiShot();
                    break;
            }
        }
    }

    /**
     * 处理升级键
     */
    handleUpgradeKey() {
        if (!this.game) return;

        this.game.showUpgradeScreen();
        this.showScreen('upgrade');
    }

    /**
     * 更新菜单状态（根据游戏状态）
     * @param {string} gameState - 游戏状态
     */
    updateForGameState(gameState) {
        switch (gameState) {
            case GameConfig.GAME_STATES.START:
                this.showScreen('start');
                break;

            case GameConfig.GAME_STATES.PLAYING:
                this.hideAllScreens();
                this.currentScreen = null;
                break;

            case GameConfig.GAME_STATES.PAUSED:
                this.showScreen('pause');
                break;

            case GameConfig.GAME_STATES.GAME_OVER:
                this.showScreen('gameOver');
                break;

            case GameConfig.GAME_STATES.UPGRADE:
                this.showScreen('upgrade');
                break;
        }
    }

    /**
     * 显示通知
     * @param {string} message - 消息
     * @param {string} type - 类型
     * @param {number} duration - 持续时间
     */
    showNotification(message, type = 'info', duration = 3000) {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `menu-notification notification-${type}`;
        notification.textContent = message;

        // 添加到菜单容器
        const container = document.getElementById(this.containerId);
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
            }, duration);
        }
    }

    /**
     * 获取当前界面
     * @returns {string} 当前界面名称
     */
    getCurrentScreen() {
        return this.currentScreen;
    }

    /**
     * 获取菜单状态
     * @returns {Object} 菜单状态
     */
    getStatus() {
        return {
            currentScreen: this.currentScreen,
            previousScreen: this.previousScreen,
            screens: Object.keys(this.screens).reduce((acc, screenName) => {
                const screen = this.screens[screenName];
                acc[screenName] = screen ? screen.style.display : 'none';
                return acc;
            }, {})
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
                callback({ ...data, menu: this });
            } catch (error) {
                console.error(`菜单事件错误 ${event}:`, error);
            }
        }
    }

    /**
     * 清理菜单
     */
    clear() {
        this.eventListeners.clear();
        console.log('菜单已清理');
    }

    /**
     * 销毁菜单
     */
    destroy() {
        this.clear();
        this.game = null;
        console.log('菜单已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Menu;
} else {
    window.Menu = Menu;
}