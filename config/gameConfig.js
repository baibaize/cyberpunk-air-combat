/**
 * 赛博朋克空中战争 - 游戏配置文件
 * 包含所有游戏常量、配置和平衡参数
 */

const GameConfig = {
    // 游戏版本
    VERSION: '1.0.0',

    // 游戏状态
    GAME_STATES: {
        START: 'start',
        PLAYING: 'playing',
        PAUSED: 'paused',
        GAME_OVER: 'game_over',
        UPGRADE: 'upgrade'
    },

    // 难度设置
    DIFFICULTY: {
        EASY: {
            name: '简单',
            enemySpeed: 0.8,
            enemyHealth: 0.8,
            enemySpawnRate: 0.8,
            playerDamage: 1.2,
            playerHealth: 1.2
        },
        NORMAL: {
            name: '普通',
            enemySpeed: 1.0,
            enemyHealth: 1.0,
            enemySpawnRate: 1.0,
            playerDamage: 1.0,
            playerHealth: 1.0
        },
        HARD: {
            name: '困难',
            enemySpeed: 1.2,
            enemyHealth: 1.2,
            enemySpawnRate: 1.2,
            playerDamage: 0.9,
            playerHealth: 0.9
        },
        CYBER: {
            name: '赛博',
            enemySpeed: 1.5,
            enemyHealth: 1.5,
            enemySpawnRate: 1.5,
            playerDamage: 0.8,
            playerHealth: 0.8
        }
    },

    // 玩家配置
    PLAYER: {
        WIDTH: 50,
        HEIGHT: 50,
        SPEED: 5,
        MAX_HEALTH: 100,
        MAX_ENERGY: 100,
        ENERGY_REGEN: 1, // 每秒恢复能量
        SHOOT_INTERVAL: 100, // 射击间隔（毫秒）
        BULLET_SPEED: 8,
        BULLET_DAMAGE: 10,
        START_POSITION: { x: 0.5, y: 0.8 } // 相对位置（百分比）
    },

    // 子弹配置
    BULLET: {
        WIDTH: 20,
        HEIGHT: 40,
        COLOR: '#00ffff',
        GLOW_COLOR: '#00ffff',
        TRAIL_LENGTH: 10,
        TRAIL_FADE: 0.1
    },

    // 敌机类型
    ENEMY_TYPES: {
        FAST: {
            name: '快速型',
            width: 40,
            height: 40,
            speed: 3,
            health: 30,
            score: 10,
            color: '#ff00ff',
            spawnWeight: 0.4,
            behavior: 'sine' // 正弦波移动
        },
        HEAVY: {
            name: '重型',
            width: 60,
            height: 60,
            speed: 1.5,
            health: 100,
            score: 30,
            color: '#ff4444',
            spawnWeight: 0.3,
            behavior: 'straight' // 直线移动
        },
        SHOOTER: {
            name: '发射型',
            width: 50,
            height: 50,
            speed: 2,
            health: 50,
            score: 20,
            color: '#ffff00',
            spawnWeight: 0.3,
            behavior: 'shooter', // 发射子弹
            shootInterval: 2000,
            bulletSpeed: 4,
            bulletDamage: 15
        }
    },

    // BOSS配置
    BOSS: {
        WIDTH: 120,
        HEIGHT: 120,
        HEALTH: 500,
        SPEED: 1,
        SCORE: 100,
        SPAWN_WAVE: 5, // 每5波出现一次
        PHASES: 3, // 3个阶段
        ATTACK_PATTERNS: ['circle', 'spiral', 'targeted']
    },

    // 技能配置
    SKILLS: {
        SHIELD: {
            name: '能量护盾',
            key: '1',
            icon: 'fas fa-shield-alt',
            description: '生成能量护盾，暂时无敌',
            cooldown: 10000, // 10秒
            duration: 3000, // 3秒
            energyCost: 30,
            color: '#00ffff'
        },
        HACK: {
            name: '黑客攻击',
            key: '2',
            icon: 'fas fa-terminal',
            description: '瘫痪范围内敌机',
            cooldown: 15000, // 15秒
            duration: 2000, // 2秒
            energyCost: 40,
            radius: 150,
            color: '#00ff00'
        },
        EMP: {
            name: 'EMP冲击',
            key: '3',
            icon: 'fas fa-bolt',
            description: '范围清屏攻击',
            cooldown: 20000, // 20秒
            energyCost: 50,
            radius: 200,
            damage: 50,
            color: '#ff00ff'
        },
        MULTI: {
            name: '多重射击',
            key: '4',
            icon: 'fas fa-crosshairs',
            description: '同时发射多方向子弹',
            cooldown: 8000, // 8秒
            duration: 5000, // 5秒
            energyCost: 25,
            bulletCount: 5,
            spreadAngle: 60,
            color: '#ffff00'
        }
    },

    // 升级配置
    UPGRADES: {
        DAMAGE: {
            name: '攻击力提升',
            description: '增加子弹伤害 20%',
            baseCost: 100,
            costIncrease: 1.5,
            maxLevel: 5,
            effect: (level) => 1 + (level * 0.2)
        },
        FIRE_RATE: {
            name: '射速提升',
            description: '减少射击间隔 15%',
            baseCost: 150,
            costIncrease: 1.5,
            maxLevel: 5,
            effect: (level) => 1 - (level * 0.15)
        },
        HEALTH: {
            name: '生命值提升',
            description: '增加最大生命值 25%',
            baseCost: 120,
            costIncrease: 1.5,
            maxLevel: 5,
            effect: (level) => 1 + (level * 0.25)
        },
        SHIELD: {
            name: '护盾容量',
            description: '增加能量护盾持续时间',
            baseCost: 200,
            costIncrease: 1.5,
            maxLevel: 3,
            effect: (level) => 1 + (level * 0.5)
        },
        COOLDOWN: {
            name: '冷却缩减',
            description: '减少所有技能冷却时间 10%',
            baseCost: 180,
            costIncrease: 1.5,
            maxLevel: 5,
            effect: (level) => 1 - (level * 0.1)
        },
        ENERGY: {
            name: '能量恢复',
            description: '增加能量恢复速度 20%',
            baseCost: 160,
            costIncrease: 1.5,
            maxLevel: 5,
            effect: (level) => 1 + (level * 0.2)
        }
    },

    // 波次系统
    WAVE_SYSTEM: {
        BASE_ENEMIES: 5,
        ENEMIES_PER_WAVE: 2,
        WAVE_DURATION: 30000, // 30秒
        BREAK_TIME: 10000, // 10秒休息时间
        DIFFICULTY_INCREASE: 0.1 // 每波难度增加10%
    },

    // 粒子系统
    PARTICLE_SYSTEM: {
        MAX_PARTICLES: 500,
        EXPLOSION_PARTICLES: 30,
        TRAIL_PARTICLES: 10,
        HIT_PARTICLES: 5,
        PARTICLE_LIFETIME: 1000, // 1秒
        PARTICLE_SPEED: 2
    },

    // 碰撞系统
    COLLISION_SYSTEM: {
        GRID_SIZE: 100, // 空间分区网格大小
        BROAD_PHASE: true,
        NARROW_PHASE: 'aabb' // AABB碰撞检测
    },

    // 渲染配置
    RENDERER: {
        FPS: 60,
        BACKGROUND_COLOR: '#0a0a1a',
        GRID_SIZE: 50,
        GRID_COLOR: 'rgba(0, 255, 255, 0.1)',
        GLOW_INTENSITY: 0.5,
        BLOOM_ENABLED: true,
        BLOOM_THRESHOLD: 0.7,
        BLOOM_STRENGTH: 1.5
    },

    // 音频配置
    AUDIO: {
        VOLUME: 0.5,
        MUTED: false,
        SOUNDS: {
            SHOOT: 'shoot',
            EXPLOSION: 'explosion',
            HIT: 'hit',
            SKILL: 'skill',
            UPGRADE: 'upgrade',
            GAME_OVER: 'game_over',
            ACHIEVEMENT: 'achievement'
        }
    },

    // 控制配置
    CONTROLS: {
        KEYBOARD: {
            UP: ['ArrowUp', 'w', 'W'],
            DOWN: ['ArrowDown', 's', 'S'],
            LEFT: ['ArrowLeft', 'a', 'A'],
            RIGHT: ['ArrowRight', 'd', 'D'],
            SHOOT: [' ', 'Spacebar'],
            PAUSE: ['Escape'],
            SKILL_1: ['1', 'Digit1'],
            SKILL_2: ['2', 'Digit2'],
            SKILL_3: ['3', 'Digit3'],
            SKILL_4: ['4', 'Digit4'],
            UPGRADE: ['u', 'U']
        },
        MOBILE: {
            JOYSTICK_RADIUS: 50,
            SHOOT_BUTTON_SIZE: 80,
            SKILL_BUTTON_SIZE: 60
        }
    },

    // UI配置
    UI: {
        HUD_OPACITY: 0.8,
        NOTIFICATION_DURATION: 3000,
        TOOLTIP_DELAY: 500,
        HEALTH_BAR_COLORS: {
            HIGH: '#00ff00',    // 绿色
            MEDIUM: '#ffff00',  // 黄色
            LOW: '#ff0000'      // 红色
        },
        ENERGY_BAR_COLOR: '#00ffff'
    },

    // 成就配置
    ACHIEVEMENTS: {
        // 成就类型
        TYPES: {
            KILLS: 'kills',
            SCORE: 'score',
            WAVE: 'wave',
            SKILLS: 'skills',
            BOSS: 'boss',
            PERFECT: 'perfect',
            COMBO: 'combo',
            SECRET: 'secret'
        },

        // 成就列表
        LIST: [
            {
                id: 'first_blood',
                name: '第一滴血',
                description: '消灭第一个敌机',
                type: 'kills',
                condition: { kills: 1 },
                icon: 'fas fa-tint',
                color: '#ff0000',
                points: 10
            },
            {
                id: 'killing_spree',
                name: '杀戮狂潮',
                description: '消灭50个敌机',
                type: 'kills',
                condition: { kills: 50 },
                icon: 'fas fa-skull',
                color: '#ff6600',
                points: 50
            },
            {
                id: 'exterminator',
                name: '灭绝者',
                description: '消灭200个敌机',
                type: 'kills',
                condition: { kills: 200 },
                icon: 'fas fa-crosshairs',
                color: '#ff0000',
                points: 100
            },
            {
                id: 'score_1000',
                name: '千分达人',
                description: '获得1000积分',
                type: 'score',
                condition: { score: 1000 },
                icon: 'fas fa-coins',
                color: '#ffff00',
                points: 20
            },
            {
                id: 'score_10000',
                name: '万分大师',
                description: '获得10000积分',
                type: 'score',
                condition: { score: 10000 },
                icon: 'fas fa-gem',
                color: '#00ffff',
                points: 150
            },
            {
                id: 'wave_5',
                name: '第五波',
                description: '到达第5波',
                type: 'wave',
                condition: { wave: 5 },
                icon: 'fas fa-wave-square',
                color: '#00ff00',
                points: 30
            },
            {
                id: 'wave_10',
                name: '第十波',
                description: '到达第10波',
                type: 'wave',
                condition: { wave: 10 },
                icon: 'fas fa-water',
                color: '#0099ff',
                points: 100
            },
            {
                id: 'boss_slayer',
                name: 'BOSS杀手',
                description: '击败第一个BOSS',
                type: 'boss',
                condition: { bosses: 1 },
                icon: 'fas fa-crown',
                color: '#ff00ff',
                points: 200
            },
            {
                id: 'skill_master',
                name: '技能大师',
                description: '使用所有技能至少一次',
                type: 'skills',
                condition: { skillsUsed: 4 },
                icon: 'fas fa-bolt',
                color: '#ffff00',
                points: 40
            },
            {
                id: 'perfect_run',
                name: '完美运行',
                description: '无伤通过一波',
                type: 'perfect',
                condition: { perfectWaves: 1 },
                icon: 'fas fa-shield-alt',
                color: '#00ffff',
                points: 75
            },
            {
                id: 'combo_king',
                name: '连击之王',
                description: '连续消灭10个敌机',
                type: 'combo',
                condition: { combo: 10 },
                icon: 'fas fa-fire',
                color: '#ff3300',
                points: 60
            },
            {
                id: 'hacker',
                name: '黑客',
                description: '使用黑客技能瘫痪10个敌机',
                type: 'secret',
                condition: { hacks: 10 },
                icon: 'fas fa-terminal',
                color: '#00ff00',
                points: 80
            }
        ],

        // 成就解锁通知设置
        NOTIFICATION: {
            DURATION: 5000,
            POSITION: 'top-right',
            SHOW_ICON: true,
            SHOW_POINTS: true,
            SOUND: 'achievement'
        }
    },

    // 性能配置
    PERFORMANCE: {
        OBJECT_POOL_SIZE: 100,
        MAX_ENTITIES: 200,
        FPS_LIMIT: 60,
        MEMORY_CHECK_INTERVAL: 5000 // 5秒检查一次内存
    },

    // 调试配置
    DEBUG: {
        ENABLED: false,
        SHOW_FPS: true,
        SHOW_HITBOXES: false,
        SHOW_GRID: false,
        LOG_COLLISIONS: false,
        LOG_PERFORMANCE: false
    }
};

// 导出配置
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameConfig;
} else {
    window.GameConfig = GameConfig;
}