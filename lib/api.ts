import { API_URL } from '@/constants/config';
import { useAuthStore } from '@/stores/auth-store';

async function tryRefresh(): Promise<boolean> {
  const rt = useAuthStore.getState().refreshToken;
  if (!rt) return false;
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: rt }),
  });
  if (!res.ok) {
    await useAuthStore.getState().logout();
    return false;
  }
  const data = (await res.json()) as { accessToken: string; refreshToken: string };
  await useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
  return true;
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return apiFetchOnce(path, init, false);
}

async function apiFetchOnce(path: string, init: RequestInit | undefined, isRetry: boolean): Promise<Response> {
  const rest = init ?? {};
  const url = `${API_URL}${path}`;
  const token = useAuthStore.getState().token;
  const headers = new Headers(rest.headers);
  if (!headers.has('Content-Type') && rest.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res = await fetch(url, { ...rest, headers });
  const skipRefresh =
    path === '/auth/login' || path === '/auth/register' || path === '/auth/refresh';
  if (res.status === 401 && !isRetry && !skipRefresh) {
    const ok = await tryRefresh();
    if (ok) {
      const nextHeaders = new Headers(rest.headers);
      if (!nextHeaders.has('Content-Type') && rest.body) {
        nextHeaders.set('Content-Type', 'application/json');
      }
      const t = useAuthStore.getState().token;
      if (t) nextHeaders.set('Authorization', `Bearer ${t}`);
      res = await apiFetchOnce(path, { ...rest, headers: nextHeaders }, true);
    }
  }
  return res;
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, init);
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  if (!res.ok) {
    let message = text || res.statusText;
    try {
      const j = JSON.parse(text) as { error?: unknown };
      if (typeof j.error === 'string') message = j.error;
      else if (j.error) message = JSON.stringify(j.error);
    } catch {
      /* use message */
    }
    throw new Error(message);
  }
  return text ? (JSON.parse(text) as T) : ({} as T);
}
