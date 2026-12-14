import React from 'react';
import { EnemyType, VISUAL_REGISTRY } from '../VisualRegistry';
import { VIRUS_ART, drawVirus } from '../utils/VirusArt';

/** The in-game pixel art, for menus. `hidden` shows only a silhouette. */
export const VirusSprite: React.FC<{ type: EnemyType, size?: number | string, hidden?: boolean }> = ({ type, size = 28, hidden }) => {
    const art = VIRUS_ART[type][0];
    const rects: React.ReactNode[] = [];
    drawVirus(type, 0, VISUAL_REGISTRY[type].color, (x, y, w, colour) => {
        const fill = hidden ? '#2a2a2a' : `#${colour.toString(16).padStart(6, '0')}`;
        rects.push(<rect key={`${x},${y}`} x={x} y={y} width={w} height={1} fill={fill} />);
    });
    return <svg viewBox={`0 0 ${art[0].length} ${art.length}`} width={size} height={size} shapeRendering="crispEdges">{rects}</svg>;
};
