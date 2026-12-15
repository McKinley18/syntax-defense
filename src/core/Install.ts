/**
 * INSTALL: lets players add the game to their home screen as an app.
 * Chrome, Edge and Android fire `beforeinstallprompt`, which we keep and replay on request.
 * iPhone and iPad have no such event: the player uses Share > Add to Home Screen, so we explain that.
 */
interface InstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }>; }

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach(l => l());

export function initInstall() {
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as InstallPromptEvent; changed(); });
    window.addEventListener('appinstalled', () => { deferred = null; changed(); });
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
        window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* offline support is optional */ }); });
    }
}

export const isInstalled = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const isIos = () =>
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const canPrompt = () => deferred !== null;

/** Opens the browser's install dialog. Returns false if the browser offers none. */
export async function promptInstall(): Promise<boolean> {
    if (!deferred) return false;
    const e = deferred;
    deferred = null;
    await e.prompt();
    await e.userChoice.catch(() => undefined);
    changed();
    return true;
}

export function onInstallChange(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
