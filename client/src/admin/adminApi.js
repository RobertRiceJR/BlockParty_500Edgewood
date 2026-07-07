const KEY = 'bp_admin_pass';

export function getAdminPass() {
  return sessionStorage.getItem(KEY) || '';
}

export function setAdminPass(pass) {
  sessionStorage.setItem(KEY, pass);
}

export function clearAdminPass() {
  sessionStorage.removeItem(KEY);
}

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pass': getAdminPass(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // no JSON body
  }
  if (res.status === 401) {
    clearAdminPass();
  }
  return { ok: res.ok, status: res.status, data };
}

export const adminGet = (url) => request('GET', url);
export const adminPost = (url, body) => request('POST', url, body);
export const adminPut = (url, body) => request('PUT', url, body);
export const adminDelete = (url) => request('DELETE', url);
