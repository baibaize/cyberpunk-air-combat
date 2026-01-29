/**
 * 游戏主类
 * 管理游戏状态、实体、系统和主循环
 */
class Game {
    constructor(config = {}) {
        // 游戏配置
        this.config = {
            canvasId: config.canvasId || 'gameCanvas',
            width: config.width || 800,
            height: config.height || 600,
            fps: config.fps || GameConfig.RENDERER.FPS,
            debug: config.debug || GameConfig.DEBUG.ENABLED,
            ...config
        };

        // 游戏状态
        this.state = GameConfig.GAME_STATES.START;
        this.previousState = null;
        this.isPaused = false;
        this.isRunning = false;

        // 游戏数据
        this.score = 0;
        this.highScore = 0;
        this.wave = 1;
        this.difficulty = GameConfig.DIFFICULTY.NORMAL;
        this.gameTime = 0;
        this.enemiesKilled = 0;
        this.bulletsFired = 0;
        this.skillsUsed = 0;

        // 核心系统
        this.renderer = null;
        this.inputManager = null;
        this.audioManager = null;
        this.particleSystem = null;
        this.collisionSystem = null;
        this.skillSystem = null;
        this.upgradeSystem = null;
        this.waveSystem = null;
        this.achievementSystem = null;

        // 实体管理
        this.player = null;
        this.entities = new Map(); // 所有实体
        this.entityPools = new Map(); // 对象池
        this.entityTypes = new Map(); // 实体类型注册

        // 时间管理
        this.lastTime = 0;
        this.deltaTime = 0;
        this.frameCount = 0;
        this.fps = 0;
        this.fpsUpdateTime = 0;

        // 性能统计
        this.stats = {
            frameTime: 0,
            updateTime: 0,
            renderTime: 0,
            entityCount: 0,
            particleCount: 0,
            memoryUsage: 0
        };

        // 事件系统
        this.eventListeners = new Map();

        // 初始化
        this.init();
    }

    /**
     * 初始化游戏
     */
    init() {
        console.log('初始化赛博朋克空中战争游戏...');

        // 初始化Canvas
        this.initCanvas();

        // 初始化系统
        this.initSystems();

        // 初始化实体
        this.initEntities();

        // 初始化UI
        this.initUI();

        // 注册事件监听器
        this.registerEventListeners();

        // 设置初始状态
        this.setState(GameConfig.GAME_STATES.START);

        console.log('游戏初始化完成');
    }

    /**
     * 初始化Canvas
     */
    initCanvas() {
        this.canvas = document.getElementById(this.config.canvasId);
        if (!this.canvas) {
            throw new Error(`Canvas元素未找到: ${this.config.canvasId}`);
        }

        // 设置Canvas尺寸
        this.canvas.width = this.config.width;
        this.canvas.height = this.config.height;

        // 获取上下文
        this.ctx = this.canvas.getContext('2d');
        if (!this.ctx) {
            throw new Error('无法获取Canvas 2D上下文');
        }

        console.log(`Canvas初始化完成: ${this.config.width}x${this.config.height}`);
    }

