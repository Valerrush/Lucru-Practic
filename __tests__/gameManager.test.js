const { setupDOM, loadScript } = require('./setup');

let GameManager, Enemy, EnemyBoss;

beforeEach(() => {
    setupDOM();
    const mod = loadScript();
    GameManager = mod.GameManager;
    Enemy = mod.Enemy;
    EnemyBoss = mod.EnemyBoss;
    // Trigger start so the module-level gameManager is set
    document.getElementById('startBtn').click();
});

describe('GameManager', () => {
    test('constructor initializes game state', () => {
        const gm = new GameManager();
        expect(gm.score).toBe(0);
        expect(gm.level).toBe(1);
        expect(gm.isPaused).toBe(false);
        expect(gm.isGameOver).toBe(false);
        expect(gm.enemies).toEqual([]);
        expect(gm.enemySpawnInterval).toBe(2000);
        expect(gm.player).toBeDefined();
        expect(gm.player.hp).toBe(100);
    });

    test('spawnEnemy adds an enemy to the array', () => {
        const gm = new GameManager();
        const countBefore = gm.enemies.length;
        gm.spawnEnemy();
        expect(gm.enemies.length).toBe(countBefore + 1);
    });

    test('spawnEnemy creates Enemy or EnemyBoss instances', () => {
        const gm = new GameManager();
        // Spawn many to get both types
        for (let i = 0; i < 50; i++) {
            gm.spawnEnemy();
        }
        const hasEnemy = gm.enemies.some(e => e instanceof Enemy && !(e instanceof EnemyBoss));
        const hasBoss = gm.enemies.some(e => e instanceof EnemyBoss);
        // With 50 spawns and 10% boss chance, very likely to get both
        expect(hasEnemy || hasBoss).toBe(true);
    });

    test('pause toggles isPaused', () => {
        const gm = new GameManager();
        expect(gm.isPaused).toBe(false);
        gm.pause();
        expect(gm.isPaused).toBe(true);
        gm.pause();
        expect(gm.isPaused).toBe(false);
    });

    test('update does nothing when paused', () => {
        const gm = new GameManager();
        gm.isPaused = true;
        const playerY = gm.player.y;
        gm.update();
        // Player should not have moved
        expect(gm.player.y).toBe(playerY);
    });

    test('update does nothing when game is over', () => {
        const gm = new GameManager();
        gm.isGameOver = true;
        const playerY = gm.player.y;
        gm.update();
        expect(gm.player.y).toBe(playerY);
    });

    test('levelUp increments level and reduces spawn interval', () => {
        const gm = new GameManager();
        const initialInterval = gm.enemySpawnInterval;
        gm.levelUp();
        expect(gm.level).toBe(2);
        expect(gm.enemySpawnInterval).toBe(initialInterval - 200);
    });

    test('levelUp does not reduce spawn interval below 500', () => {
        const gm = new GameManager();
        gm.enemySpawnInterval = 500;
        gm.levelUp();
        expect(gm.enemySpawnInterval).toBe(500);
    });

    test('gameOver sets isGameOver flag', () => {
        const gm = new GameManager();
        gm.gameOver();
        expect(gm.isGameOver).toBe(true);
    });

    test('gameOver shows restart button', () => {
        const gm = new GameManager();
        gm.gameOver();
        expect(document.getElementById('restartBtn').style.display).toBe('block');
    });

    test('restart resets all game state', () => {
        const gm = new GameManager();
        gm.score = 50;
        gm.level = 3;
        gm.isGameOver = true;
        gm.isPaused = true;
        gm.enemies.push(new Enemy(0, 0));
        gm.restart();
        expect(gm.score).toBe(0);
        expect(gm.level).toBe(1);
        expect(gm.isGameOver).toBe(false);
        expect(gm.isPaused).toBe(false);
        expect(gm.enemies).toEqual([]);
        expect(gm.enemySpawnInterval).toBe(2000);
    });

    test('restart hides restart button', () => {
        const gm = new GameManager();
        gm.gameOver();
        gm.restart();
        expect(document.getElementById('restartBtn').style.display).toBe('none');
    });

    test('restart resets score and timer text', () => {
        const gm = new GameManager();
        gm.score = 100;
        gm.restart();
        expect(document.getElementById('score').textContent).toBe('Score: 0');
        expect(document.getElementById('timer').textContent).toBe('Time: 0');
    });

    test('spawnPowerUp heals player up to maxHp', () => {
        const gm = new GameManager();
        gm.player.hp = 50;
        gm.spawnPowerUp();
        expect(gm.player.hp).toBe(70); // 50 + 20
    });

    test('spawnPowerUp does not exceed maxHp', () => {
        const gm = new GameManager();
        gm.player.hp = 95;
        gm.spawnPowerUp();
        expect(gm.player.hp).toBe(100);
    });

    test('checkCollisions removes enemy hit by projectile and adds score', () => {
        const gm = new GameManager();
        const enemy = new Enemy(100, 100);
        gm.enemies.push(enemy);
        // Place a projectile directly on the enemy
        gm.player.projectiles.push({ x: 100, y: 100, width: 10, height: 20, collidesWith: enemy.collidesWith.bind({ x: 100, y: 100, width: 10, height: 20 }) });
        gm.checkCollisions();
        expect(gm.score).toBe(5);
        expect(gm.enemies.length).toBe(0);
    });

    test('checkCollisions awards 10 points for killing a boss', () => {
        const gm = new GameManager();
        const boss = new EnemyBoss(100, 100);
        boss.hp = 1; // One hit to kill
        gm.enemies.push(boss);
        // Create a real Projectile-like object that overlaps the boss
        const proj = { x: 100, y: 100, width: 10, height: 20 };
        proj.collidesWith = function(other) {
            return this.x < other.x + other.width &&
                   this.x + this.width > other.x &&
                   this.y < other.y + other.height &&
                   this.y + this.height > other.y;
        };
        gm.player.projectiles.push(proj);
        gm.checkCollisions();
        expect(gm.score).toBe(10);
    });

    test('draw does not throw', () => {
        const gm = new GameManager();
        expect(() => gm.draw()).not.toThrow();
    });

    test('saveHighScore stores score in localStorage', () => {
        const gm = new GameManager();
        gm.score = 42;
        gm.highScore = 0;
        gm.saveHighScore();
        expect(localStorage.getItem('cyberArenaHighScore')).toBe('42');
    });

    test('saveHighScore does not overwrite a higher existing score', () => {
        localStorage.setItem('cyberArenaHighScore', '100');
        const gm = new GameManager();
        gm.score = 42;
        gm.saveHighScore();
        expect(localStorage.getItem('cyberArenaHighScore')).toBe('100');
    });

    test('loadHighScore reads from localStorage', () => {
        localStorage.setItem('cyberArenaHighScore', '99');
        const gm = new GameManager();
        gm.loadHighScore();
        expect(gm.highScore).toBe('99');
    });

    test('loadHighScore defaults to 0 when nothing stored', () => {
        localStorage.removeItem('cyberArenaHighScore');
        const gm = new GameManager();
        expect(gm.highScore).toBe(0);
    });
});
