// ============================================================
// Shared Utilities for Cyber Arena Survival
// ============================================================

/**
 * DOMCache - Caches DOM element lookups to avoid repeated getElementById calls.
 */
const DOMCache = (() => {
    const cache = {};
    return {
        get(id) {
            if (!cache[id]) {
                cache[id] = document.getElementById(id);
            }
            return cache[id];
        },
        clear() {
            Object.keys(cache).forEach(key => delete cache[key]);
        }
    };
})();

/**
 * drawWithTransform - Wraps the repeated ctx.save/translate/restore pattern.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} centerX - center X of the object
 * @param {number} centerY - center Y of the object
 * @param {Function} drawFn - callback receiving ctx at the translated origin
 */
function drawWithTransform(ctx, centerX, centerY, drawFn) {
    ctx.save();
    ctx.translate(centerX, centerY);
    drawFn(ctx);
    ctx.restore();
}

/**
 * IntervalTimer - Encapsulates the repeated Date.now() interval-check pattern.
 */
class IntervalTimer {
    constructor(intervalMs) {
        this.interval = intervalMs;
        this.lastTick = 0;
    }

    isReady() {
        const now = Date.now();
        if (now - this.lastTick > this.interval) {
            this.lastTick = now;
            return true;
        }
        return false;
    }

    reset() {
        this.lastTick = 0;
    }

    setInterval(ms) {
        this.interval = ms;
    }
}

/**
 * AudioManager - Singleton that reuses a single AudioContext instance.
 */
const AudioManager = (() => {
    let audioContext = null;

    function getContext() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        return audioContext;
    }

    return {
        playSound(frequency, duration) {
            const ctx = getContext();
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);
            oscillator.frequency.value = frequency;
            oscillator.type = 'square';
            gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + duration);
        }
    };
})();

/**
 * randomX - Returns a random horizontal position within the canvas bounds.
 * @param {number} canvasWidth
 * @param {number} objectWidth
 * @returns {number}
 */
function randomX(canvasWidth, objectWidth) {
    return Math.random() * (canvasWidth - objectWidth);
}

/**
 * showMessage - Displays a temporary overlay message on screen.
 * @param {string} msg
 * @param {number} durationMs - how long the message stays (default 2000)
 */
function showMessage(msg, durationMs = 2000) {
    const message = document.createElement('div');
    message.textContent = msg;
    message.style.position = 'absolute';
    message.style.top = '50%';
    message.style.left = '50%';
    message.style.transform = 'translate(-50%, -50%)';
    message.style.fontSize = '48px';
    message.style.color = '#fff';
    message.style.textShadow = '2px 2px #000';
    message.style.zIndex = '1000';
    document.body.appendChild(message);
    setTimeout(() => document.body.removeChild(message), durationMs);
}

/**
 * clamp - Clamps a value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
