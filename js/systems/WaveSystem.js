/**
 * 波次系统
 * 管理敌机生成波次、难度递增和BOSS战
 */

class WaveSystem {
    constructor(config = {}) {
        // 基础配置
        this.baseEnemies = config.baseEnemies || 5;
        this.enemiesPerWave = config.enemiesPerWave || 2;
        this.waveDuration = config.waveDuration || 30000; // 30秒
        this.breakTime = config.breakTime || 10000; // 10秒
        this.difficultyIncrease = config.difficultyIncrease || 0.1; // 10%

        // 当前状态
        this.currentWave = 1;
        this.enemiesSpawned = 0;
        this.enemiesRemaining = 0;
        this.enemiesAlive = 0;
        this.isActive = false;
        this.isBreakTime = false;
        this.waveStartTime = 0;
        this.breakStartTime = 0;

        // 波次计时器
        this.waveTimer = 0;
        this.breakTimer = 0;

        // BOSS战管理
        this.bossWave = 5; // 每5波出现BOSS
        this.bossSpawned = false;
        this.bossActive = false;

        // 敌机生成配置
        this.spawnConfig = {
            minSpawnInterval: 500, // 最小生成间隔（毫秒）
            maxSpawnInterval: 2000, // 最大生成间隔（毫秒）
            nextSpawnTime: 0,
            spawnInterval: 1000
        };

        // 敌机类型权重
        this.enemyWeights = this.calculateEnemyWeights();

        // 生成位置配置
        this.spawnPositions = {
            top: 0.1,    // 屏幕顶部10%
            sides: 0.3,  // 两侧30%
            random: 0.6  // 随机位置60%
        };

        // 事件监听器
        this.eventListeners = new Map();

        // 性能统计
        this.stats = {
            totalWaves: 0,
            totalEnemiesSpawned: 0,
            totalEnemiesKilled: 0,
            totalBossesSpawned: 0,
            totalBossesKilled: 0,
            longestWave: 0,
            fastestWave: 0
        };

        console.log('波次系统初始化完成');
    }

    /**
     * 计算敌机类型权重
     * @returns {Object} 敌机权重
     */
    calculateEnemyWeights() {
        const weights = {};

        for (const [enemyType, config] of Object.entries(GameConfig.ENEMY_TYPES)) {
            weights[enemyType.toLowerCase()] = config.spawnWeight || 0.33;
        }

        return weights;
    }

    /**
     * 更新波次系统
     * @param {number} deltaTime - 时间增量（秒）
     * @param {Game} game - 游戏实例
     */
    update(deltaTime, game) {
        if (!game) return;

        // 更新计时器
        this.waveTimer += deltaTime * 1000; // 转换为毫秒

        if (this.isActive) {
            this.updateActiveWave(deltaTime, game);
        } else if (this.isBreakTime) {
            this.updateBreakTime(deltaTime, game);
        }
    }

    /**
     * 更新活动波次
     * @param {number} deltaTime - 时间增量（秒）
     * @param {Game} game - 游戏实例
     */
    updateActiveWave(deltaTime, game) {
        // 检查波次是否结束
        if (this.checkWaveEnd(game)) {
            return;
        }

        // 检查是否需要生成BOSS
        if (this.shouldSpawnBoss() && !this.bossSpawned) {
            this.spawnBoss(game);
        }

        // 生成敌机
        this.spawnEnemies(deltaTime, game);

        // 更新敌机存活计数
        this.updateEnemyCount(game);

        // 检查波次时间限制
        if (this.waveTimer >= this.waveDuration) {
            this.endWave(game, 'timeout');
        }
    }

    /**
     * 更新休息时间
     * @param {number} deltaTime - 时间增量（秒）
     * @param {Game} game - 游戏实例
     */
    updateBreakTime(deltaTime, game) {
        this.breakTimer += deltaTime * 1000;

        // 检查休息时间是否结束
        if (this.breakTimer >= this.breakTime) {
            this.startNextWave(game);
        }

        // 更新休息时间显示
        this.updateBreakTimeDisplay();
    }