    /**
     * 初始化系统
     */
    initSystems() {
        // 渲染系统
        this.renderer = new Renderer({
            canvas: this.canvas,
            ctx: this.ctx,
            width: this.config.width,
            height: this.config.height,
            debug: this.config.debug
        });

        // 输入管理系统
        this.inputManager = new InputManager({
            canvas: this.canvas,
            debug: this.config.debug
        });

        // 音频管理系统
        this.audioManager = new AudioManager({
            volume: GameConfig.AUDIO.VOLUME,
            muted: GameConfig.AUDIO.MUTED
        });

        // 粒子系统
        this.particleSystem = new ParticleSystem({
            maxParticles: GameConfig.PARTICLE_SYSTEM.MAX_PARTICLES
        });

        // 碰撞系统
        this.collisionSystem = new CollisionSystem({
            gridSize: GameConfig.COLLISION_SYSTEM.GRID_SIZE,
            broadPhase: GameConfig.COLLISION_SYSTEM.BROAD_PHASE,
            debug: this.config.debug
        });

        // 技能系统
        this.skillSystem = new SkillSystem({
            player: null // 稍后设置
        });

        // 升级系统
        this.upgradeSystem = new UpgradeSystem({
            player: null // 稍后设置
        });

        // 波次系统
        this.waveSystem = new WaveSystem({
            baseEnemies: GameConfig.WAVE_SYSTEM.BASE_ENEMIES,
            enemiesPerWave: GameConfig.WAVE_SYSTEM.ENEMIES_PER_WAVE,
            waveDuration: GameConfig.WAVE_SYSTEM.WAVE_DURATION,
            breakTime: GameConfig.WAVE_SYSTEM.BREAK_TIME,
            difficultyIncrease: GameConfig.WAVE_SYSTEM.DIFFICULTY_INCREASE
        });

        // 成就系统
        this.achievementSystem = new AchievementSystem({
            game: this
        });

        console.log('游戏系统初始化完成');
    }

    /**
     * 初始化实体
     */
    initEntities() {
        // 注册实体类型
        this.registerEntityType('player', Player);
        this.registerEntityType('enemy', Enemy);
        this.registerEntityType('fast_enemy', FastEnemy);
        this.registerEntityType('heavy_enemy', HeavyEnemy);
        this.registerEntityType('shooter_enemy', ShooterEnemy);
        this.registerEntityType('bullet', Bullet);
        this.registerEntityType('particle', Particle);

        // 创建对象池
        this.createEntityPools();

        // 创建玩家
        this.createPlayer();

        console.log('游戏实体初始化完成');
    }

    /**
     * 注册实体类型
     * @param {string} type - 实体类型
     * @param {Function} entityClass - 实体类
     */
    registerEntityType(type, entityClass) {
        this.entityTypes.set(type, entityClass);
    }

    /**
     * 创建实体对象池
     */
    createEntityPools() {
        // 敌机对象池
        this.entityPools.set('enemy', ObjectPool.createEntityPool(Enemy, 20, 100));
        this.entityPools.set('fast_enemy', ObjectPool.createEntityPool(FastEnemy, 15, 80));
        this.entityPools.set('heavy_enemy', ObjectPool.createEntityPool(HeavyEnemy, 10, 50));
        this.entityPools.set('shooter_enemy', ObjectPool.createEntityPool(ShooterEnemy, 12, 60));

        // 子弹对象池
        this.entityPools.set('bullet', ObjectPool.createBulletPool(Bullet, 30, 150));

        // 粒子对象池
        this.entityPools.set('particle', ObjectPool.createParticlePool(Particle, 50, 500));

        console.log('实体对象池创建完成');
    }

    /**
     * 创建玩家
     */
    createPlayer() {
        const playerConfig = {
            x: this.config.width / 2 - GameConfig.PLAYER.WIDTH / 2,
            y: this.config.height - 100,
            difficultyMultiplier: this.difficulty.playerHealth
        };

        this.player = new Player(playerConfig);

        // 设置玩家为目标
        this.setPlayerAsTarget();

        // 添加到实体管理
        this.addEntity(this.player);

        // 更新系统引用
        this.skillSystem.setPlayer(this.player);
        this.upgradeSystem.setPlayer(this.player);

        console.log('玩家创建完成');
    }

    /**
     * 设置玩家为目标
     */
    setPlayerAsTarget() {
        // 所有需要目标追踪的实体都应该以玩家为目标
        // 这个逻辑在各个实体创建时设置
    }

    /**
     * 初始化UI
     */
    initUI() {
        // UI初始化在HUD.js中处理
        // 这里只设置基础引用
        this.ui = {
            healthBar: document.getElementById('healthFill'),
            healthText: document.getElementById('healthText'),
            energyBar: document.getElementById('energyFill'),
            energyText: document.getElementById('energyText'),
            scoreValue: document.getElementById('scoreValue'),
            waveValue: document.getElementById('waveValue')
        };

        console.log('UI初始化完成');
    }

