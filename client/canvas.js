// All canvas logic: Drawing functions, redraw, event handling
let canvas, ctx, cursorCanvas, cursorCtx;

function initCanvas() {
    canvas = document.getElementById('canvas');
    ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    cursorCanvas = document.getElementById('cursorCanvas');
    cursorCtx = cursorCanvas.getContext('2d');

    // Mouse events
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', drawing);
    canvas.addEventListener('mouseup', endDrawing);
    canvas.addEventListener('mouseout', endDrawing);

    // Touch events for mobile
    canvas.addEventListener('touchstart', startDrawing);
    canvas.addEventListener('touchmove', drawing);
    canvas.addEventListener('touchend', endDrawing);

    // Double-click for text tool, single click for image placement
    canvas.addEventListener('dblclick', handleTextInput);
    canvas.addEventListener('click', handleImagePlacement);

    // Throttle cursor broadcast (20ms for smoothness)
    const throttledCursor = throttle(sendCursorPosition, 20);
    canvas.addEventListener('mousemove', throttledCursor);
    canvas.addEventListener('touchmove', throttledCursor);
}

function getPosition(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    return {
        x: clientX - rect.left,
        y: clientY - rect.top
    };
}

function startDrawing(e) {
    e.preventDefault();
    state.isDrawing = true;
    const pos = getPosition(e);
    state.currentStroke = {
        id: Date.now() + Math.random(), // Unique ID
        type: state.currentTool,
        color: state.color,
        width: state.width,
        points: [pos]
    };

    if (['rect', 'circle'].includes(state.currentTool)) {
        state.shapeStart = pos;
    } else if (state.currentTool !== 'image' && state.currentTool !== 'text') {
        drawLine(pos, pos); // Start point
        sendStrokeStart(state.currentStroke);
    }
}

function drawing(e) {
    e.preventDefault();
    if (!state.isDrawing) return;
    const pos = getPosition(e);

    if (['rect', 'circle'].includes(state.currentTool)) {
        // Preview shape locally
        redrawCanvas();                     // ← clears everything

        // ← Add this block: re-draw the unfinished brush if any
        if (state.currentStroke && state.currentStroke.type === 'brush') {
            ctx.beginPath();
            ctx.strokeStyle = state.currentStroke.color;
            ctx.lineWidth = state.currentStroke.width;
            ctx.globalCompositeOperation = 'source-over';
            state.currentStroke.points.forEach((point, i) => {
                if (i === 0) ctx.moveTo(point.x, point.y);
                else ctx.lineTo(point.x, point.y);
            });
            ctx.stroke();
        }

        if (state.currentTool === 'rect') {
            drawRect(state.shapeStart, pos);
        } else {
            drawCircle(state.shapeStart, pos);
        }
    } else {
        state.currentStroke.points.push(pos);
        drawLine(state.currentStroke.points.at(-2), pos);
        sendStrokeMove(state.currentStroke.id, pos);
    }
}

function endDrawing(e) {
    if (!state.isDrawing) return;
    state.isDrawing = false;

    const pos = getPosition(e);

    if (['rect', 'circle'].includes(state.currentTool)) {
        state.currentStroke.points = [state.shapeStart, pos];
        if (state.currentTool === 'rect') drawRect(state.shapeStart, pos);
        else drawCircle(state.shapeStart, pos);
        sendStrokeStart(state.currentStroke);  // ← make sure this is sent
        sendStrokeEnd(state.currentStroke.id);
        state.history.push(state.currentStroke);
        state.redoStack = [];
    } else if (state.currentStroke) {
        // For brush/eraser — make sure we commit even if very short
        state.history.push(state.currentStroke);
        state.redoStack = [];
        sendStrokeEnd(state.currentStroke.id);
    }

    state.currentStroke = null;
    state.shapeStart = null;
    redrawCanvas();  // final redraw after commit
}

function handleTextInput(e) {
    if (state.currentTool !== 'text') return;
    const pos = getPosition(e);
    const text = prompt('Enter text:');
    if (!text) return;

    const stroke = {
        id: Date.now() + Math.random(),
        type: 'text',
        color: state.color,
        width: state.width,
        points: [pos],
        text
    };
    drawText(stroke);
    sendStrokeStart(stroke);
    state.history.push(stroke);
    state.redoStack = [];
}

