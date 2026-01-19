// Socket message definitions
const MESSAGES = {
    JOIN: 'join',
    INIT: 'init',
    USER_JOINED: 'userJoined',
    USER_LEFT: 'userLeft',
    STROKE_START: 'strokeStart',
    STROKE_MOVE: 'strokeMove',
    STROKE_END: 'strokeEnd',
    UNDO: 'undo',
    REDO: 'redo',
    CURSOR: 'cursor'
};

module.exports = { MESSAGES };