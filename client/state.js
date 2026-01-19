// Client-side state: Tools, history, users
const state = {
    isDrawing: false,
    currentTool: 'brush',
    color: '#000000',
    width: 5,
    history: [], // Array of strokes
    redoStack: [],
    currentStroke: null,
    shapeStart: null,
    currentRemoteStrokes: {}, // For remote in-progress
    userId: null,
    userName: '',
    users: {}, // {id: {name, color}}
    cursors: {}, // {userId: {x,y}}
    currentRoom: 'default',
    latencyHistory: [], // For avg latency
    imageData: null // Temp for image upload
};

window.state = state; // For global access