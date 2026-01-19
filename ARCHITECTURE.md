# Architecture Overview

## Data Flow Diagram (Textual)
User -> Mouse/Touch/DblClick/Click/Upload Events -> Client (canvas.js/main.js) -> Local Draw (prediction) -> Send to Server (websocket.js)
Server (server.js) -> Broadcast to Room (rooms.js)
Other Clients in Room -> Receive Events -> Draw on Canvas (canvas.js)
For Undo/Redo/Save/Load: User -> Send to Server -> Server Updates Room State (drawing-state.js) -> Broadcast Action -> All in Room Update & Redraw
For Rooms: User -> Join Room -> Server Switches Socket Room, Sends Room-Specific State
For Images: Upload -> Base64 -> Send as stroke -> DrawImage on receive

## WebSocket Message Schema
- join: {name}
- init: {userId, color, history: [strokes], users: {id: {name, color}}}
- userJoined: {id, name, color}
- userLeft: id
- strokeStart: {id, type, color, width, points: [{x,y}], userId, text? (for text), imageData? (base64 for image), height? (for image)}
- strokeMove: {strokeId, point: {x,y}, userId}
- strokeEnd: {strokeId, userId}
- undo: no payload
- redo: no payload
- cursor: {position: {x,y}, userId}
- joinRoom: {room}
- roomJoined: {room, history, users}
- save: no payload
- saved: no payload
- load: no payload
- loaded: [history]
- ping: callback

## Undo/Redo Algorithm
- Per-room history[] and redoStack[] on server.
- On new stroke (incl. image/text): push to history on start.
- On undo: pop from history, push to redoStack, broadcast.
- Clients: mirror by popping, redraw.
- On redo: reverse.
- Late joiners or room switchers get full history.

## Conflict Resolution Explanation
- Strokes atomic on end (or start for text/image).
- Broadcast order as received; no locking.
- Overlaps: Later draws on top.
- Per-room isolation prevents cross-room conflicts.
- Undo during draw: Global, may pop incomplete—accepted.
- Server as truth; deterministic replay.

## Performance Decisions
- Cursor overlay canvas avoids full redraws.
- Throttle cursors to 20ms.
- Incremental draws for brush; full redraw on shapes/text/image/undo.
- Rooms partition broadcasts (scales to 1000+ by sharding).
- FPS: requestAnimationFrame counter, updated/sec.
- Latency: Ping avg over 10 samples every 5s.
- Mobile: Touch events mirror mouse for full support.
- JSON persistence: Simple fs sync; for prod, use DB/Redis.
- Images: Base64 in strokes; efficient for small files.

## Scaling Discussion (1000 Users)
- Current: In-memory; bottlenecks on single server broadcasts.
- Scale: Redis adapter for Socket.io multi-server clustering.
- Rooms shard users (e.g., limit 50/room).
- Compress history/binary data (e.g., gzip base64 images).
- Rate-limit events/user.
- Offload persistence to DB; add cleanup for old rooms.