    /**
     * 开始波次
     * @param {Game} game - 游戏实例
     */
    startWave(game) {
        if (!game) return;

        this.isActive = true;
        this.isBreakTime = false;
        this.waveStartTime = Date.now();
        this.waveTimer = 0;
        this.enemiesSpawned = 0;
        this.bossSpawned = false;
        this.bossActive = false;

        // 计算本波敌机数量
        this.enemiesRemaining = this.calculateWaveEnemies();

        // 重置生成计时器
        this.spawnConfig.nextSpawnTime = 0;

        // 触发波次开始事件
        this.emit('waveStart', {
            wave: this.currentWave,
            enemies: this.enemiesRemaining,
            duration: this.waveDuration,
            isBossWave: this.isBossWave()
        });

        // 游戏事件
        game.emit('waveStart', {
            wave: this.currentWave,
            enemies: this.enemiesRemaining,
            isBossWave: this.isBossWave()
        });

        console.log(`=== 第 ${this.currentWave} 波开始 ===`);
        console.log(`敌机数量: ${this.enemiesRemaining}`);
        console.log(`波次时间: ${this.waveDuration / 1000}秒`);
        if (this.isBossWave()) {
            console.log('⚠️  BOSS战准备！');
        }
    }

    /**
     * 结束波次
     * @param {Game} game - 游戏实例
     * @param {string} reason - 结束原因 ('enemies', 'timeout', 'boss')
     */
    endWave(game, reason = 'enemies') {
        if (!this.isActive) return;

        this.isActive = false;
        this.isBreakTime = true;
        this.breakStartTime = Date.now();
        this.breakTimer = 0;

        const waveDuration = Date.now() - this.waveStartTime;

        // 更新统计
        this.stats.totalWaves++;
        if (waveDuration > this.stats.longestWave) {
            this.stats.longestWave = waveDuration;
        }
        if (this.stats.fastestWave === 0 || waveDuration < this.stats.fastestWave) {
            this.stats.fastestWave = waveDuration;
        }

        // 触发波次结束事件
        this.emit('waveEnd', {
            wave: this.currentWave,
            reason: reason,
            duration: waveDuration,
            enemiesSpawned: this.enemiesSpawned,
            enemiesKilled: this.enemiesRemaining - this.enemiesAlive,
            isBossWave: this.isBossWave(),
            bossDefeated: this.bossActive && this.enemiesAlive === 0
        });

        // 游戏事件
        game.emit('waveEnd', {
            wave: this.currentWave,
            reason: reason,
            isBossWave: this.isBossWave()
        });

        console.log(`=== 第 ${this.currentWave} 波结束 ===`);
        console.log(`原因: ${reason}`);
        console.log(`持续时间: ${(waveDuration / 1000).toFixed(1)}秒`);
        console.log(`敌机生成: ${this.enemiesSpawned}`);
        console.log(`敌机消灭: ${this.enemiesRemaining - this.enemiesAlive}`);

        // 显示休息时间界面
        this.showBreakScreen(game, waveDuration);
    }

    /**
     * 开始下一波
     * @param {Game} game - 游戏实例
     */
    startNextWave(game) {
        if (!game) return;

        this.currentWave++;
        this.startWave(game);

        // 增加难度
        this.increaseDifficulty();

        // 隐藏休息界面
        this.hideBreakScreen(game);
    }

    /**
     * 计算波次敌机数量
     * @returns {number} 敌机数量
     */
    calculateWaveEnemies() {
        let baseCount = this.baseEnemies + (this.currentWave - 1) * this.enemiesPerWave;

        // BOSS波减少小怪数量
        if (this.isBossWave()) {
            baseCount = Math.max(5, Math.floor(baseCount * 0.3));
        }

        // 应用难度系数
        const difficultyMultiplier = 1 + (this.currentWave - 1) * this.difficultyIncrease;

        return Math.floor(baseCount * difficultyMultiplier);
    }

    /**
     * 增加难度
     */
    increaseDifficulty() {
        // 减少生成间隔（增加生成频率）
        this.spawnConfig.minSpawnInterval = Math.max(200, this.spawnConfig.minSpawnInterval - 50);
        this.spawnConfig.maxSpawnInterval = Math.max(800, this.spawnConfig.maxSpawnInterval - 100);

        // 调整敌机类型权重（后期增加重型敌机比例）
        if (this.currentWave % 3 === 0) {
            this.adjustEnemyWeights();
        }

        console.log(`难度增加: 第 ${this.currentWave} 波`);
    }

