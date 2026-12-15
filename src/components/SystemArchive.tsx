import React, { useState, useEffect, useRef } from 'react';
import { VirusSprite } from './VirusSprite';
import { StateManager, AppState } from '../core/StateManager';
import { MenuBackground } from './MenuBackground';
import { AudioManager } from '../systems/AudioManager';
import { VISUAL_REGISTRY, EnemyType } from '../VisualRegistry';
import { TOWER_CONFIGS, TowerType } from '../entities/Tower';

// --- NEURAL DECRYPTION COMPONENT ---
const DecryptedText: React.FC<{ text: string, speed?: number, delay?: number }> = ({ text, speed = 40, delay = 0 }) => {
    const [display, setDisplay] = useState("");
    const [isDecrypted, setIsDecrypted] = useState(false);
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$#@&%*";

    useEffect(() => {
        let i = 0;
        let timer: any;
        const wait = setTimeout(() => {
            timer = setInterval(() => {
                if (i < text.length) {
                    setDisplay(prev => {
                        const scrambled = text.split('').map((c, idx) => {
                            if (idx < i) return c;
                            if (c === ' ') return ' ';
                            return chars[Math.floor(Math.random() * chars.length)];
                        }).join('');
                        return scrambled;
                    });
                    i++;
                } else {
                    setDisplay(text);
                    setIsDecrypted(true);
                    clearInterval(timer);
                }
            }, speed);
        }, delay);

        return () => { clearTimeout(wait); clearInterval(timer); };
    }, [text]);

    return <span style={{ opacity: isDecrypted ? 1 : 0.8 }}>{display}</span>;
};

// --- STABLE CSS-BASED ICON COMPONENT ---
const TechIcon: React.FC<{ label: string, color: string }> = ({ label, color }) => (
    <div style={{ 
        width: '2.5rem', height: '2.5rem', border: `1px solid ${color}`, 
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.6rem', color: color, fontWeight: 900, position: 'relative',
        background: 'rgba(0,0,0,0.5)', flexShrink: 0
    }}>
        <div style={{ position: 'absolute', inset: '2px', border: `1px solid ${color}33` }} />
        {label.substring(0, 1)}
    </div>
);

const TurretIcon: React.FC<{ type: TowerType, color: string }> = ({ type, color }) => {
    switch(type) {
        case TowerType.PULSE_NODE: return (
            <svg viewBox="0 0 40 40" width="40" height="40">
                <rect x="12" y="10" width="4" height="20" fill={color} />
                <rect x="24" y="10" width="4" height="20" fill={color} />
                <circle cx="20" cy="20" r="6" fill="#111" stroke="#444" strokeWidth="2" />
            </svg>
        );
        case TowerType.ROCKET_BATTERY: return (
            <svg viewBox="0 0 40 40" width="40" height="40">
                <rect x="10" y="10" width="20" height="15" fill="#1a1a1a" stroke={color} strokeWidth="2" />
                <circle cx="15" cy="17" r="2" fill={color} />
                <circle cx="25" cy="17" r="2" fill={color} />
            </svg>
        );
        case TowerType.STASIS_FIELD: return (
            <svg viewBox="0 0 40 40" width="40" height="40">
                <circle cx="20" cy="20" r="15" fill="none" stroke={color} strokeWidth="2" strokeDasharray="3 3" />
                <circle cx="20" cy="20" r="8" fill="none" stroke={color} strokeWidth="3" />
                <circle cx="20" cy="20" r="4" fill="#fff" />
            </svg>
        );
        case TowerType.PRISM_BEAM: return (
            <svg viewBox="0 0 40 40" width="40" height="40">
                <path d="M20 5 L32 30 H8 Z" fill="#1a1a1a" stroke={color} strokeWidth="2" />
                <circle cx="20" cy="18" r="5" fill={color} opacity="0.6" />
            </svg>
        );
        case TowerType.RAIL_CANNON: return (
            <svg viewBox="0 0 40 40" width="40" height="40">
                <rect x="16" y="5" width="2" height="30" fill={color} />
                <rect x="22" y="5" width="2" height="30" fill={color} />
                <rect x="12" y="20" width="16" height="6" fill="#111" stroke="#444" strokeWidth="1" />
            </svg>
        );
        case TowerType.VOID_PROJECTOR: return (
            <svg viewBox="0 0 40 40" width="40" height="40">
                <path d="M20 5 L35 20 L20 35 L5 20 Z" fill="none" stroke={color} strokeWidth="2" />
                <circle cx="20" cy="20" r="6" fill="#000" stroke={color} strokeWidth="2" />
                <circle cx="20" cy="20" r="3" fill={color} />
            </svg>
        );
        default: return null;
    }
};

