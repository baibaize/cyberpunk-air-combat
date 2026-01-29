/**
 * 渲染器类
 * 负责游戏画面的渲染和视觉效果
 */
class Renderer {
    constructor(config = {}) {
        this.canvas = config.canvas;
        this.ctx = config.ctx;
        this.width = config.width || 800;
        this.height = config.height || 600;
        this.debug = config.debug || false;

        // 渲染配置
        this.config = {
            backgroundColor: config.backgroundColor || GameConfig.RENDERER.BACKGROUND_COLOR,
            gridSize: config.gridSize || GameConfig.RENDERER.GRID_SIZE,
            gridColor: config.gridColor || GameConfig.RENDERER.GRID_COLOR,
            glowIntensity: config.glowIntensity || GameConfig.RENDERER.GLOW_INTENSITY,
            bloomEnabled: config.bloomEnabled !== undefined ? config.bloomEnabled : GameConfig.RENDERER.BLOOM_ENABLED,
            bloomThreshold: config.bloomThreshold || GameConfig.RENDERER.BLOOM_THRESHOLD,
            bloomStrength: config.bloomStrength || GameConfig.RENDERER.BLOOM_STRENGTH,
            ...config
        };

        // 渲染状态
        this.layers = new Map();
        this.effects = new Map();
        this.postProcessing = [];

        // 时间相关
        this.time = 0;
        this.frameCount = 0;

        // 初始化
        this.init();
    }

    /**
     * 初始化渲染器
     */
    init() {
        console.log('初始化渲染器...');

        // 创建渲染层
        this.createLayers();

        // 初始化效果
        this.initEffects();

        // 设置Canvas样式
        this.setupCanvas();

        console.log('渲染器初始化完成');
    }

    /**
     * 创建渲染层
     */
    createLayers() {
        // 背景层
        this.layers.set('background', {
            canvas: this.createOffscreenCanvas(),
            zIndex: 0,
            opacity: 1
        });

        // 游戏层
        this.layers.set('game', {
            canvas: this.createOffscreenCanvas(),
            zIndex: 1,
            opacity: 1
        });

        // 粒子层
        this.layers.set('particles', {
            canvas: this.createOffscreenCanvas(),
            zIndex: 2,
            opacity: 1
        });

        // UI层
        this.layers.set('ui', {
            canvas: this.createOffscreenCanvas(),
            zIndex: 3,
            opacity: 1
        });

        // 特效层
        this.layers.set('effects', {
            canvas: this.createOffscreenCanvas(),
            zIndex: 4,
            opacity: 1
        });

        // 调试层
        if (this.debug) {
            this.layers.set('debug', {
                canvas: this.createOffscreenCanvas(),
                zIndex: 5,
                opacity: 0.8
            });
        }
    }

    /**
     * 创建离屏Canvas
     * @returns {HTMLCanvasElement} 离屏Canvas
     */
    createOffscreenCanvas() {
        const canvas = document.createElement('canvas');
        canvas.width = this.width;
        canvas.height = this.height;
        return canvas;
    }

    /**
     * 初始化效果
     */
    initEffects() {
        // 扫描线效果
        this.effects.set('scanlines', {
            enabled: true,
            intensity: 0.1,
            speed: 0.5
        });

        // 噪点效果
        this.effects.set('noise', {
            enabled: true,
            intensity: 0.02,
            animated: true
        });

        // 色差效果
        this.effects.set('chromaticAberration', {
            enabled: true,
            intensity: 0.5,
            redOffset: { x: 1, y: 0 },
            greenOffset: { x: 0, y: 0 },
            blueOffset: { x: -1, y: 0 }
        });

        // 晕影效果
        this.effects.set('vignette', {
            enabled: true,
            intensity: 0.3,
            smoothness: 0.7
        });

        // 辉光效果
        this.effects.set('glow', {
            enabled: this.config.bloomEnabled,
            threshold: this.config.bloomThreshold,
            strength: this.config.bloomStrength
        });
    }

    /**
     * 设置Canvas样式
     */
    setupCanvas() {
        // 设置Canvas抗锯齿
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';

        // 设置Canvas混合模式
        this.ctx.globalCompositeOperation = 'source-over';
    }

