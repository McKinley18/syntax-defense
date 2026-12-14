import React, { useEffect, useState } from 'react';
import { StateManager, AppState } from '../core/StateManager';
import { GAME_OVER_MESSAGES } from '../core/Messages';
import { AudioManager } from '../systems/AudioManager';
import { VirusSprite } from './VirusSprite';
import { EnemyType } from '../VisualRegistry';

const hex = () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0');

/** The crash screen: a memory dump of the machine that just died. */
export const GameOver: React.FC = () => {
    const s = StateManager.instance;
    const [message] = useState(() => GAME_OVER_MESSAGES[Math.floor(Math.random() * GAME_OVER_MESSAGES.length)]);
    const [dump] = useState(() => Array.from({ length: 6 }, () => `${hex()}:${hex()}  ` + Array.from({ length: 8 }, hex).join(' ')));
    useEffect(() => AudioManager.getInstance().playGameOver(), []);

    const restart = () => {
        s.resetSession(s.gameMode);
        s.transitionTo(s.gameMode === 'HARDCORE' ? AppState.WAVE_COMPLETED : AppState.GAME_PREP);
    };
    const button: React.CSSProperties = { background: 'transparent', color: '#ff3300', border: '2px solid #ff3300', padding: '0.8rem 1.6rem', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1rem', fontWeight: 900 };

    return (
        <div style={{ width: '100%', height: '100%', background: '#0a0000', color: '#ff3300', fontFamily: 'var(--terminal-font)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.2rem', textAlign: 'center' }}>
            <VirusSprite type={EnemyType.STRIDER} size="9rem" />
            <div style={{ fontSize: '2.2rem', fontWeight: 900, letterSpacing: '6px' }}>*** KERNEL PANIC ***</div>
            <div style={{ color: '#fff', fontSize: '1.1rem' }}>{message}</div>
            <pre style={{ margin: 0, fontSize: '0.8rem', color: '#aa3322', fontFamily: 'inherit' }}>{dump.join('\n')}</pre>
            <div style={{ color: '#fff', fontSize: '1rem' }}>
                LEVEL REACHED: {s.currentLevel} &nbsp;|&nbsp; VIRUSES DESTROYED: {s.totalPurged}
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
                <button onClick={restart} style={{ ...button, background: '#ff3300', color: '#000' }}>TRY AGAIN</button>
                <button onClick={() => s.transitionTo(AppState.MAIN_MENU)} style={button}>REBOOT</button>
            </div>
        </div>
    );
};
