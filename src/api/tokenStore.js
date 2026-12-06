let inMemoryToken = null;
let onUnauthorizedCallback = null;

export function getAuthToken() {
  return inMemoryToken;
}

export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function clearAuthToken() {
  inMemoryToken = null;
}

export function registerUnauthorizedHandler(handler) {
  onUnauthorizedCallback = typeof handler === 'function' ? handler : null;
}

export function notifyUnauthorized() {
  if (onUnauthorizedCallback) {
    onUnauthorizedCallback();
  }
}
