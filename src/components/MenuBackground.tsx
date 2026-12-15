import React, { useEffect, useRef } from 'react';

interface MenuBackgroundProps {
    onSyncFlicker?: (alpha: number) => void;
    isVisible?: boolean;
}

const GLOW = 'radial-gradient(circle 55vw at 50% 32%, #000 0%, rgba(0, 0, 0, 0.6) 30%, transparent 100%)';
const LINE = 'rgba(0, 255, 255, 0.6) 0 1px, transparent 1px 2.5vw';

/**
 * MENU BACKGROUND: the glowing grid, drawn in CSS.
 * It must not create its own PIXI.Application. Destroying a second one breaks objects
 * that Pixi shares with the game, and the next game then fails to draw.
 */
export const MenuBackground: React.FC<MenuBackgroundProps> = ({ onSyncFlicker, isVisible = true }) => {
    const gridRef = useRef<HTMLDivElement>(null);
    const spillRef = useRef<HTMLDivElement>(null);
    const onFlickerRef = useRef(onSyncFlicker);
    useEffect(() => { onFlickerRef.current = onSyncFlicker; }, [onSyncFlicker]);

    // The title is an ageing neon tube and the room is lit by it: the grid and a cyan spill of
    // light rise and fall with it. Almost always steady with a faint mains shimmer. Every 12 to
    // 30 seconds it falters: a single blink, a struggle of fast flickers, or now and then a full
    // drop-out that takes a few tries to strike again and warms back up.
    useEffect(() => {
        let timer = 0;
        const set = (level: number) => {
            if (gridRef.current) gridRef.current.style.opacity = String(0.3 + 0.4 * level);
            if (spillRef.current) spillRef.current.style.opacity = String(level);
            onFlickerRef.current?.(level);
        };
        const rand = (a: number, b: number) => a + Math.random() * (b - a);
        let nextFault = performance.now() + rand(6000, 14000);
        const play = (steps: [number, number][]) => {
            const run = (i: number) => {
                if (i >= steps.length) { nextFault = performance.now() + rand(12000, 30000); hum(); return; }
                set(steps[i][0]);
                timer = window.setTimeout(() => run(i + 1), steps[i][1]);
            };
            run(0);
        };
        const fault = () => {
            const r = Math.random();
            if (r < 0.45) {
                play([[rand(0.1, 0.3), rand(35, 70)], [1, 0]]); // one blink
            } else if (r < 0.85) {
                const steps: [number, number][] = [];
                const n = 3 + Math.floor(Math.random() * 4);
                for (let i = 0; i < n; i++) steps.push([rand(0.05, 0.4), rand(20, 60)], [rand(0.7, 1), rand(25, 90)]);
                steps.push([1.05, 60], [1, 0]); // re-strikes slightly bright
                play(steps);
            } else {
                const steps: [number, number][] = [[rand(0.02, 0.08), rand(400, 900)]];
                for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) steps.push([rand(0.6, 0.9), rand(25, 45)], [0.04, rand(80, 220)]);
                for (const l of [0.45, 0.6, 0.75, 0.88, 1]) steps.push([l, 70]); // warms back up
                play(steps);
            }
        };
        const hum = () => {
            set(0.965 + Math.random() * 0.035);
            timer = window.setTimeout(performance.now() > nextFault ? fault : hum, rand(90, 170));
        };
        timer = window.setTimeout(hum, 400);
        return () => window.clearTimeout(timer);
    }, []);

    return (
        <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden', visibility: isVisible ? 'inherit' : 'hidden', maskImage: GLOW, WebkitMaskImage: GLOW }}>
            <div ref={gridRef} style={{
                position: 'absolute', left: '3.875vw', right: 0,
                top: 'calc((var(--app-h, 100vh) - 45vw) / 2 - 20px)', bottom: 'calc((var(--app-h, 100vh) - 45vw) / 2 - 20px)',
                backgroundImage: `repeating-linear-gradient(to right, ${LINE}), repeating-linear-gradient(to top, ${LINE})`,
                opacity: 0.65
            }} />
            {/* Light thrown by the title onto the room */}
            <div ref={spillRef} style={{
                position: 'absolute', inset: 0, opacity: 0.95,
                background: 'radial-gradient(ellipse 60vw 45% at 50% 22%, rgba(0, 255, 255, 0.16) 0%, rgba(0, 120, 255, 0.05) 45%, transparent 75%)'
            }} />
        </div>
    );
};