    /**
     * 调整敌机权重
     */
    adjustEnemyWeights() {
        // 随着波次增加，增加重型敌机比例
        const waveFactor = Math.min(0.6, (this.currentWave - 1) * 0.05);

        this.enemyWeights = {
            fast: 0.4 - waveFactor * 0.5,
            heavy: 0.3 + waveFactor,
            shooter: 0.3 - waveFactor * 0.5
        };

        // 确保权重总和为1
        const total = Object.values(this.enemyWeights).reduce((sum, weight) => sum + weight, 0);
        for (const key in this.enemyWeights) {
            this.enemyWeights[key] /= total;
        }
    }

    /**
     * 生成敌机
     * @param {number} deltaTime - 时间增量（秒）
     * @param {Game} game - 游戏实例
     */
    spawnEnemies(deltaTime, game) {
        if (!this.isActive || !game) return;

        // 检查是否应该生成敌机
        if (this.enemiesSpawned >= this.enemiesRemaining) return;
        if (this.spawnConfig.nextSpawnTime > 0) {
            this.spawnConfig.nextSpawnTime -= deltaTime * 1000;
            if (this.spawnConfig.nextSpawnTime > 0) return;
        }

        // 生成敌机
        const enemyType = this.selectEnemyType();
        const spawnPosition = this.selectSpawnPosition(game);

        this.spawnEnemy(enemyType, spawnPosition, game);

        // 设置下一次生成时间
        this.spawnConfig.nextSpawnTime = this.calculateSpawnInterval();

        // 更新生成计数
        this.enemiesSpawned++;
        this.stats.totalEnemiesSpawned++;

        // 触发敌机生成事件
        this.emit('enemySpawned', {
            wave: this.currentWave,
            enemyType: enemyType,
            position: spawnPosition,
            totalSpawned: this.enemiesSpawned,
            totalRemaining: this.enemiesRemaining - this.enemiesSpawned
        });
    }

    /**
     * 选择敌机类型
     * @returns {string} 敌机类型
     */
    selectEnemyType() {
        const rand = Math.random();
        let cumulative = 0;

        for (const [enemyType, weight] of Object.entries(this.enemyWeights)) {
            cumulative += weight;
            if (rand <= cumulative) {
                return enemyType;
            }
        }

        // 默认返回快速型
        return 'fast';
    }

    /**
     * 选择生成位置
     * @param {Game} game - 游戏实例
     * @returns {Object} 生成位置
     */
    selectSpawnPosition(game) {
        const rand = Math.random();
        const canvasWidth = game.config.width;
        const canvasHeight = game.config.height;

        let x, y;

        if (rand < this.spawnPositions.top) {
            // 顶部生成
            x = Math.random() * canvasWidth;
            y = -50; // 从屏幕外生成
        } else if (rand < this.spawnPositions.top + this.spawnPositions.sides) {
            // 两侧生成
            if (Math.random() < 0.5) {
                x = -50; // 左侧
            } else {
                x = canvasWidth + 50; // 右侧
            }
            y = Math.random() * canvasHeight * 0.7; // 屏幕上半部分
        } else {
            // 随机位置生成
            x = Math.random() * canvasWidth;
            y = -50; // 默认从顶部生成
        }

        return { x, y };
    }

    /**
     * 计算生成间隔
     * @returns {number} 生成间隔（毫秒）
     */
    calculateSpawnInterval() {
        return this.spawnConfig.minSpawnInterval +
               Math.random() * (this.spawnConfig.maxSpawnInterval - this.spawnConfig.minSpawnInterval);
    }

    /**
     * 生成敌机
     * @param {string} enemyType - 敌机类型
     * @param {Object} position - 生成位置
     * @param {Game} game - 游戏实例
     */
    spawnEnemy(enemyType, position, game) {
        const config = {
            x: position.x,
            y: position.y,
            wave: this.currentWave
        };

        let enemy;

        switch (enemyType) {
            case 'fast':
                enemy = game.createEntity('fast_enemy', config);
                break;
            case 'heavy':
                enemy = game.createEntity('heavy_enemy', config);
                break;
            case 'shooter':
                enemy = game.createEntity('shooter_enemy', config);
                break;
            default:
                enemy = game.createEntity('enemy', config);
        }

        // 设置敌机难度
        if (enemy) {
            this.applyWaveDifficulty(enemy);
        }

        return enemy;
    }

