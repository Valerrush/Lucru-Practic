const { setupDOM, loadScript } = require('./setup');

let GameObject;

beforeEach(() => {
    setupDOM();
    ({ GameObject } = loadScript());
});

describe('GameObject', () => {
    test('constructor sets position and dimensions', () => {
        const obj = new GameObject(10, 20, 30, 40);
        expect(obj.x).toBe(10);
        expect(obj.y).toBe(20);
        expect(obj.width).toBe(30);
        expect(obj.height).toBe(40);
    });

    describe('collidesWith', () => {
        test('returns true for overlapping objects', () => {
            const a = new GameObject(0, 0, 50, 50);
            const b = new GameObject(25, 25, 50, 50);
            expect(a.collidesWith(b)).toBe(true);
        });

        test('returns true for fully contained object', () => {
            const a = new GameObject(0, 0, 100, 100);
            const b = new GameObject(10, 10, 10, 10);
            expect(a.collidesWith(b)).toBe(true);
        });

        test('returns false for non-overlapping objects (side by side)', () => {
            const a = new GameObject(0, 0, 50, 50);
            const b = new GameObject(60, 0, 50, 50);
            expect(a.collidesWith(b)).toBe(false);
        });

        test('returns false for non-overlapping objects (above/below)', () => {
            const a = new GameObject(0, 0, 50, 50);
            const b = new GameObject(0, 60, 50, 50);
            expect(a.collidesWith(b)).toBe(false);
        });

        test('returns false for edge-touching objects', () => {
            const a = new GameObject(0, 0, 50, 50);
            const b = new GameObject(50, 0, 50, 50);
            expect(a.collidesWith(b)).toBe(false);
        });

        test('collision is symmetric', () => {
            const a = new GameObject(0, 0, 50, 50);
            const b = new GameObject(25, 25, 50, 50);
            expect(a.collidesWith(b)).toBe(b.collidesWith(a));
        });
    });

    test('draw is callable (no-op base)', () => {
        const obj = new GameObject(0, 0, 10, 10);
        expect(() => obj.draw({})).not.toThrow();
    });

    test('update is callable (no-op base)', () => {
        const obj = new GameObject(0, 0, 10, 10);
        expect(() => obj.update()).not.toThrow();
    });
});
