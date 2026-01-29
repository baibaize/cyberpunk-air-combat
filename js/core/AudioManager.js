/**
 * 音频管理器类
 * 管理游戏音效和背景音乐
 */
class AudioManager {
    constructor(config = {}) {
        // 音频配置
        this.config = {
            volume: config.volume || GameConfig.AUDIO.VOLUME,
            muted: config.muted || GameConfig.AUDIO.MUTED,
            musicVolume: config.musicVolume || 0.7,
            sfxVolume: config.sfxVolume || 0.8,
            ...config
        };

        // 音频上下文
        this.audioContext = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;

        // 音频缓存
        this.sounds = new Map();
        this.music = new Map();
        this.activeSounds = new Set();

        // 当前播放的音乐
        this.currentMusic = null;
        this.musicSource = null;
        this.musicLoop = true;

        // 音频分析器（用于视觉效果）
        this.analyser = null;
        this.frequencyData = null;
        this.timeDomainData = null;

        // 音频状态
        this.isInitialized = false;
        this.isSuspended = false;

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化
        this.init();
    }

    /**
     * 初始化音频管理器
     */
    init() {
        console.log('初始化音频管理器...');

        try {
            // 创建音频上下文
            this.createAudioContext();

            // 创建增益节点
            this.createGainNodes();

            // 创建分析器
            this.createAnalyser();

            // 加载默认音效
            this.loadDefaultSounds();

            // 设置初始音量
            this.updateVolumes();

            this.isInitialized = true;
            console.log('音频管理器初始化完成');
        } catch (error) {
            console.error('音频管理器初始化失败:', error);
            this.isInitialized = false;
        }
    }

