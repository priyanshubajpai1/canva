// Stroke history & undo/redo, now per room
const fs = require('fs');
const path = require('path');

const roomStates = { default: { history: [], redoStack: [] } };

function getDrawingState(room) {
    ensureRoom(room);
    return roomStates[room].history;
}

function getRedoStack(room) {
    ensureRoom(room);
    return roomStates[room].redoStack;
}

function addStroke(stroke, room) {
    ensureRoom(room);
    roomStates[room].history.push(stroke);
    roomStates[room].redoStack = [];
}

function performUndo(room) {
    ensureRoom(room);
    if (roomStates[room].history.length > 0) {
        roomStates[room].redoStack.push(roomStates[room].history.pop());
    }
}

function performRedo(room) {
    ensureRoom(room);
    if (roomStates[room].redoStack.length > 0) {
        roomStates[room].history.push(roomStates[room].redoStack.pop());
    }
}

function saveToJson(room) {
    ensureRoom(room);
    const filePath = path.join(__dirname, `${room}.json`);
    fs.writeFileSync(filePath, JSON.stringify(roomStates[room].history, null, 2));
}

function loadFromJson(room) {
    ensureRoom(room);
    const filePath = path.join(__dirname, `${room}.json`);
    if (fs.existsSync(filePath)) {
        roomStates[room].history = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        roomStates[room].redoStack = [];
        return roomStates[room].history;
    }
    return [];
}

function ensureRoom(room) {
    if (!roomStates[room]) {
        roomStates[room] = { history: [], redoStack: [] };
    }
}

module.exports = { getDrawingState, getRedoStack, addStroke, performUndo, performRedo, saveToJson, loadFromJson };