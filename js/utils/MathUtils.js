/**
 * 数学工具类
 * 提供游戏开发中常用的数学函数
 */
class MathUtils {
    /**
     * 将角度转换为弧度
     * @param {number} degrees - 角度
     * @returns {number} 弧度
     */
    static degToRad(degrees) {
        return degrees * (Math.PI / 180);
    }

    /**
     * 将弧度转换为角度
     * @param {number} radians - 弧度
     * @returns {number} 角度
     */
    static radToDeg(radians) {
        return radians * (180 / Math.PI);
    }

    /**
     * 限制值在最小值和最大值之间
     * @param {number} value - 值
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number} 限制后的值
     */
    static clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    /**
     * 线性插值
     * @param {number} a - 起始值
     * @param {number} b - 结束值
     * @param {number} t - 插值系数 (0-1)
     * @returns {number} 插值结果
     */
    static lerp(a, b, t) {
        return a + (b - a) * t;
    }

    /**
     * 反向线性插值
     * @param {number} a - 起始值
     * @param {number} b - 结束值
     * @param {number} value - 当前值
     * @returns {number} 插值系数 (0-1)
     */
    static inverseLerp(a, b, value) {
        return (value - a) / (b - a);
    }

    /**
     * 映射值从范围A到范围B
     * @param {number} value - 值
     * @param {number} a1 - 范围A起始
     * @param {number} a2 - 范围A结束
     * @param {number} b1 - 范围B起始
     * @param {number} b2 - 范围B结束
     * @returns {number} 映射后的值
     */
    static map(value, a1, a2, b1, b2) {
        return b1 + ((value - a1) * (b2 - b1)) / (a2 - a1);
    }

    /**
     * 平滑步进函数
     * @param {number} t - 输入值 (0-1)
     * @returns {number} 平滑后的值
     */
    static smoothStep(t) {
        return t * t * (3 - 2 * t);
    }

    /**
     * 更平滑的步进函数
     * @param {number} t - 输入值 (0-1)
     * @returns {number} 平滑后的值
     */
    static smootherStep(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    /**
     * 随机浮点数
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number} 随机浮点数
     */
    static randomFloat(min, max) {
        return Math.random() * (max - min) + min;
    }

    /**
     * 随机整数
     * @param {number} min - 最小值（包含）
     * @param {number} max - 最大值（包含）
     * @returns {number} 随机整数
     */
    static randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * 随机布尔值
     * @param {number} probability - 真值的概率 (0-1)
     * @returns {boolean} 随机布尔值
     */
    static randomBool(probability = 0.5) {
        return Math.random() < probability;
    }

    /**
     * 随机选择数组元素
     * @param {Array} array - 数组
     * @returns {*} 随机元素
     */
    static randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    }

    /**
     * 随机打乱数组
     * @param {Array} array - 数组
     * @returns {Array} 打乱后的数组
     */
    static shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    /**
     * 计算两点之间的距离
     * @param {number} x1 - 点1的x坐标
     * @param {number} y1 - 点1的y坐标
     * @param {number} x2 - 点2的x坐标
     * @param {number} y2 - 点2的y坐标
     * @returns {number} 距离
     */
    static distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * 计算两点之间的平方距离（更快）
     * @param {number} x1 - 点1的x坐标
     * @param {number} y1 - 点1的y坐标
     * @param {number} x2 - 点2的x坐标
     * @param {number} y2 - 点2的y坐标
     * @returns {number} 平方距离
     */
    static distanceSquared(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return dx * dx + dy * dy;
    }

    /**
     * 计算两点之间的角度（弧度）
     * @param {number} x1 - 点1的x坐标
     * @param {number} y1 - 点1的y坐标
     * @param {number} x2 - 点2的x坐标
     * @param {number} y2 - 点2的y坐标
     * @returns {number} 角度（弧度）
     */
    static angleBetween(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    }