    /**
     * 渲染背景
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    renderBackground(ctx) {
        const layer = this.layers.get('background');
        const layerCtx = layer.canvas.getContext('2d');

        // 清除背景
        layerCtx.clearRect(0, 0, this.width, this.height);

        // 绘制基础背景
        this.drawBaseBackground(layerCtx);

        // 绘制网格
        this.drawGrid(layerCtx);

        // 绘制赛博朋克元素
        this.drawCyberpunkElements(layerCtx);

        // 应用效果
        this.applyBackgroundEffects(layerCtx);

        // 绘制到主Canvas
        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.drawImage(layer.canvas, 0, 0);
        ctx.restore();
    }

    /**
     * 绘制基础背景
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawBaseBackground(ctx) {
        // 渐变背景
        const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#0a0a1a');
        gradient.addColorStop(0.5, '#050510');
        gradient.addColorStop(1, '#0a0a1a');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // 星空效果
        this.drawStars(ctx);
    }

    /**
     * 绘制星空
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawStars(ctx) {
        const starCount = 100;
        const time = this.time * 0.001;

        ctx.save();
        for (let i = 0; i < starCount; i++) {
            // 使用伪随机生成稳定的星星位置
            const x = (Math.sin(i * 12.9898 + time) * 0.5 + 0.5) * this.width;
            const y = (Math.cos(i * 78.233 + time) * 0.5 + 0.5) * this.height;
            const size = (Math.sin(i * 45.543 + time) * 0.5 + 0.5) * 2;
            const brightness = 0.3 + Math.sin(time + i) * 0.2;

            ctx.fillStyle = `rgba(255, 255, 255, ${brightness})`;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    /**
     * 绘制网格
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawGrid(ctx) {
        const gridSize = this.config.gridSize;
        const color = this.config.gridColor;

        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.1;

        // 垂直线
        for (let x = 0; x <= this.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
            ctx.stroke();
        }

        // 水平线
        for (let y = 0; y <= this.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }

        // 对角线
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.width, this.height);
        ctx.moveTo(this.width, 0);
        ctx.lineTo(0, this.height);
        ctx.stroke();

        ctx.globalAlpha = 1;
    }

    /**
     * 绘制赛博朋克元素
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    drawCyberpunkElements(ctx) {
        const time = this.time * 0.001;

        // 霓虹光束
        this.drawNeonBeams(ctx, time);

        // 全息投影
        this.drawHolograms(ctx, time);

        // 数据流
        this.drawDataStreams(ctx, time);
    }

    /**
     * 绘制霓虹光束
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} time - 时间
     */
    drawNeonBeams(ctx, time) {
        const beamCount = 3;
        const beamWidth = 20;

        ctx.save();
        ctx.globalAlpha = 0.3;

        for (let i = 0; i < beamCount; i++) {
            const phase = (i / beamCount) * Math.PI * 2;
            const x = (Math.sin(time * 0.5 + phase) * 0.5 + 0.5) * this.width;
            const height = 100 + Math.sin(time + i) * 30;

            // 光束渐变
            const gradient = ctx.createLinearGradient(x - beamWidth / 2, 0, x + beamWidth / 2, 0);
            gradient.addColorStop(0, 'rgba(255, 0, 255, 0)');
            gradient.addColorStop(0.5, 'rgba(255, 0, 255, 0.8)');
            gradient.addColorStop(1, 'rgba(255, 0, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.fillRect(x - beamWidth / 2, 0, beamWidth, height);
        }

        ctx.restore();
    }

    /**
     * 绘制全息投影
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} time - 时间
     */
    drawHolograms(ctx, time) {
        const hologramCount = 2;

        for (let i = 0; i < hologramCount; i++) {
            const x = this.width * 0.2 + i * this.width * 0.3;
            const y = this.height * 0.3;
            const width = 60;
            const height = 40;

            ctx.save();

            // 全息投影效果
            ctx.globalAlpha = 0.4 + Math.sin(time + i) * 0.2;
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);

            // 绘制框架
            ctx.strokeRect(x, y, width, height);

            // 绘制扫描线
            const scanY = y + (time * 50 + i * 100) % height;
            ctx.beginPath();
            ctx.moveTo(x, scanY);
            ctx.lineTo(x + width, scanY);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.restore();
        }
    }

