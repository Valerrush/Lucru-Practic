const { setupDOM, loadScript } = require('./setup');

let Enemy, EnemyBoss;

beforeEach(() => {
    setupDOM();
    ({ Enemy, EnemyBoss } = loadScript());
});

describe('Enemy', () => {
    test('constructor sets defaults', () => {
        const e = new Enemy(50, 100);
        expect(e.x).toBe(50);
        expect(e.y).toBe(100);
        expect(e.width).toBe(30);
        expect(e.height).toBe(30);
        expect(e.speed).toBe(2);
        expect(e.color).toBe('#ff0000');
    });

    test('constructor accepts custom speed', () => {
        const e = new Enemy(50, 100, 5);
        expect(e.speed).toBe(5);
    });

    test('update moves enemy downward', () => {
        const e = new Enemy(50, 100);
        e.update();
        expect(e.y).toBe(102);
    });

    test('update wraps enemy to top when it goes past canvas bottom', () => {
        // Position enemy well beyond any canvas height so the wrap fires
        const e = new Enemy(50, 99999);
        e.update();
        expect(e.y).toBe(-e.height);
    });

    test('draw does not throw', () => {
        const e = new Enemy(50, 100);
        const mockCtx = {
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            rotate: jest.fn(),
            fillStyle: '',
            fillRect: jest.fn(),
        };
        expect(() => e.draw(mockCtx)).not.toThrow();
    });
});

describe('EnemyBoss', () => {
    test('constructor sets boss-specific defaults', () => {
        const boss = new EnemyBoss(50, 100);
        expect(boss.width).toBe(60);
        expect(boss.height).toBe(60);
        expect(boss.color).toBe('#ff00ff');
        expect(boss.hp).toBe(5);
        expect(boss.speed).toBe(1);
    });

    test('takeDamage reduces hp and returns false while alive', () => {
        const boss = new EnemyBoss(50, 100);
        expect(boss.takeDamage()).toBe(false);
        expect(boss.hp).toBe(4);
    });

    test('takeDamage returns true when hp reaches 0', () => {
        const boss = new EnemyBoss(50, 100);
        boss.hp = 1;
        expect(boss.takeDamage()).toBe(true);
        expect(boss.hp).toBe(0);
    });

    test('takeDamage kills after exactly 5 hits', () => {
        const boss = new EnemyBoss(50, 100);
        for (let i = 0; i < 4; i++) {
            expect(boss.takeDamage()).toBe(false);
        }
        expect(boss.takeDamage()).toBe(true);
    });

    test('draw does not throw', () => {
        const boss = new EnemyBoss(50, 100);
        const mockCtx = {
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            rotate: jest.fn(),
            scale: jest.fn(),
            fillStyle: '',
            fillRect: jest.fn(),
        };
        expect(() => boss.draw(mockCtx)).not.toThrow();
    });
});