    /**
     * 标准化角度到 -π 到 π 范围
     * @param {number} angle - 角度（弧度）
     * @returns {number} 标准化后的角度
     */
    static normalizeAngle(angle) {
        while (angle > Math.PI) angle -= Math.PI * 2;
        while (angle < -Math.PI) angle += Math.PI * 2;
        return angle;
    }

    /**
     * 角度差值（最短路径）
     * @param {number} a - 角度A（弧度）
     * @param {number} b - 角度B（弧度）
     * @returns {number} 角度差（弧度）
     */
    static angleDifference(a, b) {
        let diff = b - a;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return diff;
    }

    /**
     * 从角度和距离计算点
     * @param {number} x - 起点x坐标
     * @param {number} y - 起点y坐标
     * @param {number} angle - 角度（弧度）
     * @param {number} distance - 距离
     * @returns {Object} 点的坐标 {x, y}
     */
    static pointFromAngle(x, y, angle, distance) {
        return {
            x: x + Math.cos(angle) * distance,
            y: y + Math.sin(angle) * distance
        };
    }

    /**
     * 检查点是否在矩形内
     * @param {number} x - 点的x坐标
     * @param {number} y - 点的y坐标
     * @param {number} rectX - 矩形x坐标
     * @param {number} rectY - 矩形y坐标
     * @param {number} rectWidth - 矩形宽度
     * @param {number} rectHeight - 矩形高度
     * @returns {boolean} 是否在矩形内
     */
    static pointInRect(x, y, rectX, rectY, rectWidth, rectHeight) {
        return x >= rectX &&
               x <= rectX + rectWidth &&
               y >= rectY &&
               y <= rectY + rectHeight;
    }

    /**
     * 检查点是否在圆内
     * @param {number} x - 点的x坐标
     * @param {number} y - 点的y坐标
     * @param {number} circleX - 圆心x坐标
     * @param {number} circleY - 圆心y坐标
     * @param {number} radius - 圆半径
     * @returns {boolean} 是否在圆内
     */
    static pointInCircle(x, y, circleX, circleY, radius) {
        const dx = x - circleX;
        const dy = y - circleY;
        return dx * dx + dy * dy <= radius * radius;
    }

