import React, { useState, useEffect } from 'react';
import { StateManager, AppState } from '../core/StateManager';
import { VirusSprite } from './VirusSprite';
import { EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';
import { TowerManager } from '../systems/TowerManager';

type Step = 'WELCOME' | 'PLACE' | 'UPGRADE' | 'RULES' | 'START';

const KernelIcon = () => (
    <svg viewBox="0 0 40 40" width="32" height="32">
        <circle cx="20" cy="20" r="10" stroke="var(--neon-cyan)" fill="none" strokeWidth="2" />
        <circle cx="20" cy="20" r="4" fill="var(--neon-cyan)" />
        <ellipse cx="20" cy="20" rx="18" ry="6" stroke="var(--neon-cyan)" fill="none" strokeWidth="1" strokeOpacity="0.5" />
        <ellipse cx="20" cy="20" rx="6" ry="18" stroke="var(--neon-cyan)" fill="none" strokeWidth="1" strokeOpacity="0.5" />
    </svg>
);

/** Shown once, on a new player's first level. The prep clock waits until it is finished. */
export const TutorialOverlay: React.FC<{ towerManager: TowerManager }> = ({ towerManager }) => {
    const [step, setStep] = useState<Step | null>(() => {
        const s = StateManager.instance;
        return !s.prefs.hasSeenTutorial && s.currentLevel === 1 && s.currentState === AppState.GAME_PREP ? 'WELCOME' : null;
    });

    const isOpen = step !== null;
    useEffect(() => {
        if (!isOpen) return;
        StateManager.instance.isTutorialActive = true;
        return () => { StateManager.instance.isTutorialActive = false; };
    }, [isOpen]);

    const finish = () => {
        StateManager.instance.setPrefs({ hasSeenTutorial: true });
        setStep(null);
    };

    // Move on as soon as the player does what the step asks.
    useEffect(() => {
        if (step === null) return;
        const s = StateManager.instance;
        const unsubs = [
            s.subscribe('state', state => { if (state === AppState.GAME_WAVE) finish(); }),
            s.subscribe('credits', () => { if (step === 'PLACE' && towerManager.towers.length > 0) setStep('UPGRADE'); })
        ];
        return () => unsubs.forEach(fn => fn());
    }, [step, towerManager]);

    if (step === null) return null;

    const data: { title: string, body: string, btn: string | null, next?: Step, pos: 'center' | 'top', icon?: React.ReactNode } = {
        WELCOME: {
            title: "KERNEL UNDER ATTACK",
            body: "Viruses enter on the left and follow the path to the Kernel on the right. Stop them before they reach it.",
            btn: "CONTINUE", next: 'PLACE' as Step, pos: 'center' as const, icon: <KernelIcon />
        },
        PLACE: {
            title: "PLACE A TOWER",
            body: "Click PULSE_NODE at the bottom of the screen, then click a grid square beside the path. Right-click or Esc cancels.",
            btn: null, pos: 'top' as const
        },
        UPGRADE: {
            title: "UPGRADE AND SELL",
            body: "Click a placed tower to upgrade it, change what it targets, or sell it for 75% of its cost. Towers have 3 tiers.",
            btn: "CONTINUE", next: 'RULES' as Step, pos: 'center' as const
        },
        RULES: {
            title: "EVERY LEVEL IS NEW",
            body: "Each level has a new random map and new viruses, so you rebuild with fresh credits. Later levels bring more waves and more viruses, and every 10th level has a boss. Each virus always has the same health. You lose if 20 get through.",
            btn: "CONTINUE", next: 'START' as Step, pos: 'center' as const,
            icon: (
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '8px 0' }}>
                    {Object.keys(VISUAL_REGISTRY).filter(type => !VISUAL_REGISTRY[Number(type) as EnemyType].boss).map(type => (
                        <VirusSprite key={type} type={Number(type) as EnemyType} />
                    ))}
                </div>
            )
        },
        START: {
            title: "READY",
            body: "Spend the rest of your credits, then click START_LEVEL at the bottom left.",
            btn: null, pos: 'top' as const
        }
    }[step];

    const handleNext = () => { if (data.next) setStep(data.next); };

    return (
        <div className="tutorial-ui-layer" style={{
            position: 'absolute', inset: 0, zIndex: 50000,
            display: 'flex', alignItems: data.pos === 'top' ? 'flex-start' : 'center', justifyContent: 'center',
            paddingTop: data.pos === 'top' ? '2rem' : '0',
            backgroundColor: data.pos === 'top' ? 'transparent' : 'rgba(0,0,0,0.7)',
            pointerEvents: 'none'
        }}>
            <div className="terminal-box" style={{
                width: '90%', maxWidth: '32rem', background: 'rgba(0, 10, 25, 0.98)',
                border: '0.15rem solid var(--neon-cyan)', padding: '1.5rem',
                boxShadow: '0 0 40px rgba(0, 255, 255, 0.3)',
                display: 'flex', flexDirection: 'column', gap: '1rem',
                // The banner must not block clicks on the map behind it.
                pointerEvents: data.pos === 'top' ? 'none' : 'auto', position: 'relative'
            }}>
                <div style={{ color: 'var(--neon-cyan)', fontSize: '1rem', fontWeight: 900, borderBottom: '1px solid rgba(0,255,255,0.2)', paddingBottom: '0.5rem', letterSpacing: '2px' }}>
                    {data.title}
                </div>
                {data.icon && <div style={{ display: 'flex', justifyContent: 'center' }}>{data.icon}</div>}
                <div style={{ color: '#fff', fontSize: '0.85rem', lineHeight: 1.5, fontFamily: 'monospace' }}>
                    {data.body}
                </div>
                <button onClick={finish} style={{ position: 'absolute', top: '0.8rem', right: '1rem', background: 'transparent', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '0.75rem', pointerEvents: 'auto' }}>
                    SKIP
                </button>
                {data.btn ? (
                    <button className="blue-button" onClick={handleNext} style={{ height: '2.8rem', fontSize: '0.9rem', marginTop: '0.5rem', background: 'var(--neon-cyan)', color: '#000' }}>
                        {data.btn}
                    </button>
                ) : (
                    <div style={{ color: 'var(--neon-cyan)', fontSize: '0.7rem', textAlign: 'center', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px', animation: 'blink 1s infinite' }}>
                        Waiting for Operator action...
                    </div>
                )}
            </div>
        </div>
    );
};
