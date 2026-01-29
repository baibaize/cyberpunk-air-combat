/**
 * 赛博朋克空中战争 - 游戏主入口
 * 初始化游戏并启动游戏循环
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM加载完成，初始化游戏...');

    // 检查浏览器支持
    if (!checkBrowserSupport()) {
        showUnsupportedMessage();
        return;
    }

    // 初始化游戏
    initGame();
});

/**
 * 检查浏览器支持
 * @returns {boolean} 是否支持
 */
function checkBrowserSupport() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        console.error('浏览器不支持Canvas 2D');
        return false;
    }

    // 检查Web Audio API支持
    if (!window.AudioContext && !window.webkitAudioContext) {
        console.warn('浏览器不支持Web Audio API，音频功能将不可用');
    }

    // 检查ES6特性支持
    try {
        new Function('class Test {}')();
        new Function('const test = () => {}')();
        new Function('const { x } = { x: 1 }')();
    } catch (e) {
        console.error('浏览器不支持ES6特性:', e);
        return false;
    }

    return true;
}

/**
 * 显示不支持的消息
 */
function showUnsupportedMessage() {
    const container = document.getElementById('gameContainer');
    if (!container) return;

    const message = document.createElement('div');
    message.className = 'unsupported-message';
    message.innerHTML = `
        <h2>浏览器不支持</h2>
        <p>您的浏览器不支持运行此游戏所需的特性。</p>
        <p>请使用以下浏览器的最新版本：</p>
        <ul>
            <li>Chrome 60+</li>
            <li>Firefox 55+</li>
            <li>Safari 11+</li>
            <li>Edge 79+</li>
        </ul>
        <p>移动设备：iOS 11+ / Android 7+</p>
    `;

    container.innerHTML = '';
    container.appendChild(message);
}

/**
 * 初始化游戏
 */
function initGame() {
    try {
        // 创建游戏配置
        const config = {
            canvasId: 'gameCanvas',
            width: getGameWidth(),
            height: getGameHeight(),
            debug: getDebugMode()
        };

        // 创建游戏实例
        const game = new Game(config);
        window.game = game; // 暴露给控制台调试

        // 初始化游戏界面
        initGameUI(game);

        // 绑定全局事件
        bindGlobalEvents(game);

        // 预加载资源
        preloadResources().then(() => {
            console.log('资源预加载完成');

            // 显示开始界面
            showStartScreen(game);

            // 开始游戏循环
            game.start();
        }).catch(error => {
            console.error('资源加载失败:', error);
            showLoadingError(error);
        });

    } catch (error) {
        console.error('游戏初始化失败:', error);
        showInitError(error);
    }
}

/**
 * 获取游戏宽度
 * @returns {number} 游戏宽度
 */
function getGameWidth() {
    // 根据屏幕尺寸调整
    const screenWidth = window.innerWidth;

    if (screenWidth <= 768) {
        // 手机：全屏
        return Math.min(screenWidth, 800);
    } else if (screenWidth <= 1024) {
        // 平板：固定宽度
        return 800;
    } else {
        // 桌面：固定宽度
        return 800;
    }
}

/**
 * 获取游戏高度
 * @returns {number} 游戏高度
 */
function getGameHeight() {
    // 根据屏幕尺寸调整
    const screenHeight = window.innerHeight;

    if (screenHeight <= 768) {
        // 手机：保持比例
        return Math.min(screenHeight, 600);
    } else {
        // 平板/桌面：固定高度
        return 600;
    }
}

/**
 * 获取调试模式
 * @returns {boolean} 是否启用调试
 */
function getDebugMode() {
    // 从URL参数获取调试模式
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.has('debug') || urlParams.has('debugmode');
}

/**
 * 初始化游戏UI
 * @param {Game} game - 游戏实例
 */
function initGameUI(game) {
    // 绑定UI按钮事件
    bindUIButtons(game);

    // 初始化虚拟摇杆（移动端）
    initVirtualJoystick(game);

    // 初始化技能按钮
    initSkillButtons(game);

    // 初始化升级按钮
    initUpgradeButtons(game);
}

/**
 * 绑定UI按钮事件
 * @param {Game} game - 游戏实例
 */
