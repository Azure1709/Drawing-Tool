// Midpoint Ellipse Algorithm
// Initialize

var canvas = document.getElementById("canvas");
var context = canvas.getContext("2d");

var width = 800;
var height = 600;

var bgRgba = [255, 184, 224, 255];
var pointRgba = [0, 0, 255, 255];
var ellipseRgba = [0, 0, 0, 255];
var vEllipseRgba = [255, 0, 0, 255];

canvas.setAttribute("width", width);
canvas.setAttribute("height", height);

function Painter(context, width, height) {

    this.context = context;
    this.imageData = context.createImageData(width, height);
    this.ellipses = []; // Mỗi phần tử: { center: [x, y], rx: number, ry: number }
    this.width = width;
    this.height = height;

    this.getPixelIndex = function (x, y) {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height)
            return -1;
        return (x + y * width) << 2;
    }

    this.setPixel = function (x, y, rgba) {
        pixelIndex = this.getPixelIndex(x, y);
        if (pixelIndex == -1) return;
        for (var i = 0; i < 4; i++) {
            this.imageData.data[pixelIndex + i] = rgba[i];
        }
    }

    // Vẽ pixel dày (khối 3x3) để nét vẽ rõ hơn
    this.setThickPixel = function (x, y, rgba) {
        for (var i = -1; i <= 1; i++)
            for (var j = -1; j <= 1; j++)
                this.setPixel(x + i, y + j, rgba);
    }

    this.drawPoint = function (p, rgba) {
        var x = p[0];
        var y = p[1];
        for (var i = -1; i <= 1; i++)
            for (var j = -1; j <= 1; j++)
                this.setPixel(x + i, y + j, rgba);
    }

    // Vẽ 4 điểm đối xứng
    this.plot4Points = function (cx, cy, x, y, rgba) {
        this.setThickPixel(cx + x, cy + y, rgba);
        this.setThickPixel(cx - x, cy + y, rgba);
        this.setThickPixel(cx + x, cy - y, rgba);
        this.setThickPixel(cx - x, cy - y, rgba);
    }

    // Thuật toán Midpoint vẽ Ellipse
    this.drawEllipse = function (center, rx, ry, rgba) {
        var cx = center[0], cy = center[1];
        if (rx <= 0 || ry <= 0) return;

        var a2 = rx * rx;  // a^2
        var b2 = ry * ry;  // b^2
        var x = 0;
        var y = ry;

        // ---- Vùng 1: bước theo x (khi 2*b^2*x < 2*a^2*y) ----
        // p1_0 = b^2 - a^2*b + a^2/4
        var p1 = b2 - a2 * ry + 0.25 * a2;
        var dx = 2 * b2 * x;  // 2*b^2*x
        var dy = 2 * a2 * y;  // 2*a^2*y

        while (dx < dy) {
            this.plot4Points(cx, cy, x, y, rgba);
            x++;
            dx += 2 * b2;
            if (p1 < 0) {
                p1 = p1 + dx + b2;
            } else {
                y--;
                dy -= 2 * a2;
                p1 = p1 + dx - dy + b2;
            }
        }

        // ---- Vùng 2: bước theo y ----
        // p2_0 = b^2*(x+0.5)^2 + a^2*(y-1)^2 - a^2*b^2
        var p2 = b2 * (x + 0.5) * (x + 0.5) + a2 * (y - 1) * (y - 1) - a2 * b2;

        while (y >= 0) {
            this.plot4Points(cx, cy, x, y, rgba);
            y--;
            dy -= 2 * a2;
            if (p2 > 0) {
                p2 = p2 - dy + a2;
            } else {
                x++;
                dx += 2 * b2;
                p2 = p2 + dx - dy + a2;
            }
        }
    }

    this.drawBkg = function (rgba) {
        for (var i = 0; i < this.width; i++)
            for (var j = 0; j < this.height; j++)
                this.setPixel(i, j, rgba);
    }

    this.clear = function () {
        this.ellipses.length = 0;
        this.center = null;
        this.drawBkg(bgRgba);
        this.context.putImageData(this.imageData, 0, 0);
    }

    this.draw = function (mousePos) {
        this.drawBkg(bgRgba);

        // Vẽ tất cả ellipse đã xác nhận
        for (var i = 0; i < this.ellipses.length; i++) {
            var e = this.ellipses[i];
            this.drawPoint(e.center, pointRgba);
            this.drawEllipse(e.center, e.rx, e.ry, ellipseRgba);
        }

        // Vẽ ellipse đang kéo (preview)
        if (this.center && mousePos) {
            this.drawPoint(this.center, pointRgba);
            var rx = Math.abs(mousePos[0] - this.center[0]);
            var ry = Math.abs(mousePos[1] - this.center[1]);
            this.drawEllipse(this.center, rx, ry, vEllipseRgba);
        }

        this.context.putImageData(this.imageData, 0, 0);
    }

    this.center = null; // Tâm đang chờ xác nhận

    this.clear();
    this.draw();
}

state = 0; // 0: waiting for center  1: waiting for second point
var painter = new Painter(context, width, height);

getPosOnCanvas = function (x, y) {
    var bbox = canvas.getBoundingClientRect();
    return [Math.floor(x - bbox.left * (canvas.width / bbox.width) + 0.5),
    Math.floor(y - bbox.top * (canvas.height / bbox.height) + 0.5)];
}

doMouseMove = function (e) {
    if (state != 1) return;
    var p = getPosOnCanvas(e.clientX, e.clientY);
    painter.draw(p);
}

doMouseDown = function (e) {
    if (e.button != 0) return;
    var p = getPosOnCanvas(e.clientX, e.clientY);

    if (state == 0) {
        // Click lần 1: đặt tâm
        painter.center = p;
        state = 1;
        painter.draw(p);
    } else if (state == 1) {
        // Click lần 2: xác nhận rx, ry
        var rx = Math.abs(p[0] - painter.center[0]);
        var ry = Math.abs(p[1] - painter.center[1]);
        painter.ellipses.push({ center: painter.center, rx: rx, ry: ry });
        painter.center = null;
        state = 0;
        painter.draw();
    }
}

doKeyDown = function (e) {
    var keyId = e.keyCode ? e.keyCode : e.which;
    if (keyId == 27 && state == 1) { // ESC: hủy ellipse đang vẽ
        painter.center = null;
        state = 0;
        painter.draw();
    }
}

doReset = function () {
    state = 0;
    painter.clear();
}

canvas.addEventListener("mousedown", doMouseDown, false);
canvas.addEventListener("mousemove", doMouseMove, false);
window.addEventListener("keydown", doKeyDown, false);

var resetButton = document.getElementById("reset");
resetButton.addEventListener("click", doReset, false);

// Hàm cleanup: gỡ event listener khi chuyển thuật toán
window._cleanup = function () {
    canvas.removeEventListener("mousedown", doMouseDown, false);
    canvas.removeEventListener("mousemove", doMouseMove, false);
    window.removeEventListener("keydown", doKeyDown, false);
    resetButton.removeEventListener("click", doReset, false);
};
