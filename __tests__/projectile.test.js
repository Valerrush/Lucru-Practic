const { setupDOM, loadScript } = require('./setup');

let Projectile;

beforeEach(() => {
    setupDOM();
    ({ Projectile } = loadScript());
});

describe('Projectile', () => {
    test('constructor sets position and dimensions', () => {
        const p = new Projectile(100, 200, 10, 20);
        expect(p.x).toBe(100);
        expect(p.y).toBe(200);
        expect(p.width).toBe(10);
        expect(p.height).toBe(20);
        expect(p.speed).toBe(10);
    });

    test('update moves projectile upward', () => {
        const p = new Projectile(100, 200, 10, 20);
        p.update();
        expect(p.y).toBe(190);
    });

    test('update moves projectile upward multiple frames', () => {
        const p = new Projectile(100, 200, 10, 20);
        p.update();
        p.update();
        p.update();
        expect(p.y).toBe(200 - 30);
    });

    test('draw does not throw', () => {
        const p = new Projectile(100, 200, 10, 20);
        const mockCtx = {
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            rotate: jest.fn(),
            fillStyle: '',
            fillRect: jest.fn(),
        };
        expect(() => p.draw(mockCtx)).not.toThrow();
    });
});
