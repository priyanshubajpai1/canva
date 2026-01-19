// App bootstrap: Initialize components and event listeners
document.addEventListener('DOMContentLoaded', () => {
    initCanvas();
    initTools();
    initWebSocket();
    setupEventListeners();

    // Assign a random name for the user
    state.userName = 'User' + Math.floor(Math.random() * 1000);
    state.userId = null; // Will be set by server
    state.currentRoom = 'default'; // Default room

    // Start FPS calculation
    calculateFPS();
});

function setupEventListeners() {
    document.getElementById('undo').addEventListener('click', handleUndo);
    document.getElementById('redo').addEventListener('click', handleRedo);
    document.getElementById('export').addEventListener('click', exportCanvas);
    document.getElementById('save').addEventListener('click', () => sendSave());
    document.getElementById('load').addEventListener('click', () => sendLoad());
    document.getElementById('joinRoom').addEventListener('click', () => {
        const room = document.getElementById('roomInput').value.trim() || 'default';
        sendJoinRoom(room);
    });
    document.getElementById('image').addEventListener('click', () => setTool('image'));
    document.getElementById('imageUpload').addEventListener('change', handleImageUpload);

    // Latency calculation (ping every 5s)
    setInterval(calculateLatency, 5000);
}

function sendSave() {
    socket.emit('save');
}

function sendLoad() {
    socket.emit('load');
}

function sendJoinRoom(room) {
    socket.emit('joinRoom', { room });
}

function calculateLatency() {
    const start = Date.now();
    socket.emit('ping', () => {
        const latency = Date.now() - start;
        state.latencyHistory.push(latency);
        if (state.latencyHistory.length > 10) state.latencyHistory.shift();
        const avg = state.latencyHistory.reduce((a, b) => a + b, 0) / state.latencyHistory.length;
        updatePerformanceDisplay(Math.round(avg));
    });
}

let lastFrameTime = 0;
let frameCount = 0;
let fps = 0;

function calculateFPS() {
    const now = performance.now();
    frameCount++;
    if (now - lastFrameTime >= 1000) {
        fps = frameCount;
        frameCount = 0;
        lastFrameTime = now;
        updatePerformanceDisplay();
    }
    requestAnimationFrame(calculateFPS);
}

function updatePerformanceDisplay(latency = null) {
    const perfDiv = document.getElementById('performance');
    const latText = latency ? `Avg Latency: ${latency}ms` : perfDiv.innerHTML.split('|')[1].trim();
    perfDiv.innerHTML = `FPS: ${fps} | ${latText}`;
}

function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        state.imageData = event.target.result; // base64
        // Wait for click to place
        canvas.style.cursor = 'crosshair';
    };
    reader.readAsDataURL(file);
}