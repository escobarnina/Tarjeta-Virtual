const DEFAULT_BASE_URL = 'http://127.0.0.1:8000'

export const API_BASE_URL = import.meta.env.VITE_API_URL || DEFAULT_BASE_URL

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text()

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && data.detail) ||
      (typeof data === 'string' && data) ||
      `HTTP ${res.status}`
    throw new Error(msg)
  }

  return data
}

export const api = {
  listUsers: () => request('/users'),
  createUser: (payload) => request('/users', { method: 'POST', body: payload }),

  listWallets: () => request('/wallets'),
  createWallet: (payload) => request('/wallets', { method: 'POST', body: payload }),

  listTransactions: () => request('/transactions'),
  createTransaction: (payload) =>
    request('/transactions', { method: 'POST', body: payload }),
}