function handleImagePlacement(e) {
    if (state.currentTool !== 'image' || !state.imageData) return;
    const pos = getPosition(e);
    const img = new Image();
    img.src = state.imageData;
    img.onload = () => {
        const stroke = {
            id: Date.now() + Math.random(),
            type: 'image',
            points: [pos],
            imageData: state.imageData,
            width: img.width / 2, // Scale down for canvas
            height: img.height / 2
        };
        drawImage(stroke);
        sendStrokeStart(stroke);
        state.history.push(stroke);
        state.redoStack = [];
        state.imageData = null;
        canvas.style.cursor = 'default';
    };
}

function drawLine(from, to) {
    ctx.beginPath();
    ctx.strokeStyle = state.color;
    ctx.lineWidth = state.width;
    if (state.currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
    } else {
        ctx.globalCompositeOperation = 'source-over';
    }
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
}

function drawRect(from, to) {
    ctx.beginPath();
    ctx.strokeStyle = state.color;
    ctx.lineWidth = state.width;
    ctx.globalCompositeOperation = 'source-over';
    ctx.rect(from.x, from.y, to.x - from.x, to.y - from.y);
    ctx.stroke();
}

function drawCircle(from, to) {
    ctx.beginPath();
    ctx.strokeStyle = state.color;
    ctx.lineWidth = state.width;
    ctx.globalCompositeOperation = 'source-over';
    const radius = Math.hypot(to.x - from.x, to.y - from.y);
    ctx.arc(from.x, from.y, radius, 0, 2 * Math.PI);
    ctx.stroke();
}

function drawText(stroke) {
    ctx.fillStyle = stroke.color;
    ctx.font = `${stroke.width * 3}px Arial`;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillText(stroke.text, stroke.points[0].x, stroke.points[0].y);
}

function drawImage(stroke) {
    const img = new Image();
    img.src = stroke.imageData;
    img.onload = () => {
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(img, stroke.points[0].x, stroke.points[0].y, stroke.width, stroke.height);
    };
}

function redrawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    state.history.forEach(stroke => {
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.globalCompositeOperation = (stroke.type === 'eraser') ? 'destination-out' : 'source-over';

        if (stroke.type === 'rect') {
            if (stroke.points.length < 2) return;
            const [from, to] = stroke.points;
            ctx.beginPath();
            ctx.rect(from.x, from.y, to.x - from.x, to.y - from.y);
            ctx.stroke();
        } else if (stroke.type === 'circle') {
            if (stroke.points.length < 2) return;
            const [from, to] = stroke.points;
            const radius = Math.hypot(to.x - from.x, to.y - from.y);
            ctx.beginPath();
            ctx.arc(from.x, from.y, radius, 0, 2 * Math.PI);
            ctx.stroke();
        } else if (stroke.type === 'text') {
            drawText(stroke);
        } else if (stroke.type === 'image') {
            drawImage(stroke);
        } else {
            ctx.beginPath();
            stroke.points.forEach((point, i) => {
                if (i === 0) {
                    ctx.moveTo(point.x, point.y);
                } else {
                    ctx.lineTo(point.x, point.y);
                }
            });
            ctx.stroke();
        }
    });
}

function drawCursors() {
    cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
    Object.entries(state.cursors).forEach(([userId, pos]) => {
        if (userId === state.userId) return;
        cursorCtx.beginPath();
        cursorCtx.arc(pos.x, pos.y, 5, 0, 2 * Math.PI);
        cursorCtx.fillStyle = state.users[userId]?.color || 'gray';
        cursorCtx.fill();
    });
}

function handleUndo() {
    sendUndo();
}

function handleRedo() {
    sendRedo();
}

function exportCanvas() {
    const link = document.createElement('a');
    link.download = 'canvas.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
}

// Throttle function
function throttle(fn, delay) {
    let last = 0;
    return (...args) => {
        const now = Date.now();
        if (now - last < delay) return;
        last = now;
        fn(...args);
    };
}