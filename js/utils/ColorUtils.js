/**
 * 颜色工具类
 * 提供颜色操作和转换功能
 */
class ColorUtils {
    /**
     * 十六进制颜色转RGB
     * @param {string} hex - 十六进制颜色 (#RRGGBB 或 #RGB)
     * @returns {Object} RGB对象 {r, g, b}
     */
    static hexToRgb(hex) {
        // 移除#号
        hex = hex.replace(/^#/, '');

        // 处理缩写格式 (#RGB -> #RRGGBB)
        if (hex.length === 3) {
            hex = hex.split('').map(c => c + c).join('');
        }

        // 解析RGB值
        const num = parseInt(hex, 16);
        return {
            r: (num >> 16) & 255,
            g: (num >> 8) & 255,
            b: num & 255
        };
    }

    /**
     * RGB转十六进制颜色
     * @param {number} r - 红色 (0-255)
     * @param {number} g - 绿色 (0-255)
     * @param {number} b - 蓝色 (0-255)
     * @returns {string} 十六进制颜色 (#RRGGBB)
     */
    static rgbToHex(r, g, b) {
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    /**
     * RGB转HSL
     * @param {number} r - 红色 (0-255)
     * @param {number} g - 绿色 (0-255)
     * @param {number} b - 蓝色 (0-255)
     * @returns {Object} HSL对象 {h, s, l}
     */
    static rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0; // 灰色
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }

            h /= 6;
        }

