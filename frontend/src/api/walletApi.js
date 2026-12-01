const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

function getToken() {
  return localStorage.getItem('wallet_token');
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().slice(0, 12).toUpperCase();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export const walletApi = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (fullName, email, password) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),

  getWallet: () => request('/wallet/me'),

  getTransactions: () => request('/wallet/transactions'),

  getRecipients: () => request('/wallet/recipients'),

  getBeneficiaries: () => request('/wallet/beneficiaries'),

  addBeneficiary: (name, walletNumber) =>
    request('/wallet/beneficiaries', {
      method: 'POST',
      body: JSON.stringify({ name, walletNumber }),
    }),

  topUp: (amount, description) =>
    request('/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({
        amount: Number(amount),
        description,
        idempotencyKey: generateIdempotencyKey(),
      }),
    }),

  withdraw: (amount, description) =>
    request('/wallet/withdraw', {
      method: 'POST',
      body: JSON.stringify({
        amount: Number(amount),
        description,
        idempotencyKey: generateIdempotencyKey(),
      }),
    }),

  transfer: (recipientWalletNumber, amount, note) =>
    request('/wallet/transfer', {
      method: 'POST',
      body: JSON.stringify({
        recipientWalletNumber,
        amount: Number(amount),
        note,
        idempotencyKey: generateIdempotencyKey(),
      }),
    }),
};
