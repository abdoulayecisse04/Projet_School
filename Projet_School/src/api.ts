let csrfToken = '';

export function setCsrfToken(value: string) {
  csrfToken = value;
}

export function getCsrfToken() {
  return csrfToken;
}

export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const method = options.method || 'GET';
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    method,
    headers,
  });

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({ erreur: 'Réponse invalide du serveur.' }));
  if (!response.ok) throw new Error(data.erreur || `Erreur HTTP ${response.status}`);
  return data as T;
}
