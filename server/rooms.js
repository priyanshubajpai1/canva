// Room & user management
const { getDrawingState, getRedoStack, addStroke, performUndo, performRedo, saveToJson, loadFromJson } = require('./drawing-state');
const colors = ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF'];

let users = {}; // {socketId: {id, name, color, room}}
let nextUserId = 1;
let roomStates = { default: { users: {} } }; // Per-room state for users only

function handleConnection(socket, io) {
    socket.on('join', (data) => {
        const userId = nextUserId++;
        const color = colors[Math.floor(Math.random() * colors.length)];
        const room = 'default'; // Initial room
        users[socket.id] = { id: userId, name: data.name, color, room };

        socket.join(room);
        roomStates[room].users[userId] = users[socket.id];

        // Send init
        const usersById = Object.fromEntries(Object.values(roomStates[room].users).map(u => [u.id, u]));
        socket.emit('init', {
            userId,
            color,
            history: getDrawingState(room),
            users: usersById
        });

        // Broadcast join
        io.to(room).emit('userJoined', users[socket.id]);

        console.log(`${data.name} joined ${room}`);
    });

    socket.on('joinRoom', (data) => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const oldRoom = users[socket.id].room || 'default';
        socket.leave(oldRoom);
        delete roomStates[oldRoom].users[users[socket.id].id];
        io.to(oldRoom).emit('userLeft', users[socket.id].id);

        const room = data.room;
        if (!roomStates[room]) {
            roomStates[room] = { users: {} };
        }
        users[socket.id].room = room;
        socket.join(room);
        roomStates[room].users[users[socket.id].id] = users[socket.id];

        // Send room init
        const usersById = Object.fromEntries(Object.values(roomStates[room].users).map(u => [u.id, u]));
        socket.emit('roomJoined', {
            room,
            history: getDrawingState(room),
            users: usersById
        });

        io.to(room).emit('userJoined', users[socket.id]);
        console.log(`${users[socket.id].name} joined ${room}`);
    });

    socket.on('disconnect', () => {
        if (users[socket.id]) {
            const room = users[socket.id].room;
            io.to(room).emit('userLeft', users[socket.id].id);
            delete roomStates[room].users[users[socket.id].id];
            delete users[socket.id];
        }
    });

    socket.on('strokeStart', (stroke) => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        stroke.userId = users[socket.id].id;
        addStroke(stroke, room);
        io.to(room).emit('strokeStart', stroke);
    });

    socket.on('strokeMove', (data) => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        data.userId = users[socket.id].id;
        // Update server history with the new point for consistency
        const stroke = getDrawingState(room).find(s => s.id === data.strokeId);
        if (stroke) {
            stroke.points.push(data.point);
        }
        io.to(room).emit('strokeMove', data);
    });

    socket.on('strokeEnd', (data) => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        data.userId = users[socket.id].id;
        io.to(room).emit('strokeEnd', data);
    });

    socket.on('undo', () => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        performUndo(room);
        io.to(room).emit('undo', { history: getDrawingState(room), redoStack: getRedoStack(room) });
    });

    socket.on('redo', () => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        performRedo(room);
        io.to(room).emit('redo', { history: getDrawingState(room), redoStack: getRedoStack(room) });
    });

    socket.on('cursor', (data) => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        data.userId = users[socket.id].id;
        io.to(room).emit('cursor', data);
    });

    socket.on('save', () => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        saveToJson(room);
        socket.emit('saved');
    });

    socket.on('load', () => {
        if (!users[socket.id]) {
            console.error('User not found for socket ' + socket.id);
            return;
        }
        const room = users[socket.id].room;
        const history = loadFromJson(room);
        io.to(room).emit('loaded', history);
    });

    socket.on('ping', (callback) => {
        callback();
    });
}

module.exports = { handleConnection };