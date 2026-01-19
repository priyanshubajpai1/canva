// Socket.io client: Handle connections and messages
let socket;

function initWebSocket() {
    socket = io();

    socket.on('connect', () => {
        socket.emit('join', { name: state.userName });
    });

    socket.on('init', (data) => {
        state.userId = data.userId;
        state.color = data.color;
        state.history = data.history;
        state.users = data.users;
        redrawCanvas();
        drawCursors();
        updateUsersList();
    });

    socket.on('userJoined', (user) => {
        state.users[user.id] = user;
        updateUsersList();
    });

    socket.on('userLeft', (userId) => {
        delete state.users[userId];
        delete state.cursors[userId];
        updateUsersList();
        drawCursors();
    });

    socket.on('strokeStart', (stroke) => {
        if (stroke.userId === state.userId) return;
        state.history.push(stroke);
        if (stroke.type === 'text') {
            drawText(stroke);
        } else if (stroke.type === 'image') {
            drawImage(stroke);
        } // Shapes/brush handled in redraw or incremental
        redrawCanvas(); // For safety on shapes/text/image
    });

    socket.on('strokeMove', (data) => {
        if (data.userId === state.userId) return;
        const stroke = state.history.find(s => s.id === data.strokeId);
        if (stroke) {
            stroke.points.push(data.point);
            drawLine(stroke.points.at(-2), data.point);
        }
    });

    socket.on('strokeEnd', (data) => {
        if (data.userId === state.userId) return;
    });

    socket.on('undo', (data) => {
        state.history = data.history;
        state.redoStack = data.redoStack;
        redrawCanvas();
    });

    socket.on('redo', (data) => {
        state.history = data.history;
        state.redoStack = data.redoStack;
        redrawCanvas();
    });

    socket.on('cursor', (data) => {
        state.cursors[data.userId] = data.position;
        drawCursors();
    });

    socket.on('roomJoined', (data) => {
        state.currentRoom = data.room;
        state.history = data.history;
        state.users = data.users; // Room-specific users
        state.cursors = {}; // Reset cursors
        redrawCanvas();
        updateUsersList();
        alert(`Joined room: ${data.room}`);
    });

    socket.on('saved', () => {
        alert('Canvas saved as JSON!');
    });

    socket.on('loaded', (history) => {
        state.history = history;
        state.redoStack = []; // Clear redo on load
        redrawCanvas();
        alert('Canvas loaded from JSON!');
    });

    // Handle ping response
    socket.on('pong', () => {}); // Placeholder, latency handled in main.js
}

function sendStrokeStart(stroke) {
    socket.emit('strokeStart', stroke);
}

function sendStrokeMove(id, point) {
    socket.emit('strokeMove', { strokeId: id, point, userId: state.userId });
}

function sendStrokeEnd(id) {
    socket.emit('strokeEnd', { strokeId: id, userId: state.userId });
}

function sendUndo() {
    socket.emit('undo');
}

function sendRedo() {
    socket.emit('redo');
}

function sendCursorPosition(e) {
    const pos = getPosition(e);
    socket.emit('cursor', { position: pos });
}

function updateUsersList() {
    const usersDiv = document.getElementById('users');
    usersDiv.innerHTML = `Online in ${state.currentRoom}: ` + Object.values(state.users).map(u => `<span style="color:${u.color}">${u.name}</span>`).join(', ');
}