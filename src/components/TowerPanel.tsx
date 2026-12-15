import React, { useEffect, useState } from 'react';
import { StateManager } from '../core/StateManager';
import { Engine } from '../core/Engine';
import { TowerManager } from '../systems/TowerManager';
import { AudioManager } from '../systems/AudioManager';
import { TargetMode, Tower } from '../entities/Tower';
import { HudTurretIcon } from './TacticalHUD';

const TARGET_LABEL: Record<TargetMode, string> = {
    [TargetMode.CLOSEST]: 'CLOSEST',
    [TargetMode.FIRST]: 'FIRST',
    [TargetMode.WEAKEST]: 'WEAKEST',
    [TargetMode.STRONGEST]: 'STRONGEST',
};

const PANEL_W = 14; // em of the panel's own font size (see .tower-panel in index.css)

/**
 * TOWER PANEL: tapping a turret opens this box right beside it, with its stats and every action
 * for it: upgrade, change target, recycle. It follows the turret if the screen changes size.
 */
export const TowerPanel: React.FC<{ towerManager: TowerManager }> = ({ towerManager }) => {
    const [tower, setTower] = useState<Tower | null>(null);
    const [credits, setCredits] = useState(StateManager.instance.credits);
    const [, refresh] = useState(0);

    useEffect(() => {
        const s = StateManager.instance;
        const unsubs = [s.subscribe('credits', setCredits), s.subscribe('tower', () => refresh(n => n + 1))];
        // Redraw only when something shown here changed: which turret, its tier, kills or targeting.
        let last = '';
        const poll = setInterval(() => {
            const t = towerManager.selectedTower;
            const key = t ? `${t.container.x},${t.container.y},${t.tier},${t.killCount},${t.targetMode}` : '';
            if (key === last) return;
            last = key;
            setTower(t);
            refresh(n => n + 1);
        }, 120);
        const stopResize = Engine.instance.onResize(() => refresh(n => n + 1));
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') towerManager.deselectTower(); };
        window.addEventListener('keydown', onKey);
        return () => { unsubs.forEach(u => u()); clearInterval(poll); stopResize(); window.removeEventListener('keydown', onKey); };
    }, [towerManager]);

    if (!tower || tower.container.destroyed) return null;

    const v = Engine.instance.view;
    const x = v.x + tower.container.x * v.scale;
    const y = v.y + tower.container.y * v.scale;
    const rem = Math.max(parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, 12);
    const width = PANEL_W * rem;
    const gapPx = 24 * v.scale + 8;
    // Beside the turret, on whichever side has room; clamped inside the map area.
    const right = x + gapPx + width < v.width - 8;
    const left = right ? x + gapPx : Math.max(8, x - gapPx - width);
    const top = Math.min(Math.max(8, y - 5 * rem), Math.max(8, v.height * 0.78 - 11 * rem));
    // The notch points at the turret, kept inside the panel's straight edge.
    const notch = Math.min(Math.max(y - top, 0.9 * rem), 9 * rem);

    const maxed = tower.tier >= 3;
    const upgradeCost = tower.getUpgradeCost();
    const canUpgrade = !maxed && credits >= upgradeCost;
    const color = `#${tower.config.color.toString(16).padStart(6, '0')}`;
    const damage = tower.getEffectiveDamage();
    const short = upgradeCost - credits;
    const stop = (e: React.PointerEvent) => e.stopPropagation();

    const act = (fn: () => void) => () => { fn(); AudioManager.getInstance().playUiClick(); refresh(n => n + 1); };

    return (
        <div className={`tower-panel ${right ? 'from-left' : 'from-right'}`} onPointerDown={stop}
            style={{ left, top, width, borderColor: color, ['--accent' as string]: color, ['--notch' as string]: `${notch}px` }}>
            <div className="tower-panel-head">
                <HudTurretIcon type={tower.type} color={color} size={28} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="tower-panel-name">{tower.config.name.replace(/_/g, ' ')}</div>
                    <div className="tower-panel-pips">
                        {[1, 2, 3].map(i => <span key={i} style={{ background: i <= tower.tier ? color : 'transparent', borderColor: color }} />)}
                        <em>TIER {tower.tier}/3</em>
                    </div>
                </div>
                <button className="tower-panel-close" aria-label="Close" onClick={() => towerManager.deselectTower()}>×</button>
            </div>

            <div className="tower-panel-stats">
                <div><label>DMG</label><b>{damage > 0 ? damage : '—'}{!maxed && damage > 0 && <i>▲{damage * 2}</i>}</b></div>
                <div><label>RANGE</label><b>{tower.getEffectiveRange()}</b></div>
                <div><label>KILLS</label><b>{tower.killCount}</b></div>
            </div>
            <div className="tower-panel-effect">{tower.config.effect}</div>

            <button className="tower-panel-target" onClick={act(() => towerManager.cycleSelectedTarget())}>
                <span>TARGET</span><b>{TARGET_LABEL[tower.targetMode]}</b><span aria-hidden>▸</span>
            </button>
            <div className="tower-panel-actions">
                <button className="tower-panel-upgrade" disabled={!canUpgrade} onClick={act(() => towerManager.upgradeSelectedTower())}>
                    {maxed ? 'MAX TIER' : <><span>UPGRADE</span><b>{canUpgrade ? `${upgradeCost}c` : `NEED ${short}c`}</b></>}
                </button>
                <button className="tower-panel-sell" onClick={act(() => towerManager.sellSelectedTower())}>
                    <span>RECYCLE</span><b>+{tower.getRefundValue()}c</b>
                </button>
            </div>
        </div>
    );
};
