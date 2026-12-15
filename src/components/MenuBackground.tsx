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

    // The title is a failing neon tube and the room is lit by it: the grid and a cyan spill of
    // light rise and fall with it. Mostly steady with a faint hum, now and then a stutter.
    useEffect(() => {
        let timer = 0;
        const set = (level: number) => {
            if (gridRef.current) gridRef.current.style.opacity = String(0.3 + 0.4 * level);
            if (spillRef.current) spillRef.current.style.opacity = String(level);
            onFlickerRef.current?.(level);
        };
        const hum = () => {
            set(0.92 + Math.random() * 0.08);
            timer = window.setTimeout(Math.random() < 0.06 ? stutter : hum, 120 + Math.random() * 180);
        };
        const stutter = () => {
            const steps: [number, number][] = [];
            const flashes = 2 + Math.floor(Math.random() * 4);
            for (let i = 0; i < flashes; i++) steps.push([Math.random() * 0.3, 30 + Math.random() * 70], [0.7 + Math.random() * 0.3, 40 + Math.random() * 110]);
            if (Math.random() < 0.25) steps.push([0.08, 250 + Math.random() * 400]); // the tube nearly dies
            const run = (i: number) => {
                if (i >= steps.length) { hum(); return; }
                set(steps[i][0]);
                timer = window.setTimeout(() => run(i + 1), steps[i][1]);
            };
            run(0);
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
