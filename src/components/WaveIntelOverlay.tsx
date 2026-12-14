import React, { useState, useEffect } from 'react';
import { StateManager, AppState } from '../core/StateManager';
import { VirusSprite } from './VirusSprite';
import { EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';
import { LevelPlan } from '../core/Level';
import { AudioManager } from '../systems/AudioManager';

export interface IIntelWaveManager {
    plan: LevelPlan;
    confirmIntel(): void;
}

export const WaveIntelOverlay: React.FC<{ waveManager: IIntelWaveManager }> = ({ waveManager }) => {
    const [state, setState] = useState(StateManager.instance.currentState);

    useEffect(() => StateManager.instance.subscribe('state', setState), []);

    if (state !== AppState.WAVE_COMPLETED) return null;

    const s = StateManager.instance;
    const plan = waveManager.plan;
    const counts = new Map<EnemyType, number>();
    for (const group of plan.waves.flat()) counts.set(group.type, (counts.get(group.type) ?? 0) + group.count);

    // There is nothing to report before the first level, or straight after resuming.
    const hasReport = s.lastGrant > 0;

    return (
        <div className="intel-overlay" style={{
            position: 'absolute', inset: 0, zIndex: 40000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.85)', pointerEvents: 'auto'
        }}>
            <div className="terminal-box" style={{
                width: '40rem', background: 'rgba(0, 10, 25, 0.98)',
                border: '0.15rem solid var(--neon-cyan)', padding: '1.5rem',
                boxShadow: '0 0 60px rgba(0, 255, 255, 0.15)',
                display: 'flex', flexDirection: 'column', gap: '1.2rem'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ color: 'var(--neon-cyan)', fontSize: '0.7rem', fontWeight: 900, letterSpacing: '2px', opacity: 0.8 }}>
                        &gt; {hasReport ? `LEVEL ${plan.level - 1} CLEARED` : "MISSION BRIEFING"}
                    </div>
                    <button 
                        onClick={() => { AudioManager.getInstance().playUiClick(); s.abortSession(); }}
                        style={{ background: 'transparent', border: '1px solid #ff3300', color: '#ff3300', fontSize: '0.65rem', padding: '0.2rem 0.6rem', cursor: 'pointer' }}
                    >
                        [ ABORT_MISSION ]
                    </button>
                </div>

                {hasReport && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', border: '1px solid #222' }}>
                            <div style={{ fontSize: '0.55rem', color: '#666', marginBottom: '4px' }}>UNITS_PURGED</div>
                            <div style={{ fontSize: '1.2rem', color: '#fff', fontWeight: 900 }}>{s.wavePurgedCount}</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', border: '1px solid #222' }}>
                            <div style={{ fontSize: '0.55rem', color: '#666', marginBottom: '4px' }}>SAVINGS_CARRIED_OVER</div>
                            <div style={{ fontSize: '1.2rem', color: 'var(--neon-cyan)', fontWeight: 900 }}>+{s.lastBanked}c</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', border: '1px solid #222' }}>
                            <div style={{ fontSize: '0.55rem', color: '#666', marginBottom: '4px' }}>NO_DAMAGE_BONUS</div>
                            <div style={{ fontSize: '1.2rem', color: '#00ff66', fontWeight: 900 }}>+{s.lastPerfectBonus}c</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', border: '1px solid #222' }}>
                            <div style={{ fontSize: '0.55rem', color: '#666', marginBottom: '4px' }}>LEVEL_GRANT</div>
                            <div style={{ fontSize: '1.2rem', color: '#fff', fontWeight: 900 }}>+{s.lastGrant}c</div>
                        </div>
                    </div>
                )}

                <div>
                    <div style={{ color: 'var(--neon-cyan)', fontSize: '0.7rem', fontWeight: 900, letterSpacing: '2px', marginBottom: '0.8rem', opacity: 0.8 }}>
                        &gt; LEVEL {plan.level}: NEW MAP, {plan.waves.length} WAVES, {plan.totalEnemies} VIRUSES
                    </div>
                    {plan.bosses.length > 0 && (
                        <div style={{ color: '#ff3300', fontWeight: 900, fontSize: '1rem', letterSpacing: '2px', marginBottom: '0.8rem' }}>
                            !! BOSS LEVEL: {plan.bosses.map(b => VISUAL_REGISTRY[b].name).join(' + ')} !!
                        </div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                        {[...counts].map(([type, count]) => {
                            const cfg = VISUAL_REGISTRY[type];
                            if (!cfg) return null;
                            
                            return (
                                <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0,255,255,0.03)', padding: '10px', border: '1px solid #00ffff11' }}>
                                    <VirusSprite type={type} />
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        <span style={{ color: '#fff', fontSize: '0.7rem', fontWeight: 700 }}>{cfg.name}</span>
                                        <span style={{ color: '#aaa', fontSize: '0.6rem' }}>{cfg.trait}</span>
                                        <span style={{ color: 'var(--neon-cyan)', fontSize: '0.8rem', fontWeight: 900 }}>x{count}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <button 
                    className="blue-button" 
                    onClick={() => { AudioManager.getInstance().playUiClick(); waveManager.confirmIntel(); }}
                    style={{ height: '3.5rem', fontSize: '1.1rem', background: 'var(--neon-cyan)', color: '#000', fontWeight: 900, letterSpacing: '2px', border: 'none', cursor: 'pointer' }}
                >
                    {s.gameMode === 'HARDCORE' ? 'START_LEVEL' : 'BUILD_DEFENSES'}
                </button>
            </div>
        </div>
    );
};
