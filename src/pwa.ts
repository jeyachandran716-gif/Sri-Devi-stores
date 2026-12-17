import {registerSW} from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

registerSW({immediate: true});

const installBtn = document.getElementById('pwaInstallBtn') as HTMLButtonElement | null;
const iosModal = document.getElementById('pwaIosGuide') as HTMLDivElement | null;
const iosCloseBtn = document.getElementById('pwaIosClose') as HTMLButtonElement | null;
const offlineBadge = document.getElementById('pwaOfflineBadge') as HTMLDivElement | null;

let deferredPrompt: BeforeInstallPromptEvent | null = null;

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (window.navigator as unknown as {standalone?: boolean}).standalone === true;

const isIOS = () => /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());

function syncInstallButton() {
  if (!installBtn) return;
  if (isStandalone()) {
    installBtn.hidden = true;
    return;
  }
  installBtn.hidden = !(deferredPrompt || isIOS());
}

function syncOnlineStatus() {
  if (!offlineBadge) return;
  offlineBadge.hidden = navigator.onLine;
}

window.addEventListener('beforeinstallprompt', (e: Event) => {
  e.preventDefault();
  deferredPrompt = e as BeforeInstallPromptEvent;
  syncInstallButton();
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  if (installBtn) installBtn.hidden = true;
  if (iosModal) iosModal.hidden = true;
});

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const {outcome} = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        deferredPrompt = null;
        installBtn.hidden = true;
      }
      return;
    }
    if (isIOS() && iosModal) {
      iosModal.hidden = false;
    }
  });
}

if (iosCloseBtn && iosModal) {
  iosCloseBtn.addEventListener('click', () => {
    iosModal.hidden = true;
  });
  iosModal.addEventListener('click', (e) => {
    if (e.target === iosModal) {
      iosModal.hidden = true;
    }
  });
}

window.addEventListener('online', syncOnlineStatus);
window.addEventListener('offline', syncOnlineStatus);

syncInstallButton();
syncOnlineStatus();
