/**
 * 输入管理器类
 * 统一处理键盘、鼠标、触摸和虚拟摇杆输入
 */
class InputManager {
    constructor(config = {}) {
        this.canvas = config.canvas;
        this.debug = config.debug || false;

        // 输入状态
        this.state = {
            // 方向输入
            up: false,
            down: false,
            left: false,
            right: false,

            // 动作输入
            shoot: false,
            pause: false,
            upgrade: false,

            // 技能输入
            skill1: false,
            skill2: false,
            skill3: false,
            skill4: false,

            // 鼠标/触摸位置
            mouseX: 0,
            mouseY: 0,
            mouseDown: false,
            touchActive: false,

            // 虚拟摇杆
            joystickActive: false,
            joystickX: 0,
            joystickY: 0,
            joystickDistance: 0
        };

        // 按键映射
        this.keyMap = new Map();
        this.setupKeyMap();

        // 触摸状态
        this.touchStart = { x: 0, y: 0 };
        this.touchCurrent = { x: 0, y: 0 };
        this.touchIdentifier = null;

        // 虚拟摇杆
        this.joystickElement = null;
        this.joystickHandle = null;
        this.joystickCenter = { x: 0, y: 0 };
        this.joystickRadius = GameConfig.CONTROLS.MOBILE.JOYSTICK_RADIUS;

        // 手势识别
        this.gestures = {
            vShape: false,
            circle: false,
            zShape: false
        };
        this.gesturePoints = [];
        this.maxGesturePoints = 20;

        // 事件监听器
        this.eventListeners = new Map();

        // 初始化
        this.init();
    }

    /**
     * 初始化输入管理器
     */
    init() {
        console.log('初始化输入管理器...');

        // 设置按键映射
        this.setupKeyMap();

        // 绑定事件监听器
        this.bindEvents();

        // 初始化虚拟摇杆
        this.initVirtualJoystick();

        // 检测设备类型
        this.detectDevice();

        console.log('输入管理器初始化完成');
    }