        return {
            h: h * 360,
            s: s * 100,
            l: l * 100
        };
    }

    /**
     * HSL转RGB
     * @param {number} h - 色相 (0-360)
     * @param {number} s - 饱和度 (0-100)
     * @param {number} l - 亮度 (0-100)
     * @returns {Object} RGB对象 {r, g, b}
     */
    static hslToRgb(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        let r, g, b;

        if (s === 0) {
            r = g = b = l; // 灰色
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };

            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;

            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }

        return {
            r: Math.round(r * 255),
            g: Math.round(g * 255),
            b: Math.round(b * 255)
        };
    }

    /**
     * 颜色插值
     * @param {string} color1 - 起始颜色 (#RRGGBB)
     * @param {string} color2 - 结束颜色 (#RRGGBB)
     * @param {number} t - 插值系数 (0-1)
     * @returns {string} 插值后的颜色 (#RRGGBB)
     */
    static interpolateColor(color1, color2, t) {
        const rgb1 = ColorUtils.hexToRgb(color1);
        const rgb2 = ColorUtils.hexToRgb(color2);

        const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * t);
        const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * t);
        const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * t);

        return ColorUtils.rgbToHex(r, g, b);
    }

    /**
     * 颜色插值（HSL空间）
     * @param {string} color1 - 起始颜色 (#RRGGBB)
     * @param {string} color2 - 结束颜色 (#RRGGBB)
     * @param {number} t - 插值系数 (0-1)
     * @returns {string} 插值后的颜色 (#RRGGBB)
     */
    static interpolateColorHsl(color1, color2, t) {
        const hsl1 = ColorUtils.rgbToHsl(...Object.values(ColorUtils.hexToRgb(color1)));
        const hsl2 = ColorUtils.rgbToHsl(...Object.values(ColorUtils.hexToRgb(color2)));

        // 处理色相环绕
        let h1 = hsl1.h, h2 = hsl2.h;
        const dh = h2 - h1;
        if (Math.abs(dh) > 180) {
            if (dh > 0) {
                h1 += 360;
            } else {
                h2 += 360;
            }
        }

        const h = h1 + (h2 - h1) * t;
        const s = hsl1.s + (hsl2.s - hsl1.s) * t;
        const l = hsl1.l + (hsl2.l - hsl1.l) * t;

        const rgb = ColorUtils.hslToRgb(h % 360, s, l);
        return ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    /**
     * 调整颜色亮度
     * @param {string} color - 颜色 (#RRGGBB)
     * @param {number} factor - 亮度因子 (0-2, 1为原色)
     * @returns {string} 调整后的颜色 (#RRGGBB)
     */
    static adjustBrightness(color, factor) {
        const rgb = ColorUtils.hexToRgb(color);

        rgb.r = Math.min(255, Math.max(0, Math.round(rgb.r * factor)));
        rgb.g = Math.min(255, Math.max(0, Math.round(rgb.g * factor)));
        rgb.b = Math.min(255, Math.max(0, Math.round(rgb.b * factor)));

        return ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    /**
     * 调整颜色饱和度
     * @param {string} color - 颜色 (#RRGGBB)
     * @param {number} factor - 饱和度因子 (0-2, 1为原色)
     * @returns {string} 调整后的颜色 (#RRGGBB)
     */
    static adjustSaturation(color, factor) {
        const hsl = ColorUtils.rgbToHsl(...Object.values(ColorUtils.hexToRgb(color)));
        hsl.s = Math.min(100, Math.max(0, hsl.s * factor));

        const rgb = ColorUtils.hslToRgb(hsl.h, hsl.s, hsl.l);
        return ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    /**
     * 调整颜色色相
     * @param {string} color - 颜色 (#RRGGBB)
     * @param {number} degrees - 色相偏移 (度数)
     * @returns {string} 调整后的颜色 (#RRGGBB)
     */
    static adjustHue(color, degrees) {
        const hsl = ColorUtils.rgbToHsl(...Object.values(ColorUtils.hexToRgb(color)));
        hsl.h = (hsl.h + degrees) % 360;
        if (hsl.h < 0) hsl.h += 360;

        const rgb = ColorUtils.hslToRgb(hsl.h, hsl.s, hsl.l);
        return ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    /**
     * 颜色反转
     * @param {string} color - 颜色 (#RRGGBB)
     * @returns {string} 反转后的颜色 (#RRGGBB)
     */
    static invertColor(color) {
        const rgb = ColorUtils.hexToRgb(color);
        return ColorUtils.rgbToHex(255 - rgb.r, 255 - rgb.g, 255 - rgb.b);
    }

    /**
     * 计算颜色灰度值
     * @param {string} color - 颜色 (#RRGGBB)
     * @returns {number} 灰度值 (0-255)
     */
    static grayscale(color) {
        const rgb = ColorUtils.hexToRgb(color);
        return Math.round(rgb.r * 0.299 + rgb.g * 0.587 + rgb.b * 0.114);
    }

    /**
     * 转换为灰度颜色
     * @param {string} color - 颜色 (#RRGGBB)
     * @returns {string} 灰度颜色 (#RRGGBB)
     */
    static toGrayscale(color) {
        const gray = ColorUtils.grayscale(color);
        return ColorUtils.rgbToHex(gray, gray, gray);
    }

    /**
     * 生成随机颜色
     * @param {Object} options - 选项
     * @returns {string} 随机颜色 (#RRGGBB)
     */
    static randomColor(options = {}) {
        const {
            minBrightness = 0,
            maxBrightness = 1,
            saturation = 1,
            hueRange = [0, 360]
        } = options;

        // 随机色相
        const hue = Math.random() * (hueRange[1] - hueRange[0]) + hueRange[0];

        // 随机饱和度
        const sat = Math.random() * 100 * saturation;

        // 随机亮度
        const light = minBrightness * 100 + Math.random() * (maxBrightness - minBrightness) * 100;

        const rgb = ColorUtils.hslToRgb(hue, sat, light);
        return ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    /**
     * 生成霓虹色
     * @returns {string} 霓虹颜色 (#RRGGBB)
     */
    static neonColor() {
        const colors = [
            '#ff00ff', // 粉红
            '#00ffff', // 青色
            '#ffff00', // 黄色
            '#00ff00', // 绿色
            '#ff0000', // 红色
            '#0000ff', // 蓝色
            '#ff6600', // 橙色
            '#9d00ff'  // 紫色
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    /**
     * 生成赛博朋克风格颜色
     * @returns {string} 赛博朋克颜色 (#RRGGBB)
     */
    static cyberpunkColor() {
        const colors = [
            '#00ffff', // 青色
            '#ff00ff', // 粉红
            '#ffff00', // 黄色
            '#00ff00', // 绿色
            '#0000ff', // 蓝色
            '#ff0000', // 红色
            '#ffffff', // 白色
            '#000000'  // 黑色
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    /**
     * 生成渐变色数组
     * @param {string} startColor - 起始颜色 (#RRGGBB)
     * @param {string} endColor - 结束颜色 (#RRGGBB)
     * @param {number} steps - 步数
     * @param {boolean} useHsl - 是否使用HSL插值
     * @returns {Array} 渐变色数组
     */
    static gradient(startColor, endColor, steps, useHsl = false) {
        const gradient = [];
        for (let i = 0; i < steps; i++) {
            const t = i / (steps - 1);
            const color = useHsl ?
                ColorUtils.interpolateColorHsl(startColor, endColor, t) :
                ColorUtils.interpolateColor(startColor, endColor, t);
            gradient.push(color);
        }
        return gradient;
    }

    /**
     * 生成彩虹色数组
     * @param {number} steps - 步数
     * @returns {Array} 彩虹色数组
     */
    static rainbow(steps) {
        const rainbow = [];
        for (let i = 0; i < steps; i++) {
            const hue = (i / steps) * 360;
            const rgb = ColorUtils.hslToRgb(hue, 100, 50);
            rainbow.push(ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b));
        }
        return rainbow;
    }

    /**
     * 计算颜色对比度
     * @param {string} color1 - 颜色1 (#RRGGBB)
     * @param {string} color2 - 颜色2 (#RRGGBB)
     * @returns {number} 对比度比值
     */
    static contrastRatio(color1, color2) {
        const rgb1 = ColorUtils.hexToRgb(color1);
        const rgb2 = ColorUtils.hexToRgb(color2);

        // 计算相对亮度
        const luminance1 = ColorUtils.relativeLuminance(rgb1.r, rgb1.g, rgb1.b);
        const luminance2 = ColorUtils.relativeLuminance(rgb2.r, rgb2.g, rgb2.b);

        // 计算对比度
        const lighter = Math.max(luminance1, luminance2);
        const darker = Math.min(luminance1, luminance2);
        return (lighter + 0.05) / (darker + 0.05);
    }

    /**
     * 计算相对亮度
     * @param {number} r - 红色 (0-255)
     * @param {number} g - 绿色 (0-255)
     * @param {number} b - 蓝色 (0-255)
     * @returns {number} 相对亮度
     */
    static relativeLuminance(r, g, b) {
        const rsrgb = r / 255;
        const gsrgb = g / 255;
        const bsrgb = b / 255;

        const rlinear = rsrgb <= 0.03928 ? rsrgb / 12.92 : Math.pow((rsrgb + 0.055) / 1.055, 2.4);
        const glinear = gsrgb <= 0.03928 ? gsrgb / 12.92 : Math.pow((gsrgb + 0.055) / 1.055, 2.4);
        const blinear = bsrgb <= 0.03928 ? bsrgb / 12.92 : Math.pow((bsrgb + 0.055) / 1.055, 2.4);

        return 0.2126 * rlinear + 0.7152 * glinear + 0.0722 * blinear;
    }

    /**
     * 检查颜色是否为亮色
     * @param {string} color - 颜色 (#RRGGBB)
     * @returns {boolean} 是否为亮色
     */
    static isLightColor(color) {
        const rgb = ColorUtils.hexToRgb(color);
        const luminance = ColorUtils.relativeLuminance(rgb.r, rgb.g, rgb.b);
        return luminance > 0.5;
    }

    /**
     * 检查颜色是否为暗色
     * @param {string} color - 颜色 (#RRGGBB)
     * @returns {boolean} 是否为暗色
     */
    static isDarkColor(color) {
        return !ColorUtils.isLightColor(color);
    }

    /**
     * 获取对比色（黑或白）
     * @param {string} color - 颜色 (#RRGGBB)
     * @returns {string} 对比色 (#000000 或 #ffffff)
     */
    static getContrastColor(color) {
        return ColorUtils.isLightColor(color) ? '#000000' : '#ffffff';
    }

    /**
     * 生成CSS渐变字符串
     * @param {Array} colors - 颜色数组
     * @param {string} direction - 方向 ('to right', 'to bottom', 等)
     * @param {string} type - 类型 ('linear' 或 'radial')
     * @returns {string} CSS渐变字符串
     */
    static cssGradient(colors, direction = 'to right', type = 'linear') {
        if (type === 'linear') {
            return `linear-gradient(${direction}, ${colors.join(', ')})`;
        } else {
            return `radial-gradient(circle, ${colors.join(', ')})`;
        }
    }

    /**
     * 生成CSS阴影字符串
     * @param {string} color - 颜色 (#RRGGBB)
     * @param {number} blur - 模糊半径 (px)
     * @param {number} spread - 扩展半径 (px)
     * @param {number} x - X偏移 (px)
     * @param {number} y - Y偏移 (px)
     * @returns {string} CSS阴影字符串
     */
    static cssShadow(color, blur = 10, spread = 0, x = 0, y = 0) {
        return `${x}px ${y}px ${blur}px ${spread}px ${color}`;
    }

    /**
     * 生成霓虹光晕CSS
     * @param {string} color - 颜色 (#RRGGBB)
     * @param {number} intensity - 强度 (1-3)
     * @returns {string} CSS阴影字符串
     */
    static neonGlow(color, intensity = 1) {
        const blur1 = 5 * intensity;
        const blur2 = 10 * intensity;
        const blur3 = 15 * intensity;
        return `0 0 ${blur1}px ${color}, 0 0 ${blur2}px ${color}, 0 0 ${blur3}px ${color}`;
    }

    /**
     * 生成脉冲动画CSS
     * @param {string} color - 颜色 (#RRGGBB)
     * @param {number} duration - 持续时间 (秒)
     * @returns {string} CSS动画字符串
     */
    static pulseAnimation(color, duration = 2) {
        return `
            @keyframes pulse {
                0%, 100% { box-shadow: 0 0 5px ${color}; }
                50% { box-shadow: 0 0 20px ${color}; }
            }
            animation: pulse ${duration}s infinite;
        `;
    }

    /**
     * 生成颜色调色板
     * @param {string} baseColor - 基础颜色 (#RRGGBB)
     * @param {number} variations - 变体数量
     * @returns {Object} 调色板对象
     */
    static generatePalette(baseColor, variations = 5) {
        const hsl = ColorUtils.rgbToHsl(...Object.values(ColorUtils.hexToRgb(baseColor)));
        const palette = {};

        // 基础色
        palette.base = baseColor;

        // 变暗
        for (let i = 1; i <= variations; i++) {
            const darkL = Math.max(0, hsl.l - i * 10);
            const darkRgb = ColorUtils.hslToRgb(hsl.h, hsl.s, darkL);
            palette[`dark${i}`] = ColorUtils.rgbToHex(darkRgb.r, darkRgb.g, darkRgb.b);
        }

        // 变亮
        for (let i = 1; i <= variations; i++) {
            const lightL = Math.min(100, hsl.l + i * 10);
            const lightRgb = ColorUtils.hslToRgb(hsl.h, hsl.s, lightL);
            palette[`light${i}`] = ColorUtils.rgbToHex(lightRgb.r, lightRgb.g, lightRgb.b);
        }

        // 互补色
        const compH = (hsl.h + 180) % 360;
        const compRgb = ColorUtils.hslToRgb(compH, hsl.s, hsl.l);
        palette.complementary = ColorUtils.rgbToHex(compRgb.r, compRgb.g, compRgb.b);

        // 类似色
        const analog1H = (hsl.h + 30) % 360;
        const analog2H = (hsl.h - 30 + 360) % 360;
        const analog1Rgb = ColorUtils.hslToRgb(analog1H, hsl.s, hsl.l);
        const analog2Rgb = ColorUtils.hslToRgb(analog2H, hsl.s, hsl.l);
        palette.analogous1 = ColorUtils.rgbToHex(analog1Rgb.r, analog1Rgb.g, analog1Rgb.b);
        palette.analogous2 = ColorUtils.rgbToHex(analog2Rgb.r, analog2Rgb.g, analog2Rgb.b);

        return palette;
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ColorUtils;
} else {
    window.ColorUtils = ColorUtils;
}