# Collaborative Canvas

## Setup Instructions
1. Clone the repository.
2. Run `npm install`.
3. Run `npm start`.
4. Open http://localhost:3000 in multiple browser tabs/windows to test.

## How to Test with Multiple Users
- Open the app in multiple browser tabs or mobile devices.
- Each tab will get a random user name and color.
- Enter a room name (e.g., "room1") and click "Join Room" to switch sessions.
- Draw with touch/mouse, see real-time updates in others in the same room.
- Use undo/redo in one, see global effect per room.
- Move mouse/touch to see cursors.
- Add text via double-click on canvas when text tool selected.
- Add images: Select image tool, upload file, then click on canvas to place.
- Save/Load JSON per room for persistence.
- Check FPS and latency display for performance.

## Known Limitations/Bugs
- No authentication or room passwords.
- Persistence is file-based (room.json files in server dir); not production-ready.
- History can grow large; no auto-pruning.
- Cursors may lag on high latency.
- Text is not editable after placement.
- Images are scaled down; no resize after placement.
- No zoom/pan yet.

## Time Spent
Approximately 8-9 hours (including all bonus features).

## Browser Support
Tested on Chrome, Firefox, Safari. Mobile touch fully supported on iOS/Android browsers.