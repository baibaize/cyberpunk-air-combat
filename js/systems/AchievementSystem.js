/**
 * 成就系统
 * 管理游戏成就的解锁和追踪
 */
class AchievementSystem {
    constructor(game) {
        this.game = game;
        this.achievements = new Map();
        this.unlockedAchievements = new Set();
        
        // 初始化成就列表
        this.initAchievements();
        
        // 从本地存储加载已解锁的成就
        this.loadProgress();
    }

    /**
     * 初始化成就列表
     */
    initAchievements() {
        // 基础成就
        this.addAchievement('first_kill', {
            name: '初次击杀',
            description: '击败第一个敌人',
            icon: '🎯',
            condition: (stats) => stats.enemiesKilled >= 1,
            points: 10
        });

        this.addAchievement('score_1000', {
            name: '千分玩家',
            description: '获得1000分',
            icon: '⭐',
            condition: (stats) => stats.score >= 1000,
            points: 20
        });

        this.addAchievement('score_5000', {
            name: '五千强者',
            description: '获得5000分',
            icon: '🌟',
            condition: (stats) => stats.score >= 5000,
            points: 50
        });

        this.addAchievement('score_10000', {
            name: '万分传说',
            description: '获得10000分',
            icon: '💫',
            condition: (stats) => stats.score >= 10000,
            points: 100
        });

        this.addAchievement('kill_100', {
            name: '百人斩',
            description: '击败100个敌人',
            icon: '⚔️',
            condition: (stats) => stats.enemiesKilled >= 100,
            points: 30
        });

        this.addAchievement('kill_500', {
            name: '千人斩',
            description: '击败500个敌人',
            icon: '🗡️',
            condition: (stats) => stats.enemiesKilled >= 500,
            points: 75
        });

        this.addAchievement('survive_5min', {
            name: '五分钟生存',
            description: '存活5分钟',
            icon: '⏱️',
            condition: (stats) => stats.survivalTime >= 300000,
            points: 40
        });

        this.addAchievement('survive_10min', {
            name: '十分钟生存',
            description: '存活10分钟',
            icon: '⌚',
            condition: (stats) => stats.survivalTime >= 600000,
            points: 80
        });

        this.addAchievement('wave_10', {
            name: '十波突破',
            description: '通过第10波',
            icon: '🌊',
            condition: (stats) => stats.wavesCompleted >= 10,
            points: 50
        });

        this.addAchievement('wave_20', {
            name: '二十波突破',
            description: '通过第20波',
            icon: '🌀',
            condition: (stats) => stats.wavesCompleted >= 20,
            points: 100
        });

        this.addAchievement('no_damage_wave', {
            name: '完美波次',
            description: '无伤通过一波',
            icon: '💎',
            condition: (stats) => stats.perfectWaves >= 1,
            points: 60
        });

        this.addAchievement('boss_kill', {
            name: 'BOSS击杀',
            description: '击败第一个BOSS',
            icon: '👑',
            condition: (stats) => stats.bossesKilled >= 1,
            points: 70
        });

        this.addAchievement('skill_master', {
            name: '技能大师',
            description: '使用技能50次',
            icon: '🔮',
            condition: (stats) => stats.skillsUsed >= 50,
            points: 40
        });

        this.addAchievement('upgrade_master', {
            name: '升级大师',
            description: '完成20次升级',
            icon: '📈',
            condition: (stats) => stats.upgradesCompleted >= 20,
            points: 50
        });

        this.addAchievement('combo_10', {
            name: '十连击',
            description: '达成10连击',
            icon: '🔥',
            condition: (stats) => stats.maxCombo >= 10,
            points: 30
        });

        this.addAchievement('combo_50', {
            name: '五十连击',
            description: '达成50连击',
            icon: '⚡',
            condition: (stats) => stats.maxCombo >= 50,
            points: 80
        });
    }

    /**
     * 添加成就
     */
    addAchievement(id, achievement) {
        this.achievements.set(id, {
            id,
            ...achievement,
            unlocked: false,
            unlockedAt: null
        });
    }

    /**
     * 检查并解锁成就
     */
    checkAchievements(stats) {
        const newlyUnlocked = [];

        for (const [id, achievement] of this.achievements.entries()) {
            if (!achievement.unlocked && achievement.condition(stats)) {
                this.unlockAchievement(id);
                newlyUnlocked.push(achievement);
            }
        }

        return newlyUnlocked;
    }

