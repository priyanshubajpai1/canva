// Express + Socket.io server
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const { handleConnection } = require('./rooms');
const { MESSAGES } = require('./protocol');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Serve client files
app.use(express.static(path.join(__dirname, '../client')));

io.on('connection', (socket) => {
    handleConnection(socket, io);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});