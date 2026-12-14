import React, { useEffect, useState } from 'react';
import { StateManager, AppState } from '../core/StateManager';
import { EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';
import { WaveManager } from '../systems/WaveManager';
import { VirusSprite } from './VirusSprite';

const TypedLine: React.FC<{ text: string }> = ({ text }) => {
    const [shown, setShown] = useState(0);
    useEffect(() => {
        const timer = setInterval(() => setShown(n => {
            if (n >= text.length) clearInterval(timer);
            return Math.min(n + 1, text.length);
        }), 35);
        return () => clearInterval(timer);
    }, [text]);
    return <>&gt; {text.slice(0, shown)}<span className="haunt-cursor">_</span></>;
};

/** What the machine does to the player: corner messages, boss arrivals and a red pulse near the end. */
export const HauntLayer: React.FC<{ waveManager: WaveManager }> = ({ waveManager }) => {
    const [message, setMessage] = useState<{ text: string, id: number } | null>(null);
    const [arrival, setArrival] = useState<EnemyType[] | null>(null);
    const [bosses, setBosses] = useState<EnemyType[]>([]);
    const [health, setHealth] = useState<number | null>(null);
    const [integrity, setIntegrity] = useState(StateManager.instance.integrity);

    useEffect(() => {
        const s = StateManager.instance;
        let id = 0;
        const unsubs = [
            s.subscribe('log', (text: string) => setMessage({ text, id: ++id })),
            s.subscribe('boss', (types: EnemyType[]) => { setMessage(null); setArrival(types); setBosses(types); }),
            s.subscribe('integrity', setIntegrity),
            s.subscribe('state', state => {
                if (state !== AppState.GAME_WAVE) { setMessage(null); setArrival(null); setBosses([]); setHealth(null); }
            })
        ];
        return () => unsubs.forEach(fn => fn());
    }, []);

    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 7000);
        return () => clearTimeout(timer);
    }, [message]);

    useEffect(() => {
        if (!arrival) return;
        const timer = setTimeout(() => setArrival(null), 3800);
        return () => clearTimeout(timer);
    }, [arrival]);

    const inBossFight = bosses.length > 0;
    useEffect(() => {
        if (!inBossFight) return;
        const timer = setInterval(() => {
            const h = waveManager.getBossHealth();
            setHealth(h === null ? null : Math.ceil(h * 100));
        }, 100);
        return () => clearInterval(timer);
    }, [inBossFight, waveManager]);

    const names = bosses.map(b => VISUAL_REGISTRY[b].name).join(' + ');

    return (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 90, fontFamily: 'var(--terminal-font)' }}>
            {integrity <= 6 && <div className="haunt-danger" />}

            {message && (
                <div key={message.id} style={{ position: 'absolute', top: '0.8rem', left: '1rem', padding: '0.4rem 0.8rem', background: 'rgba(0,0,0,0.85)', border: '1px solid #00ff6655', color: '#00ff66', fontSize: '0.85rem' }}>
                    <TypedLine text={message.text} />
                </div>
            )}

            {inBossFight && health !== null && !arrival && (
                <div style={{ position: 'absolute', top: '0.6rem', left: '25%', width: '50%', textAlign: 'center' }}>
                    <div style={{ color: '#ff3300', fontSize: '0.9rem', fontWeight: 900, letterSpacing: '4px', textShadow: '0 0 4px #000, 0 0 4px #000' }}>{names}</div>
                    <div style={{ height: '0.9rem', border: '2px solid #ff3300', background: '#000', padding: '2px' }}>
                        <div style={{ height: '100%', width: `${health}%`, background: '#ff3300' }} />
                    </div>
                </div>
            )}

            {arrival && (
                <div className="haunt-arrival">
                    <div style={{ display: 'flex', gap: '3rem', justifyContent: 'center' }}>
                        {arrival.map(b => <VirusSprite key={b} type={b} size="11rem" />)}
                    </div>
                    <div style={{ color: '#ff3300', fontSize: '2.4rem', fontWeight: 900, letterSpacing: '8px', marginTop: '1rem' }}>{names}</div>
                    <div style={{ color: '#fff', fontSize: '1.1rem', marginTop: '0.6rem' }}>
                        <TypedLine text={VISUAL_REGISTRY[arrival[0]].boss!.taunt} />
                    </div>
                </div>
            )}
        </div>
    );
};
