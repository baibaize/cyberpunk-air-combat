#!/usr/bin/env python3
"""
生成简单的占位符音效文件
"""

import wave
import math
import struct

def generate_sine_wave(filename, frequency=440, duration=0.5, volume=0.5):
    """生成正弦波WAV文件"""
    sample_rate = 44100
    num_samples = int(sample_rate * duration)

    with wave.open(filename, 'w') as wav_file:
        wav_file.setnchannels(1)  # 单声道
        wav_file.setsampwidth(2)   # 16位
        wav_file.setframerate(sample_rate)

        for i in range(num_samples):
            # 生成正弦波
            value = int(volume * 32767.0 * math.sin(2 * math.pi * frequency * i / sample_rate))
            data = struct.pack('<h', value)
            wav_file.writeframes(data)

def generate_laser_sound():
    """生成激光音效 - 快速频率扫描"""
    sample_rate = 44100
    duration = 0.3

    with wave.open("assets/sounds/shoot.wav", 'w') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)

        num_samples = int(sample_rate * duration)
        for i in range(num_samples):
            # 频率从1000Hz扫到200Hz
            progress = i / num_samples
            frequency = 1000 - 800 * progress
            value = int(0.3 * 32767.0 * math.sin(2 * math.pi * frequency * i / sample_rate))
            data = struct.pack('<h', value)
            wav_file.writeframes(data)

def generate_explosion_sound():
    """生成爆炸音效 - 低频噪声"""
    sample_rate = 44100
    duration = 1.0

    with wave.open("assets/sounds/explosion.wav", 'w') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)

        num_samples = int(sample_rate * duration)
        for i in range(num_samples):
            # 低频衰减噪声
            progress = i / num_samples
            volume = 0.5 * (1 - progress)  # 音量衰减
            frequency = 80 + 40 * math.sin(2 * math.pi * 10 * progress)

            # 添加一些噪声
            noise = 0.1 * (2 * math.random() - 1) if i % 10 == 0 else 0

            value = int(volume * 32767.0 * (math.sin(2 * math.pi * frequency * i / sample_rate) + noise))
            data = struct.pack('<h', value)
            wav_file.writeframes(data)

def generate_hit_sound():
    """生成击中音效 - 短促的敲击声"""
    sample_rate = 44100
    duration = 0.2

    with wave.open("assets/sounds/hit.wav", 'w') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)

        num_samples = int(sample_rate * duration)
        for i in range(num_samples):
            progress = i / num_samples
            volume = 0.4 * (1 - progress * 2)  # 快速衰减
            frequency = 300 + 100 * math.sin(2 * math.pi * 5 * progress)

            value = int(volume * 32767.0 * math.sin(2 * math.pi * frequency * i / sample_rate))
            data = struct.pack('<h', value)
            wav_file.writeframes(data)

def generate_placeholder_sound(filename, frequency, duration=0.5):
    """生成占位符音效"""
    generate_sine_wave(filename, frequency, duration, 0.3)

def main():
    """生成所有音效文件"""
    import os
    os.makedirs("assets/sounds", exist_ok=True)

    print("生成音效文件...")

    # 生成主要音效
    generate_laser_sound()
    generate_explosion_sound()
    generate_hit_sound()

    # 生成技能音效
    generate_placeholder_sound("assets/sounds/skill_shield.wav", 523.25, 0.3)  # C5
    generate_placeholder_sound("assets/sounds/skill_hack.wav", 659.25, 0.3)    # E5
    generate_placeholder_sound("assets/sounds/skill_emp.wav", 783.99, 0.3)     # G5
    generate_placeholder_sound("assets/sounds/skill_multi.wav", 1046.50, 0.3)  # C6

    # 生成其他音效
    generate_placeholder_sound("assets/sounds/upgrade.wav", 659.25, 0.5)  # E5
    generate_placeholder_sound("assets/sounds/game_over.wav", 220.00, 1.0)  # A3
    generate_placeholder_sound("assets/sounds/achievement.wav", 880.00, 0.7)  # A5

    # 创建空的背景音乐占位符文件
    open("assets/sounds/bgm_menu.mp3", "wb").close()
    open("assets/sounds/bgm_game.mp3", "wb").close()
    open("assets/sounds/bgm_boss.mp3", "wb").close()

    print("音效文件生成完成！")
    print("注意：背景音乐文件为空占位符，实际开发中需要替换。")

if __name__ == "__main__":
    import random
    math.random = random.random  # 为math模块添加random方法
    main()