// Confetti Particle Effect - Mouse Interactive
(function () {
    const particleCanvas = document.createElement('canvas');
    particleCanvas.id = 'particle-canvas';
    particleCanvas.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 0;
    `;
    document.body.insertBefore(particleCanvas, document.body.firstChild);

    const ctx = particleCanvas.getContext('2d');
    let W, H;
    let mouse = { x: -9999, y: -9999 };
    const PARTICLE_COUNT = 120;
    const MOUSE_RADIUS = 150;
    const particles = [];

    // Màu confetti đa sắc
    const colors = [
        '#6c3fcf', '#e74c8a', '#ff8a3d', '#3da5ff',
        '#ffcc33', '#22cc88', '#ff5555', '#8855ff',
        '#ff6b9d', '#00b4d8', '#f77f00', '#7209b7'
    ];

    function resize() {
        W = particleCanvas.width = window.innerWidth;
        H = particleCanvas.height = window.innerHeight;
    }

    function randomRange(min, max) {
        return Math.random() * (max - min) + min;
    }

    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = randomRange(0, W);
            this.y = randomRange(0, H);
            this.originX = this.x;
            this.originY = this.y;
            this.size = randomRange(2, 5);
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.alpha = randomRange(0.3, 0.8);
            // Loại hình: 0 = chấm tròn, 1 = gạch ngang, 2 = gạch nghiêng
            this.shape = Math.floor(Math.random() * 3);
            this.rotation = randomRange(0, Math.PI * 2);
            this.rotationSpeed = randomRange(-0.02, 0.02);
            // Drift nhẹ
            this.driftX = randomRange(-0.3, 0.3);
            this.driftY = randomRange(-0.3, 0.3);
            // Velocity khi bị đẩy
            this.vx = 0;
            this.vy = 0;
        }

        update() {
            // Tính khoảng cách đến chuột
            const dx = this.x - mouse.x;
            const dy = this.y - mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Đẩy ra xa khi chuột đến gần
            if (dist < MOUSE_RADIUS && dist > 0) {
                const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
                const angle = Math.atan2(dy, dx);
                this.vx += Math.cos(angle) * force * 3;
                this.vy += Math.sin(angle) * force * 3;
            }

            // Kéo về vị trí gốc (spring effect)
            this.vx += (this.originX - this.x) * 0.01;
            this.vy += (this.originY - this.y) * 0.01;

            // Thêm drift nhẹ
            this.vx += this.driftX * 0.05;
            this.vy += this.driftY * 0.05;

            // Ma sát
            this.vx *= 0.92;
            this.vy *= 0.92;

            this.x += this.vx;
            this.y += this.vy;

            // Xoay nhẹ
            this.rotation += this.rotationSpeed;
        }

        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.globalAlpha = this.alpha;
            ctx.fillStyle = this.color;

            switch (this.shape) {
                case 0: // Chấm tròn
                    ctx.beginPath();
                    ctx.arc(0, 0, this.size, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 1: // Gạch ngang
                    ctx.fillRect(-this.size * 2, -this.size * 0.4, this.size * 4, this.size * 0.8);
                    break;
                case 2: // Gạch nghiêng nhỏ
                    ctx.fillRect(-this.size * 1.5, -this.size * 0.3, this.size * 3, this.size * 0.6);
                    break;
            }

            ctx.restore();
        }
    }

    function init() {
        resize();
        particles.length = 0;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push(new Particle());
        }
    }

    function animate() {
        ctx.clearRect(0, 0, W, H);
        for (const p of particles) {
            p.update();
            p.draw();
        }
        requestAnimationFrame(animate);
    }

    // Event listeners
    window.addEventListener('resize', () => {
        resize();
        // Cập nhật vị trí gốc cho particles
        for (const p of particles) {
            p.originX = randomRange(0, W);
            p.originY = randomRange(0, H);
        }
    });

    document.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    document.addEventListener('mouseleave', () => {
        mouse.x = -9999;
        mouse.y = -9999;
    });

    // Khởi chạy
    init();
    animate();
})();