    /**
     * 应用波次难度
     * @param {Entity} enemy - 敌机实体
     */
    applyWaveDifficulty(enemy) {
        const difficultyMultiplier = 1 + (this.currentWave - 1) * this.difficultyIncrease;

        // 增加生命值
        enemy.maxHealth *= difficultyMultiplier;
        enemy.health = enemy.maxHealth;

        // 增加速度（但有限制）
        enemy.speed *= Math.min(1.5, difficultyMultiplier);
        enemy.maxSpeed *= Math.min(1.5, difficultyMultiplier);

        // 增加伤害
        if (enemy.damage) {
            enemy.damage *= difficultyMultiplier;
        }

        // 增加分数
        if (enemy.score) {
            enemy.score = Math.floor(enemy.score * difficultyMultiplier);
        }
    }

    /**
     * 检查是否应该生成BOSS
     * @returns {boolean} 是否应该生成BOSS
     */
    shouldSpawnBoss() {
        return this.isBossWave() && !this.bossSpawned && this.enemiesSpawned >= Math.floor(this.enemiesRemaining * 0.7);
    }

    /**
     * 是否是BOSS波
     * @returns {boolean} 是否是BOSS波
     */
    isBossWave() {
        return this.currentWave % this.bossWave === 0;
    }

    /**
     * 生成BOSS
     * @param {Game} game - 游戏实例
     */
    spawnBoss(game) {
        if (!game || this.bossSpawned) return;

        this.bossSpawned = true;
        this.bossActive = true;

        const config = {
            x: game.config.width / 2 - GameConfig.BOSS.WIDTH / 2,
            y: -GameConfig.BOSS.HEIGHT - 50,
            type: 'boss',
            wave: this.currentWave,
            health: GameConfig.BOSS.HEALTH * (1 + (this.currentWave / this.bossWave - 1) * 0.5),
            maxHealth: GameConfig.BOSS.HEALTH * (1 + (this.currentWave / this.bossWave - 1) * 0.5),
            score: GameConfig.BOSS.SCORE * this.currentWave,
            phases: GameConfig.BOSS.PHASES,
            currentPhase: 1
        };

        // 创建BOSS实体
        const boss = game.createEntity('enemy', config);
        if (boss) {
            boss.type = 'boss';
            boss.width = GameConfig.BOSS.WIDTH;
            boss.height = GameConfig.BOSS.HEIGHT;
            boss.speed = GameConfig.BOSS.SPEED;
            boss.color = '#ff0000';
            boss.glowColor = '#ff00ff';
            boss.glowIntensity = 1.0;

            // 添加BOSS组件
            this.addBossComponents(boss);

            // 更新敌机计数
            this.enemiesRemaining++;
            this.enemiesSpawned++;

            this.stats.totalBossesSpawned++;

            // 触发BOSS生成事件
            this.emit('bossSpawned', {
                wave: this.currentWave,
                boss: boss,
                health: boss.health
            });

            game.emit('bossSpawned', {
                wave: this.currentWave,
                boss: boss
            });

            console.log(`🔥 BOSS 出现！第 ${this.currentWave} 波`);
        }
    }

    /**
     * 添加BOSS组件
     * @param {Entity} boss - BOSS实体
     */
    addBossComponents(boss) {
        // BOSS特殊行为组件
        boss.addComponent('boss_ai', {
            phase: 1,
            attackPatterns: [...GameConfig.BOSS.ATTACK_PATTERNS],
            currentPattern: 0,
            patternTimer: 0,

            update: (deltaTime) => {
                this.updateBossAI(boss, deltaTime);
            },

            changePhase: (newPhase) => {
                this.changeBossPhase(boss, newPhase);
            }
        });

        // BOSS生命条组件
        boss.addComponent('health_bar', {
            render: (ctx) => {
                this.renderBossHealthBar(boss, ctx);
            }
        });
    }