function bindUIButtons(game) {
    // 开始按钮
    const startButton = document.getElementById('startButton');
    if (startButton) {
        startButton.addEventListener('click', () => {
            game.start();
        });
    }

    // 重新开始按钮
    const restartButton = document.getElementById('restartButton');
    if (restartButton) {
        restartButton.addEventListener('click', () => {
            game.restart();
        });
    }

    // 继续按钮
    const resumeButton = document.getElementById('resumeButton');
    if (resumeButton) {
        resumeButton.addEventListener('click', () => {
            game.resume();
        });
    }

    // 暂停按钮
    const pauseButton = document.getElementById('pauseButton');
    if (pauseButton) {
        pauseButton.addEventListener('click', () => {
            game.pause();
        });
    }

    // 升级界面关闭按钮
    const closeUpgradeButton = document.getElementById('closeUpgrade');
    if (closeUpgradeButton) {
        closeUpgradeButton.addEventListener('click', () => {
            game.hideUpgradeScreen();
        });
    }

    // 难度选择
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');
    difficultyButtons.forEach(button => {
        button.addEventListener('click', () => {
            const difficulty = button.dataset.difficulty;
            game.setDifficulty(difficulty);

            // 更新选中状态
            difficultyButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
        });
    });
}

/**
 * 初始化虚拟摇杆
 * @param {Game} game - 游戏实例
 */
function initVirtualJoystick(game) {
    // 移动端虚拟摇杆初始化
    if (!isMobile()) return;

    const joystickArea = document.getElementById('joystickArea');
    const joystick = document.getElementById('joystick');

    if (!joystickArea || !joystick) return;

    let isDragging = false;
    let startX, startY;
    let joystickX, joystickY;

    joystickArea.addEventListener('touchstart', (e) => {
        e.preventDefault();
        isDragging = true;

        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;

        // 显示摇杆
        joystickArea.classList.add('active');
        joystick.style.display = 'block';

        // 设置摇杆位置
        const rect = joystickArea.getBoundingClientRect();
        joystickX = startX - rect.left;
        joystickY = startY - rect.top;

        joystick.style.left = `${joystickX}px`;
        joystick.style.top = `${joystickY}px`;
    });

    document.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        e.preventDefault();

        const touch = e.touches[0];
        const deltaX = touch.clientX - startX;
        const deltaY = touch.clientY - startY;

        // 限制摇杆移动范围
        const maxDistance = 30;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const ratio = distance > maxDistance ? maxDistance / distance : 1;

        // 更新摇杆位置
        joystick.style.transform = `translate(${deltaX * ratio}px, ${deltaY * ratio}px)`;

        // 计算输入方向
        const inputX = deltaX / maxDistance;
        const inputY = deltaY / maxDistance;

        // 更新游戏输入
        if (game.inputManager) {
            game.inputManager.setMobileInput(inputX, inputY);
        }
    });

    document.addEventListener('touchend', (e) => {
        if (!isDragging) return;
        e.preventDefault();

        isDragging = false;

        // 隐藏摇杆
        joystickArea.classList.remove('active');
        joystick.style.display = 'none';
        joystick.style.transform = 'translate(0, 0)';

        // 重置输入
        if (game.inputManager) {
            game.inputManager.setMobileInput(0, 0);
        }
    });
}

/**
 * 初始化技能按钮
 * @param {Game} game - 游戏实例
 */
function initSkillButtons(game) {
    const skillButtons = document.querySelectorAll('.skill-btn');

    skillButtons.forEach((button, index) => {
        button.addEventListener('click', () => {
            if (!game.player) return;

            switch (index) {
                case 0: game.player.activateShield(); break;
                case 1: game.player.activateHack(); break;
                case 2: game.player.activateEMP(); break;
                case 3: game.player.activateMultiShot(); break;
            }
        });

        // 更新技能冷却显示
        updateSkillButtonState(button, index, game);
    });

    // 定期更新技能按钮状态
    setInterval(() => {
        skillButtons.forEach((button, index) => {
            updateSkillButtonState(button, index, game);
        });
    }, 100);
}

/**
 * 更新技能按钮状态
 * @param {HTMLElement} button - 技能按钮
 * @param {number} index - 技能索引
 * @param {Game} game - 游戏实例
 */
function updateSkillButtonState(button, index, game) {
    if (!game.player) return;

    const skills = ['shield', 'hack', 'emp', 'multi'];
    const skillName = skills[index];
    const cooldown = game.player.getSkillCooldown(skillName);

    if (cooldown && !cooldown.ready) {
        const seconds = Math.ceil(cooldown.remaining / 1000);
        button.textContent = `${seconds}s`;
        button.classList.add('cooldown');
        button.disabled = true;
    } else {
        button.textContent = `技能${index + 1}`;
        button.classList.remove('cooldown');
        button.disabled = false;
    }
}

/**
 * 初始化升级按钮
 * @param {Game} game - 游戏实例
 */
function initUpgradeButtons(game) {
    const upgradeButtons = document.querySelectorAll('.upgrade-btn');

    upgradeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const upgradeType = button.dataset.upgrade;
            if (!upgradeType || !game.upgradeSystem) return;

            game.upgradeSystem.applyUpgrade(upgradeType);

            // 更新UI
            updateUpgradeUI(game);
        });
    });
}

