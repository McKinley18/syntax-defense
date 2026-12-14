import * as PIXI from 'pixi.js';
import { EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';
import { drawVirus } from './VirusArt';
import { TILE_SIZE } from '../systems/MapManager';
import { TowerType, TOWER_CONFIGS } from '../entities/Tower';

export class TextureGenerator {
    private static instance: TextureGenerator;
    public basePlateTexture!: PIXI.Texture;
    public enemyTextures: Map<EnemyType, [PIXI.Texture, PIXI.Texture]> = new Map();
    public towerChassisTextures: Map<TowerType, PIXI.Texture> = new Map();

    private projectileTextures: Map<TowerType, PIXI.Texture> = new Map();
    private isGenerated = false;

    private constructor() {}

    public static getInstance(): TextureGenerator {
        if (!TextureGenerator.instance) {
            TextureGenerator.instance = new TextureGenerator();
        }
        return TextureGenerator.instance;
    }

    /** Textures are built once and shared by every game session. */
    public generate(app: PIXI.Application) {
        if (this.isGenerated) return;
        this.isGenerated = true;

        const bake = (g: PIXI.Graphics) => {
            const texture = app.renderer.generateTexture(g);
            g.destroy();
            return texture;
        };
        // --- 1. REINFORCED BASE PLATE ---
        const bg = new PIXI.Graphics();
        const s = 18; 
        bg.poly([
            {x: -s, y: -s*0.4}, {x: -s*0.4, y: -s},
            {x: s*0.4, y: -s}, {x: s, y: -s*0.4},
            {x: s, y: s*0.4}, {x: s*0.4, y: s},
            {x: -s*0.4, y: s}, {x: -s, y: s*0.4}
        ]).fill({ color: 0x0a0a0a }).stroke({ width: 2, color: 0x333333 });
        bg.rect(-s*0.5, -s*0.5, s, s).stroke({ width: 1, color: 0x1a1a1a });
        this.basePlateTexture = bake(bg);

        // --- 2. UNIQUE CHASSIS ASSEMBLIES ---
        const towerTypes = [
            TowerType.PULSE_NODE, TowerType.ROCKET_BATTERY, TowerType.STASIS_FIELD,
            TowerType.PRISM_BEAM, TowerType.RAIL_CANNON, TowerType.VOID_PROJECTOR
        ];

        towerTypes.forEach(type => {
            const config = TOWER_CONFIGS[type];
            const g = new PIXI.Graphics();
            const color = config.color;
            const cs = 16;

            switch(type) {
                case TowerType.PULSE_NODE:
                    for(let x of [-6, 6]) {
                        g.rect(x-2, -cs*1.8, 4, cs*1.6).fill(0x1a1a1a).stroke({ width: 1.5, color });
                        g.rect(x-3, -cs*2.0, 6, 3).fill(color);
                    }
                    g.circle(0, 0, 6).fill(0x111111).stroke({ width: 2, color: 0x444444 });
                    break;
                case TowerType.ROCKET_BATTERY:
                    // Quad Rocket Pod
                    g.rect(-10, -12, 20, 14).fill(0x1a1a1a).stroke({ width: 2, color: 0x444444 });
                    for(let x of [-6, -2, 2, 6]) {
                        g.circle(x, -8, 2).fill(color);
                    }
                    g.rect(-4, -4, 8, 8).fill(0x222222).stroke({ width: 1, color });
                    break;
                case TowerType.STASIS_FIELD:
                    // Crystalline Dish
                    g.circle(0, 0, cs*1.2).stroke({ width: 2, color, alpha: 0.6 });
                    for(let i=0; i<6; i++) {
                        const rot = (Math.PI/3) * i;
                        g.moveTo(0, 0).lineTo(Math.cos(rot)*cs, Math.sin(rot)*cs).stroke({ width: 1.5, color });
                    }
                    g.circle(0, 0, 5).fill(0xffffff).stroke({ width: 1, color });
                    break;
                case TowerType.PRISM_BEAM:
                    g.poly([{x:0, y:-cs*2.2}, {x:12, y:0}, {x:-12, y:0}]).fill(0x1a1a1a).stroke({ width: 2, color });
                    g.circle(0, -cs*1.2, 6).fill({ color, alpha: 0.5 }).stroke({ width: 1, color: 0xffffff });
                    break;
                case TowerType.RAIL_CANNON:
                    for(let x of [-4, 4]) {
                        g.rect(x-1, -cs*2.8, 2, cs*2.6).fill(0x050505).stroke({ width: 2, color });
                    }
                    g.rect(-8, -4, 16, 8).fill(0x111111).stroke({ width: 1, color: 0x444444 });
                    break;
                case TowerType.VOID_PROJECTOR:
                    for(let rot of [Math.PI/4, 3*Math.PI/4, 5*Math.PI/4, 7*Math.PI/4]) {
                        g.rect(Math.cos(rot)*10 - 2, Math.sin(rot)*10 - 2, 4, 12).fill(0x222222).stroke({ width: 1, color });
                    }
                    g.circle(0, 0, 8).fill(0x000000).stroke({ width: 2, color });
                    g.circle(0, 0, 4).fill(color);
                    break;
            }
            this.towerChassisTextures.set(type, bake(g));
        });

        // --- 3. ENEMY TEXTURES (pixel art, two frames) ---
        for (const type of Object.keys(VISUAL_REGISTRY).map(Number) as EnemyType[]) {
            const pixel = VISUAL_REGISTRY[type].boss ? 4.5 : 2.2;
            const frames = ([0, 1] as const).map(frame => {
                const g = new PIXI.Graphics();
                drawVirus(type, frame, VISUAL_REGISTRY[type].color, (x, y, w, colour) => {
                    g.rect(x * pixel, y * pixel, w * pixel, pixel).fill(colour);
                });
                return bake(g);
            });
            this.enemyTextures.set(type, frames as [PIXI.Texture, PIXI.Texture]);
        }

        // --- 4. PROJECTILE TEXTURES ---
        towerTypes.forEach(type => {
            const color = TOWER_CONFIGS[type].color;
            const g = new PIXI.Graphics();
            switch (type) {
                case TowerType.ROCKET_BATTERY:
                    g.rect(-4, -2, 8, 4).fill(0x333333);
                    g.rect(4, -1, 2, 2).fill(color);
                    g.circle(-4, 0, 2).fill(0xff6600);
                    break;
                case TowerType.STASIS_FIELD:
                    g.circle(0, 0, 4).fill({ color, alpha: 0.5 }).stroke({ width: 1, color: 0xffffff });
                    break;
                case TowerType.RAIL_CANNON:
                    g.rect(-6, -1, 12, 2).fill(color);
                    break;
                default:
                    g.circle(0, 0, 3).fill(color);
            }
            this.projectileTextures.set(type, bake(g));
        });
    }

    public getTowerBaseTexture(): PIXI.Texture { return this.basePlateTexture; }
    public getTowerChassisTexture(type: TowerType): PIXI.Texture { return this.towerChassisTextures.get(type)!; }
    public getProjectileTexture(type: TowerType): PIXI.Texture { return this.projectileTextures.get(type)!; }
    public getEnemyTextures(type: EnemyType): [PIXI.Texture, PIXI.Texture] { return this.enemyTextures.get(type)!; }
    
    public getGridTexture(app: PIXI.Application): PIXI.Texture {
        const g = new PIXI.Graphics();
        g.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: 0x000000, alpha: 0 });
        g.moveTo(0, 0).lineTo(TILE_SIZE, 0).moveTo(0, 0).lineTo(0, TILE_SIZE);
        g.stroke({ width: 1.5, color: 0x00ffff, alpha: 0.3 }); 
        return app.renderer.generateTexture(g);
    }
}