    /**
     * 检查两个矩形是否相交
     * @param {Object} rect1 - 矩形1 {x, y, width, height}
     * @param {Object} rect2 - 矩形2 {x, y, width, height}
     * @returns {boolean} 是否相交
     */
    static rectIntersect(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    /**
     * 检查矩形和圆是否相交
     * @param {Object} rect - 矩形 {x, y, width, height}
     * @param {Object} circle - 圆 {x, y, radius}
     * @returns {boolean} 是否相交
     */
    static rectCircleIntersect(rect, circle) {
        // 找到矩形上离圆心最近的点
        const closestX = MathUtils.clamp(circle.x, rect.x, rect.x + rect.width);
        const closestY = MathUtils.clamp(circle.y, rect.y, rect.y + rect.height);

        // 计算该点到圆心的距离
        const distanceX = circle.x - closestX;
        const distanceY = circle.y - closestY;
        const distanceSquared = distanceX * distanceX + distanceY * distanceY;

        return distanceSquared < circle.radius * circle.radius;
    }

    /**
     * 计算两个圆的相交点
     * @param {Object} circle1 - 圆1 {x, y, radius}
     * @param {Object} circle2 - 圆2 {x, y, radius}
     * @returns {Array} 相交点数组，如果没有相交返回空数组
     */
    static circleIntersection(circle1, circle2) {
        const dx = circle2.x - circle1.x;
        const dy = circle2.y - circle1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 检查是否相交
        if (distance > circle1.radius + circle2.radius ||
            distance < Math.abs(circle1.radius - circle2.radius) ||
            (distance === 0 && circle1.radius === circle2.radius)) {
            return [];
        }

        // 计算相交点
        const a = (circle1.radius * circle1.radius - circle2.radius * circle2.radius + distance * distance) / (2 * distance);
        const h = Math.sqrt(circle1.radius * circle1.radius - a * a);

        const x2 = circle1.x + (dx * a) / distance;
        const y2 = circle1.y + (dy * a) / distance;

        const rx = -dy * (h / distance);
        const ry = dx * (h / distance);

        return [
            { x: x2 + rx, y: y2 + ry },
            { x: x2 - rx, y: y2 - ry }
        ];
    }

    /**
     * 贝塞尔曲线计算
     * @param {number} t - 参数 (0-1)
     * @param {Array} points - 控制点数组 [{x, y}, ...]
     * @returns {Object} 曲线上的点 {x, y}
     */
    static bezierCurve(t, points) {
        if (points.length === 1) {
            return points[0];
        }

        const newPoints = [];
        for (let i = 0; i < points.length - 1; i++) {
            newPoints.push({
                x: MathUtils.lerp(points[i].x, points[i + 1].x, t),
                y: MathUtils.lerp(points[i].y, points[i + 1].y, t)
            });
        }

        return MathUtils.bezierCurve(t, newPoints);
    }

    /**
     * 生成随机方向向量
     * @param {number} length - 向量长度
     * @returns {Object} 方向向量 {x, y}
     */
    static randomDirection(length = 1) {
        const angle = Math.random() * Math.PI * 2;
        return {
            x: Math.cos(angle) * length,
            y: Math.sin(angle) * length
        };
    }

    /**
     * 生成随机位置在矩形内
     * @param {number} x - 矩形x坐标
     * @param {number} y - 矩形y坐标
     * @param {number} width - 矩形宽度
     * @param {number} height - 矩形高度
     * @returns {Object} 随机位置 {x, y}
     */
    static randomPositionInRect(x, y, width, height) {
        return {
            x: x + Math.random() * width,
            y: y + Math.random() * height
        };
    }

    /**
     * 生成随机位置在圆内
     * @param {number} centerX - 圆心x坐标
     * @param {number} centerY - 圆心y坐标
     * @param {number} radius - 圆半径
     * @returns {Object} 随机位置 {x, y}
     */
    static randomPositionInCircle(centerX, centerY, radius) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius;
        return {
            x: centerX + Math.cos(angle) * r,
            y: centerY + Math.sin(angle) * r
        };
    }