/**
 * 更新升级UI
 * @param {Game} game - 游戏实例
 */
function updateUpgradeUI(game) {
    if (!game.upgradeSystem) return;

    // 更新升级点数显示
    const pointsElement = document.getElementById('upgradePoints');
    if (pointsElement && game.player) {
        pointsElement.textContent = game.player.score;
    }

    // 更新每个升级按钮的状态
    const upgradeButtons = document.querySelectorAll('.upgrade-btn');
    upgradeButtons.forEach(button => {
        const upgradeType = button.dataset.upgrade;
        if (!upgradeType) return;

        const upgradeInfo = game.upgradeSystem.getUpgradeInfo(upgradeType);
        if (upgradeInfo) {
            // 显示升级信息
            const levelElement = button.querySelector('.level');
            const costElement = button.querySelector('.cost');

            if (levelElement) {
                levelElement.textContent = `Lv.${upgradeInfo.level}`;
            }

            if (costElement) {
                costElement.textContent = `${upgradeInfo.nextCost}积分`;
            }

            // 禁用已满级的升级
            button.disabled = upgradeInfo.level >= upgradeInfo.maxLevel;
        }
    });
}

/**
 * 预加载资源
 * @returns {Promise} 资源加载Promise
 */
function preloadResources() {
    return new Promise((resolve, reject) => {
        const resourcesToLoad = [];

        // 图片资源
        const images = [
            // 这里可以添加需要预加载的图片
        ];

        // 音效资源
        const sounds = [
            // 这里可以添加需要预加载的音效
        ];

        // 加载图片
        let imagesLoaded = 0;
        images.forEach(src => {
            const img = new Image();
            img.onload = () => {
                imagesLoaded++;
                if (imagesLoaded === images.length) {
                    resolve();
                }
            };
            img.onerror = () => {
                console.warn(`图片加载失败: ${src}`);
                imagesLoaded++;
                if (imagesLoaded === images.length) {
                    resolve();
                }
            };
            img.src = src;
        });

        // 如果没有资源需要加载，直接resolve
        if (images.length === 0) {
            resolve();
        }
    });
}

/**
 * 显示开始界面
 * @param {Game} game - 游戏实例
 */
function showStartScreen(game) {
    // 更新开始界面信息
    const highScoreElement = document.getElementById('highScore');
    if (highScoreElement) {
        highScoreElement.textContent = game.highScore;
    }

    // 显示开始界面
    game.setState(GameConfig.GAME_STATES.START);
}

/**
 * 绑定全局事件
 * @param {Game} game - 游戏实例
 */
function bindGlobalEvents(game) {
    // 窗口大小变化
    window.addEventListener('resize', () => {
        debounce(() => {
            if (game.canvas) {
                game.canvas.width = getGameWidth();
                game.canvas.height = getGameHeight();
                game.config.width = game.canvas.width;
                game.config.height = game.canvas.height;
            }
        }, 250);
    });

    // 页面可见性变化
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && game.isRunning && !game.isPaused) {
            game.pause();
        }
    });

    // 防止上下文菜单
    document.addEventListener('contextmenu', (e) => {
        if (e.target.id === 'gameCanvas') {
            e.preventDefault();
        }
    });

    // 防止触摸滚动
    document.addEventListener('touchmove', (e) => {
        if (e.target.id === 'gameCanvas') {
            e.preventDefault();
        }
    }, { passive: false });
}

/**
 * 防抖函数
 * @param {Function} func - 要执行的函数
 * @param {number} wait - 等待时间（毫秒）
 * @returns {Function} 防抖函数
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * 显示加载错误
 * @param {Error} error - 错误对象
 */
function showLoadingError(error) {
    const container = document.getElementById('gameContainer');
    if (!container) return;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <h2>资源加载失败</h2>
        <p>${error.message}</p>
        <p>请刷新页面重试，或检查网络连接。</p>
        <button onclick="location.reload()">重新加载</button>
    `;

    container.appendChild(errorDiv);
}

/**
 * 显示初始化错误
 * @param {Error} error - 错误对象
 */
function showInitError(error) {
    const container = document.getElementById('gameContainer');
    if (!container) return;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <h2>游戏初始化失败</h2>
        <p>${error.message}</p>
        <p>请检查浏览器控制台获取详细信息。</p>
        <button onclick="location.reload()">重新加载</button>
    `;

    container.appendChild(errorDiv);
}

/**
 * 检查是否为移动设备
 * @returns {boolean} 是否为移动设备
 */
function isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// 暴露一些函数给全局作用域用于调试
if (typeof window !== 'undefined') {
    window.initGame = initGame;
    window.getGameStats = () => window.game ? window.game.getStats() : null;
}