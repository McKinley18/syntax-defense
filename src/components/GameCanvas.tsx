import React, { useEffect, useRef, useState } from 'react';
import { TowerPanel } from './TowerPanel';
import { Engine, MAP_WIDTH, MAP_HEIGHT } from '../core/Engine';
import { MapManager } from '../systems/MapManager';
import { TowerManager } from '../systems/TowerManager';
import { InputManager } from '../systems/InputManager';
import { PathManager } from '../systems/PathManager';
import { WaveManager } from '../systems/WaveManager';
import { TextureGenerator } from '../utils/TextureGenerator';
import { Kernel } from '../entities/Kernel';
import { Effects } from '../systems/Effects';
import { HauntLayer } from './HauntLayer';
import { TacticalHUD } from './TacticalHUD';
import { TutorialOverlay } from './TutorialOverlay';
import { WaveIntelOverlay } from './WaveIntelOverlay';
import { PauseMenu } from './PauseMenu';
import { StateManager, AppState } from '../core/StateManager';
import * as PIXI from 'pixi.js';

const MAX_STEP = 2; // frames per simulation step

export const GameCanvas = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isReady, setIsReady] = useState(false);
    const [isPaused, setIsPaused] = useState(StateManager.instance.isPaused);
    
    const shakeIntensity = useRef(0);
    const tickerRef = useRef<((t: PIXI.Ticker) => void) | null>(null);

    const systemsRef = useRef<{
        towerManager: TowerManager,
        waveManager: WaveManager,
        kernel: Kernel
    } | null>(null);

    useEffect(() => {
        const handleShake = (e: any) => { shakeIntensity.current = e.detail; };
        window.addEventListener('syndef-shake', handleShake);
        
        const unsub = StateManager.instance.subscribe('isPaused', (val) => {
            setIsPaused(val);
            // AUTHORITATIVE TICKER CONTROL: Handle pause outside the ticker loop
            const app = Engine.instance.app;
            if (app) {
                if (val) app.ticker.stop();
                else app.ticker.start();
            }
        });

        return () => {
            unsub();
            window.removeEventListener('syndef-shake', handleShake);
        };
    }, []);

    useEffect(() => {
        let isMounted = true;
        let cleanup: (() => void) | null = null;

        const setup = async () => {
            try {
                if (!containerRef.current) return;
                const engine = Engine.instance;
                await engine.init(containerRef.current);
                if (!isMounted) return;

                const app = engine.app;
                if (!app) return;
                
                TextureGenerator.getInstance().generate(app);

                const pathManager = new PathManager();
                const mapManager = new MapManager();
                const effects = new Effects();
                const towerManager = new TowerManager(effects);
                const kernel = new Kernel();
                const waveManager = new WaveManager(mapManager, towerManager, pathManager, kernel, effects);
                const inputManager = new InputManager(app, towerManager);

                app.stage.removeChildren();
                app.stage.addChild(
                    mapManager.getContainer(),
                    waveManager.getContainer(),
                    kernel.container,
                    towerManager.getProjectileContainer(),
                    towerManager.getContainer(),
                    effects.container
                );
                app.stage.hitArea = new PIXI.Rectangle(0, 0, MAP_WIDTH, MAP_HEIGHT);

                // Grid around the map, redrawn whenever the screen changes shape.
                const fitBackdrop = () => {
                    const v = engine.view;
                    mapManager.setScreenScale(v.scale);
                    mapManager.drawBackdrop(-v.x / v.scale, -v.y / v.scale, (v.width - v.x) / v.scale, (v.height - v.y) / v.scale);
                };
                const stopFit = engine.onResize(fitBackdrop);

                systemsRef.current = { towerManager, waveManager, kernel };
                cleanup = () => {
                    stopFit();
                    inputManager.destroy();
                    waveManager.destroy();
                    towerManager.destroy();
                    effects.destroy();
                    kernel.container.destroy({ children: true });
                    mapManager.getContainer().destroy({ children: true });
                };

                const masterTicker = (ticker: PIXI.Ticker) => {
                    if (!isMounted) return;

                    // 1. SCREEN SHAKE
                    if (shakeIntensity.current > 0) {
                        const sx = (Math.random() - 0.5) * shakeIntensity.current;
                        const sy = (Math.random() - 0.5) * shakeIntensity.current;
                        if (containerRef.current) containerRef.current.style.transform = `translate(${sx}px, ${sy}px)`;
                        shakeIntensity.current *= 0.9; 
                        if (shakeIntensity.current < 0.1) {
                            shakeIntensity.current = 0;
                            if (containerRef.current) containerRef.current.style.transform = '';
                        }
                    }

                    // 2. SYSTEMS UPDATE (Only runs when ticker is started)
                    // Long frames and 2X speed are split into small steps, so the game
                    // plays the same at any speed or frame rate.
                    let remaining = ticker.deltaTime * StateManager.instance.gameSpeed;
                    while (remaining > 0.0001 && StateManager.instance.currentState !== AppState.GAME_OVER) {
                        const step = Math.min(remaining, MAX_STEP);
                        remaining -= step;
                        waveManager.update(step);
                        towerManager.update(step, waveManager.enemies);
                        effects.update(step);
                    }
                    towerManager.updatePreview();
                    kernel.update(ticker.deltaTime);
                    mapManager.setCorruption(1 - StateManager.instance.integrity / StateManager.instance.maxIntegrity);
                };

                tickerRef.current = masterTicker;
                app.ticker.add(masterTicker);
                
                // Set initial pause state correctly
                if (StateManager.instance.isPaused) app.ticker.stop();
                else app.ticker.start();
                
                engine.resize(); 
                setIsReady(true);
            } catch (err) {
                console.error("TACTICAL_INIT_CRASH", err);
                setIsReady(true);
            }
        };

        setup();
        return () => { 
            isMounted = false; 
            const app = Engine.instance.app;
            if (app) {
                if (tickerRef.current) app.ticker.remove(tickerRef.current);
                app.ticker.stop();
                app.stage.removeChildren();
            }
            cleanup?.();
            systemsRef.current = null;
        };
    }, []);

    const startWave = () => {
        if (systemsRef.current) {
            const state = StateManager.instance.currentState;
            if (state === AppState.GAME_PREP || state === AppState.WAVE_PREP) systemsRef.current.waveManager.startLevel();
            else if (state === AppState.WAVE_COMPLETED) systemsRef.current.waveManager.confirmIntel();
        }
    };

    return (
        <div className="tactical-theater" style={{ width: '100%', height: '100%', position: 'relative', backgroundColor: '#050505' }}>
            <div ref={containerRef} id="canvas-container" style={{ width: '100%', height: '100%', display: 'block', transition: 'transform 0.05s linear' }} />
            {isReady && (
                <>
                    <TacticalHUD onStartWave={startWave} waveManager={systemsRef.current?.waveManager} towerManager={systemsRef.current?.towerManager} />
                    {systemsRef.current && <TowerPanel towerManager={systemsRef.current.towerManager} />}
                    {systemsRef.current && <HauntLayer waveManager={systemsRef.current.waveManager} />}
                    {systemsRef.current && <TutorialOverlay towerManager={systemsRef.current.towerManager} />}
                    {systemsRef.current && <WaveIntelOverlay waveManager={systemsRef.current.waveManager} />}
                    {isPaused && (
                        <PauseMenu onResume={() => { StateManager.instance.isPaused = false; setIsPaused(false); }} />
                    )}
                </>
            )}
        </div>
    );
};
