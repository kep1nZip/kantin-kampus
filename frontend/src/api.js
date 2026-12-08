// Komunikasi front-end -> back-end lewat protokol HTTP (fetch + JSON).
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export const auth = {
  get token() { return localStorage.getItem('kantin_token'); },
  get user() { try { return JSON.parse(localStorage.getItem('kantin_user')); } catch { return null; } },
  save(token, user) { localStorage.setItem('kantin_token', token); localStorage.setItem('kantin_user', JSON.stringify(user)); },
  clear() { localStorage.removeItem('kantin_token'); localStorage.removeItem('kantin_user'); },
};

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Tidak dapat terhubung ke server');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth.token) { auth.clear(); location.hash = '#/login'; }
    throw new Error(json.error || `Error ${res.status}`);
  }
  return json;
}

export const api = {
  login: (email, password) => request('POST', '/api/auth/login', { email, password }),
  register: (b) => request('POST', '/api/auth/register', b),
  menus: () => request('GET', '/api/menus'),
  createMenu: (b) => request('POST', '/api/menus', b),
  updateMenu: (id, b) => request('PUT', `/api/menus/${id}`, b),
  deleteMenu: (id) => request('DELETE', `/api/menus/${id}`),
  users: () => request('GET', '/api/users'),
  createUser: (b) => request('POST', '/api/users', b),
  updateUser: (id, b) => request('PUT', `/api/users/${id}`, b),
  deleteUser: (id) => request('DELETE', `/api/users/${id}`),
  orders: () => request('GET', '/api/orders'),
  checkout: (items, catatan) => request('POST', '/api/orders', { items, catatan }),
  setStatus: (id, status) => request('PATCH', `/api/orders/${id}/status`, { status }),
  cancel: (id) => request('POST', `/api/orders/${id}/cancel`),
  dashboard: () => request('GET', '/api/dashboard'),
};