    /**
     * 更新BOSS AI
     * @param {Entity} boss - BOSS实体
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateBossAI(boss, deltaTime) {
        const ai = boss.getComponent('boss_ai');
        if (!ai) return;

        ai.patternTimer += deltaTime * 1000;

        // 每5秒切换攻击模式
        if (ai.patternTimer >= 5000) {
            ai.currentPattern = (ai.currentPattern + 1) % ai.attackPatterns.length;
            ai.patternTimer = 0;

            console.log(`BOSS切换攻击模式: ${ai.attackPatterns[ai.currentPattern]}`);
        }

        // 根据当前生命值切换阶段
        const healthPercent = boss.health / boss.maxHealth;
        let targetPhase = 1;

        if (healthPercent <= 0.33) {
            targetPhase = 3;
        } else if (healthPercent <= 0.66) {
            targetPhase = 2;
        }

        if (targetPhase !== ai.phase) {
            ai.changePhase(targetPhase);
        }
    }

    /**
     * 切换BOSS阶段
     * @param {Entity} boss - BOSS实体
     * @param {number} newPhase - 新阶段
     */
    changeBossPhase(boss, newPhase) {
        const ai = boss.getComponent('boss_ai');
        if (!ai || ai.phase === newPhase) return;

        ai.phase = newPhase;

        // 阶段变化效果
        boss.glowIntensity = 1.5;
        boss.invincible = true;
        boss.setInvincible(1000); // 1秒无敌时间

        // 更新BOSS属性
        switch (newPhase) {
            case 2:
                boss.speed *= 1.2;
                boss.color = '#ff6600';
                break;
            case 3:
                boss.speed *= 1.5;
                boss.color = '#ff0000';
                boss.glowColor = '#ffff00';
                break;
        }

        console.log(`BOSS进入第 ${newPhase} 阶段！`);

        // 触发阶段变化事件
        if (boss.game) {
            boss.game.emit('bossPhaseChanged', {
                boss: boss,
                phase: newPhase
            });
        }
    }

    /**
     * 渲染BOSS生命条
     * @param {Entity} boss - BOSS实体
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderBossHealthBar(boss, ctx) {
        const center = boss.getCenter();
        const barWidth = 200;
        const barHeight = 20;
        const barX = center.x - barWidth / 2;
        const barY = boss.y - 40;

        const healthPercent = boss.health / boss.maxHealth;

        // 背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // 生命条
        ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' :
                       healthPercent > 0.25 ? '#ffff00' : '#ff0000';
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

        // 边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        // 文字
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`BOSS: ${Math.round(boss.health)}/${Math.round(boss.maxHealth)}`, center.x, barY + 15);

        // 阶段指示器
        const ai = boss.getComponent('boss_ai');
        if (ai) {
            ctx.fillStyle = boss.color;
            ctx.font = '10px monospace';
            ctx.fillText(`阶段 ${ai.phase}`, center.x, barY - 5);
        }
    }

    /**
     * 更新敌机计数
     * @param {Game} game - 游戏实例
     */
    updateEnemyCount(game) {
        let enemyCount = 0;
        let bossCount = 0;

        for (const entity of game.entities.values()) {
            if (entity.type === 'enemy' && entity.isAlive) {
                enemyCount++;
                if (entity.type === 'boss') {
                    bossCount++;
                }
            }
        }

        this.enemiesAlive = enemyCount;

        // 检查BOSS是否被击败
        if (this.bossActive && bossCount === 0) {
            this.bossActive = false;
            this.onBossDefeated(game);
        }
    }

    /**
     * BOSS被击败
     * @param {Game} game - 游戏实例
     */
    onBossDefeated(game) {
        this.stats.totalBossesKilled++;

        // 触发BOSS击败事件
        this.emit('bossDefeated', {
            wave: this.currentWave,
            score: GameConfig.BOSS.SCORE * this.currentWave * 2
        });

        game.emit('bossDefeated', {
            wave: this.currentWave,
            score: GameConfig.BOSS.SCORE * this.currentWave * 2
        });

        console.log(`🎉 BOSS 被击败！第 ${this.currentWave} 波`);

        // 立即结束波次
        this.endWave(game, 'boss');
    }

    /**
     * 检查波次是否结束
     * @param {Game} game - 游戏实例
     * @returns {boolean} 是否结束
     */
    checkWaveEnd(game) {
        // BOSS波需要击败BOSS
        if (this.isBossWave() && this.bossSpawned) {
            return this.enemiesAlive === 0 || !this.bossActive;
        }

        // 普通波次：所有敌机生成且被消灭
        if (this.enemiesSpawned >= this.enemiesRemaining && this.enemiesAlive === 0) {
            this.endWave(game, 'enemies');
            return true;
        }

        return false;
    }