const DefenseProtocol: React.FC<{ type: TowerType }> = ({ type }) => {
    const cfg = TOWER_CONFIGS[type];
    const color = `#${cfg.color.toString(16).padStart(6, '0')}`;
    // Turret files open in order, as the player reaches each turret's level.
    if (StateManager.instance.highestLevel < cfg.unlockLevel) return (
        <div style={{ padding: '1.2rem', border: '1px solid #222', background: 'rgba(255,255,255,0.01)' }}>
            <div style={{ display: 'flex', gap: '1.2rem', alignItems: 'center' }}>
                <div style={{ width: '3rem', height: '3rem', background: '#000', border: '1px solid #222', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333', fontWeight: 900 }}>?</div>
                <div>
                    <div style={{ color: '#444', fontSize: '0.9rem', fontWeight: 900 }}>ENCRYPTED_PROTOCOL</div>
                    <div style={{ color: '#555', fontSize: '0.6rem', fontWeight: 'bold' }}>DECRYPTS AT LEVEL {cfg.unlockLevel}</div>
                </div>
            </div>
        </div>
    );

    return (
        <div style={{ padding: '1.2rem', border: '1px solid #00ffff33', background: 'rgba(0,255,255,0.05)' }}>
            <div style={{ display: 'flex', gap: '1.2rem', alignItems: 'center', marginBottom: '1rem' }}>
                <div style={{ width: '3rem', height: '3rem', background: '#000', border: '1px solid #00ffff33', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <TurretIcon type={type} color={color} />
                </div>
                <div>
                    <div style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 900 }}>{cfg.name}_PROTOCOL</div>
                    <div style={{ color: color, fontSize: '0.6rem', fontWeight: 'bold' }}>UNLOCK_LEVEL: {cfg.unlockLevel}</div>
                </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                <div style={{ padding: '0.6rem', background: 'rgba(0,0,0,0.3)', border: '1px solid #222' }}>
                    <div style={{ fontSize: '0.55rem', color: '#666' }}>LETHALITY</div>
                    <div style={{ fontSize: '0.8rem', color: '#fff' }}>{cfg.damage} PER SHOT</div>
                </div>
                <div style={{ padding: '0.6rem', background: 'rgba(0,0,0,0.3)', border: '1px solid #222' }}>
                    <div style={{ fontSize: '0.55rem', color: '#666' }}>NETWORK_RADIUS</div>
                    <div style={{ fontSize: '0.8rem', color: '#fff' }}>{cfg.range}x NODE</div>
                </div>
            </div>

            <div style={{ marginTop: '0.8rem', padding: '0.5rem', background: 'rgba(0,255,255,0.05)', borderLeft: '2px solid var(--neon-cyan)' }}>
                <div style={{ fontSize: '0.55rem', color: 'var(--neon-cyan)', fontWeight: 900, marginBottom: '2px' }}>TACTICAL_SYNERGY</div>
                <div style={{ fontSize: '0.65rem', color: '#aaa' }}>{cfg.effect}</div>
            </div>
        </div>
    );
};

const ThreatVector: React.FC<{ enemyType: EnemyType, weak: string }> = ({ enemyType, weak }) => {
    const isDiscovered = StateManager.instance.isDiscovered(enemyType);
    const cfg = VISUAL_REGISTRY[enemyType];
    const color = `#${cfg.color.toString(16).padStart(6, '0')}`;

    return (
        <div style={{ padding: '1.2rem', border: `1px solid ${isDiscovered ? '#00ffff33' : '#222'}`, background: isDiscovered ? 'rgba(0,255,255,0.05)' : 'rgba(255,255,255,0.01)', position: 'relative' }}>
            <div style={{ display: 'flex', gap: '1.2rem', alignItems: 'center' }}>
                <div style={{ width: '3rem', height: '3rem', background: '#000', border: '1px solid #333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <VirusSprite type={enemyType} size={40} hidden={!isDiscovered} />
                </div>
                <div>
                    <div style={{ color: isDiscovered ? '#fff' : '#444', fontSize: '0.9rem', fontWeight: 900, marginBottom: '0.2rem' }}>
                        {isDiscovered ? cfg.name : 'ENCRYPTED_SIGNATURE'}
                    </div>
                    <div style={{ color: isDiscovered ? '#00ff66' : '#222', fontSize: '0.6rem', fontWeight: 'bold' }}>CLASS: {isDiscovered ? (cfg.boss ? 'BOSS' : 'VIRUS') : '???'}</div>
                </div>
            </div>
            
            {isDiscovered ? (
                <>
                    <div style={{ marginTop: '1rem', padding: '0.6rem', background: 'rgba(0,0,0,0.3)', fontSize: '0.7rem', color: '#aaa', lineHeight: '1.4' }}>
                        <DecryptedText text={cfg.trait} speed={20} />
                    </div>
                    <div style={{ marginTop: '0.5rem', fontSize: '0.65rem', color: '#ff3300', fontWeight: 900 }}>
                        WEAKNESS: <span style={{ color: '#fff', fontWeight: 400 }}>{weak}</span>
                    </div>
                    <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <div style={{ fontSize: '0.55rem', color: '#666' }}>VELOCITY: <span style={{ color: '#aaa' }}>{cfg.speed}x</span></div>
                        <div style={{ fontSize: '0.55rem', color: '#666' }}>INTEGRITY: <span style={{ color: '#aaa' }}>{cfg.hp}HP</span></div>
                    </div>
                </>
            ) : (
                <div style={{ marginTop: '1rem', textAlign: 'center', padding: '1rem', border: '1px dashed #222', fontSize: '0.6rem', color: '#333' }}>
                    AWAITING_IN_GAME_ENCOUNTER_FOR_DECRYPTION
                </div>
            )}
        </div>
    );
};

export const SystemArchive: React.FC = () => {
    const folders = [
        {
            name: "INTELLIGENCE",
            files: [
                { name: "SITUATION_BRIEF", ext: "LOG" }
            ]
        },
        {
            name: "OPERATIONAL_BRIEF",
            files: [
                { name: "DEPLOYMENT", ext: "MAN" },
                { name: "TACTICAL_HUD", ext: "DOC" }
            ]
        },
        {
            name: "TACTICAL",
            files: [
                { name: "DEFENSE_PROTOCOLS", ext: "BIN" },
                { name: "VIRAL_DB", ext: "EXE" },
                { name: "HARDWARE_SPECS", ext: "SYS" }
            ]
        }
    ];

    const [currentFolder, setCurrentFolder] = useState(folders[0]);
    const [currentFile, setCurrentFile] = useState(folders[0].files[0]);

    return (
        <div className="system-archive" style={{
            position: 'fixed', inset: 0, zIndex: 100, backgroundColor: '#000',
            display: 'flex', fontFamily: "'Courier New', Courier, monospace"
        }}>
            <MenuBackground />
            
            <div style={{ 
                position: 'absolute', inset: '1.5rem', 
                border: '1px solid #00ffff33', backgroundColor: 'rgba(0,0,0,0.95)',
                display: 'flex', flexDirection: 'column', zIndex: 1, borderRadius: '4px', 
                boxShadow: '0 0 50px rgba(0,0,0,0.8)', overflow: 'hidden'
            }}>
                <div style={{ padding: '0.8rem 1.5rem', borderBottom: '1px solid #00ffff33', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#151515' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ color: '#00ffff', opacity: 0.5, fontSize: '0.7rem' }}>SYSTEM_ARCHIVE_v3.5</span>
                        <span style={{ color: '#444' }}>|</span>
                        <span style={{ fontSize: '0.8rem', color: '#fff' }}>{currentFolder.name} / {currentFile.name}.{currentFile.ext}</span>
                    </div>
                    <button 
                        onClick={() => StateManager.instance.transitionTo(AppState.MAIN_MENU)}
                        style={{ background: 'transparent', border: '1px solid #ff3300', color: '#ff3300', padding: '0.3rem 1rem', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem' }}
                    >
                        [ EXIT_ARCHIVE ]
                    </button>
                </div>

                <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                    <div style={{ width: '16rem', flexShrink: 0, borderRight: '1px solid #00ffff33', padding: '1rem', overflowY: 'auto', backgroundColor: 'rgba(0,0,0,0.3)' }}>
                        {folders.map((folder, fIdx) => (
                            <div key={fIdx} style={{ marginBottom: '1.5rem' }}>
                                <div style={{ color: '#555', fontSize: '0.65rem', marginBottom: '0.5rem', letterSpacing: '2px' }}>&gt; FOLDER: {folder.name}</div>
                                {folder.files.map((file, fileIdx) => (
                                    <button
                                        key={fileIdx}
                                        onClick={() => { setCurrentFolder(folder); setCurrentFile(file); AudioManager.getInstance().playUiClick(); }}
                                        style={{
                                            display: 'block', width: '100%', padding: '0.6rem 1rem', textAlign: 'left',
                                            background: currentFile.name === file.name ? 'rgba(0,255,255,0.1)' : 'transparent',
                                            border: 'none', color: currentFile.name === file.name ? '#00ffff' : '#888',
                                            cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem',
                                            borderLeft: currentFile.name === file.name ? '3px solid #00ffff' : '3px solid transparent',
                                            marginBottom: '2px'
                                        }}
                                    >
                                        {file.name}.{file.ext}
                                    </button>
                                ))}
                            </div>
                        ))}
                    </div>

                    <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', color: '#00ffff' }}>
                        <div style={{ opacity: 0.3, fontSize: '0.8rem', marginBottom: '1rem' }}>// RESOURCE_ACCESSED: {currentFile.ext}</div>
                        <div style={{ fontSize: '1.4rem', color: '#fff', fontWeight: 900, letterSpacing: '2px' }} key={currentFile.name}>
                            <DecryptedText text={currentFile.name} speed={50} />
                        </div>
                        <div style={{ width: '6rem', height: '3px', background: '#00ffff', margin: '0.5rem 0 2rem 0' }} />
                        
                        {currentFile.name === "SITUATION_BRIEF" && (
                            <div style={{ maxWidth: '45rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                <section>
                                    <div style={{ color: '#00ff66', fontWeight: 900, fontSize: '0.9rem', marginBottom: '0.8rem' }}>MISSION_STATUS: CRITICAL</div>
                                    <p style={{ color: '#aaa', fontSize: '0.85rem', lineHeight: '1.6' }}>
                                        <DecryptedText speed={15} text="At 0400 hours, the Syntax Defense Kernel suffered a massive synchronization failure. Malicious viral signatures, identified as the 'Storm-7 Variant', have breached the secondary firewall and are now attempting to corrupt the Cybernetic Kernel Core." />
                                    </p>
                                </section>
                                <section style={{ padding: '1.5rem', border: '1px solid #00ffff33', background: 'rgba(0,255,255,0.02)' }}>
                                    <div style={{ color: '#fff', fontWeight: 900, fontSize: '0.8rem', marginBottom: '1rem' }}>OPERATIONAL_OBJECTIVES</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <div style={{ display: 'flex', gap: '1rem' }}>
                                            <div style={{ color: 'var(--neon-cyan)', fontWeight: 900 }}>[1]</div>
                                            <div style={{ fontSize: '0.8rem', color: '#888' }}><span style={{ color: '#fff' }}>CONTAIN_THREAT:</span> Deploy tactical defense protocols across the 40x14 node grid.</div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '1rem' }}>
                                            <div style={{ color: 'var(--neon-cyan)', fontWeight: 900 }}>[2]</div>
                                            <div style={{ fontSize: '0.8rem', color: '#888' }}><span style={{ color: '#fff' }}>PRESERVE_INTEGRITY:</span> Prevent more than 20 viral ingressions into the Kernel Hub.</div>
                                        </div>
                                        <div style={{ display: 'flex', gap: '1rem' }}>
                                            <div style={{ color: 'var(--neon-cyan)', fontWeight: 900 }}>[3]</div>
                                            <div style={{ fontSize: '0.8rem', color: '#888' }}><span style={{ color: '#fff' }}>SYSTEM_RECOVERY:</span> Clear each level. Every level has a new random map, more waves and more viruses. Virus health never changes.</div>
                                        </div>
                                    </div>
                                </section>
                            </div>
                        )}

                        {currentFile.name === "DEFENSE_PROTOCOLS" && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(20rem, 1fr))', gap: '1.5rem' }}>
                                <DefenseProtocol type={TowerType.PULSE_NODE} />
                                <DefenseProtocol type={TowerType.ROCKET_BATTERY} />
                                <DefenseProtocol type={TowerType.STASIS_FIELD} />
                                <DefenseProtocol type={TowerType.PRISM_BEAM} />
                                <DefenseProtocol type={TowerType.RAIL_CANNON} />
                                <DefenseProtocol type={TowerType.VOID_PROJECTOR} />
                            </div>
                        )}

                        {currentFile.name === "VIRAL_DB" && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(18rem, 1fr))', gap: '1.5rem' }}>
                                <ThreatVector enemyType={EnemyType.GLIDER} weak="Rocket Battery blasts." />
                                <ThreatVector enemyType={EnemyType.STRIDER} weak="Anything. Pulse Nodes are the cheapest answer." />
                                <ThreatVector enemyType={EnemyType.FRACTAL} weak="Blast weapons that catch the pieces." />
                                <ThreatVector enemyType={EnemyType.BOSS_CRUSHER} weak="Keep some towers near the end for what it calls." />
                                <ThreatVector enemyType={EnemyType.WORM} weak="Focused fire that never lets it rest." />
                                <ThreatVector enemyType={EnemyType.BEHEMOTH} weak="Rail Cannon, or a Prism Beam at full heat." />
                                <ThreatVector enemyType={EnemyType.PHANTOM} weak="Blasts and Rail Cannon shots, which hit it while faded." />
                                <ThreatVector enemyType={EnemyType.BOSS_ROOTKIT} weak="Freeze it while you can see it. Rail shots find it when you cannot." />
                                <ThreatVector enemyType={EnemyType.BOSS_FORKBOMB} weak="Kill it early on the path, so there is room to stop the pieces." />
                                <ThreatVector enemyType={EnemyType.BOSS_RANSOMWARE} weak="Spread your towers out. Pierce the armor." />
                            </div>
                        )}

                        {currentFile.name === "HARDWARE_SPECS" && (
                            <div style={{ maxWidth: '40rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    {[
                                        { label: "ENGINE", value: "PIXI.js v8.x" },
                                        { label: "INTERFACE", value: "React v19.0.0" },
                                        { label: "ARCHITECT", value: "C. MCKINLEY" },
                                        { label: "RUNTIME", value: "VITE_V8" },
                                        { label: "GRID_RESOLUTION", value: "40x14_QUANTUM" },
                                        { label: "AUDIO_ENGINE", value: "WEB_AUDIO_v3" }
                                    ].map(item => (
                                        <div key={item.label} style={{ padding: '0.8rem', border: '1px solid #00ffff11', background: 'rgba(0,255,255,0.02)' }}>
                                            <div style={{ fontSize: '0.55rem', color: '#00ffff66', marginBottom: '0.3rem' }}>{item.label}</div>
                                            <div style={{ fontSize: '0.8rem', color: '#fff', fontWeight: 'bold' }}>{item.value}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {currentFile.name === "DEPLOYMENT" && (
                            <div style={{ maxWidth: '45rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <section>
                                    <div style={{ color: '#00ff66', fontWeight: 900, marginBottom: '0.5rem' }}>01_INITIAL_STRATEGY</div>
                                    <p style={{ color: '#aaa', fontSize: '0.85rem', lineHeight: '1.6' }}>
                                        Viral signatures ingress from the left-most buffer and attempt to navigate the tactical grid to reach the Cybernetic Kernel. Operators must deploy defensive protocols at high-efficiency nodes to neutralize threats before breach occurs.
                                    </p>
                                </section>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                    <div style={{ padding: '1rem', border: '1px solid #00ffff33', background: 'rgba(0,255,255,0.05)' }}>
                                        <div style={{ fontSize: '0.7rem', color: '#fff', fontWeight: 900, marginBottom: '0.5rem' }}>[ PROTOCOL_PLACEMENT ]</div>
                                        <ul style={{ color: '#888', fontSize: '0.75rem', paddingLeft: '1.2rem', margin: 0 }}>
                                            <li>Defenses cannot be placed on primary paths.</li>
                                            <li>Each unit has a distinct tactical range.</li>
                                            <li>Overlapping ranges create optimized "Kill Zones".</li>
                                        </ul>
                                    </div>
                                    <div style={{ padding: '1rem', border: '1px solid #ff330033', background: 'rgba(255,51,0,0.05)' }}>
                                        <div style={{ fontSize: '0.7rem', color: '#ff3300', fontWeight: 900, marginBottom: '0.5rem' }}>[ RECYCLE_UNIT ]</div>
                                        <p style={{ color: '#888', fontSize: '0.75rem', margin: 0 }}>
                                            Use the 75% Refund Protocol to reposition defenses as viral paths evolve. Towers are cleared when a level ends, and each new level comes with a new credit grant.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {currentFile.name === "TACTICAL_HUD" && (
                            <div style={{ maxWidth: '45rem' }}>
                                <div style={{ gridTemplateColumns: '1fr 1fr', display: 'grid', gap: '2rem' }}>
                                    <div>
                                        <div style={{ color: '#00ff66', fontWeight: 900, marginBottom: '1rem' }}>INTERFACE_SYMBOLS</div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                                <TechIcon label="DATA" color="#00ffff" />
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', fontWeight: 900 }}>DATA_CREDITS</div>
                                                    <div style={{ fontSize: '0.65rem', color: '#666' }}>Currency used for protocol deployment.</div>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                                <TechIcon label="CORE" color="#ff3300" />
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', fontWeight: 900 }}>KERNEL_INTEGRITY</div>
                                                    <div style={{ fontSize: '0.65rem', color: '#666' }}>System health. 0% = Total System Collapse.</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ border: '1px solid #333', padding: '1rem', background: '#0a0a0a' }}>
                                        <div style={{ fontSize: '0.7rem', color: '#444', marginBottom: '0.5rem' }}>OPERATOR_TIP:</div>
                                        <div style={{ fontSize: '0.8rem', color: '#aaa', fontStyle: 'italic', lineHeight: '1.4' }}>
                                            "Up to 25% of the next grant can be carried over as savings. Anything above that is lost, so spend it."
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .system-archive::after { content: \" \"; position: absolute; top: 0; left: 0; bottom: 0; right: 0; background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.1) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.02), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.02)); background-size: 100% 2px, 3px 100%; z-index: 5; pointer-events: none; }
                
                ::-webkit-scrollbar { width: 4px; }
                ::-webkit-scrollbar-track { background: transparent; }
                ::-webkit-scrollbar-thumb { background: #00ffff33; }
            `}</style>
        </div>
    );
};