    /**
     * 绘制数据流
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} time - 时间
     */
    drawDataStreams(ctx, time) {
        const streamCount = 4;

        ctx.save();
        ctx.globalAlpha = 0.6;

        for (let i = 0; i < streamCount; i++) {
            const x = (i + 1) * this.width / (streamCount + 1);
            const speed = 100 + i * 20;
            const offset = (time * speed + i * 100) % this.height;

            // 数据字符
            const chars = '01アイウエオカキクケコサシスセソ';
            const charCount = 20;

            for (let j = 0; j < charCount; j++) {
                const charY = (offset + j * 20) % this.height;
                const charIndex = Math.floor((time * 10 + i + j) % chars.length);
                const char = chars[charIndex];
                const brightness = 0.3 + (j / charCount) * 0.7;

                ctx.fillStyle = `rgba(0, 255, 0, ${brightness})`;
                ctx.font = '14px "Share Tech Mono", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(char, x, charY);
            }
        }

        ctx.restore();
    }

    /**
     * 应用背景效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    applyBackgroundEffects(ctx) {
        const time = this.time * 0.001;

        // 扫描线效果
        if (this.effects.get('scanlines').enabled) {
            this.applyScanlines(ctx, time);
        }

        // 噪点效果
        if (this.effects.get('noise').enabled) {
            this.applyNoise(ctx, time);
        }

        // 晕影效果
        if (this.effects.get('vignette').enabled) {
            this.applyVignette(ctx);
        }
    }

    /**
     * 应用扫描线效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} time - 时间
     */
    applyScanlines(ctx, time) {
        const effect = this.effects.get('scanlines');
        const scanlineHeight = 2;
        const scanlineSpacing = 4;

        ctx.save();
        ctx.globalAlpha = effect.intensity;

        // 创建扫描线图案
        const patternCanvas = document.createElement('canvas');
        patternCanvas.width = 1;
        patternCanvas.height = scanlineSpacing;
        const patternCtx = patternCanvas.getContext('2d');

        patternCtx.fillStyle = 'rgba(0, 255, 255, 0.1)';
        patternCtx.fillRect(0, 0, 1, scanlineHeight);

        // 创建图案
        const pattern = ctx.createPattern(patternCanvas, 'repeat');

        // 应用图案
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, this.width, this.height);

        // 移动扫描线
        const offset = Math.floor(time * effect.speed * 100) % scanlineSpacing;
        ctx.translate(0, offset);