    /**
     * 解锁成就
     */
    unlockAchievement(id) {
        const achievement = this.achievements.get(id);
        if (!achievement || achievement.unlocked) return false;

        achievement.unlocked = true;
        achievement.unlockedAt = Date.now();
        this.unlockedAchievements.add(id);

        // 保存进度
        this.saveProgress();

        // 触发事件
        if (this.game.eventBus) {
            this.game.eventBus.emit('achievement_unlocked', achievement);
        }

        console.log(`🏆 成就解锁: ${achievement.name}`);
        return true;
    }

    /**
     * 获取所有成就
     */
    getAllAchievements() {
        return Array.from(this.achievements.values());
    }

    /**
     * 获取已解锁的成就
     */
    getUnlockedAchievements() {
        return Array.from(this.achievements.values()).filter(a => a.unlocked);
    }

    /**
     * 获取未解锁的成就
     */
    getLockedAchievements() {
        return Array.from(this.achievements.values()).filter(a => !a.unlocked);
    }

    /**
     * 获取成就进度
     */
    getProgress() {
        const total = this.achievements.size;
        const unlocked = this.unlockedAchievements.size;
        return {
            unlocked,
            total,
            percentage: Math.round((unlocked / total) * 100)
        };
    }

    /**
     * 获取总成就点数
     */
    getTotalPoints() {
        let total = 0;
        for (const achievement of this.achievements.values()) {
            if (achievement.unlocked) {
                total += achievement.points;
            }
        }
        return total;
    }

    /**
     * 保存进度到本地存储
     */
    saveProgress() {
        try {
            const data = {
                unlockedAchievements: Array.from(this.unlockedAchievements),
                achievements: {}
            };

            for (const [id, achievement] of this.achievements.entries()) {
                if (achievement.unlocked) {
                    data.achievements[id] = {
                        unlocked: true,
                        unlockedAt: achievement.unlockedAt
                    };
                }
            }

            localStorage.setItem('gameAchievements', JSON.stringify(data));
        } catch (error) {
            console.error('保存成就进度失败:', error);
        }
    }

    /**
     * 从本地存储加载进度
     */
    loadProgress() {
        try {
            const data = localStorage.getItem('gameAchievements');
            if (!data) return;

            const parsed = JSON.parse(data);
            
            // 恢复已解锁的成就
            if (parsed.unlockedAchievements) {
                this.unlockedAchievements = new Set(parsed.unlockedAchievements);
            }

            // 恢复成就状态
            if (parsed.achievements) {
                for (const [id, achievementData] of Object.entries(parsed.achievements)) {
                    const achievement = this.achievements.get(id);
                    if (achievement) {
                        achievement.unlocked = achievementData.unlocked;
                        achievement.unlockedAt = achievementData.unlockedAt;
                    }
                }
            }

            console.log(`加载了 ${this.unlockedAchievements.size} 个已解锁的成就`);
        } catch (error) {
            console.error('加载成就进度失败:', error);
        }
    }

    /**
     * 重置所有成就（用于测试）
     */
    resetAll() {
        for (const achievement of this.achievements.values()) {
            achievement.unlocked = false;
            achievement.unlockedAt = null;
        }
        this.unlockedAchievements.clear();
        this.saveProgress();
        console.log('所有成就已重置');
    }

    /**
     * 更新统计信息（由游戏主循环调用）
     */
    update(deltaTime) {
        // 这里可以添加需要定期检查的逻辑
    }

    /**
     * 渲染成就通知（可选）
     */
    renderNotification(ctx, achievement) {
        // 在Canvas上渲染成就解锁通知
        const x = this.game.config.width / 2;
        const y = 100;

        ctx.save();
        
        // 背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(x - 200, y - 40, 400, 80);
        
        // 边框
        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 200, y - 40, 400, 80);

        // 图标
        ctx.font = '32px Arial';
        ctx.fillText(achievement.icon, x - 150, y + 10);

        // 文字
        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 成就解锁', x, y - 10);

        ctx.fillStyle = '#ffffff';
        ctx.font = '16px Arial';
        ctx.fillText(achievement.name, x, y + 15);

        ctx.restore();
    }
}

// 导出类（如果使用模块系统）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AchievementSystem;
}
