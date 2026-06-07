// Game variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
if (!ctx) {
    throw new Error('Failed to obtain 2D rendering context from canvas');
}
let gameManager;
let lastTime = 0;
let fps = 0;
let frameCount = 0;
let fpsTime = 0;

// Resize canvas
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Base GameObject class
class GameObject {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    draw(ctx) {
        // To be overridden
    }

    update() {
        // To be overridden
    }

    collidesWith(other) {
        return this.x < other.x + other.width &&
               this.x + this.width > other.x &&
               this.y < other.y + other.height &&
               this.y + this.height > other.y;
    }
}

// Player class
class Player extends GameObject {
    constructor(x, y) {
        super(x, y, 50, 50);
        this.speed = 5;
        this.hp = 100;
        this.maxHp = 100;
        this.keys = {};
        this.projectiles = [];
        this.lastShot = 0;
        this.shootCooldown = 200; // ms
        this.riseSpeed = 2; // Rise up like in Rise Up
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.scale(1 + Math.sin(Date.now() * 0.005) * 0.1, 1); // Simple scale animation
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.arc(0, 0, this.width/2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    update() {
        this.y -= this.riseSpeed; // Rise continuously
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) this.x -= this.speed;
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) this.x += this.speed;

        // Keep player in bounds
        this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));

        // If reaches top, level up
        if (this.y < 0) {
            this.y = canvas.height - this.height;
            gameManager.levelUp();
        }

        // Shooting
        if ((this.keys[' '] || this.keys['Space']) && Date.now() - this.lastShot > this.shootCooldown) {
            this.shoot();
            this.lastShot = Date.now();
        }

        // Update projectiles
        this.projectiles.forEach(p => p.update());
        this.projectiles = this.projectiles.filter(p => p.y > 0);
    }

    shoot() {
        this.projectiles.push(new Projectile(this.x + this.width/2 - 5, this.y, 10, 20));
        playSound(800, 0.1); // Shoot sound
    }

    takeDamage(damage) {
        this.hp -= damage;
        if (this.hp <= 0) {
            gameManager.gameOver();
        }
        updateHPBar();
        playSound(200, 0.5); // Damage sound
    }
}

// Enemy class
class Enemy extends GameObject {
    constructor(x, y, speed = 2) {
        super(x, y, 30, 30);
        this.speed = speed;
        this.color = '#ff0000';
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.rotate(Date.now() * 0.01); // Rotate
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        ctx.restore();
    }

    update() {
        this.y += this.speed;
        if (this.y > canvas.height) {
            this.y = -this.height;
            this.x = Math.random() * (canvas.width - this.width);
        }
    }
}

// EnemyBoss extends Enemy
class EnemyBoss extends Enemy {
    constructor(x, y) {
        super(x, y, 1);
        this.width = 60;
        this.height = 60;
        this.color = '#ff00ff';
        this.hp = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.rotate(Date.now() * 0.005);
        ctx.scale(1.5, 1.5);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        ctx.restore();
    }

    takeDamage() {
        this.hp--;
        if (this.hp <= 0) {
            return true; // Dead
        }
        return false;
    }
}

// Projectile class
class Projectile extends GameObject {
    constructor(x, y, width, height) {
        super(x, y, width, height);
        this.speed = 10;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.rotate(Date.now() * 0.05); // Rotate projectile
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        ctx.restore();
    }

    update() {
        this.y -= this.speed;
    }
}

// GameManager class
class GameManager {
    constructor() {
        this.player = new Player(canvas.width / 2 - 25, canvas.height - 100);
        this.enemies = [];
        this.score = 0;
        this.level = 1;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.isPaused = false;
        this.isGameOver = false;
        this.enemySpawnInterval = 2000; // ms
        this.lastSpawn = 0;
        this.powerUpInterval = 10000; // ms
        this.lastPowerUp = 0;
        this.loadHighScore();
    }

    update() {
        if (this.isPaused || this.isGameOver) return;

        this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
        document.getElementById('timer').textContent = `Time: ${this.elapsedTime}`;

        this.player.update();

        // Spawn enemies
        if (Date.now() - this.lastSpawn > this.enemySpawnInterval) {
            this.spawnEnemy();
            this.lastSpawn = Date.now();
        }

        // Update enemies
        this.enemies.forEach(enemy => enemy.update());

        // Check collisions
        this.checkCollisions();

        // Power-ups
        if (Date.now() - this.lastPowerUp > this.powerUpInterval) {
            this.spawnPowerUp();
            this.lastPowerUp = Date.now();
        }
    }

    draw() {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw player
        this.player.draw(ctx);

        // Draw projectiles
        this.player.projectiles.forEach(p => p.draw(ctx));

        // Draw enemies
        this.enemies.forEach(e => e.draw(ctx));
    }

    spawnEnemy() {
        const x = Math.random() * (canvas.width - 30);
        const y = -30;
        if (Math.random() < 0.1) { // 10% chance for boss
            this.enemies.push(new EnemyBoss(x, y));
        } else {
            this.enemies.push(new Enemy(x, y));
        }
    }

    spawnPowerUp() {
        // Simple power-up: increase HP
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
        updateHPBar();
        showMessage('Power Up! +20 HP');
    }