        ctx.restore();
    }

    /**
     * 应用噪点效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} time - 时间
     */
    applyNoise(ctx, time) {
        const effect = this.effects.get('noise');
        const imageData = ctx.getImageData(0, 0, this.width, this.height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
            if (effect.animated) {
                const noise = (Math.random() - 0.5) * effect.intensity * 255;
                data[i] += noise;     // R
                data[i + 1] += noise; // G
                data[i + 2] += noise; // B
            } else {
                const noise = Math.random() * effect.intensity * 255;
                data[i] = Math.min(255, data[i] + noise);
                data[i + 1] = Math.min(255, data[i + 1] + noise);
                data[i + 2] = Math.min(255, data[i + 2] + noise);
            }
        }

        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * 应用晕影效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    applyVignette(ctx) {
        const effect = this.effects.get('vignette');
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        const radius = Math.sqrt(centerX * centerX + centerY * centerY);

        // 创建径向渐变
        const gradient = ctx.createRadialGradient(
            centerX, centerY, radius * effect.smoothness,
            centerX, centerY, radius
        );

        gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
        gradient.addColorStop(1, `rgba(0, 0, 0, ${effect.intensity})`);

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);
    }

    /**
     * 渲染实体到游戏层
     * @param {Entity} entity - 实体
     */
    renderEntity(entity) {
        const layer = this.layers.get('game');
        const ctx = layer.canvas.getContext('2d');

        if (entity.visible && entity.opacity > 0) {
            ctx.save();
            ctx.globalAlpha = entity.opacity;

            // 应用光晕效果
            if (entity.glowIntensity > 0) {
                this.applyEntityGlow(ctx, entity);
            }

            // 渲染实体
            entity.render(ctx);

            // 调试模式显示碰撞框
            if (this.debug && entity.collidable) {
                this.renderDebugBounds(ctx, entity);
            }

            ctx.restore();
        }
    }

    /**
     * 应用实体光晕效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {Entity} entity - 实体
     */
    applyEntityGlow(ctx, entity) {
        const glowSize = 20 * entity.glowIntensity;

        // 设置阴影
        ctx.shadowColor = entity.glowColor;
        ctx.shadowBlur = glowSize;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    }

    /**
     * 渲染调试边界框
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {Entity} entity - 实体
     */
    renderDebugBounds(ctx, entity) {
        const bounds = entity.getBounds();

        // 绘制边界框
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 1;
        ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

        // 绘制中心点
        const center = entity.getCenter();
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(center.x, center.y, 3, 0, Math.PI * 2);
        ctx.fill();

        // 绘制碰撞半径
        if (entity.collisionRadius) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(center.x, center.y, entity.collisionRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    /**
     * 渲染粒子
     * @param {Particle} particle - 粒子
     */
    renderParticle(particle) {
        const layer = this.layers.get('particles');
        const ctx = layer.canvas.getContext('2d');

        if (particle.visible && particle.opacity > 0) {
            particle.render(ctx);
        }
    }

    /**
     * 渲染UI元素
     * @param {Function} renderFunc - 渲染函数
     */
    renderUI(renderFunc) {
        const layer = this.layers.get('ui');
        const ctx = layer.canvas.getContext('2d');

        ctx.clearRect(0, 0, this.width, this.height);
        renderFunc(ctx);
    }

    /**
     * 渲染特效
     * @param {Function} renderFunc - 渲染函数
     */
    renderEffect(renderFunc) {
        const layer = this.layers.get('effects');
        const ctx = layer.canvas.getContext('2d');

        renderFunc(ctx);
    }

    /**
     * 渲染调试信息
     * @param {Function} renderFunc - 渲染函数
     */
    renderDebug(renderFunc) {
        if (!this.debug) return;

        const layer = this.layers.get('debug');
        const ctx = layer.canvas.getContext('2d');

        ctx.clearRect(0, 0, this.width, this.height);
        renderFunc(ctx);
    }

    /**
     * 合成所有层
     * @param {CanvasRenderingContext2D} ctx - 主Canvas上下文
     */
    compositeLayers(ctx) {
        // 清除主Canvas
        ctx.clearRect(0, 0, this.width, this.height);

        // 按zIndex排序层
        const sortedLayers = Array.from(this.layers.values())
            .sort((a, b) => a.zIndex - b.zIndex);

        // 绘制所有层
        for (const layer of sortedLayers) {
            ctx.save();
            ctx.globalAlpha = layer.opacity;
            ctx.drawImage(layer.canvas, 0, 0);
            ctx.restore();
        }

        // 应用后处理效果
        this.applyPostProcessing(ctx);
    }

    /**
     * 应用后处理效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    applyPostProcessing(ctx) {
        // 色差效果
        if (this.effects.get('chromaticAberration').enabled) {
            this.applyChromaticAberration(ctx);
        }

        // 辉光效果
        if (this.effects.get('glow').enabled) {
            this.applyGlowEffect(ctx);
        }
    }

    /**
     * 应用色差效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    applyChromaticAberration(ctx) {
        const effect = this.effects.get('chromaticAberration');
        const imageData = ctx.getImageData(0, 0, this.width, this.height);

        // 创建RGB通道
        const redCanvas = this.createOffscreenCanvas();
        const greenCanvas = this.createOffscreenCanvas();
        const blueCanvas = this.createOffscreenCanvas();

        const redCtx = redCanvas.getContext('2d');
        const greenCtx = greenCanvas.getContext('2d');
        const blueCtx = blueCanvas.getContext('2d');

        // 绘制偏移图像
        redCtx.putImageData(imageData, effect.redOffset.x, effect.redOffset.y);
        greenCtx.putImageData(imageData, effect.greenOffset.x, effect.greenOffset.y);
        blueCtx.putImageData(imageData, effect.blueOffset.x, effect.blueOffset.y);

        // 设置混合模式
        ctx.globalCompositeOperation = 'screen';

        // 绘制RGB通道
        ctx.globalAlpha = effect.intensity;
        ctx.drawImage(redCanvas, 0, 0);
        ctx.globalAlpha = effect.intensity;
        ctx.drawImage(greenCanvas, 0, 0);
        ctx.globalAlpha = effect.intensity;
        ctx.drawImage(blueCanvas, 0, 0);

        // 恢复混合模式
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }

    /**
     * 应用辉光效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     */
    applyGlowEffect(ctx) {
        const effect = this.effects.get('glow');

        // 创建临时Canvas用于辉光效果
        const tempCanvas = this.createOffscreenCanvas();
        const tempCtx = tempCanvas.getContext('2d');

        // 复制当前画面
        tempCtx.drawImage(ctx.canvas, 0, 0);

        // 提取亮部
        const imageData = tempCtx.getImageData(0, 0, this.width, this.height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
            const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
            if (brightness < effect.threshold * 255) {
                data[i] = data[i + 1] = data[i + 2] = 0; // 设置为黑色
            }
        }

        tempCtx.putImageData(imageData, 0, 0);

        // 应用模糊
        this.applyBlur(tempCtx, effect.strength * 2);

        // 叠加辉光
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = effect.strength;
        ctx.drawImage(tempCanvas, 0, 0);

        // 恢复设置
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }

    /**
     * 应用模糊效果
     * @param {CanvasRenderingContext2D} ctx - Canvas上下文
     * @param {number} radius - 模糊半径
     */
    applyBlur(ctx, radius) {
        // 简单的高斯模糊实现
        ctx.filter = `blur(${radius}px)`;
        ctx.drawImage(ctx.canvas, 0, 0);
        ctx.filter = 'none';
    }

    /**
     * 清除层
     * @param {string} layerName - 层名称
     */
    clearLayer(layerName) {
        const layer = this.layers.get(layerName);
        if (layer) {
            const ctx = layer.canvas.getContext('2d');
            ctx.clearRect(0, 0, this.width, this.height);
        }
    }

    /**
     * 清除所有层
     */
    clearAllLayers() {
        for (const layer of this.layers.values()) {
            const ctx = layer.canvas.getContext('2d');
            ctx.clearRect(0, 0, this.width, this.height);
        }
    }

    /**
     * 更新渲染器
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        this.time += deltaTime * 1000; // 转换为毫秒
        this.frameCount++;

        // 更新效果参数
        this.updateEffects(deltaTime);
    }

    /**
     * 更新效果参数
     * @param {number} deltaTime - 时间增量（秒）
     */
    updateEffects(deltaTime) {
        // 更新扫描线速度
        const scanlines = this.effects.get('scanlines');
        if (scanlines.enabled) {
            // 可以在这里添加动态效果
        }

        // 更新色差效果
        const chromatic = this.effects.get('chromaticAberration');
        if (chromatic.enabled) {
            const time = this.time * 0.001;
            chromatic.redOffset.x = Math.sin(time) * 1.5;
            chromatic.blueOffset.x = -Math.sin(time) * 1.5;
        }
    }

    /**
     * 启用/禁用效果
     * @param {string} effectName - 效果名称
     * @param {boolean} enabled - 是否启用
     */
    setEffectEnabled(effectName, enabled) {
        const effect = this.effects.get(effectName);
        if (effect) {
            effect.enabled = enabled;
        }
    }

    /**
     * 设置效果强度
     * @param {string} effectName - 效果名称
     * @param {number} intensity - 强度值
     */
    setEffectIntensity(effectName, intensity) {
        const effect = this.effects.get(effectName);
        if (effect && effect.intensity !== undefined) {
            effect.intensity = Math.max(0, Math.min(1, intensity));
        }
    }

    /**
     * 获取渲染统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            frameCount: this.frameCount,
            time: this.time,
            layerCount: this.layers.size,
            effectCount: this.effects.size,
            enabledEffects: Array.from(this.effects.values()).filter(e => e.enabled).length
        };
    }

    /**
     * 销毁渲染器
     */
    destroy() {
        console.log('销毁渲染器...');

        // 清理所有层
        for (const layer of this.layers.values()) {
            layer.canvas.width = 0;
            layer.canvas.height = 0;
        }
        this.layers.clear();

        // 清理效果
        this.effects.clear();

        console.log('渲染器销毁完成');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Renderer;
} else {
    window.Renderer = Renderer;
}