// Midpoint Circle Algorithm
// Initialize

var canvas = document.getElementById("canvas");
var context = canvas.getContext("2d");

var width = 800;
var height = 600;

var bgRgba = [255, 184, 224, 255];
var pointRgba = [0, 0, 255, 255];
var circleRgba = [0, 0, 0, 255];
var vCircleRgba = [255, 0, 0, 255];

canvas.setAttribute("width", width);
canvas.setAttribute("height", height);

function Painter(context, width, height) {

    this.context = context;
    this.imageData = context.createImageData(width, height);
    this.circles = []; // Mỗi phần tử: { center: [x, y], radius: r }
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

    // Vẽ 8 điểm đối xứng
    this.plot8Points = function (cx, cy, x, y, rgba) {
        this.setThickPixel(cx + x, cy + y, rgba);
        this.setThickPixel(cx - x, cy + y, rgba);
        this.setThickPixel(cx + x, cy - y, rgba);
        this.setThickPixel(cx - x, cy - y, rgba);
        this.setThickPixel(cx + y, cy + x, rgba);
        this.setThickPixel(cx - y, cy + x, rgba);
        this.setThickPixel(cx + y, cy - x, rgba);
        this.setThickPixel(cx - y, cy - x, rgba);
    }

    // Thuật toán Midpoint vẽ đường tròn
    this.drawCircle = function (center, radius, rgba) {
        var cx = center[0], cy = center[1];
        var r = radius;
        if (r <= 0) return;

        var x = 0;
        var y = r;
        var p = 1 - r; // Giá trị quyết định ban đầu: p0 = 1 - R

        this.plot8Points(cx, cy, x, y, rgba);

        while (x < y) {
            x++;
            if (p < 0) {
                // Chọn điểm E (bên phải)
                p = p + 2 * x + 1;
            } else {
                // Chọn điểm SE (bên phải-dưới)
                y--;
                p = p + 2 * x - 2 * y + 1;
            }
            this.plot8Points(cx, cy, x, y, rgba);
        }
    }

    this.drawBkg = function (rgba) {
        for (var i = 0; i < this.width; i++)
            for (var j = 0; j < this.height; j++)
                this.setPixel(i, j, rgba);
    }

    this.clear = function () {
        this.circles.length = 0;
        this.center = null;
        this.drawBkg(bgRgba);
        this.context.putImageData(this.imageData, 0, 0);
    }

    this.draw = function (mousePos) {
        this.drawBkg(bgRgba);

        // Vẽ tất cả đường tròn đã xác nhận
        for (var i = 0; i < this.circles.length; i++) {
            var c = this.circles[i];
            this.drawPoint(c.center, pointRgba);
            this.drawCircle(c.center, c.radius, circleRgba);
        }

        // Vẽ đường tròn đang kéo (preview)
        if (this.center && mousePos) {
            this.drawPoint(this.center, pointRgba);
            var dx = mousePos[0] - this.center[0];
            var dy = mousePos[1] - this.center[1];
            var r = Math.round(Math.sqrt(dx * dx + dy * dy));
            this.drawCircle(this.center, r, vCircleRgba);
        }

        this.context.putImageData(this.imageData, 0, 0);
    }

    this.center = null; // Tâm đang chờ xác nhận

    this.clear();
    this.draw();
}

state = 0; // 0: waiting for center  1: waiting for radius point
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
        // Click lần 2: xác nhận bán kính
        var dx = p[0] - painter.center[0];
        var dy = p[1] - painter.center[1];
        var r = Math.round(Math.sqrt(dx * dx + dy * dy));
        painter.circles.push({ center: painter.center, radius: r });
        painter.center = null;
        state = 0;
        painter.draw();
    }
}

doKeyDown = function (e) {
    var keyId = e.keyCode ? e.keyCode : e.which;
    if (keyId == 27 && state == 1) { // ESC: hủy đường tròn đang vẽ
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
