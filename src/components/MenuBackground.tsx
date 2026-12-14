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
    const onFlickerRef = useRef(onSyncFlicker);
    useEffect(() => { onFlickerRef.current = onSyncFlicker; }, [onSyncFlicker]);

    // A short dip in brightness every few seconds, like a failing monitor.
    useEffect(() => {
        let timer = 0;
        const set = (alpha: number) => {
            if (gridRef.current) gridRef.current.style.opacity = String(alpha);
            onFlickerRef.current?.(alpha);
        };
        const wait = () => { timer = window.setTimeout(dip, 1500 + Math.random() * 9000); };
        const dip = () => {
            set(0.7);
            timer = window.setTimeout(() => { set(1); wait(); }, 30 + Math.random() * 50);
        };
        wait();
        return () => window.clearTimeout(timer);
    }, []);

    return (
        <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden', visibility: isVisible ? 'inherit' : 'hidden', maskImage: GLOW, WebkitMaskImage: GLOW }}>
            <div ref={gridRef} style={{
                position: 'absolute', left: '3.875vw', right: 0,
                top: 'calc((100vh - 45vw) / 2 - 20px)', bottom: 'calc((100vh - 45vw) / 2 - 20px)',
                backgroundImage: `repeating-linear-gradient(to right, ${LINE}), repeating-linear-gradient(to top, ${LINE})`
            }} />
        </div>
    );
};