    /**
     * 注册事件监听器
     */
    registerEventListeners() {
        // 游戏状态变化
        this.on('stateChange', this.onStateChange.bind(this));

        // 玩家事件
        this.on('playerShoot', this.onPlayerShoot.bind(this));
        this.on('playerDamage', this.onPlayerDamage.bind(this));
        this.on('playerDeath', this.onPlayerDeath.bind(this));
        this.on('scoreChanged', this.onScoreChanged.bind(this));

        // 敌机事件
        this.on('enemyDied', this.onEnemyDied.bind(this));
        this.on('enemySpawned', this.onEnemySpawned.bind(this));

        // 技能事件
        this.on('skillActivated', this.onSkillActivated.bind(this));

        // 升级事件
        this.on('upgradeApplied', this.onUpgradeApplied.bind(this));

        console.log('事件监听器注册完成');
    }

    /**
     * 添加实体
     * @param {Entity} entity - 实体
     */
    addEntity(entity) {
        const id = entity.id;
        this.entities.set(id, entity);

        // 添加到碰撞系统
        if (entity.collidable) {
            this.collisionSystem.addEntity(entity);
        }

        // 触发实体添加事件
        this.emit('entityAdded', { entity });

        // 更新统计
        this.stats.entityCount = this.entities.size;
    }

    /**
     * 移除实体
     * @param {string} id - 实体ID
     */
    removeEntity(id) {
        const entity = this.entities.get(id);
        if (!entity) return;

        // 从碰撞系统移除
        if (entity.collidable) {
            this.collisionSystem.removeEntity(entity);
        }

        // 从实体管理移除
        this.entities.delete(id);

        // 如果是池化对象，释放回池
        if (entity._poolId && this.entityPools.has(entity.type)) {
            const pool = this.entityPools.get(entity.type);
            pool.release(entity);
        }

        // 触发实体移除事件
        this.emit('entityRemoved', { entity });

        // 更新统计
        this.stats.entityCount = this.entities.size;
    }

    /**
     * 创建实体
     * @param {string} type - 实体类型
     * @param {Object} config - 实体配置
     * @returns {Entity} 创建的实体
     */
    createEntity(type, config = {}) {
        let entity;

        // 尝试从对象池获取
        if (this.entityPools.has(type)) {
            const pool = this.entityPools.get(type);
            entity = pool.acquire(config);
        } else {
            // 创建新实体
            const EntityClass = this.entityTypes.get(type);
            if (!EntityClass) {
                throw new Error(`未知的实体类型: ${type}`);
            }
            entity = new EntityClass(config);
        }

        // 设置玩家为目标（如果是敌机）
        if (entity.type === 'enemy' && this.player) {
            entity.setTarget(this.player);
        }

        // 添加到游戏
        this.addEntity(entity);

        return entity;
    }

    /**
     * 开始游戏
     */
    start() {
        if (this.isRunning) return;

        console.log('开始游戏...');
        this.isRunning = true;
        this.isPaused = false;
        this.setState(GameConfig.GAME_STATES.PLAYING);

        // 重置游戏数据
        this.resetGameData();

        // 启动游戏循环
        this.lastTime = performance.now();
        this.gameLoop();

        console.log('游戏已开始');
    }

    /**
     * 暂停游戏
     */
    pause() {
        if (!this.isRunning || this.isPaused) return;

        console.log('暂停游戏...');
        this.isPaused = true;
        this.setState(GameConfig.GAME_STATES.PAUSED);

        // 更新暂停界面数据
        this.updatePauseScreen();

        console.log('游戏已暂停');
    }

    /**
     * 继续游戏
     */
    resume() {
        if (!this.isRunning || !this.isPaused) return;

        console.log('继续游戏...');
        this.isPaused = false;
        this.setState(GameConfig.GAME_STATES.PLAYING);

        // 更新时间
        this.lastTime = performance.now();

        console.log('游戏已继续');
    }