    /**
     * 设置按键映射
     */
    setupKeyMap() {
        // 方向键
        GameConfig.CONTROLS.KEYBOARD.UP.forEach(key => this.keyMap.set(key, 'up'));
        GameConfig.CONTROLS.KEYBOARD.DOWN.forEach(key => this.keyMap.set(key, 'down'));
        GameConfig.CONTROLS.KEYBOARD.LEFT.forEach(key => this.keyMap.set(key, 'left'));
        GameConfig.CONTROLS.KEYBOARD.RIGHT.forEach(key => this.keyMap.set(key, 'right'));

        // 动作键
        GameConfig.CONTROLS.KEYBOARD.SHOOT.forEach(key => this.keyMap.set(key, 'shoot'));
        GameConfig.CONTROLS.KEYBOARD.PAUSE.forEach(key => this.keyMap.set(key, 'pause'));
        GameConfig.CONTROLS.KEYBOARD.UPGRADE.forEach(key => this.keyMap.set(key, 'upgrade'));

        // 技能键
        GameConfig.CONTROLS.KEYBOARD.SKILL_1.forEach(key => this.keyMap.set(key, 'skill1'));
        GameConfig.CONTROLS.KEYBOARD.SKILL_2.forEach(key => this.keyMap.set(key, 'skill2'));
        GameConfig.CONTROLS.KEYBOARD.SKILL_3.forEach(key => this.keyMap.set(key, 'skill3'));
        GameConfig.CONTROLS.KEYBOARD.SKILL_4.forEach(key => this.keyMap.set(key, 'skill4'));
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 键盘事件
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));

        // 鼠标事件
        if (this.canvas) {
            this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
            this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
            this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
            this.canvas.addEventListener('mouseleave', this.handleMouseLeave.bind(this));
        }

        // 触摸事件
        if (this.canvas) {
            this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
            this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
            this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));
            this.canvas.addEventListener('touchcancel', this.handleTouchCancel.bind(this));
        }

        // 防止上下文菜单
        if (this.canvas) {
            this.canvas.addEventListener('contextmenu', e => e.preventDefault());
        }

        // 窗口事件
        window.addEventListener('blur', this.handleWindowBlur.bind(this));
    }

    /**
     * 初始化虚拟摇杆
     */
    initVirtualJoystick() {
        this.joystickElement = document.getElementById('joystick');
        this.joystickHandle = document.getElementById('joystickHandle');

        if (this.joystickElement && this.joystickHandle) {
            // 设置摇杆中心位置
            const rect = this.joystickElement.getBoundingClientRect();
            this.joystickCenter.x = rect.left + rect.width / 2;
            this.joystickCenter.y = rect.top + rect.height / 2;

            // 绑定摇杆事件
            this.bindJoystickEvents();
        }
    }

    /**
     * 绑定摇杆事件
     */
    bindJoystickEvents() {
        if (!this.joystickElement) return;

        // 鼠标事件
        this.joystickElement.addEventListener('mousedown', this.handleJoystickStart.bind(this));
        document.addEventListener('mousemove', this.handleJoystickMove.bind(this));
        document.addEventListener('mouseup', this.handleJoystickEnd.bind(this));

        // 触摸事件
        this.joystickElement.addEventListener('touchstart', this.handleJoystickStart.bind(this));
        document.addEventListener('touchmove', this.handleJoystickMove.bind(this));
        document.addEventListener('touchend', this.handleJoystickEnd.bind(this));
    }

    /**
     * 检测设备类型
     */
    detectDevice() {
        this.isMobile = /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

        console.log(`设备检测: ${this.isMobile ? '移动设备' : '桌面设备'}, ${this.isTouchDevice ? '支持触摸' : '不支持触摸'}`);

        // 根据设备类型调整控制方式
        this.adjustControlsForDevice();
    }

    /**
     * 根据设备调整控制方式
     */
    adjustControlsForDevice() {
        // 显示/隐藏移动控制
        const mobileControls = document.querySelector('.mobile-controls');
        if (mobileControls) {
            mobileControls.style.display = this.isMobile ? 'flex' : 'none';
        }

        // 调整技能栏位置
        const skillBar = document.querySelector('.skill-bar');
        if (skillBar) {
            skillBar.style.bottom = this.isMobile ? '150px' : '20px';
        }
    }

    /**
     * 更新输入状态
     */
    update() {
        // 更新手势识别
        this.updateGestureRecognition();

        // 更新虚拟摇杆状态
        this.updateJoystickState();

        // 触发输入更新事件
        this.emit('inputUpdate', { state: this.getState() });
    }

    /**
     * 更新手势识别
     */
    updateGestureRecognition() {
        if (this.gesturePoints.length > 0) {
            // 识别V字形手势
            this.gestures.vShape = this.recognizeVShape();

            // 识别圆形手势
            this.gestures.circle = this.recognizeCircle();

            // 识别Z字形手势
            this.gestures.zShape = this.recognizeZShape();

            // 限制手势点数量
            if (this.gesturePoints.length > this.maxGesturePoints) {
                this.gesturePoints.shift();
            }
        }
    }

    /**
     * 识别V字形手势
     * @returns {boolean} 是否为V字形
     */
    recognizeVShape() {
        if (this.gesturePoints.length < 10) return false;

        // 简单实现：检查是否有明显的向下然后向上的运动
        const start = this.gesturePoints[0];
        const middle = this.gesturePoints[Math.floor(this.gesturePoints.length / 2)];
        const end = this.gesturePoints[this.gesturePoints.length - 1];

        const dx1 = middle.x - start.x;
        const dy1 = middle.y - start.y;
        const dx2 = end.x - middle.x;
        const dy2 = end.y - middle.y;

        // 检查是否形成V形
        return dy1 > 20 && dy2 < -20 && Math.abs(dx1) < 30 && Math.abs(dx2) < 30;
    }

    /**
     * 识别圆形手势
     * @returns {boolean} 是否为圆形
     */
    recognizeCircle() {
        if (this.gesturePoints.length < 15) return false;

        // 计算中心点
        let centerX = 0, centerY = 0;
        for (const point of this.gesturePoints) {
            centerX += point.x;
            centerY += point.y;
        }
        centerX /= this.gesturePoints.length;
        centerY /= this.gesturePoints.length;

        // 计算平均半径
        let totalRadius = 0;
        for (const point of this.gesturePoints) {
            const dx = point.x - centerX;
            const dy = point.y - centerY;
            totalRadius += Math.sqrt(dx * dx + dy * dy);
        }
        const avgRadius = totalRadius / this.gesturePoints.length;

        // 检查点是否大致在圆上
        let inCircleCount = 0;
        for (const point of this.gesturePoints) {
            const dx = point.x - centerX;
            const dy = point.y - centerY;
            const radius = Math.sqrt(dx * dx + dy * dy);
            if (Math.abs(radius - avgRadius) < avgRadius * 0.3) {
                inCircleCount++;
            }
        }

        return inCircleCount > this.gesturePoints.length * 0.7;
    }

    /**
     * 识别Z字形手势
     * @returns {boolean} 是否为Z字形
     */
    recognizeZShape() {
        if (this.gesturePoints.length < 12) return false;

        // 简单实现：检查是否有水平-对角线-水平运动
        const segments = 3;
        const segmentSize = Math.floor(this.gesturePoints.length / segments);

        let horizontal1 = true, diagonal = true, horizontal2 = true;

        // 检查第一段（水平）
        for (let i = 0; i < segmentSize - 1; i++) {
            const dx = Math.abs(this.gesturePoints[i + 1].x - this.gesturePoints[i].x);
            const dy = Math.abs(this.gesturePoints[i + 1].y - this.gesturePoints[i].y);
            if (dy > dx * 2) {
                horizontal1 = false;
                break;
            }
        }

        // 检查第二段（对角线）
        for (let i = segmentSize; i < segmentSize * 2 - 1; i++) {
            const dx = this.gesturePoints[i + 1].x - this.gesturePoints[i].x;
            const dy = this.gesturePoints[i + 1].y - this.gesturePoints[i].y;
            if (Math.abs(dx) < 10 || Math.abs(dy) < 10 || Math.sign(dx) !== Math.sign(dy)) {
                diagonal = false;
                break;
            }
        }

        // 检查第三段（水平）
        for (let i = segmentSize * 2; i < this.gesturePoints.length - 1; i++) {
            const dx = Math.abs(this.gesturePoints[i + 1].x - this.gesturePoints[i].x);
            const dy = Math.abs(this.gesturePoints[i + 1].y - this.gesturePoints[i].y);
            if (dy > dx * 2) {
                horizontal2 = false;
                break;
            }
        }

        return horizontal1 && diagonal && horizontal2;
    }

    /**
     * 更新虚拟摇杆状态
     */
    updateJoystickState() {
        if (this.state.joystickActive) {
            // 计算摇杆偏移量
            const dx = this.state.joystickX;
            const dy = this.state.joystickY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            // 限制最大距离
            const limitedDistance = Math.min(distance, this.joystickRadius);
            const scale = limitedDistance / distance;

            this.state.joystickDistance = limitedDistance / this.joystickRadius;

            if (distance > 0) {
                this.state.joystickX = dx * scale;
                this.state.joystickY = dy * scale;
            }

            // 更新摇杆手柄位置
            if (this.joystickHandle) {
                this.joystickHandle.style.transform = `translate(${this.state.joystickX}px, ${this.state.joystickY}px)`;
            }

            // 将摇杆输入转换为方向输入
            this.convertJoystickToDirection();
        } else {
            this.state.joystickDistance = 0;
            if (this.joystickHandle) {
                this.joystickHandle.style.transform = 'translate(0px, 0px)';
            }
        }
    }

    /**
     * 将摇杆输入转换为方向输入
     */
    convertJoystickToDirection() {
        if (!this.state.joystickActive || this.state.joystickDistance < 0.1) {
            this.state.up = this.state.down = this.state.left = this.state.right = false;
            return;
        }

        const angle = Math.atan2(this.state.joystickY, this.state.joystickX);
        const deadzone = 0.3;

        // 重置方向
        this.state.up = this.state.down = this.state.left = this.state.right = false;

        // 根据角度设置方向
        if (angle > -Math.PI * 3/4 && angle < -Math.PI * 1/4) {
            this.state.up = true;
        } else if (angle > Math.PI * 1/4 && angle < Math.PI * 3/4) {
            this.state.down = true;
        }

        if (angle > -Math.PI * 1/4 && angle < Math.PI * 1/4) {
            this.state.right = true;
        } else if (angle < -Math.PI * 3/4 || angle > Math.PI * 3/4) {
            this.state.left = true;
        }

        // 应用死区
        if (this.state.joystickDistance < deadzone) {
            this.state.up = this.state.down = this.state.left = this.state.right = false;
        }
    }

    /**
     * 事件处理函数
     */

    handleKeyDown(event) {
        const action = this.keyMap.get(event.key);
        if (action) {
            this.state[action] = true;
            event.preventDefault();

            // 触发按键按下事件
            this.emit('keyDown', { key: event.key, action });

            // 调试输出
            if (this.debug) {
                console.log(`按键按下: ${event.key} -> ${action}`);
            }
        }
    }

    handleKeyUp(event) {
        const action = this.keyMap.get(event.key);
        if (action) {
            this.state[action] = false;

            // 触发按键释放事件
            this.emit('keyUp', { key: event.key, action });
        }
    }

    handleMouseDown(event) {
        this.state.mouseDown = true;
        this.state.mouseX = event.clientX;
        this.state.mouseY = event.clientY;

        // 添加手势点
        this.gesturePoints.push({ x: this.state.mouseX, y: this.state.mouseY, time: Date.now() });

        // 触发鼠标按下事件
        this.emit('mouseDown', { x: this.state.mouseX, y: this.state.mouseY, button: event.button });
    }

    handleMouseMove(event) {
        this.state.mouseX = event.clientX;
        this.state.mouseY = event.clientY;

        // 如果鼠标按下，添加手势点
        if (this.state.mouseDown) {
            this.gesturePoints.push({ x: this.state.mouseX, y: this.state.mouseY, time: Date.now() });
        }

        // 触发鼠标移动事件
        this.emit('mouseMove', { x: this.state.mouseX, y: this.state.mouseY });
    }

    handleMouseUp(event) {
        this.state.mouseDown = false;

        // 检查手势
        this.checkGestures();

        // 清空手势点
        this.gesturePoints = [];

        // 触发鼠标释放事件
        this.emit('mouseUp', { x: this.state.mouseX, y: this.state.mouseY, button: event.button });
    }

    handleMouseLeave() {
        this.state.mouseDown = false;
        this.gesturePoints = [];
    }

    handleTouchStart(event) {
        event.preventDefault();

        if (event.touches.length > 0) {
            const touch = event.touches[0];
            this.state.touchActive = true;
            this.touchIdentifier = touch.identifier;
            this.touchStart.x = this.touchCurrent.x = touch.clientX;
            this.touchStart.y = this.touchCurrent.y = touch.clientY;

            // 添加手势点
            this.gesturePoints.push({ x: this.touchCurrent.x, y: this.touchCurrent.y, time: Date.now() });

            // 触发触摸开始事件
            this.emit('touchStart', { x: this.touchCurrent.x, y: this.touchCurrent.y, identifier: touch.identifier });
        }
    }

    handleTouchMove(event) {
        event.preventDefault();

        if (this.state.touchActive) {
            const touch = Array.from(event.touches).find(t => t.identifier === this.touchIdentifier);
            if (touch) {
                this.touchCurrent.x = touch.clientX;
                this.touchCurrent.y = touch.clientY;

                // 添加手势点
                this.gesturePoints.push({ x: this.touchCurrent.x, y: this.touchCurrent.y, time: Date.now() });

                // 触发触摸移动事件
                this.emit('touchMove', { x: this.touchCurrent.x, y: this.touchCurrent.y, identifier: touch.identifier });
            }
        }
    }

    handleTouchEnd(event) {
        if (this.state.touchActive) {
            this.state.touchActive = false;

            // 检查手势
            this.checkGestures();

            // 清空手势点
            this.gesturePoints = [];

            // 触发触摸结束事件
            this.emit('touchEnd', { identifier: this.touchIdentifier });
            this.touchIdentifier = null;
        }
    }

    handleTouchCancel(event) {
        this.state.touchActive = false;
        this.gesturePoints = [];
        this.touchIdentifier = null;

        // 触发触摸取消事件
        this.emit('touchCancel');
    }

    handleJoystickStart(event) {
        event.preventDefault();

        this.state.joystickActive = true;
        const clientX = event.clientX || (event.touches && event.touches[0].clientX);
        const clientY = event.clientY || (event.touches && event.touches[0].clientY);

        if (clientX && clientY) {
            this.state.joystickX = clientX - this.joystickCenter.x;
            this.state.joystickY = clientY - this.joystickCenter.y;
        }

        // 触发摇杆开始事件
        this.emit('joystickStart', { x: this.state.joystickX, y: this.state.joystickY });
    }

    handleJoystickMove(event) {
        if (!this.state.joystickActive) return;

        event.preventDefault();

        const clientX = event.clientX || (event.touches && event.touches[0].clientX);
        const clientY = event.clientY || (event.touches && event.touches[0].clientY);

        if (clientX && clientY) {
            this.state.joystickX = clientX - this.joystickCenter.x;
            this.state.joystickY = clientY - this.joystickCenter.y;
        }

        // 触发摇杆移动事件
        this.emit('joystickMove', { x: this.state.joystickX, y: this.state.joystickY });
    }

    handleJoystickEnd(event) {
        if (this.state.joystickActive) {
            this.state.joystickActive = false;
            this.state.joystickX = 0;
            this.state.joystickY = 0;

            // 重置方向输入
            this.state.up = this.state.down = this.state.left = this.state.right = false;

            // 触发摇杆结束事件
            this.emit('joystickEnd');
        }
    }

    handleWindowBlur() {
        // 窗口失去焦点时重置所有输入
        this.resetAllInputs();

        // 触发窗口失去焦点事件
        this.emit('windowBlur');
    }

    /**
     * 检查手势并触发相应事件
     */
    checkGestures() {
        if (this.gestures.vShape) {
            this.emit('gestureVShape');
            console.log('检测到V字形手势');
        }

        if (this.gestures.circle) {
            this.emit('gestureCircle');
            console.log('检测到圆形手势');
        }

        if (this.gestures.zShape) {
            this.emit('gestureZShape');
            console.log('检测到Z字形手势');
        }

        // 重置手势状态
        this.gestures.vShape = false;
        this.gestures.circle = false;
        this.gestures.zShape = false;
    }

    /**
     * 重置所有输入
     */
    resetAllInputs() {
        // 重置状态
        for (const key in this.state) {
            if (typeof this.state[key] === 'boolean') {
                this.state[key] = false;
            } else if (typeof this.state[key] === 'number') {
                this.state[key] = 0;
            }
        }

        // 重置手势
        this.gesturePoints = [];
        this.gestures.vShape = false;
        this.gestures.circle = false;
        this.gestures.zShape = false;

        // 重置触摸
        this.state.touchActive = false;
        this.touchIdentifier = null;

        // 重置摇杆
        this.state.joystickActive = false;
        if (this.joystickHandle) {
            this.joystickHandle.style.transform = 'translate(0px, 0px)';
        }
    }

    /**
     * 获取输入状态
     * @returns {Object} 输入状态
     */
    getState() {
        return { ...this.state };
    }

    /**
     * 获取手势状态
     * @returns {Object} 手势状态
     */
    getGestures() {
        return { ...this.gestures };
    }

    /**
     * 设置按键映射
     * @param {string} key - 按键
     * @param {string} action - 动作
     */
    setKeyMapping(key, action) {
        this.keyMap.set(key, action);
    }

    /**
     * 获取按键映射
     * @returns {Map} 按键映射
     */
    getKeyMapping() {
        return new Map(this.keyMap);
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
                callback({ ...data, inputManager: this });
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        }
    }

    /**
     * 销毁输入管理器
     */
    destroy() {
        console.log('销毁输入管理器...');

        // 移除事件监听器
        document.removeEventListener('keydown', this.handleKeyDown);
        document.removeEventListener('keyup', this.handleKeyUp);

        if (this.canvas) {
            this.canvas.removeEventListener('mousedown', this.handleMouseDown);
            this.canvas.removeEventListener('mousemove', this.handleMouseMove);
            this.canvas.removeEventListener('mouseup', this.handleMouseUp);
            this.canvas.removeEventListener('mouseleave', this.handleMouseLeave);

            this.canvas.removeEventListener('touchstart', this.handleTouchStart);
            this.canvas.removeEventListener('touchmove', this.handleTouchMove);
            this.canvas.removeEventListener('touchend', this.handleTouchEnd);
            this.canvas.removeEventListener('touchcancel', this.handleTouchCancel);
        }

        window.removeEventListener('blur', this.handleWindowBlur);

        // 移除摇杆事件
        if (this.joystickElement) {
            this.joystickElement.removeEventListener('mousedown', this.handleJoystickStart);
            document.removeEventListener('mousemove', this.handleJoystickMove);
            document.removeEventListener('mouseup', this.handleJoystickEnd);

            this.joystickElement.removeEventListener('touchstart', this.handleJoystickStart);
            document.removeEventListener('touchmove', this.handleJoystickMove);
            document.removeEventListener('touchend', this.handleJoystickEnd);
        }

        // 清空事件监听器
        this.eventListeners.clear();

        console.log('输入管理器销毁完成');
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = InputManager;
} else {
    window.InputManager = InputManager;
}