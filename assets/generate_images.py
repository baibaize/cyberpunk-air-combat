#!/usr/bin/env python3
"""
生成赛博朋克空中战斗游戏的占位符图像资源
"""

from PIL import Image, ImageDraw, ImageFont
import os
import sys

def create_player_ship():
    """创建玩家飞船 50x50像素"""
    img = Image.new('RGBA', (50, 50), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 赛博朋克青色三角形飞船
    draw.polygon([(25, 5), (45, 45), (5, 45)], fill=(0, 255, 255, 255), outline=(0, 200, 200, 255))

    # 中心圆
    draw.ellipse([15, 15, 35, 35], fill=(15, 52, 96, 255), outline=(0, 255, 255, 255))

    return img

def create_player_glow():
    """创建玩家光晕效果"""
    img = Image.new('RGBA', (60, 60), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 圆形光晕
    for i in range(3):
        radius = 25 - i * 5
        alpha = 100 - i * 30
        draw.ellipse([30 - radius, 30 - radius, 30 + radius, 30 + radius],
                    fill=(0, 255, 255, alpha), outline=(0, 200, 200, alpha))

    return img

def create_player_trail():
    """创建玩家尾迹粒子"""
    img = Image.new('RGBA', (30, 50), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 粒子尾迹
    for i in range(5):
        y = 10 + i * 8
        radius = 8 - i * 1
        alpha = 200 - i * 40
        draw.ellipse([15 - radius, y - radius, 15 + radius, y + radius],
                    fill=(0, 200, 255, alpha))

    return img

def create_enemy_fast():
    """创建快速型敌机 40x40像素，霓虹粉色"""
    img = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 菱形敌机
    draw.polygon([(20, 5), (35, 20), (20, 35), (5, 20)],
                fill=(255, 0, 255, 255), outline=(200, 0, 200, 255))

    return img

def create_enemy_heavy():
    """创建重型敌机 60x60像素，霓虹红色"""
    img = Image.new('RGBA', (60, 60), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 六边形重型敌机
    points = [(30, 5), (50, 20), (50, 40), (30, 55), (10, 40), (10, 20)]
    draw.polygon(points, fill=(255, 0, 0, 255), outline=(200, 0, 0, 255))

    return img

def create_enemy_shooter():
    """创建发射型敌机 50x50像素，霓虹黄色"""
    img = Image.new('RGBA', (50, 50), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 方形带炮管
    draw.rectangle([10, 10, 40, 40], fill=(255, 255, 0, 255), outline=(200, 200, 0, 255))
    draw.rectangle([22, 40, 28, 45], fill=(255, 200, 0, 255))

    return img

def create_boss():
    """创建BOSS敌机 120x120像素，霓虹紫色"""
    img = Image.new('RGBA', (120, 120), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 复杂形状的BOSS
    draw.ellipse([10, 10, 110, 110], fill=(128, 0, 255, 255), outline=(100, 0, 200, 255))

    # 内部细节
    for i in range(6):
        angle = i * 60
        x1 = 60 + 40 * cos(angle * 3.14159 / 180)
        y1 = 60 + 40 * sin(angle * 3.14159 / 180)
        x2 = 60 + 30 * cos((angle + 30) * 3.14159 / 180)
        y2 = 60 + 30 * sin((angle + 30) * 3.14159 / 180)
        x3 = 60 + 30 * cos((angle - 30) * 3.14159 / 180)
        y3 = 60 + 30 * sin((angle - 30) * 3.14159 / 180)

        # 简化版本 - 使用近似值
        if i == 0:
            draw.polygon([(60, 60), (100, 60), (80, 90)], fill=(100, 0, 200, 200))

    return img

def create_bullet():
    """创建子弹图像 20x40像素，霓虹青色"""
    img = Image.new('RGBA', (20, 40), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 长条形子弹
    draw.rectangle([5, 0, 15, 35], fill=(0, 255, 255, 255), outline=(0, 200, 200, 255))
    draw.rectangle([5, 35, 15, 40], fill=(0, 200, 200, 255))

    return img

def create_explosion_frame(num):
    """创建爆炸效果序列帧"""
    size = 60
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 不同帧的不同大小和颜色
    if num == 1:
        # 第一帧 - 小爆炸
        draw.ellipse([20, 20, 40, 40], fill=(255, 100, 0, 200))
        draw.ellipse([15, 15, 45, 45], fill=(255, 150, 0, 150))
    else:
        # 第二帧 - 大爆炸
        draw.ellipse([10, 10, 50, 50], fill=(255, 50, 0, 200))
        draw.ellipse([5, 5, 55, 55], fill=(255, 100, 0, 150))
        draw.ellipse([0, 0, 60, 60], fill=(255, 150, 0, 100))

    return img

def create_shield():
    """创建护盾效果"""
    img = Image.new('RGBA', (80, 80), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 圆形护盾
    for i in range(3):
        radius = 35 - i * 5
        alpha = 80 - i * 20
        draw.ellipse([40 - radius, 40 - radius, 40 + radius, 40 + radius],
                    fill=(0, 100, 255, alpha), outline=(0, 150, 255, alpha + 20))

    return img

def create_particle():
    """创建通用粒子"""
    img = Image.new('RGBA', (20, 20), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 简单粒子
    draw.ellipse([0, 0, 20, 20], fill=(255, 255, 255, 180))

    return img

def create_ui_image(name, size, color, text):
    """创建UI图像"""
    img = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 背景
    draw.rectangle([0, 0, size[0]-1, size[1]-1], fill=color, outline=(255, 255, 255, 255))

    # 文字
    try:
        font = ImageFont.load_default()
        text_width = draw.textlength(text, font=font)
        text_height = 10
        draw.text(((size[0] - text_width) // 2, (size[1] - text_height) // 2),
                 text, fill=(255, 255, 255, 255), font=font)
    except:
        pass

    return img

def create_sprite_sheet(icons, size_per_icon, filename):
    """创建精灵图"""
    cols = 4
    rows = (len(icons) + cols - 1) // cols
    sheet_width = cols * size_per_icon[0]
    sheet_height = rows * size_per_icon[1]

    img = Image.new('RGBA', (sheet_width, sheet_height), (0, 0, 0, 0))

    for i, (icon_name, color) in enumerate(icons):
        row = i // cols
        col = i % cols
        x = col * size_per_icon[0]
        y = row * size_per_icon[1]

        # 创建单个图标
        icon_img = Image.new('RGBA', size_per_icon, (0, 0, 0, 0))
        icon_draw = ImageDraw.Draw(icon_img)

        # 简单图标
        icon_draw.ellipse([5, 5, size_per_icon[0]-5, size_per_icon[1]-5],
                         fill=color, outline=(255, 255, 255, 255))

        # 粘贴到精灵图
        img.paste(icon_img, (x, y))

    return img

def main():
    """主函数 - 生成所有图像"""

    # 创建玩家图像
    print("生成玩家图像...")
    create_player_ship().save("assets/images/player/player_ship.png", "PNG")
    create_player_glow().save("assets/images/player/player_glow.png", "PNG")
    create_player_trail().save("assets/images/player/player_trail.png", "PNG")

    # 创建敌机图像
    print("生成敌机图像...")
    create_enemy_fast().save("assets/images/enemies/enemy_fast.png", "PNG")
    create_enemy_heavy().save("assets/images/enemies/enemy_heavy.png", "PNG")
    create_enemy_shooter().save("assets/images/enemies/enemy_shooter.png", "PNG")
    create_boss().save("assets/images/enemies/boss.png", "PNG")

    # 创建特效图像
    print("生成特效图像...")
    create_bullet().save("assets/images/effects/bullet.png", "PNG")
    create_explosion_frame(1).save("assets/images/effects/explosion_1.png", "PNG")
    create_explosion_frame(2).save("assets/images/effects/explosion_2.png", "PNG")
    create_shield().save("assets/images/effects/shield.png", "PNG")
    create_particle().save("assets/images/effects/particle.png", "PNG")

    # 创建UI图像
    print("生成UI图像...")
    create_ui_image("health_bar", (200, 20), (255, 0, 0, 200), "Health").save("assets/images/ui/health_bar.png", "PNG")
    create_ui_image("energy_bar", (200, 20), (0, 0, 255, 200), "Energy").save("assets/images/ui/energy_bar.png", "PNG")
    create_ui_image("button_normal", (150, 50), (50, 50, 50, 200), "Button").save("assets/images/ui/button_normal.png", "PNG")
    create_ui_image("button_hover", (150, 50), (100, 100, 100, 200), "Hover").save("assets/images/ui/button_hover.png", "PNG")

    # 创建精灵图
    print("生成精灵图...")
    skill_icons = [
        ("shield", (0, 100, 255, 255)),
        ("hack", (0, 255, 100, 255)),
        ("emp", (255, 100, 0, 255)),
        ("multi", (255, 255, 0, 255)),
        ("speed", (100, 0, 255, 255)),
        ("damage", (255, 0, 100, 255)),
    ]

    upgrade_icons = [
        ("health", (255, 0, 0, 255)),
        ("speed", (0, 255, 0, 255)),
        ("damage", (255, 255, 0, 255)),
        ("fire_rate", (0, 0, 255, 255)),
        ("shield", (0, 255, 255, 255)),
        ("energy", (255, 0, 255, 255)),
    ]

    create_sprite_sheet(skill_icons, (64, 64), "skill_icons").save("assets/images/ui/skill_icons.png", "PNG")
    create_sprite_sheet(upgrade_icons, (64, 64), "upgrade_icons").save("assets/images/ui/upgrade_icons.png", "PNG")

    print("所有图像生成完成！")

if __name__ == "__main__":
    # 导入三角函数
    from math import sin, cos

    # 确保输出目录存在
    os.makedirs("assets/images/player", exist_ok=True)
    os.makedirs("assets/images/enemies", exist_ok=True)
    os.makedirs("assets/images/effects", exist_ok=True)
    os.makedirs("assets/images/ui", exist_ok=True)

    main()