    /**
     * 创建音频上下文
     */
    createAudioContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            throw new Error('浏览器不支持Web Audio API');
        }

        this.audioContext = new AudioContextClass();

        // 监听音频上下文状态
        this.audioContext.onstatechange = () => {
            console.log(`音频上下文状态: ${this.audioContext.state}`);
            this.emit('contextStateChange', { state: this.audioContext.state });
        };
    }

    /**
     * 创建增益节点
     */
    createGainNodes() {
        // 主增益节点
        this.masterGain = this.audioContext.createGain();
        this.masterGain.connect(this.audioContext.destination);

        // 音乐增益节点
        this.musicGain = this.audioContext.createGain();
        this.musicGain.connect(this.masterGain);

        // 音效增益节点
        this.sfxGain = this.audioContext.createGain();
        this.sfxGain.connect(this.masterGain);
    }

    /**
     * 创建分析器
     */
    createAnalyser() {
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;

        // 连接分析器到主增益
        this.masterGain.connect(this.analyser);

        // 创建数据数组
        const bufferLength = this.analyser.frequencyBinCount;
        this.frequencyData = new Uint8Array(bufferLength);
        this.timeDomainData = new Uint8Array(bufferLength);
    }

    /**
     * 加载默认音效
     */
    async loadDefaultSounds() {
        console.log('加载默认音效...');

        // 这里应该加载实际的音频文件
        // 由于我们没有实际的音频文件，这里创建一些测试音效

        // 射击音效
        this.createTestSound('shoot', this.createLaserSound.bind(this));

        // 爆炸音效
        this.createTestSound('explosion', this.createExplosionSound.bind(this));

        // 击中音效
        this.createTestSound('hit', this.createHitSound.bind(this));

        // 技能音效
        this.createTestSound('skill', this.createSkillSound.bind(this));

        // 升级音效
        this.createTestSound('upgrade', this.createUpgradeSound.bind(this));

        // 游戏结束音效
        this.createTestSound('game_over', this.createGameOverSound.bind(this));

        // 错误音效
        this.createTestSound('error', this.createErrorSound.bind(this));

        // 成就音效
        this.createTestSound('achievement', this.createAchievementSound.bind(this));

        console.log('默认音效加载完成');
    }

    /**
     * 创建测试音效
     * @param {string} name - 音效名称
     * @param {Function} creator - 音效创建函数
     */
    createTestSound(name, creator) {
        try {
            const buffer = creator();
            this.sounds.set(name, buffer);
        } catch (error) {
            console.error(`创建测试音效 ${name} 失败:`, error);
        }
    }

    /**
     * 创建激光音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createLaserSound() {
        const duration = 0.1;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成激光音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const frequency = 800 + Math.sin(t * 100) * 200;
            data[i] = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 20);
        }

        return buffer;
    }

    /**
     * 创建爆炸音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createExplosionSound() {
        const duration = 0.5;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成爆炸音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const noise = Math.random() * 2 - 1;
            const envelope = Math.exp(-t * 10);
            data[i] = noise * envelope;
        }

        return buffer;
    }

    /**
     * 创建击中音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createHitSound() {
        const duration = 0.05;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成击中音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            data[i] = Math.sin(2 * Math.PI * 1200 * t) * Math.exp(-t * 100);
        }

        return buffer;
    }

    /**
     * 创建技能音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createSkillSound() {
        const duration = 0.3;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成技能音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const frequency = 400 + t * 300;
            data[i] = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 5);
        }

        return buffer;
    }

    /**
     * 创建升级音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createUpgradeSound() {
        const duration = 0.4;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成升级音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const frequency = 300 + Math.sin(t * 10) * 100;
            data[i] = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 3);
        }

        return buffer;
    }

    /**
     * 创建游戏结束音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createGameOverSound() {
        const duration = 1.0;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成游戏结束音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const frequency = 200 - t * 100;
            data[i] = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 2);
        }

        return buffer;
    }

    /**
     * 创建错误音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createErrorSound() {
        const duration = 0.2;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成错误音效
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const frequency = 300 + Math.sin(t * 50) * 100;
            data[i] = Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t * 15);
        }

        return buffer;
    }

    /**
     * 创建成就音效
     * @returns {AudioBuffer} 音频缓冲区
     */
    createAchievementSound() {
        const duration = 0.8;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = Math.floor(duration * sampleRate);
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        // 生成成就音效（胜利钟声）
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            // 多个频率叠加，产生钟声效果
            const freq1 = 800 * Math.exp(-t * 2);
            const freq2 = 1200 * Math.exp(-t * 3);
            const freq3 = 1600 * Math.exp(-t * 4);
            const envelope = Math.exp(-t * 2);
            data[i] = (
                Math.sin(2 * Math.PI * freq1 * t) * 0.5 +
                Math.sin(2 * Math.PI * freq2 * t) * 0.3 +
                Math.sin(2 * Math.PI * freq3 * t) * 0.2
            ) * envelope;
        }

        return buffer;
    }

    /**
     * 更新音量设置
     */
    updateVolumes() {
        if (!this.isInitialized) return;

        const now = this.audioContext.currentTime;

        // 设置主音量
        this.masterGain.gain.setValueAtTime(this.config.muted ? 0 : this.config.volume, now);

        // 设置音乐音量
        this.musicGain.gain.setValueAtTime(this.config.musicVolume, now);

        // 设置音效音量
        this.sfxGain.gain.setValueAtTime(this.config.sfxVolume, now);

        // 触发音量变化事件
        this.emit('volumeChange', {
            master: this.config.volume,
            music: this.config.musicVolume,
            sfx: this.config.sfxVolume,
            muted: this.config.muted
        });
    }

    /**
     * 播放音效
     * @param {string} name - 音效名称
     * @param {Object} options - 播放选项
     * @returns {AudioBufferSourceNode} 音频源节点
     */
    playSound(name, options = {}) {
        if (!this.isInitialized || this.config.muted) return null;

        const buffer = this.sounds.get(name);
        if (!buffer) {
            console.warn(`音效未找到: ${name}`);
            return null;
        }

        try {
            const source = this.audioContext.createBufferSource();
            source.buffer = buffer;

            // 创建增益节点用于音量控制
            const gainNode = this.audioContext.createGain();
            gainNode.gain.value = options.volume || 1.0;

            // 连接节点
            source.connect(gainNode);
            gainNode.connect(this.sfxGain);

            // 设置播放参数
            if (options.playbackRate) {
                source.playbackRate.value = options.playbackRate;
            }

            if (options.detune) {
                source.detune.value = options.detune;
            }

            // 开始播放
            const startTime = options.when || 0;
            source.start(this.audioContext.currentTime + startTime);

            // 设置停止时间
            if (options.duration) {
                source.stop(this.audioContext.currentTime + startTime + options.duration);
            }

            // 添加到活跃音效集合
            this.activeSounds.add(source);

            // 监听播放结束
            source.onended = () => {
                this.activeSounds.delete(source);
                gainNode.disconnect();
                this.emit('soundEnded', { name, source });
            };

            // 触发播放开始事件
            this.emit('soundStarted', { name, source, options });

            return source;
        } catch (error) {
            console.error(`播放音效 ${name} 失败:`, error);
            return null;
        }
    }

    /**
     * 播放音效（playSound的别名）
     * @param {string} name - 音效名称
     * @param {Object} options - 播放选项
     * @returns {AudioBufferSourceNode} 音频源节点
     */
    play(name, options = {}) {
        return this.playSound(name, options);
    }

    /**
     * 播放音乐
     * @param {string} name - 音乐名称
     * @param {Object} options - 播放选项
     */
    playMusic(name, options = {}) {
        if (!this.isInitialized) return;

        // 停止当前音乐
        this.stopMusic();

        const buffer = this.music.get(name);
        if (!buffer) {
            console.warn(`音乐未找到: ${name}`);
            return;
        }

        try {
            this.currentMusic = name;
            this.musicLoop = options.loop !== undefined ? options.loop : true;

            this.musicSource = this.audioContext.createBufferSource();
            this.musicSource.buffer = buffer;
            this.musicSource.loop = this.musicLoop;

            // 连接音乐源到音乐增益节点
            this.musicSource.connect(this.musicGain);

            // 设置播放参数
            if (options.playbackRate) {
                this.musicSource.playbackRate.value = options.playbackRate;
            }

            if (options.detune) {
                this.musicSource.detune.value = options.detune;
            }

            // 淡入效果
            if (options.fadeIn) {
                this.musicGain.gain.setValueAtTime(0, this.audioContext.currentTime);
                this.musicGain.gain.linearRampToValueAtTime(
                    this.config.musicVolume,
                    this.audioContext.currentTime + options.fadeIn
                );
            }

            // 开始播放
            this.musicSource.start();

            // 监听播放结束（非循环模式）
            if (!this.musicLoop) {
                this.musicSource.onended = () => {
                    this.currentMusic = null;
                    this.musicSource = null;
                    this.emit('musicEnded', { name });
                };
            }

            // 触发音乐开始事件
            this.emit('musicStarted', { name, options });
        } catch (error) {
            console.error(`播放音乐 ${name} 失败:`, error);
        }
    }

    /**
     * 停止音乐
     * @param {number} fadeOut - 淡出时间（秒）
     */
    stopMusic(fadeOut = 0) {
        if (!this.musicSource) return;

        try {
            if (fadeOut > 0) {
                // 淡出效果
                this.musicGain.gain.setValueAtTime(this.config.musicVolume, this.audioContext.currentTime);
                this.musicGain.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + fadeOut);

                // 淡出后停止
                setTimeout(() => {
                    if (this.musicSource) {
                        this.musicSource.stop();
                        this.musicSource = null;
                        this.currentMusic = null;
                    }
                }, fadeOut * 1000);
            } else {
                // 立即停止
                this.musicSource.stop();
                this.musicSource = null;
                this.currentMusic = null;
            }

            // 触发音乐停止事件
            this.emit('musicStopped', { fadeOut });
        } catch (error) {
            console.error('停止音乐失败:', error);
        }
    }

    /**
     * 暂停所有音频
     */
    pauseAll() {
        if (!this.isInitialized) return;

        if (this.audioContext.state === 'running') {
            this.audioContext.suspend();
            this.isSuspended = true;
            this.emit('audioPaused');
        }
    }

    /**
     * 恢复所有音频
     */
    resumeAll() {
        if (!this.isInitialized) return;

        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
            this.isSuspended = false;
            this.emit('audioResumed');
        }
    }

    /**
     * 设置主音量
     * @param {number} volume - 音量 (0-1)
     */
    setMasterVolume(volume) {
        this.config.volume = Math.max(0, Math.min(1, volume));
        this.updateVolumes();
    }

    /**
     * 设置音乐音量
     * @param {number} volume - 音量 (0-1)
     */
    setMusicVolume(volume) {
        this.config.musicVolume = Math.max(0, Math.min(1, volume));
        this.updateVolumes();
    }

    /**
     * 设置音效音量
     * @param {number} volume - 音量 (0-1)
     */
    setSfxVolume(volume) {
        this.config.sfxVolume = Math.max(0, Math.min(1, volume));
        this.updateVolumes();
    }

    /**
     * 静音/取消静音
     * @param {boolean} muted - 是否静音
     */
    setMuted(muted) {
        this.config.muted = muted;
        this.updateVolumes();
    }

    /**
     * 切换静音状态
     */
    toggleMute() {
        this.setMuted(!this.config.muted);
    }

    /**
     * 获取音频分析数据
     * @returns {Object} 分析数据
     */
    getAnalyserData() {
        if (!this.analyser) return null;

        this.analyser.getByteFrequencyData(this.frequencyData);
        this.analyser.getByteTimeDomainData(this.timeDomainData);

        return {
            frequency: this.frequencyData,
            timeDomain: this.timeDomainData,
            sampleRate: this.audioContext.sampleRate,
            fftSize: this.analyser.fftSize
        };
    }

    /**
     * 获取音频频率的平均值
     * @param {number} lowFreq - 低频下限 (Hz)
     * @param {number} highFreq - 高频上限 (Hz)
     * @returns {number} 平均频率值 (0-255)
     */
    getFrequencyAverage(lowFreq = 0, highFreq = 20000) {
        if (!this.analyser) return 0;

        const data = this.getAnalyserData();
        if (!data) return 0;

        const nyquist = this.audioContext.sampleRate / 2;
        const lowIndex = Math.floor((lowFreq / nyquist) * data.frequency.length);
        const highIndex = Math.min(
            Math.floor((highFreq / nyquist) * data.frequency.length),
            data.frequency.length - 1
        );

        let sum = 0;
        for (let i = lowIndex; i <= highIndex; i++) {
            sum += data.frequency[i];
        }

        return sum / (highIndex - lowIndex + 1);
    }

    /**
     * 获取音频峰值
     * @returns {number} 峰值 (0-255)
     */
    getPeakLevel() {
        if (!this.analyser) return 0;

        const data = this.getAnalyserData();
        if (!data) return 0;

        let peak = 0;
        for (let i = 0; i < data.timeDomain.length; i++) {
            const value = Math.abs(data.timeDomain[i] - 128);
            if (value > peak) peak = value;
        }

        return peak;
    }

    /**
     * 创建音频可视化
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {Object} options - 选项
     */
    createVisualization(ctx, width, height, options = {}) {
        if (!this.analyser) return;

        const data = this.getAnalyserData();
        if (!data) return;

        const {
            type = 'bars',
            color = '#00ffff',
            glow = true,
            barWidth = 2,
            barSpacing = 1
        } = options;

        ctx.clearRect(0, 0, width, height);

        switch (type) {
            case 'bars':
                this.drawBarVisualization(ctx, data.frequency, width, height, color, glow, barWidth, barSpacing);
                break;

            case 'wave':
                this.drawWaveVisualization(ctx, data.timeDomain, width, height, color, glow);
                break;

            case 'circle':
                this.drawCircleVisualization(ctx, data.frequency, width, height, color, glow);
                break;
        }
    }

    /**
     * 绘制条形可视化
     */
    drawBarVisualization(ctx, data, width, height, color, glow, barWidth, barSpacing) {
        const barCount = Math.floor(width / (barWidth + barSpacing));
        const step = Math.floor(data.length / barCount);

        ctx.save();

        if (glow) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 10;
        }

        ctx.fillStyle = color;

        for (let i = 0; i < barCount; i++) {
            const value = data[Math.min(i * step, data.length - 1)];
            const barHeight = (value / 255) * height;

            const x = i * (barWidth + barSpacing);
            const y = height - barHeight;

            ctx.fillRect(x, y, barWidth, barHeight);
        }

        ctx.restore();
    }

    /**
     * 绘制波形可视化
     */
    drawWaveVisualization(ctx, data, width, height, color, glow) {
        ctx.save();

        if (glow) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 5;
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();

        const sliceWidth = width / data.length;

        for (let i = 0; i < data.length; i++) {
            const value = data[i] / 128.0;
            const y = value * height / 2;
            const x = i * sliceWidth;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.stroke();
        ctx.restore();
    }

    /**
     * 绘制圆形可视化
     */
    drawCircleVisualization(ctx, data, width, height, color, glow) {
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 3;

        ctx.save();
        ctx.translate(centerX, centerY);

        if (glow) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 10;
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;

        const angleStep = (Math.PI * 2) / data.length;

        for (let i = 0; i < data.length; i++) {
            const value = data[i] / 255;
            const angle = i * angleStep;
            const pointRadius = radius + value * radius * 0.5;

            const x = Math.cos(angle) * pointRadius;
            const y = Math.sin(angle) * pointRadius;

            if (i === 0) {
                ctx.beginPath();
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }

    /**
     * 预加载音频
     * @param {string} name - 音频名称
     * @param {string} url - 音频URL
     * @param {string} type - 音频类型 ('sound' 或 'music')
     * @returns {Promise} 加载Promise
     */
    async loadAudio(name, url, type = 'sound') {
        if (!this.isInitialized) {
            throw new Error('音频管理器未初始化');
        }

        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);

            if (type === 'music') {
                this.music.set(name, audioBuffer);
            } else {
                this.sounds.set(name, audioBuffer);
            }

            this.emit('audioLoaded', { name, url, type });
            return audioBuffer;
        } catch (error) {
            console.error(`加载音频 ${name} 失败:`, error);
            throw error;
        }
    }

    /**
     * 获取音频状态
     * @returns {Object} 音频状态
     */
    getStatus() {
        return {
            initialized: this.isInitialized,
            suspended: this.isSuspended,
            muted: this.config.muted,
            masterVolume: this.config.volume,
            musicVolume: this.config.musicVolume,
            sfxVolume: this.config.sfxVolume,
            currentMusic: this.currentMusic,
            activeSounds: this.activeSounds.size,
            totalSounds: this.sounds.size,
            totalMusic: this.music.size,
            contextState: this.audioContext ? this.audioContext.state : 'uninitialized'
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
                callback({ ...data, audioManager: this });
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        }
    }

    /**
     * 销毁音频管理器
     */
    destroy() {
        console.log('销毁音频管理器...');

        // 停止所有音频
        this.stopAllAudio();

        // 关闭音频上下文
        if (this.audioContext) {
            this.audioContext.close();
        }

        // 清空缓存
        this.sounds.clear();
        this.music.clear();
        this.activeSounds.clear();

        // 清空事件监听器
        this.eventListeners.clear();

        console.log('音频管理器销毁完成');
    }

    /**
     * 停止所有音频
     */
    stopAllAudio() {
        // 停止音乐
        if (this.musicSource) {
            try {
                this.musicSource.stop();
            } catch (error) {
                // 忽略停止错误
            }
            this.musicSource = null;
        }

        // 停止所有音效
        for (const source of this.activeSounds) {
            try {
                source.stop();
            } catch (error) {
                // 忽略停止错误
            }
        }
        this.activeSounds.clear();

        this.currentMusic = null;
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioManager;
} else {
    window.AudioManager = AudioManager;
}