    checkCollisions() {
        const projectilesToRemove = new Set();
        const enemiesToRemove = new Set();

        // Player projectiles vs enemies
        this.player.projectiles.forEach((proj, pIndex) => {
            if (projectilesToRemove.has(pIndex)) return;
            this.enemies.forEach((enemy, eIndex) => {
                if (enemiesToRemove.has(eIndex)) return;
                if (proj.collidesWith(enemy)) {
                    projectilesToRemove.add(pIndex);
                    if (enemy instanceof EnemyBoss) {
                        if (enemy.takeDamage()) {
                            enemiesToRemove.add(eIndex);
                            this.score += 10;
                        }
                    } else {
                        enemiesToRemove.add(eIndex);
                        this.score += 5;
                    }
                    document.getElementById('score').textContent = `Score: ${this.score}`;
                }
            });
        });

        // Enemies vs player
        this.enemies.forEach((enemy, eIndex) => {
            if (enemiesToRemove.has(eIndex)) return;
            if (enemy.collidesWith(this.player)) {
                this.player.takeDamage(10);
                enemiesToRemove.add(eIndex);
            }
        });

        // Remove marked items in reverse order to preserve indices
        const sortedProjIndices = [...projectilesToRemove].sort((a, b) => b - a);
        for (const idx of sortedProjIndices) {
            this.player.projectiles.splice(idx, 1);
        }
        const sortedEnemyIndices = [...enemiesToRemove].sort((a, b) => b - a);
        for (const idx of sortedEnemyIndices) {
            this.enemies.splice(idx, 1);
        }
    }

    levelUp() {
        this.level++;
        this.enemySpawnInterval = Math.max(500, this.enemySpawnInterval - 200);
        showMessage(`Level ${this.level}!`);
        playSound(600, 0.3);
    }

    gameOver() {
        this.isGameOver = true;
        showMessage('Game Over!');
        this.saveHighScore();
        document.getElementById('restartBtn').style.display = 'block';
    }

    pause() {
        this.isPaused = !this.isPaused;
        showMessage(this.isPaused ? 'Paused' : 'Resumed');
    }

    restart() {
        this.player = new Player(canvas.width / 2 - 25, canvas.height - 100);
        this.enemies = [];
        this.score = 0;
        this.level = 1;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.isPaused = false;
        this.isGameOver = false;
        this.enemySpawnInterval = 2000;
        this.lastSpawn = 0;
        this.lastPowerUp = 0;
        document.getElementById('score').textContent = 'Score: 0';
        document.getElementById('timer').textContent = 'Time: 0';
        updateHPBar();
        document.getElementById('restartBtn').style.display = 'none';
    }

    loadHighScore() {
        try {
            this.highScore = localStorage.getItem('cyberArenaHighScore') || 0;
        } catch (e) {
            console.warn('Could not load high score from localStorage:', e);
            this.highScore = 0;
        }
    }

    saveHighScore() {
        if (this.score > this.highScore) {
            this.highScore = this.score;
            try {
                localStorage.setItem('cyberArenaHighScore', this.highScore);
            } catch (e) {
                console.warn('Could not save high score to localStorage:', e);
            }
        }
    }
}

// Utility functions
function updateHPBar() {
    if (!gameManager || !gameManager.player) return;
    const hpFill = document.getElementById('hpFill');
    if (!hpFill) return;
    hpFill.style.width = `${(gameManager.player.hp / gameManager.player.maxHp) * 100}%`;
}

function showMessage(msg) {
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
    setTimeout(() => {
        if (message.parentNode) {
            message.parentNode.removeChild(message);
        }
    }, 2000);
}

function playSound(frequency, duration) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
            console.warn('Web Audio API is not supported in this browser');
            return;
        }
        const audioContext = new AudioCtx();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.frequency.value = frequency;
        oscillator.type = 'square';
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        console.warn('Could not play sound:', e);
    }
}

// Event listeners
document.addEventListener('keydown', (e) => {
    if (!gameManager || !gameManager.player) return;
    gameManager.player.keys[e.key] = true;
    if (e.key === 'p' || e.key === 'P') {
        gameManager.pause();
    }
});

document.addEventListener('keyup', (e) => {
    if (!gameManager || !gameManager.player) return;
    gameManager.player.keys[e.key] = false;
});

// Menu buttons
document.getElementById('startBtn').addEventListener('click', () => {
    document.getElementById('menu').style.display = 'none';
    document.getElementById('game').style.display = 'block';
    gameManager = new GameManager();
    gameLoop();
});

document.getElementById('restartBtn').addEventListener('click', () => {
    gameManager.restart();
});

document.getElementById('instructionsBtn').addEventListener('click', () => {
    document.getElementById('menu').style.display = 'none';
    document.getElementById('instructions').style.display = 'flex';
});

document.getElementById('backBtn').addEventListener('click', () => {
    document.getElementById('instructions').style.display = 'none';
    document.getElementById('menu').style.display = 'flex';
});

document.getElementById('pauseBtn').addEventListener('click', () => {
    if (!gameManager) return;
    gameManager.pause();
});

document.getElementById('darkModeBtn').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});

// Game loop
function gameLoop(timestamp) {
    if (!timestamp) {
        lastTime = 0;
        requestAnimationFrame(gameLoop);
        return;
    }

    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    frameCount++;
    fpsTime += deltaTime;
    if (fpsTime >= 1000) {
        fps = frameCount;
        frameCount = 0;
        fpsTime = 0;
        document.getElementById('fps').textContent = `FPS: ${fps}`;
    }

    if (!gameManager) return;
    gameManager.update();
    gameManager.draw();

    requestAnimationFrame(gameLoop);
}