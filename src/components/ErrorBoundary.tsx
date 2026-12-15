import React from 'react';

/** If anything throws while drawing the interface, show a reboot screen instead of a blank page. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch(error: unknown) { console.error('SYSTEM_FAULT', error); }
    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div style={{ position: 'fixed', inset: 0, background: '#000', color: '#ff3300', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: "'Courier New', monospace", gap: '1.5rem', textAlign: 'center', padding: '2rem' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, letterSpacing: '4px' }}>SYSTEM FAULT</div>
                <div style={{ color: '#aaa', fontSize: '0.9rem' }}>Something went wrong. Your saved game is safe.</div>
                <button onClick={() => location.reload()} style={{ background: 'transparent', color: '#00ffff', border: '1px solid #00ffff', padding: '0.9rem 2.5rem', fontFamily: 'inherit', fontWeight: 900, letterSpacing: '2px', cursor: 'pointer' }}>REBOOT</button>
            </div>
        );
    }
}
