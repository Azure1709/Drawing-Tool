// Bresenham Line Algorithm
// Initialize

var canvas = document.getElementById("canvas");
var context = canvas.getContext("2d");

var width = 800;
var height = 600;

var bgRgba = [255, 184, 224, 255];
var pointRgba = [0, 0, 255, 255];
var lineRgba = [0, 0, 0, 255];
var vlineRgba = [255, 0, 0, 255];

canvas.setAttribute("width", width);
canvas.setAttribute("height", height);

function Painter(context, width, height) {

    this.context = context;
    this.imageData = context.createImageData(width, height);
    this.points = [];
    this.completedPolylines = []; // Lưu các polyline đã hoàn thành
    this.now = [-1, -1];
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

    // Thuật toán Bresenham vẽ đường thẳng
    this.drawLine = function (p0, p1, rgba) {
        var x0 = p0[0], y0 = p0[1];
        var x1 = p1[0], y1 = p1[1];
        var dx = Math.abs(x1 - x0);
        var dy = Math.abs(y1 - y0);
        var sx = (x0 < x1) ? 1 : -1;
        var sy = (y0 < y1) ? 1 : -1;

        var steep = dy > dx;

        if (!steep) {
            // |dy| <= |dx|: bước theo x
            var p = 2 * dy - dx;
            var x = x0, y = y0;
            for (var i = 0; i <= dx; i++) {
                this.setThickPixel(x, y, rgba);
                if (p >= 0) {
                    y += sy;
                    p -= 2 * dx;
                }
                x += sx;
                p += 2 * dy;
            }
        } else {
            // |dy| > |dx|: bước theo y
            var p = 2 * dx - dy;
            var x = x0, y = y0;
            for (var i = 0; i <= dy; i++) {
                this.setThickPixel(x, y, rgba);
                if (p >= 0) {
                    x += sx;
                    p -= 2 * dy;
                }
                y += sy;
                p += 2 * dx;
            }
        }
    }

    this.drawBkg = function (rgba) {
        for (var i = 0; i < this.width; i++)
            for (var j = 0; j < this.height; j++)
                this.setPixel(i, j, rgba);
    }

    this.clear = function () {
        this.points.length = 0;
        this.completedPolylines.length = 0;
        this.drawBkg(bgRgba);
        this.context.putImageData(this.imageData, 0, 0);
    }

    // Kết thúc polyline hiện tại, lưu lại và bắt đầu mới
    this.finishPolyline = function () {
        if (this.points.length > 0) {
            this.completedPolylines.push(this.points.slice());
            this.points.length = 0;
        }
    }

    this.addPoint = function (p) {
        this.points.push(p);
    }

    this.draw = function (p) {
        this.drawBkg(bgRgba);

        // Vẽ các polyline đã hoàn thành
        for (var c = 0; c < this.completedPolylines.length; c++) {
            var pl = this.completedPolylines[c];
            for (var i = 0; i < pl.length; i++)
                this.drawPoint(pl[i], pointRgba);
            for (var i = 0; i < pl.length - 1; i++)
                this.drawLine(pl[i], pl[i + 1], lineRgba);
        }

        // Vẽ polyline hiện tại
        var n = this.points.length;
        for (var i = 0; i < n; i++)
            this.drawPoint(this.points[i], pointRgba);
        for (var i = 0; i < n - 1; i++)
            this.drawLine(this.points[i], this.points[i + 1], lineRgba);
        if (n > 0 && p && (this.points[n - 1][0] != p[0] || this.points[n - 1][1] != p[1])) {
            this.drawLine(this.points[n - 1], p, vlineRgba);
        }
        this.context.putImageData(this.imageData, 0, 0);
    }

    this.clear();
    this.draw();
}

state = 0; // 0: waiting 1: drawing 2: finished
clickPos = [-1, -1];
var painter = new Painter(context, width, height);

getPosOnCanvas = function (x, y) {
    var bbox = canvas.getBoundingClientRect();
    return [Math.floor(x - bbox.left * (canvas.width / bbox.width) + 0.5),
    Math.floor(y - bbox.top * (canvas.height / bbox.height) + 0.5)];
}

doMouseMove = function (e) {
    if (state == 0 || state == 2) {
        return;
    }
    var p = getPosOnCanvas(e.clientX, e.clientY);
    painter.draw(p);
}

doMouseDown = function (e) {
    if (state == 2 || e.button != 0) {
        return;
    }
    var p = getPosOnCanvas(e.clientX, e.clientY);
    painter.addPoint(p);
    painter.draw(p);
    if (state == 0) {
        state = 1;
    }
}

doKeyDown = function (e) {
    var keyId = e.keyCode ? e.keyCode : e.which;
    if (keyId == 27 && state == 1) { // esc
        painter.finishPolyline(); // Lưu polyline cũ, reset points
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
