import React, { useState, useEffect, useRef } from 'react';
import TerminalText from './TerminalText';
import { StateManager, AppState } from '../core/StateManager';
import { AudioManager } from '../systems/AudioManager';
import { PUBLISHER } from '../core/Brand';

interface TerminalLine {
    id: string;
    text: string;
    color?: string;
    isCommand?: boolean;
    isUser?: boolean;
    isAppend?: boolean;
    speed?: number;
    delay?: number;
}

interface TerminalRow {
    id: string;
    lines: TerminalLine[];
}

export const BootSequence: React.FC = () => {
    // --- STAGE CONTROL ---
    const [isIgnited, setIsIgnited] = useState(false);
    const [isExpanding, setIsExpanding] = useState(false);
    const [isSplitting, setIsSplitting] = useState(false);
    const [terminalReady, setTerminalReady] = useState(false);
    
    // --- TERMINAL STREAM ---
    const [rows, setRows] = useState<TerminalRow[]>([]);
    const [isRedMode, setRedMode] = useState(false);
    const [isGlitching, setIsGlitching] = useState(false);
    const [internalProgress, setInternalProgress] = useState(0);
    const [showRecovery, setShowRecovery] = useState(false);
    
    // --- SYSTEM METRICS ---
    const [signalStr, setSignalStr] = useState(94);
    const chaosText = "SCANNING";

    const scrollRef = useRef<HTMLDivElement>(null);
    const rowsRef = useRef<TerminalRow[]>([]);
    const finished = useRef(false);
    
    const MAX_ROWS = 9;
    const lineCompletionResolvers = useRef<Record<string, () => void>>({});

    // 1. KINETIC CRT IGNITION: Splits and reveals UI, then the script runs by itself.
    useEffect(() => {
        let cancelled = false;
        const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
        const boot = async () => {
            await wait(250);
            if (cancelled) return;
            setIsIgnited(true); // Dot manifests
            AudioManager.getInstance().playCrtOn();
            await wait(350);
            setIsExpanding(true); // Expands horizontally
            await wait(300);
            setIsSplitting(true); // Splits vertically
            await wait(450);
            if (cancelled) return;
            setTerminalReady(true);
            const audio = AudioManager.getInstance();
            audio.startBootAmbience();
            audio.playPostBeep();
            runScript();
        };
        boot();
        return () => { cancelled = true; finished.current = true; AudioManager.getInstance().stopBootAmbience(); };
    }, []);

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }, [rows, internalProgress]);

    useEffect(() => {
        const itv = setInterval(() => {
            setSignalStr(prev => Math.min(100, Math.max(80, prev + (Math.random()*4 - 2))));
        }, 1000);
        return () => clearInterval(itv);
    }, []);

    const addLineAndWait = async (line: Omit<TerminalLine, 'id'>) => {
        const id = Math.random().toString(36).substr(2, 9);
        const newLine = { ...line, id };
        
        return new Promise<void>((resolve) => {
            lineCompletionResolvers.current[id] = resolve;
            let newRows = [...rowsRef.current];
            if (newLine.isAppend && newRows.length > 0) {
                const lastRow = newRows[newRows.length - 1];
                lastRow.lines = [...lastRow.lines, newLine];
            } else {
                const newRow: TerminalRow = { id: 'row-' + id, lines: [newLine] };
                newRows.push(newRow);
                if (newRows.length > MAX_ROWS) newRows.shift();
            }
            rowsRef.current = newRows;
            setRows([...newRows]);
        });
    };

    const handleLineComplete = (id: string) => {
        if (lineCompletionResolvers.current[id]) {
            lineCompletionResolvers.current[id]();
            delete lineCompletionResolvers.current[id];
        }
    };

    /** Leave the boot scene once, whether the script ended or the player skipped it. */
    const finish = () => {
        if (finished.current) return;
        finished.current = true;
        StateManager.instance.setPrefs({ skipCinematics: true });
        StateManager.instance.transitionTo(AppState.MAIN_MENU);
    };

    // About 25 seconds from first line to the menu.
    const runScript = async () => {
        const OK = "#00ff66", RED = "#ff3300", USER = "#fff";
        const script: Omit<TerminalLine, 'id'>[] = [
            { text: `${PUBLISHER} // SYNTAX_KERNEL_BOOT v1.8`, color: "rgba(255,255,255,0.6)", speed: 12 },
            { text: "INITIALIZING_SYSTEM_CORE...", color: USER, speed: 18, delay: 300 },
            { text: "ESTABLISHING_NEURAL_LINK... [OK]", color: OK, speed: 15, delay: 500 },
            { text: "CPU: SYNTAX-CORE @ 4.2GHz ... OK", color: OK, speed: 5, delay: 150 },
            { text: "MEM: 64GB VIRTUAL_STACK ... OK", color: OK, speed: 5 },
            { text: "MOUNTING NVMe_SECTOR_0 (ROOT) ... DONE", color: OK, speed: 5 },
            { text: "SYSTEM_INTEGRITY: 100% NOMINAL", color: OK, speed: 5 },
            { text: "READY_FOR_OPERATOR_COMMANDS", color: OK, speed: 18, delay: 400 },
            { text: "auth --request-access --identity=ARCHITECT", color: USER, speed: 38, delay: 400, isUser: true, isCommand: true },
            { text: "ACCESS_REQUEST_RECEIVED... SCANNING_BIOMETRICS...", color: OK, speed: 12, delay: 250 },
            { text: " AUTHORIZED.", color: OK, speed: 15, delay: 900, isAppend: true },
            { text: "WELCOME BACK, ARCHITECT.", color: OK, speed: 22, delay: 250 },
            { text: "sys --mount-tactical-logic --force", color: USER, speed: 38, delay: 500, isUser: true, isCommand: true },
            { text: "PROGRESS_LOADER", color: OK, delay: 200 },
            { text: "NEURAL_LINK_ESTABLISHED: 100%", color: OK, speed: 12 },
            { text: "sys --scan-integrity --deep", color: USER, speed: 38, delay: 400, isUser: true, isCommand: true },
            { text: "SCANNING_SECTORS [0x1-0x3] ... ", color: OK, speed: 10, delay: 200 },
            { text: "OK", color: OK, isAppend: true, delay: 900 },
            { text: ">> MALICIOUS_DATA_DETECTED: [STORM_LEVEL_7]", color: OK, speed: 18, delay: 300 },
            { text: "Proceed with automated containment? ", color: OK, speed: 18, delay: 200 },
            { text: "Y", color: USER, speed: 40, delay: 600, isUser: true, isAppend: true },
            { text: "INITIATING_AUTOMATED_CONTAINMENT... ", color: OK, speed: 15, delay: 250 },
            { text: "[FAILED]", color: RED, isAppend: true, delay: 1400 },
            { text: "ERROR_0x88... UNABLE_TO_CONTAIN... OVERLOAD...", color: RED, speed: 10, delay: 200 },
            { text: "CRITICAL_ERROR: KERNEL_OVERLOAD_DETECTED", color: RED, speed: 18, delay: 250 },
            { text: "RELINQUISHING_CONTROL... MANUAL_DEFENSE_REQUIRED.", color: RED, speed: 18, delay: 300 },
        ];
        const audio = AudioManager.getInstance();
        for (const p of script) {
            if (finished.current) return;
            if (p.delay) await new Promise(r => setTimeout(r, p.delay));
            if (finished.current) return;

            // The machine checking its hardware: the disk seeks under the BIOS lines.
            if (/OK|DONE|MOUNT|SCANNING|NOMINAL/.test(p.text) && !p.isUser) audio.playDiskSeek();

            if (p.text === "PROGRESS_LOADER") {
                setShowRecovery(true);
                for (let prg = 0; prg <= 100; prg += 2) {
                    if (finished.current) return;
                    setInternalProgress(prg);
                    if (prg % 16 === 0) audio.playDiskSeek();
                    await new Promise(r => setTimeout(r, 25));
                }
                setShowRecovery(false);
                continue;
            }
            if (p.text.includes("ERROR") || p.text.includes("FAILED")) {
                setRedMode(true);
                setIsGlitching(true);
                audio.playGlitch();
                if (p.text.includes("FAILED")) audio.playErrorAlarm();
                setTimeout(() => setIsGlitching(false), 400);
            }

            await addLineAndWait(p);
        }
        // Hold on the failure, then the screen tears and drops into the menu.
        await new Promise(r => setTimeout(r, 1200));
        if (finished.current) return;
        setIsGlitching(true);
        audio.playGlitch();
        await new Promise(r => setTimeout(r, 450));
        finish();
    };

    const themeColor = isRedMode ? '#ff3300' : '#00ff66';

    return (
        <div onPointerDown={finish} style={{ backgroundColor: '#000', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', cursor: 'pointer' }}>
            {terminalReady && (
                <div style={{ position: 'absolute', bottom: '1rem', right: '1.5rem', fontFamily: "'Courier New', monospace", fontSize: '0.7rem', color: '#ffffff66', letterSpacing: '2px', zIndex: 5 }}>
                    TAP TO SKIP
                </div>
            )}
            
            {/* 1. TERMINAL CONTENT LAYER (Pre-loaded) */}
            <div style={{ 
                width: '100%', height: '100%', padding: '2.5rem', boxSizing: 'border-box',
                display: 'flex', flexDirection: 'column', 
                animation: isGlitching ? 'glitch-distortion 0.4s' : 'none',
                fontFamily: "'Courier New', monospace",
                color: themeColor,
                opacity: terminalReady ? 1 : 0
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', borderBottom: `1px solid ${themeColor}44`, paddingBottom: '0.8rem' }}>
                    <div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 900, letterSpacing: '2px' }}>[ SYNTAX_TACTICAL_TERMINAL ]</div>
                        <div style={{ fontSize: '0.7rem', opacity: 0.6 }}>{isRedMode ? `CRITICAL_FAILURE@${chaosText}` : 'ARCHITECT@SYNTAX_CORE:~/BOOT$'}</div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '0.7rem', display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                        <div>SEC_LEVEL: <span style={{ color: isRedMode ? '#ff3300' : '#fff' }}>[{isRedMode ? 'CRITICAL' : 'STABLE'}]</span></div>
                        <div style={{ opacity: 0.8 }}>SIGNAL: {Math.floor(signalStr)}%</div>
                    </div>
                </div>

                <div ref={scrollRef} style={{ flex: 1, overflowY: 'hidden', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '14px' }}>
                    {rows.map((row) => (
                        <div key={row.id} style={{ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                            <span style={{ marginRight: '0.5rem', opacity: 0.5, color: themeColor }}>&gt;</span>
                            {row.lines.map((line) => (
                                <span key={line.id} style={{ 
                                    color: isRedMode ? '#ff3300' : (line.color || themeColor),
                                    marginLeft: line.isAppend ? '0.5rem' : '0'
                                }}>
                                    <TerminalText text={line.text} speed={line.speed || 20} humanTyping={line.isUser} isCommand={line.isCommand} isGlitched={isRedMode} permanentGlitch={true} onComplete={() => handleLineComplete(line.id)} />
                                </span>
                            ))}
                        </div>
                    ))}

                    {showRecovery && (
                        <div style={{ margin: '1rem 0' }}>
                            <div style={{ width: '22rem', height: '1.5rem', border: `1px solid ${themeColor}`, position: 'relative', overflow: 'hidden', background: 'rgba(0,0,0,0.5)' }}>
                                <div style={{ height: '100%', background: themeColor, width: `${internalProgress}%` }} />
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: internalProgress > 50 ? '#000' : themeColor, fontWeight: 900 }}>
                                    RECOVERY_SYNC: {internalProgress}%
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>

            {/* 2. KINETIC SPLIT OVERLAY (Hardware Layer) */}
            {!terminalReady && (
                <div style={{ position: 'absolute', inset: 0, zIndex: 1000, pointerEvents: 'none', overflow: 'hidden' }}>
                    {/* Top Mask */}
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, height: '50%', background: '#000',
                        transformOrigin: 'top', transform: isSplitting ? 'scaleY(0)' : 'scaleY(1)',
                        transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                    }} />
                    {/* Bottom Mask */}
                    <div style={{
                        position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', background: '#000',
                        transformOrigin: 'bottom', transform: isSplitting ? 'scaleY(0)' : 'scaleY(1)',
                        transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                    }} />

                    {isIgnited && (
                        <>
                            {/* Top Kinetic Line */}
                            <div className="crt-flicker" style={{
                                position: 'absolute', left: '50%', top: '50%',
                                width: isExpanding ? '100%' : '10px', height: '2px',
                                backgroundColor: '#fff', boxShadow: '0 0 15px #fff, 0 0 40px #00ffff',
                                transform: `translate(-50%, -50%) translateY(${isSplitting ? 'calc(var(--app-h, 100vh) * -0.5)' : '0'})`,
                                transition: 'width 0.3s ease-out, transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                            }} />
                            {/* Bottom Kinetic Line */}
                            <div className="crt-flicker" style={{
                                position: 'absolute', left: '50%', top: '50%',
                                width: isExpanding ? '100%' : '10px', height: '2px',
                                backgroundColor: '#fff', boxShadow: '0 0 15px #fff, 0 0 40px #ff3300',
                                transform: `translate(-50%, -50%) translateY(${isSplitting ? 'calc(var(--app-h, 100vh) * 0.5)' : '0'})`,
                                transition: 'width 0.3s ease-out, transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                            }} />
                        </>
                    )}
                </div>
            )}

            <style>{`
                .crt-flicker { animation: flicker 0.05s infinite; }
                @keyframes flicker { 0% { opacity: 1; } 50% { opacity: 0.7; } 100% { opacity: 0.9; } }
                @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
                @keyframes glitch-distortion { 0% { transform: translate(0); } 20% { transform: translate(-5px, 5px) skew(5deg); filter: hue-rotate(90deg); } 40% { transform: translate(5px, -5px) skew(-5deg); filter: hue-rotate(-90deg); } 60% { transform: translate(-5px, -5px) skew(5deg); } 80% { transform: translate(5px, 5px) skew(-5deg); } 100% { transform: translate(0); } }
                ::-webkit-scrollbar { width: 0px; }
            `}</style>
        </div>
    );
};
