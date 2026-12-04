type Listener = () => void;

let serverConsentAccepted = false;
const listeners = new Set<Listener>();

export function setServerConsentAccepted(accepted: boolean) {
  if (serverConsentAccepted === accepted) return;
  serverConsentAccepted = accepted;
  listeners.forEach((listener) => listener());
}

export function subscribeToServerConsent(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getServerConsentSnapshot() {
  return serverConsentAccepted;
}

export function getServerConsentServerSnapshot() {
  return false;
}
