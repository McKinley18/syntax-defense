import React, { useEffect, useState } from 'react';
import { canPrompt, isInstalled, isIos, onInstallChange, promptInstall } from '../core/Install';
import { AudioManager } from '../systems/AudioManager';

/**
 * INSTALL APP: a small button on the main menu. Hidden once the game runs as an installed app.
 * Opens the browser's own install dialog where there is one, otherwise shows how to add it.
 */
export const InstallButton: React.FC = () => {
    const [, refresh] = useState(0);
    const [help, setHelp] = useState(false);
    useEffect(() => onInstallChange(() => refresh(n => n + 1)), []);
    if (isInstalled()) return null;

    const install = async () => {
        AudioManager.getInstance().playUiClick();
        if (canPrompt() && await promptInstall()) return;
        setHelp(true);
    };

    return (
        <>
            <button className="install-button" onClick={install}>⬇ INSTALL APP</button>
            {help && (
                <div className="install-help" onClick={() => setHelp(false)}>
                    <div className="install-card" onClick={e => e.stopPropagation()}>
                        <div className="install-title">INSTALL SYNTAX DEFENSE</div>
                        {isIos() ? (
                            <ol>
                                <li>Open this page in <b>Safari</b>.</li>
                                <li>Tap the <b>Share</b> button <span className="install-glyph">⬆</span> in the toolbar.</li>
                                <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
                            </ol>
                        ) : (
                            <ol>
                                <li>Open your browser's menu <span className="install-glyph">⋮</span>.</li>
                                <li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li>
                            </ol>
                        )}
                        <p>It opens full screen from your home screen and keeps working offline.</p>
                        <button onClick={() => setHelp(false)}>GOT IT</button>
                    </div>
                </div>
            )}
        </>
    );
};
