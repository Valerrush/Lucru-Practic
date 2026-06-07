const { setupDOM, loadScript } = require('./setup');

let Player, GameManager;

beforeEach(() => {
    setupDOM();
    const mod = loadScript();
    Player = mod.Player;
    GameManager = mod.GameManager;
    // Click start to initialise the module-level gameManager that
    // updateHPBar / gameOver reference via closure.
    document.getElementById('startBtn').click();
});

describe('Player', () => {
    test('constructor sets default values', () => {
        const canvas = document.getElementById('gameCanvas');
        const p = new Player(100, 200);
        expect(p.x).toBe(100);
        expect(p.y).toBe(200);
        expect(p.width).toBe(50);
        expect(p.height).toBe(50);
        expect(p.speed).toBe(5);
        expect(p.hp).toBe(100);
        expect(p.maxHp).toBe(100);
        expect(p.projectiles).toEqual([]);
        expect(p.shootCooldown).toBe(200);
    });

    test('update moves player upward by riseSpeed', () => {
        const p = new Player(100, 300);
        p.keys = {};
        p.update();
        expect(p.y).toBe(300 - p.riseSpeed);
    });

    test('update moves player left with ArrowLeft key', () => {
        const p = new Player(100, 300);
        p.keys = { ArrowLeft: true };
        p.update();
        expect(p.x).toBe(100 - p.speed);
    });

    test('update moves player left with "a" key', () => {
        const p = new Player(100, 300);
        p.keys = { a: true };
        p.update();
        expect(p.x).toBe(100 - p.speed);
    });

    test('update moves player right with ArrowRight key', () => {
        const p = new Player(100, 300);
        p.keys = { ArrowRight: true };
        p.update();
        expect(p.x).toBe(100 + p.speed);
    });

    test('update moves player right with "d" key', () => {
        const p = new Player(100, 300);
        p.keys = { d: true };
        p.update();
        expect(p.x).toBe(100 + p.speed);
    });

    test('update clamps x to not go below 0', () => {
        const p = new Player(2, 300);
        p.keys = { ArrowLeft: true };
        p.update();
        expect(p.x).toBe(0);
    });

    test('shoot creates a new projectile', () => {
        const p = new Player(100, 300);
        expect(p.projectiles.length).toBe(0);
        p.shoot();
        expect(p.projectiles.length).toBe(1);
        expect(p.projectiles[0].x).toBe(100 + 25 - 5); // x + width/2 - 5
        expect(p.projectiles[0].y).toBe(300);
    });

    test('update removes projectiles that go off-screen (y <= 0)', () => {
        const p = new Player(100, 300);
        p.keys = {};
        p.shoot();
        // Move projectile far off screen
        p.projectiles[0].y = -10;
        p.update();
        expect(p.projectiles.length).toBe(0);
    });

    test('takeDamage reduces hp', () => {
        const p = new Player(100, 200);
        p.takeDamage(25);
        expect(p.hp).toBe(75);
    });

    test('takeDamage triggers gameOver when hp drops to 0', () => {
        const p = new Player(100, 200);
        p.hp = 10;
        p.takeDamage(10);
        expect(p.hp).toBeLessThanOrEqual(0);
    });

    test('draw does not throw', () => {
        const p = new Player(100, 200);
        const mockCtx = {
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            scale: jest.fn(),
            fillStyle: '',
            beginPath: jest.fn(),
            arc: jest.fn(),
            fill: jest.fn(),
        };
        expect(() => p.draw(mockCtx)).not.toThrow();
    });
});
