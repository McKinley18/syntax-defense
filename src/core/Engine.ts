import * as PIXI from 'pixi.js';

/** The playable map in stage units: 40 x 14 tiles of 40. */
export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 560;
/** Share of the screen height taken by the HUD bar (TacticalHUD's HUD_HEIGHT). */
export const HUD_SHARE = 160 / 720;

/**
 * CORE ENGINE: Authoritative Resurrection Protocol
 * THE FIX: Ensures PIXI renders correctly when re-mounting after a session exit.
 */
export class Engine {
    private static _instance: Engine | null = null;
    public app: PIXI.Application;
    private _initialized: boolean = false;
    private _initPromise: Promise<void> | null = null;
    private resizeListeners: (() => void)[] = [];

    private constructor() {
        this.app = new PIXI.Application();
    }

    public static get instance(): Engine {
        if (!Engine._instance) Engine._instance = new Engine();
        return Engine._instance;
    }

    public async init(container: HTMLElement) {
        if (this._initialized) {
            // RESURRECTION: Re-attach and force wake-up
            if (this.app.canvas.parentElement !== container) {
                container.appendChild(this.app.canvas);
            }
            this.app.resizeTo = container; // otherwise it keeps measuring the old, removed element
            this.app.stage.visible = true;
            this.app.stage.alpha = 1;
            this.app.ticker.start(); // Ensure engine is pumping
            this.resize();
            return;
        }

        if (this._initPromise) {
            await this._initPromise;
            if (this._initialized) await this.init(container);
            return;
        }

        this._initPromise = (async () => {
            try {
                await this.app.init({
                    background: '#000',
                    resizeTo: container,
                    antialias: true,
                    // Above 2x the extra pixels cost a lot and are hard to see.
                    resolution: Math.min(window.devicePixelRatio || 1, 2),
                    autoDensity: true,
                });

                container.appendChild(this.app.canvas);
                
                this.app.stage.alpha = 1;
                this.app.stage.visible = true;
                this.app.stage.eventMode = 'static';

                this._initialized = true;
                this.resize();
                window.addEventListener('resize', () => this.resize());
            } catch (e) {
                console.error("PIXI_INIT_ERROR", e);
                this._initPromise = null;
            }
        })();

        return this._initPromise;
    }

    /** The map area in screen pixels after the last resize. */
    public view = { scale: 1, x: 0, y: 0, width: 1600, height: 720 };

    /**
     * Square tiles on every screen: the map is scaled the same in both directions to fit the
     * space above the HUD bar, then centred. Spare space is filled by MapManager's backdrop grid.
     */
    public resize() {
        if (!this._initialized || !this.app.canvas.parentElement) return;

        const parent = this.app.canvas.parentElement;
        const width = parent.clientWidth;
        const height = parent.clientHeight;

        const fieldW = MAP_WIDTH, fieldH = MAP_HEIGHT;
        const hud = height * HUD_SHARE;
        const scale = Math.max(0.01, Math.min(width / fieldW, (height - hud) / fieldH));
        const x = (width - fieldW * scale) / 2;
        const y = Math.max(0, (height - hud - fieldH * scale) / 2);

        this.app.stage.scale.set(scale);
        this.app.stage.x = x;
        this.app.stage.y = y;
        this.view = { scale, x, y, width, height };

        this.resizeListeners.forEach(l => l());
    }

    public onResize(cb: () => void) {
        this.resizeListeners.push(cb);
        return () => { this.resizeListeners = this.resizeListeners.filter(l => l !== cb); };
    }
}
