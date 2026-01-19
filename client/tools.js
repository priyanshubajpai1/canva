// Brush, eraser, shapes logic and selection
function initTools() {
    document.getElementById('brush').addEventListener('click', () => setTool('brush'));
    document.getElementById('eraser').addEventListener('click', () => setTool('eraser'));
    document.getElementById('rect').addEventListener('click', () => setTool('rect'));
    document.getElementById('circle').addEventListener('click', () => setTool('circle'));
    document.getElementById('text').addEventListener('click', () => setTool('text'));
    document.getElementById('image').addEventListener('click', () => {
        setTool('image');
        document.getElementById('imageUpload').click();
    });
    document.getElementById('color').addEventListener('input', (e) => state.color = e.target.value);
    document.getElementById('width').addEventListener('input', (e) => state.width = e.target.value);

    setTool('brush'); // Default
}

function setTool(tool) {
    state.currentTool = tool;
}