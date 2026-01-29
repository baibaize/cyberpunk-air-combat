# 游戏资源文件说明

## 目录结构

```
assets/
├── images/           # 图片资源
│   ├── player/       # 玩家相关图片
│   ├── enemies/      # 敌机图片
│   ├── effects/      # 特效图片
│   └── ui/           # UI图片
├── sounds/           # 音效文件
└── fonts/            # 字体文件
```

## 所需资源清单

### 图片资源

#### 玩家 (assets/images/player/)
- `player_ship.png` - 玩家飞船 (50x50像素，赛博朋克风格)
- `player_glow.png` - 玩家光晕效果
- `player_trail.png` - 玩家尾迹粒子

#### 敌机 (assets/images/enemies/)
- `enemy_fast.png` - 快速型敌机 (40x40像素，霓虹粉色)
- `enemy_heavy.png` - 重型敌机 (60x60像素，霓虹红色)
- `enemy_shooter.png` - 发射型敌机 (50x50像素，霓虹黄色)
- `boss.png` - BOSS敌机 (120x120像素，霓虹紫色)

#### 特效 (assets/images/effects/)
- `bullet.png` - 子弹图像 (20x40像素，霓虹青色)
- `explosion_1.png` - 爆炸效果序列帧 1
- `explosion_2.png` - 爆炸效果序列帧 2
- `shield.png` - 护盾效果
- `particle.png` - 通用粒子

#### UI (assets/images/ui/)
- `health_bar.png` - 生命值条背景
- `energy_bar.png` - 能量条背景
- `skill_icons.png` - 技能图标精灵图
- `upgrade_icons.png` - 升级图标精灵图
- `button_normal.png` - 按钮正常状态
- `button_hover.png` - 按钮悬停状态

### 音效资源 (assets/sounds/)

#### 游戏音效
- `shoot.wav` - 射击音效 (短促激光声)
- `explosion.wav` - 爆炸音效
- `hit.wav` - 击中音效
- `skill_shield.wav` - 护盾技能音效
- `skill_hack.wav` - 黑客技能音效
- `skill_emp.wav` - EMP技能音效
- `skill_multi.wav` - 多重射击音效
- `upgrade.wav` - 升级音效
- `game_over.wav` - 游戏结束音效
- `achievement.wav` - 成就解锁音效

#### 背景音乐
- `bgm_menu.mp3` - 菜单背景音乐 (赛博朋克氛围)
- `bgm_game.mp3` - 游戏背景音乐 (激烈战斗)
- `bgm_boss.mp3` - BOSS战背景音乐 (紧张激烈)

### 字体资源 (assets/fonts/)
- `Orbitron-Bold.ttf` - 主要UI字体
- `ShareTechMono-Regular.ttf` - 代码/数字字体

## 资源规格要求

### 图片格式
- 推荐使用 PNG 格式支持透明度
- 可考虑使用 WebP 格式减少文件大小
- 所有图片应优化压缩

### 音效格式
- 游戏音效: WAV 或 OGG 格式 (短音效)
- 背景音乐: MP3 或 OGG 格式
- 所有音效应压缩优化

### 性能优化建议
1. 使用精灵图(sprite sheets)合并小图片
2. 音效使用适当的采样率和比特率
3. 实现资源懒加载和预加载
4. 使用CDN或资源压缩

## 替代方案

如果无法提供实际资源文件，游戏将使用以下备选方案：

1. **程序生成图形** - Canvas绘制基本形状和效果
2. **程序生成音效** - Web Audio API生成合成音效
3. **系统字体** - 使用Google Fonts网络字体

当前游戏已实现程序生成的图形和音效作为后备方案。

## 资源生成状态

所有必需的资源文件已通过自动脚本生成：

### ✅ 已生成的资源

#### 图片资源 (全部生成)
- 玩家图像: `player_ship.png`, `player_glow.png`, `player_trail.png`
- 敌机图像: `enemy_fast.png`, `enemy_heavy.png`, `enemy_shooter.png`, `boss.png`
- 特效图像: `bullet.png`, `explosion_1.png`, `explosion_2.png`, `shield.png`, `particle.png`
- UI图像: `health_bar.png`, `energy_bar.png`, `button_normal.png`, `button_hover.png`
- 精灵图: `skill_icons.png`, `upgrade_icons.png`

#### 音效资源 (全部生成)
- 游戏音效: 所有10个WAV文件已生成（程序生成的基础音效）
- 背景音乐: 3个MP3占位符文件（空的，需要替换为实际音乐）

#### 字体资源 (占位符已创建)
- 字体文件: 2个TTF占位符文件（空的，需要从Google Fonts下载实际字体）

### 🔧 生成脚本

目录中包含以下生成脚本：
- `generate_images.py` - 生成所有PNG图像
- `generate_sounds.py` - 生成所有WAV音效

### ⚠️ 注意事项

1. **背景音乐文件**为空占位符，实际开发中需要替换为真正的音乐文件
2. **字体文件**为空占位符，需要从Google Fonts下载：
   - Orbitron-Bold.ttf (https://fonts.google.com/specimen/Orbitron)
   - ShareTechMono-Regular.ttf (https://fonts.google.com/specimen/Share+Tech+Mono)
3. 生成的图像为基本占位符，适合开发测试，正式发布前建议替换为高质量美术资源

### 📁 当前目录结构

```
assets/
├── generate_images.py      # 图像生成脚本
├── generate_sounds.py      # 音效生成脚本
├── README.md              # 本文件
├── images/                # 所有图像文件（已生成）
│   ├── player/           # 玩家图像
│   ├── enemies/          # 敌机图像
│   ├── effects/          # 特效图像
│   └── ui/              # UI图像
├── sounds/               # 所有音效文件（已生成）
│   ├── *.wav            # 游戏音效
│   └── *.mp3            # 背景音乐占位符
└── fonts/                # 字体文件（占位符）
    ├── Orbitron-Bold.ttf            # 空文件
    ├── ShareTechMono-Regular.ttf    # 空文件
    └── README.md                   # 字体获取说明
```

### 🔄 重新生成资源

如需重新生成所有资源，运行：
```bash
cd /Users/baize/Desktop/cyberpunk-air-combat
python3 assets/generate_images.py
python3 assets/generate_sounds.py
```