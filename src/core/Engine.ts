import * as PIXI from 'pixi.js';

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

    public resize() {
        if (!this._initialized || !this.app.canvas.parentElement) return;

        const parent = this.app.canvas.parentElement;
        const width = parent.clientWidth;
        const height = parent.clientHeight;

        const logicalW = 1600;
        const logicalH = 720;

        const scaleX = width / logicalW;
        const scaleY = height / logicalH;
        
        this.app.stage.scale.x = scaleX;
        this.app.stage.scale.y = scaleY;
        this.app.stage.x = 0;
        this.app.stage.y = 0;

        this.resizeListeners.forEach(l => l());
    }

    public onResize(cb: () => void) {
        this.resizeListeners.push(cb);
    }
}