    /**
     * 显示休息界面
     * @param {Game} game - 游戏实例
     * @param {number} waveDuration - 波次持续时间
     */
    showBreakScreen(game, waveDuration) {
        // 更新休息界面信息
        const breakScreen = document.getElementById('breakScreen');
        if (!breakScreen) return;

        const waveElement = breakScreen.querySelector('.wave-number');
        const timeElement = breakScreen.querySelector('.wave-time');
        const killsElement = breakScreen.querySelector('.enemies-killed');
        const nextWaveElement = breakScreen.querySelector('.next-wave-info');

        if (waveElement) waveElement.textContent = this.currentWave;
        if (timeElement) timeElement.textContent = `${(waveDuration / 1000).toFixed(1)}秒`;
        if (killsElement) killsElement.textContent = this.enemiesRemaining - this.enemiesAlive;

        if (nextWaveElement) {
            const nextWave = this.currentWave + 1;
            const nextEnemies = this.calculateWaveEnemiesForWave(nextWave);
            nextWaveElement.textContent = `第 ${nextWave} 波: ${nextEnemies} 个敌机`;

            if (nextWave % this.bossWave === 0) {
                nextWaveElement.textContent += ' + BOSS';
            }
        }

        // 显示休息界面
        breakScreen.style.display = 'block';
    }

    /**
     * 计算指定波次的敌机数量
     * @param {number} wave - 波次
     * @returns {number} 敌机数量
     */
    calculateWaveEnemiesForWave(wave) {
        const tempWave = this.currentWave;
        this.currentWave = wave;
        const enemies = this.calculateWaveEnemies();
        this.currentWave = tempWave;
        return enemies;
    }

    /**
     * 隐藏休息界面
     * @param {Game} game - 游戏实例
     */
    hideBreakScreen(game) {
        const breakScreen = document.getElementById('breakScreen');
        if (breakScreen) {
            breakScreen.style.display = 'none';
        }
    }

    /**
     * 更新休息时间显示
     */
    updateBreakTimeDisplay() {
        const breakScreen = document.getElementById('breakScreen');
        if (!breakScreen) return;

        const timerElement = breakScreen.querySelector('.break-timer');
        if (timerElement) {
            const remaining = Math.ceil((this.breakTime - this.breakTimer) / 1000);
            timerElement.textContent = `${remaining}秒`;
        }
    }

    /**
     * 重置波次系统
     */
    reset() {
        this.currentWave = 1;
        this.enemiesSpawned = 0;
        this.enemiesRemaining = 0;
        this.enemiesAlive = 0;
        this.isActive = false;
        this.isBreakTime = false;
        this.waveTimer = 0;
        this.breakTimer = 0;
        this.bossSpawned = false;
        this.bossActive = false;

        // 重置生成配置
        this.spawnConfig = {
            minSpawnInterval: 500,
            maxSpawnInterval: 2000,
            nextSpawnTime: 0,
            spawnInterval: 1000
        };

        // 重置敌机权重
        this.enemyWeights = this.calculateEnemyWeights();

        console.log('波次系统已重置');
    }

    /**
     * 获取波次信息
     * @returns {Object} 波次信息
     */
    getWaveInfo() {
        return {
            currentWave: this.currentWave,
            isActive: this.isActive,
            isBreakTime: this.isBreakTime,
            isBossWave: this.isBossWave(),
            enemiesSpawned: this.enemiesSpawned,
            enemiesRemaining: this.enemiesRemaining,
            enemiesAlive: this.enemiesAlive,
            waveProgress: this.enemiesRemaining > 0 ? this.enemiesSpawned / this.enemiesRemaining : 0,
            waveTimer: this.waveTimer,
            waveDuration: this.waveDuration,
            breakTimer: this.breakTimer,
            breakTime: this.breakTime,
            bossSpawned: this.bossSpawned,
            bossActive: this.bossActive
        };
    }

    /**
     * 获取统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            ...this.stats,
            currentWave: this.currentWave,
            waveInfo: this.getWaveInfo()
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
                callback({ ...data, system: this });
            } catch (error) {
                console.error(`波次系统事件错误 ${event}:`, error);
            }
        }
    }

    /**
     * 清理系统
     */
    clear() {
        this.eventListeners.clear();
        console.log('波次系统已清理');
    }

    /**
     * 销毁系统
     */
    destroy() {
        this.clear();
        console.log('波次系统已销毁');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WaveSystem;
} else {
    window.WaveSystem = WaveSystem;
}