    /**
     * 生成随机位置在圆环内
     * @param {number} centerX - 圆心x坐标
     * @param {number} centerY - 圆心y坐标
     * @param {number} innerRadius - 内半径
     * @param {number} outerRadius - 外半径
     * @returns {Object} 随机位置 {x, y}
     */
    static randomPositionInRing(centerX, centerY, innerRadius, outerRadius) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random() * (outerRadius * outerRadius - innerRadius * innerRadius) + innerRadius * innerRadius);
        return {
            x: centerX + Math.cos(angle) * r,
            y: centerY + Math.sin(angle) * r
        };
    }

    /**
     * 计算向量的长度
     * @param {number} x - x分量
     * @param {number} y - y分量
     * @returns {number} 向量长度
     */
    static vectorLength(x, y) {
        return Math.sqrt(x * x + y * y);
    }

    /**
     * 标准化向量
     * @param {number} x - x分量
     * @param {number} y - y分量
     * @returns {Object} 标准化后的向量 {x, y}
     */
    static normalizeVector(x, y) {
        const length = MathUtils.vectorLength(x, y);
        if (length === 0) return { x: 0, y: 0 };
        return { x: x / length, y: y / length };
    }

    /**
     * 计算向量的点积
     * @param {number} x1 - 向量1的x分量
     * @param {number} y1 - 向量1的y分量
     * @param {number} x2 - 向量2的x分量
     * @param {number} y2 - 向量2的y分量
     * @returns {number} 点积
     */
    static dotProduct(x1, y1, x2, y2) {
        return x1 * x2 + y1 * y2;
    }

    /**
     * 计算向量的叉积（2D叉积返回标量）
     * @param {number} x1 - 向量1的x分量
     * @param {number} y1 - 向量1的y分量
     * @param {number} x2 - 向量2的x分量
     * @param {number} y2 - 向量2的y分量
     * @returns {number} 叉积
     */
    static crossProduct(x1, y1, x2, y2) {
        return x1 * y2 - y1 * x2;
    }

    /**
     * 计算向量的角度
     * @param {number} x - x分量
     * @param {number} y - y分量
     * @returns {number} 角度（弧度）
     */
    static vectorAngle(x, y) {
        return Math.atan2(y, x);
    }

    /**
     * 旋转向量
     * @param {number} x - x分量
     * @param {number} y - y分量
     * @param {number} angle - 旋转角度（弧度）
     * @returns {Object} 旋转后的向量 {x, y}
     */
    static rotateVector(x, y, angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return {
            x: x * cos - y * sin,
            y: x * sin + y * cos
        };
    }

    /**
     * 计算两个向量的夹角
     * @param {number} x1 - 向量1的x分量
     * @param {number} y1 - 向量1的y分量
     * @param {number} x2 - 向量2的x分量
     * @param {number} y2 - 向量2的y分量
     * @returns {number} 夹角（弧度）
     */
    static angleBetweenVectors(x1, y1, x2, y2) {
        const dot = MathUtils.dotProduct(x1, y1, x2, y2);
        const length1 = MathUtils.vectorLength(x1, y1);
        const length2 = MathUtils.vectorLength(x2, y2);
        return Math.acos(dot / (length1 * length2));
    }

    /**
     * 判断点是否在多边形内（射线法）
     * @param {number} x - 点的x坐标
     * @param {number} y - 点的y坐标
     * @param {Array} polygon - 多边形顶点数组 [{x, y}, ...]
     * @returns {boolean} 是否在多边形内
     */
    static pointInPolygon(x, y, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].x, yi = polygon[i].y;
            const xj = polygon[j].x, yj = polygon[j].y;

            const intersect = ((yi > y) !== (yj > y)) &&
                (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    /**
     * 生成正弦波值
     * @param {number} time - 时间
     * @param {number} frequency - 频率
     * @param {number} amplitude - 振幅
     * @param {number} phase - 相位
     * @returns {number} 正弦波值
     */
    static sineWave(time, frequency = 1, amplitude = 1, phase = 0) {
        return Math.sin(time * frequency + phase) * amplitude;
    }

    /**
     * 生成三角波值
     * @param {number} time - 时间
     * @param {number} frequency - 频率
     * @param {number} amplitude - 振幅
     * @param {number} phase - 相位
     * @returns {number} 三角波值
     */
    static triangleWave(time, frequency = 1, amplitude = 1, phase = 0) {
        const t = (time * frequency + phase) % 1;
        return amplitude * (2 * Math.abs(2 * t - 1) - 1);
    }

    /**
     * 生成方波值
     * @param {number} time - 时间
     * @param {number} frequency - 频率
     * @param {number} amplitude - 振幅
     * @param {number} phase - 相位
     * @returns {number} 方波值
     */
    static squareWave(time, frequency = 1, amplitude = 1, phase = 0) {
        const t = (time * frequency + phase) % 1;
        return t < 0.5 ? amplitude : -amplitude;
    }

    /**
     * 生成锯齿波值
     * @param {number} time - 时间
     * @param {number} frequency - 频率
     * @param {number} amplitude - 振幅
     * @param {number} phase - 相位
     * @returns {number} 锯齿波值
     */
    static sawtoothWave(time, frequency = 1, amplitude = 1, phase = 0) {
        const t = (time * frequency + phase) % 1;
        return amplitude * (2 * t - 1);
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MathUtils;
} else {
    window.MathUtils = MathUtils;
}