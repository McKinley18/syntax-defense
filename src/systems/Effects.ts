import * as PIXI from 'pixi.js';

interface Bit { sprite: PIXI.Sprite; vx: number; vy: number; life: number; max: number; }

const MAX_BITS = 240;

/** EFFECTS: pooled beams and pixel debris. Purely visual, so it can drop pieces when busy. */
export class Effects {
    public readonly container = new PIXI.Container();
    private bits: Bit[] = [];
    private pool: Bit[] = [];

    constructor() { this.container.eventMode = 'none'; }

    private add(x: number, y: number, w: number, h: number, colour: number, life: number): Bit | null {
        if (this.bits.length >= MAX_BITS) return null;
        let bit = this.pool.pop();
        if (!bit) {
            bit = { sprite: new PIXI.Sprite(PIXI.Texture.WHITE), vx: 0, vy: 0, life: 0, max: 0 };
            this.container.addChild(bit.sprite);
        }
        const s = bit.sprite;
        s.visible = true;
        s.alpha = 1;
        s.rotation = 0;
        s.anchor.set(0.5);
        s.position.set(x, y);
        s.width = w;
        s.height = h;
        s.tint = colour;
        bit.vx = bit.vy = 0;
        bit.life = bit.max = life;
        this.bits.push(bit);
        return bit;
    }

    public beam(x1: number, y1: number, x2: number, y2: number, colour: number, width: number, life: number) {
        const bit = this.add(x1, y1, Math.hypot(x2 - x1, y2 - y1), width, colour, life);
        if (!bit) return;
        bit.sprite.anchor.set(0, 0.5);
        bit.sprite.rotation = Math.atan2(y2 - y1, x2 - x1);
    }

    /** A virus breaking into its pixels. */
    public shatter(x: number, y: number, colour: number, count: number) {
        for (let i = 0; i < count; i++) {
            const bit = this.add(x, y, 4, 4, i % 4 === 0 ? 0xffffff : colour, 20 + Math.random() * 15);
            if (!bit) return;
            const angle = Math.random() * Math.PI * 2, speed = 0.5 + Math.random() * 2;
            bit.vx = Math.cos(angle) * speed;
            bit.vy = Math.sin(angle) * speed;
        }
    }

    public blast(x: number, y: number, size: number, colour: number) {
        const bit = this.add(x, y, size, size, colour, 12);
        if (bit) bit.sprite.alpha = 0.5;
    }

    public update(dt: number) {
        let kept = 0;
        for (const bit of this.bits) {
            bit.life -= dt;
            if (bit.life <= 0) {
                bit.sprite.visible = false;
                this.pool.push(bit);
                continue;
            }
            bit.sprite.x += bit.vx * dt;
            bit.sprite.y += bit.vy * dt;
            bit.sprite.alpha = Math.min(bit.sprite.alpha, bit.life / bit.max);
            this.bits[kept++] = bit;
        }
        this.bits.length = kept;
    }

    public destroy() { this.container.destroy({ children: true }); this.bits = []; this.pool = []; }
}
