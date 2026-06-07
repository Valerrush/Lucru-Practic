// Game variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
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

    get centerX() {
        return this.x + this.width / 2;
    }

    get centerY() {
        return this.y + this.height / 2;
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
        this.riseSpeed = 2;
    }

    draw(ctx) {
        drawWithTransform(ctx, this.centerX, this.centerY, (ctx) => {
            ctx.scale(1 + Math.sin(Date.now() * 0.005) * 0.1, 1);
            ctx.fillStyle = '#00ff00';
            ctx.beginPath();
            ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    update() {
        this.y -= this.riseSpeed;
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) this.x -= this.speed;
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) this.x += this.speed;

        this.x = clamp(this.x, 0, canvas.width - this.width);

        if (this.y < 0) {
            this.y = canvas.height - this.height;
            gameManager.levelUp();
        }

        if ((this.keys[' '] || this.keys['Space']) && Date.now() - this.lastShot > this.shootCooldown) {
            this.shoot();
            this.lastShot = Date.now();
        }

        this.projectiles.forEach(p => p.update());
        this.projectiles = this.projectiles.filter(p => p.y > 0);
    }

    shoot() {
        this.projectiles.push(new Projectile(this.x + this.width / 2 - 5, this.y, 10, 20));
        AudioManager.playSound(800, 0.1);
    }

    takeDamage(damage) {
        this.hp -= damage;
        if (this.hp <= 0) {
            gameManager.gameOver();
        }
        updateHPBar();
        AudioManager.playSound(200, 0.5);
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
        drawWithTransform(ctx, this.centerX, this.centerY, (ctx) => {
            ctx.rotate(Date.now() * 0.01);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        });
    }

    update() {
        this.y += this.speed;
        if (this.y > canvas.height) {
            this.y = -this.height;
            this.x = randomX(canvas.width, this.width);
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
        drawWithTransform(ctx, this.centerX, this.centerY, (ctx) => {
            ctx.rotate(Date.now() * 0.005);
            ctx.scale(1.5, 1.5);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        });
    }

    takeDamage() {
        this.hp--;
        return this.hp <= 0;
    }
}

// Projectile class
class Projectile extends GameObject {
    constructor(x, y, width, height) {
        super(x, y, width, height);
        this.speed = 10;
    }

    draw(ctx) {
        drawWithTransform(ctx, this.centerX, this.centerY, (ctx) => {
            ctx.rotate(Date.now() * 0.05);
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        });
    }

    update() {
        this.y -= this.speed;
    }
}

// GameManager class
class GameManager {
    constructor() {
        this.initState();
        this.loadHighScore();
    }

    initState() {
        this.player = new Player(canvas.width / 2 - 25, canvas.height - 100);
        this.enemies = [];
        this.score = 0;
        this.level = 1;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.isPaused = false;
        this.isGameOver = false;
        this.enemySpawnTimer = new IntervalTimer(2000);
        this.powerUpTimer = new IntervalTimer(10000);
    }

    update() {
        if (this.isPaused || this.isGameOver) return;

        this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
        DOMCache.get('timer').textContent = `Time: ${this.elapsedTime}`;

        this.player.update();

        if (this.enemySpawnTimer.isReady()) {
            this.spawnEnemy();
        }

        this.enemies.forEach(enemy => enemy.update());
        this.checkCollisions();

        if (this.powerUpTimer.isReady()) {
            this.spawnPowerUp();
        }
    }

    draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        this.player.draw(ctx);
        this.player.projectiles.forEach(p => p.draw(ctx));
        this.enemies.forEach(e => e.draw(ctx));
    }

    spawnEnemy() {
        const x = randomX(canvas.width, 30);
        const y = -30;
        if (Math.random() < 0.1) {
            this.enemies.push(new EnemyBoss(x, y));
        } else {
            this.enemies.push(new Enemy(x, y));
        }
    }

    spawnPowerUp() {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
        updateHPBar();
        showMessage('Power Up! +20 HP');
    }

    checkCollisions() {
        this.player.projectiles.forEach((proj, pIndex) => {
            this.enemies.forEach((enemy, eIndex) => {
                if (proj.collidesWith(enemy)) {
                    this.player.projectiles.splice(pIndex, 1);
                    if (enemy instanceof EnemyBoss) {
                        if (enemy.takeDamage()) {
                            this.enemies.splice(eIndex, 1);
                            this.score += 10;
                        }
                    } else {
                        this.enemies.splice(eIndex, 1);
                        this.score += 5;
                    }
                    DOMCache.get('score').textContent = `Score: ${this.score}`;
                }
            });
        });

        this.enemies.forEach(enemy => {
            if (enemy.collidesWith(this.player)) {
                this.player.takeDamage(10);
                this.enemies.splice(this.enemies.indexOf(enemy), 1);
            }
        });
    }

    levelUp() {
        this.level++;
        this.enemySpawnTimer.setInterval(Math.max(500, this.enemySpawnTimer.interval - 200));
        showMessage(`Level ${this.level}!`);
        AudioManager.playSound(600, 0.3);
    }

    gameOver() {
        this.isGameOver = true;
        showMessage('Game Over!');
        this.saveHighScore();
        DOMCache.get('restartBtn').style.display = 'block';
    }

    pause() {
        this.isPaused = !this.isPaused;
        showMessage(this.isPaused ? 'Paused' : 'Resumed');
    }

    restart() {
        this.initState();
        DOMCache.get('score').textContent = 'Score: 0';
        DOMCache.get('timer').textContent = 'Time: 0';
        updateHPBar();
        DOMCache.get('restartBtn').style.display = 'none';
    }

    loadHighScore() {
        this.highScore = localStorage.getItem('cyberArenaHighScore') || 0;
    }

    saveHighScore() {
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('cyberArenaHighScore', this.highScore);
        }
    }
}

// Utility functions
function updateHPBar() {
    DOMCache.get('hpFill').style.width = `${(gameManager.player.hp / gameManager.player.maxHp) * 100}%`;
}

// Event listeners
document.addEventListener('keydown', (e) => {
    gameManager.player.keys[e.key] = true;
    if (e.key === 'p' || e.key === 'P') {
        gameManager.pause();
    }
});

document.addEventListener('keyup', (e) => {
    gameManager.player.keys[e.key] = false;
});

// Menu buttons
DOMCache.get('startBtn').addEventListener('click', () => {
    DOMCache.get('menu').style.display = 'none';
    DOMCache.get('game').style.display = 'block';
    gameManager = new GameManager();
    gameLoop();
});

DOMCache.get('restartBtn').addEventListener('click', () => {
    gameManager.restart();
});

DOMCache.get('instructionsBtn').addEventListener('click', () => {
    DOMCache.get('menu').style.display = 'none';
    DOMCache.get('instructions').style.display = 'flex';
});

DOMCache.get('backBtn').addEventListener('click', () => {
    DOMCache.get('instructions').style.display = 'none';
    DOMCache.get('menu').style.display = 'flex';
});

DOMCache.get('pauseBtn').addEventListener('click', () => {
    gameManager.pause();
});

DOMCache.get('darkModeBtn').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});

// Game loop
function gameLoop(timestamp) {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    frameCount++;
    fpsTime += deltaTime;
    if (fpsTime >= 1000) {
        fps = frameCount;
        frameCount = 0;
        fpsTime = 0;
        DOMCache.get('fps').textContent = `FPS: ${fps}`;
    }

    gameManager.update();
    gameManager.draw();

    requestAnimationFrame(gameLoop);
}
