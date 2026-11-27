let passwordResetToken: string | null = null;
const listeners = new Set<() => void>();

export function setPasswordResetToken(token: string): void {
  passwordResetToken = token;
  listeners.forEach((listener) => listener());
}

export function getPasswordResetToken(): string | null {
  return passwordResetToken;
}

export function hasPasswordResetToken(): boolean {
  return passwordResetToken !== null;
}

export function subscribeToPasswordResetToken(
  listener: () => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function clearPasswordResetToken(): void {
  passwordResetToken = null;
  listeners.forEach((listener) => listener());
}
