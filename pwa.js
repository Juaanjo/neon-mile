'use strict';

const pwaStatus = document.getElementById('pwaStatus');
const pwaInstall = document.getElementById('pwaInstall');
const pwaInstallHint = document.getElementById('pwaInstallHint');
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installEvent;
let offlineReady = false;

function describeOffline() {
 if (!navigator.onLine) {
  pwaStatus.textContent = offlineReady ? 'Sin conexión · Las paradas se guardan en este dispositivo.' : 'Sin conexión.';
 } else if (offlineReady) {
  pwaStatus.textContent = 'Mi próxima vuelta disponible sin conexión.';
 }
}

if (standalone) {
 pwaInstallHint.hidden = true;
} else {
 window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installEvent = event;
  pwaInstall.hidden = false;
  pwaInstallHint.hidden = true;
 });
 pwaInstall.onclick = async () => {
  if (!installEvent) return;
  const prompt = installEvent;
  installEvent = null;
  try {
   await prompt.prompt();
   if ((await prompt.userChoice).outcome === 'accepted') pwaInstallHint.hidden = true;
   else pwaInstallHint.hidden = false;
  } catch {
   pwaInstallHint.hidden = false;
  } finally {
   pwaInstall.hidden = true;
  }
 };
 window.addEventListener('appinstalled', () => {
  pwaInstall.hidden = pwaInstallHint.hidden = true;
 });
}

window.addEventListener('online',describeOffline);
window.addEventListener('offline',describeOffline);
if ('serviceWorker' in navigator) {
 const ready = () => {
  offlineReady = Boolean(navigator.serviceWorker.controller);
  if (offlineReady) describeOffline();
 };
 navigator.serviceWorker.addEventListener('controllerchange',ready);
 if (navigator.serviceWorker.controller) ready();
 else pwaStatus.textContent = 'Preparando la vuelta para usarla sin conexión…';
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(() => {
  if (!offlineReady) pwaStatus.textContent = 'No se pudo preparar el acceso sin conexión en este navegador.';
 });
} else {
 pwaStatus.textContent = 'Este navegador no admite el acceso sin conexión.';
}
