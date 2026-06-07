/**
 * Sets up a minimal DOM and browser globals that script.js needs
 * before it can be loaded via require().
 */
function setupDOM() {
    document.body.innerHTML = `
        <header><h1>Cyber Arena Survival</h1></header>
        <main>
            <section id="menu" class="menu">
                <button id="startBtn">Start Game</button>
                <button id="restartBtn" style="display:none;">Restart Game</button>
                <button id="instructionsBtn">Instructions</button>
                <button id="darkModeBtn">Toggle Dark/Neon Mode</button>
            </section>
            <section id="game" class="game" style="display:none;">
                <canvas id="gameCanvas"></canvas>
                <div id="hud">
                    <div id="score">Score: 0</div>
                    <div id="timer">Time: 0</div>
                    <div id="fps">FPS: 0</div>
                    <div id="hpBar"><div id="hpFill"></div></div>
                    <button id="pauseBtn">Pause (P)</button>
                </div>
            </section>
            <section id="instructions" class="instructions" style="display:none;">
                <button id="backBtn">Back to Menu</button>
            </section>
        </main>
    `;

    // Mock canvas context
    const mockCtx = {
        clearRect: jest.fn(),
        fillRect: jest.fn(),
        fillStyle: '',
        save: jest.fn(),
        restore: jest.fn(),
        translate: jest.fn(),
        rotate: jest.fn(),
        scale: jest.fn(),
        beginPath: jest.fn(),
        arc: jest.fn(),
        fill: jest.fn(),
    };

    // Patch HTMLCanvasElement.getContext
    HTMLCanvasElement.prototype.getContext = jest.fn(() => mockCtx);

    // Mock AudioContext
    const mockOscillator = {
        connect: jest.fn(),
        frequency: { value: 0 },
        type: '',
        start: jest.fn(),
        stop: jest.fn(),
    };
    const mockGainNode = {
        connect: jest.fn(),
        gain: {
            setValueAtTime: jest.fn(),
            exponentialRampToValueAtTime: jest.fn(),
        },
    };
    const mockAudioContext = {
        createOscillator: jest.fn(() => mockOscillator),
        createGain: jest.fn(() => mockGainNode),
        destination: {},
        currentTime: 0,
    };
    window.AudioContext = jest.fn(() => mockAudioContext);

    // Mock requestAnimationFrame
    window.requestAnimationFrame = jest.fn();

    return { mockCtx, mockAudioContext };
}

/**
 * Loads script.js by invalidating the module cache and re-requiring it.
 * Call setupDOM() first.
 */
function loadScript() {
    const modulePath = require.resolve('../script');
    delete require.cache[modulePath];
    return require(modulePath);
}

module.exports = { setupDOM, loadScript };