    /**
     * 重新开始游戏
     */
    restart() {
        console.log('重新开始游戏...');

        // 清理当前游戏
        this.cleanup();

        // 重置游戏数据
        this.resetGameData();

        // 重新创建玩家
        this.createPlayer();

        // 开始新游戏
        this.start();

        console.log('游戏已重新开始');
    }

    /**
     * 游戏结束
     */
    gameOver() {
        if (this.state === GameConfig.GAME_STATES.GAME_OVER) return;

        console.log('游戏结束');
        this.isRunning = false;
        this.setState(GameConfig.GAME_STATES.GAME_OVER);

        // 更新最高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
        }

        // 更新游戏结束界面
        this.updateGameOverScreen();

        // 触发游戏结束事件
        this.emit('gameOver', {
            score: this.score,
            highScore: this.highScore,
            wave: this.wave,
            enemiesKilled: this.enemiesKilled,
            gameTime: this.gameTime
        });
    }

    /**
     * 重置游戏数据
     */
    resetGameData() {
        this.score = 0;
        this.wave = 1;
        this.gameTime = 0;
        this.enemiesKilled = 0;
        this.bulletsFired = 0;
        this.skillsUsed = 0;

        // 重置波次系统
        this.waveSystem.reset();

        // 重置玩家
        if (this.player) {
            this.player.reset();
        }

        // 清理所有实体（除了玩家）
        this.cleanupEntities();

        // 更新UI
        this.updateUI();

        console.log('游戏数据已重置');
    }

    /**
     * 清理实体
     */
    cleanupEntities() {
        // 收集要移除的实体ID（除了玩家）
        const entitiesToRemove = [];
        for (const [id, entity] of this.entities) {
            if (entity !== this.player) {
                entitiesToRemove.push(id);
            }
        }

        // 移除实体
        for (const id of entitiesToRemove) {
            this.removeEntity(id);
        }

        // 清理粒子系统
        this.particleSystem.clear();

        console.log(`清理了 ${entitiesToRemove.length} 个实体`);
    }

    /**
     * 清理游戏
     */
    cleanup() {
        console.log('清理游戏...');

        // 清理所有实体
        this.entities.clear();
        this.collisionSystem.clear();

        // 清理粒子系统
        this.particleSystem.clear();

        // 清理对象池
        for (const pool of this.entityPools.values()) {
            pool.releaseAll();
        }

        // 重置统计
        this.stats.entityCount = 0;
        this.stats.particleCount = 0;

        console.log('游戏清理完成');
    }

    /**
     * 游戏主循环
     * @param {number} currentTime - 当前时间
     */
    gameLoop(currentTime = performance.now()) {
        if (!this.isRunning) return;

        // 计算时间增量
        this.deltaTime = (currentTime - this.lastTime) / 1000; // 转换为秒
        this.lastTime = currentTime;

        // 限制最大deltaTime（防止卡顿导致的大跳跃）
        this.deltaTime = Math.min(this.deltaTime, 0.1);

        // 更新帧率统计
        this.updateFPS(currentTime);

        // 更新游戏
        this.update(this.deltaTime);

        // 渲染游戏
        this.render();

        // 继续循环
        if (this.isRunning && !this.isPaused) {
            requestAnimationFrame(this.gameLoop.bind(this));
        }
    }

    /**
     * 更新游戏
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        const startTime = performance.now();

        // 更新游戏时间
        this.gameTime += deltaTime;

        // 更新输入
        this.inputManager.update();

        // 更新玩家输入
        this.updatePlayerInput();

        // 更新所有实体
        this.updateEntities(deltaTime);

        // 更新系统
        this.updateSystems(deltaTime);

        // 更新UI
        this.updateUI();

        // 更新性能统计
        this.stats.updateTime = performance.now() - startTime;
    }

    /**
     * 更新玩家输入
     */
    updatePlayerInput() {
        if (!this.player || this.state !== GameConfig.GAME_STATES.PLAYING) return;

        // 获取输入状态
        const input = this.inputManager.getState();

        // 更新玩家移动输入
        this.player.input.up = input.up;
        this.player.input.down = input.down;
        this.player.input.left = input.left;
        this.player.input.right = input.right;

        // 更新玩家射击状态
        this.player.isShooting = input.shoot;

        // 处理技能输入
        this.handleSkillInput(input);
    }

    /**
     * 处理技能输入
     * @param {Object} input - 输入状态
     */
    handleSkillInput(input) {
        if (!this.player) return;

        // 技能快捷键
        if (input.skill1) this.player.activateShield();
        if (input.skill2) this.player.activateHack();
        if (input.skill3) this.player.activateEMP();
        if (input.skill4) this.player.activateMultiShot();

        // 升级界面
        if (input.upgrade) {
            this.showUpgradeScreen();
        }
    }

    /**
     * 更新实体
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateEntities(deltaTime) {
        // 收集要移除的实体
        const entitiesToRemove = [];

        // 更新所有实体
        for (const [id, entity] of this.entities) {
            if (entity.active) {
                entity.update(deltaTime);

                // 检查是否需要移除
                if (!entity.active || !entity.isAlive) {
                    entitiesToRemove.push(id);
                }
            } else {
                entitiesToRemove.push(id);
            }
        }

        // 移除失效的实体
        for (const id of entitiesToRemove) {
            this.removeEntity(id);
        }

        // 更新粒子系统
        this.particleSystem.update(deltaTime);
        this.stats.particleCount = this.particleSystem.getStats().activeParticles;
    }

    /**
     * 更新系统
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateSystems(deltaTime) {
        // 更新碰撞系统
        this.collisionSystem.update();

        // 更新波次系统
        if (this.state === GameConfig.GAME_STATES.PLAYING) {
            this.waveSystem.update(deltaTime, this);
        }

        // 更新技能系统
        this.skillSystem.update(deltaTime);

        // 检查游戏状态
        this.checkGameState();
    }

    /**
     * 检查游戏状态
     */
    checkGameState() {
        // 检查玩家是否死亡
        if (this.player && !this.player.isAlive && this.state === GameConfig.GAME_STATES.PLAYING) {
            this.gameOver();
        }
    }

    /**
     * 更新UI
     */
    updateUI() {
        if (!this.player || !this.ui.healthBar) return;

        // 更新生命值
        const healthPercent = this.player.health / this.player.maxHealth;
        this.ui.healthBar.style.width = `${healthPercent * 100}%`;
        this.ui.healthText.textContent = `${Math.round(this.player.health)}`;

        // 更新能量
        const energyPercent = this.player.energy / this.player.maxEnergy;
        this.ui.energyBar.style.width = `${energyPercent * 100}%`;
        this.ui.energyText.textContent = `${Math.round(this.player.energy)}`;

        // 更新积分
        this.ui.scoreValue.textContent = this.score;

        // 更新波次
        this.ui.waveValue.textContent = this.wave;

        // 更新技能冷却
        this.updateSkillCooldowns();
    }

    /**
     * 更新技能冷却
     */
    updateSkillCooldowns() {
        const skills = ['shield', 'hack', 'emp', 'multi'];
        for (let i = 0; i < skills.length; i++) {
            const skillName = skills[i];
            const cooldown = this.player.getSkillCooldown(skillName);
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
     * 更新暂停界面
     */
    updatePauseScreen() {
        document.getElementById('pauseScore').textContent = this.score;
        document.getElementById('pauseWave').textContent = this.wave;
        document.getElementById('pauseTime').textContent = this.formatTime(this.gameTime);
    }

    /**
     * 更新游戏结束界面
     */
    updateGameOverScreen() {
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalWave').textContent = this.wave;
        document.getElementById('finalTime').textContent = this.formatTime(this.gameTime);
        document.getElementById('finalKills').textContent = this.enemiesKilled;

        // 根据分数显示不同消息
        const messageElement = document.getElementById('gameOverMessage');
        if (this.score >= 10000) {
            messageElement.textContent = '传奇飞行员！你的名字将被载入史册！';
        } else if (this.score >= 5000) {
            messageElement.textContent = '精英飞行员！令人惊叹的表现！';
        } else if (this.score >= 1000) {
            messageElement.textContent = '优秀的表现！继续努力！';
        } else {
            messageElement.textContent = '系统已重启，准备再次挑战！';
        }
    }

    /**
     * 显示升级界面
     */
    showUpgradeScreen() {
        if (this.state !== GameConfig.GAME_STATES.PLAYING) return;

        this.pause();
        this.setState(GameConfig.GAME_STATES.UPGRADE);

        // 更新升级点数
        document.getElementById('upgradePoints').textContent = this.player.score;

        // 显示升级界面
        document.getElementById('upgradeScreen').style.display = 'block';
    }

    /**
     * 隐藏升级界面
     */
    hideUpgradeScreen() {
        document.getElementById('upgradeScreen').style.display = 'none';
        this.resume();
    }

    /**
     * 渲染游戏
     */
    render() {
        const startTime = performance.now();

        // 清除画布
        this.ctx.clearRect(0, 0, this.config.width, this.config.height);

        // 渲染背景
        this.renderer.renderBackground(this.ctx);

        // 渲染所有实体
        for (const entity of this.entities.values()) {
            if (entity.visible) {
                entity.render(this.ctx);
            }
        }

        // 渲染粒子
        this.particleSystem.render(this.ctx);

        // 渲染调试信息
        if (this.config.debug) {
            this.renderDebugInfo();
        }

        // 更新性能统计
        this.stats.renderTime = performance.now() - startTime;
        this.stats.frameTime = this.stats.updateTime + this.stats.renderTime;
    }

    /**
     * 渲染调试信息
     */
    renderDebugInfo() {
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '12px monospace';
        this.ctx.textAlign = 'left';

        const lines = [
            `FPS: ${this.fps.toFixed(1)}`,
            `状态: ${this.state}`,
            `实体: ${this.entities.size}`,
            `粒子: ${this.stats.particleCount}`,
            `波次: ${this.wave}`,
            `积分: ${this.score}`,
            `时间: ${this.formatTime(this.gameTime)}`,
            `帧时间: ${this.stats.frameTime.toFixed(1)}ms`,
            `更新: ${this.stats.updateTime.toFixed(1)}ms`,
            `渲染: ${this.stats.renderTime.toFixed(1)}ms`
        ];

        let y = 20;
        for (const line of lines) {
            this.ctx.fillText(line, 10, y);
            y += 15;
        }
    }

    /**
     * 更新帧率统计
     * @param {number} currentTime - 当前时间
     */
    updateFPS(currentTime) {
        this.frameCount++;

        if (currentTime - this.fpsUpdateTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.fpsUpdateTime = currentTime;

            // 更新调试显示
            if (this.config.debug && GameConfig.DEBUG.SHOW_FPS) {
                document.getElementById('fpsCounter').textContent = this.fps;
                document.getElementById('entityCount').textContent = this.entities.size;
            }
        }
    }

    /**
     * 设置游戏状态
     * @param {string} state - 新状态
     */
    setState(state) {
        if (this.state === state) return;

        this.previousState = this.state;
        this.state = state;

        // 触发状态变化事件
        this.emit('stateChange', {
            previous: this.previousState,
            current: state
        });

        // 更新UI显示
        this.updateUIState();

        console.log(`游戏状态变化: ${this.previousState} -> ${state}`);
    }

    /**
     * 更新UI状态
     */
    updateUIState() {
        // 隐藏所有界面
        document.getElementById('startScreen').style.display = 'none';
        document.getElementById('pauseScreen').style.display = 'none';
        document.getElementById('gameOverScreen').style.display = 'none';
        document.getElementById('upgradeScreen').style.display = 'none';

        // 显示当前状态对应的界面
        switch (this.state) {
            case GameConfig.GAME_STATES.START:
                document.getElementById('startScreen').style.display = 'block';
                break;
            case GameConfig.GAME_STATES.PAUSED:
                document.getElementById('pauseScreen').style.display = 'block';
                break;
            case GameConfig.GAME_STATES.GAME_OVER:
                document.getElementById('gameOverScreen').style.display = 'block';
                break;
            case GameConfig.GAME_STATES.UPGRADE:
                document.getElementById('upgradeScreen').style.display = 'block';
                break;
        }

        // 更新游戏UI可见性
        const gameUI = document.getElementById('gameUI');
        if (this.state === GameConfig.GAME_STATES.PLAYING) {
            gameUI.style.display = 'block';
        } else {
            gameUI.style.display = 'none';
        }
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

    onStateChange(data) {
        // 状态变化处理
    }

    onPlayerShoot(data) {
        this.bulletsFired++;
    }

    onPlayerDamage(data) {
        // 玩家受伤效果
        this.particleSystem.createSparks(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            { color: '#ff0000', count: 5 }
        );
    }

    onPlayerDeath(data) {
        // 玩家死亡效果
        this.particleSystem.createExplosion(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            { color: '#ff6600', count: 30 }
        );
    }

    onScoreChanged(data) {
        this.score = data.score;
    }

    onEnemyDied(data) {
        this.enemiesKilled++;
        this.score += data.score;

        // 敌机死亡效果
        this.particleSystem.createExplosion(
            data.position.x,
            data.position.y,
            { color: data.enemy.color, count: 20 }
        );
    }

    onEnemySpawned(data) {
        // 敌机生成效果
        this.particleSystem.createSmoke(
            data.position.x,
            data.position.y,
            { color: '#888888', count: 10 }
        );
    }

    onSkillActivated(data) {
        this.skillsUsed++;

        // 技能效果
        switch (data.skill) {
            case 'shield':
                this.particleSystem.createShieldEffect(
                    this.player.x + this.player.width / 2,
                    this.player.y + this.player.height / 2,
                    Math.max(this.player.width, this.player.height) / 2 + 20
                );
                break;
            case 'emp':
                this.particleSystem.createEMPEffect(
                    this.player.x + this.player.width / 2,
                    this.player.y + this.player.height / 2,
                    data.radius
                );
                break;
        }
    }

    onUpgradeApplied(data) {
        // 升级效果
        this.particleSystem.createExplosion(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2,
            { color: '#00ff00', count: 15 }
        );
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
                callback({ ...data, game: this });
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        }
    }

    /**
     * 获取游戏统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            ...this.stats,
            score: this.score,
            highScore: this.highScore,
            wave: this.wave,
            gameTime: this.gameTime,
            enemiesKilled: this.enemiesKilled,
            bulletsFired: this.bulletsFired,
            skillsUsed: this.skillsUsed,
            playerHealth: this.player ? this.player.health : 0,
            playerEnergy: this.player ? this.player.energy : 0
        };
    }

    /**
     * 销毁游戏
     */
    destroy() {
        console.log('销毁游戏...');

        // 停止游戏循环
        this.isRunning = false;

        // 清理所有资源
        this.cleanup();

        // 销毁系统
        if (this.particleSystem) this.particleSystem.destroy();
        if (this.collisionSystem) this.collisionSystem.destroy();
        if (this.inputManager) this.inputManager.destroy();
        if (this.audioManager) this.audioManager.destroy();

        // 清空对象池
        for (const pool of this.entityPools.values()) {
            pool.destroy();
        }
        this.entityPools.clear();

        // 清空事件监听器
        this.eventListeners.clear();

        console.log('游戏销毁完成');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Game;
} else {
    window.Game = Game;
}