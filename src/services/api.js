const API_BASE_URL = 'http://localhost:8000';
const AUTH_TOKEN_KEY = 'assuncao_access_token';

let _onUnauthorized = null;

function getToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

function buildHeaders(customHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function apiCall(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: buildHeaders(options.headers),
    });

    if (response.status === 401) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      if (_onUnauthorized) _onUnauthorized();
      const error = await response.json().catch(() => ({ message: 'Não autorizado' }));
      throw new Error(error.message || 'Sessão expirada. Faça login novamente.');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

export const api = {
  getToken,
  setAuthToken(token) {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  },
  setUnauthorizedHandler(handler) {
    _onUnauthorized = handler;
  },

  authUser: (data) =>
    apiCall('/auth/auth-user', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMe: () => apiCall('/auth/me'),

  healthCheck: () => apiCall('/health'),

  // DebtTransferListing endpoints
  listDebtTransferListings: (filters = {}) => {
    return apiCall('/assuncao/debt-transfer-listing/list', {
      method: 'POST',
      body: JSON.stringify(filters),
    });
  },

  calculateDebtTransferListings: (data) =>
    apiCall('/assuncao/debt-transfer-listing/calculate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getDebtTransferListing: (id) =>
    apiCall(`/assuncao/debt-transfer-listing/${id}`),

  // DebtTransfer endpoints
  listDebtTransfers: (filters = {}) => {
    return apiCall('/assuncao/debt-transfer/list', {
      method: 'POST',
      body: JSON.stringify(filters),
    });
  },

  createDebtTransfer: (data) =>
    apiCall('/assuncao/debt-transfer/create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getDebtTransfer: (id) =>
    apiCall(`/assuncao/debt-transfer/${id}`),

  updateDebtTransfer: (id, data) =>
    apiCall(`/assuncao/debt-transfer/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  startDebtTransfer: (id) =>
    apiCall(`/assuncao/debt-transfer/${id}/start`, {
      method: 'POST',
    }),

  createBilling: (data) =>
    apiCall('/assuncao/debt-transfer/create-billing', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  finishDebtTransfer: (data) =>
    apiCall('/assuncao/debt-transfer/finish', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancelDebtTransfer: (id, data) =>
    apiCall(`/assuncao/debt-transfer/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancelPayment: (id) =>
    apiCall(`/assuncao/payment/${id}/cancel`, {
      method: 'POST',
    }),

  // DL Connector endpoints
  loadCotas: (limit = null) => {
    const params = limit ? `?limit=${limit}` : '';
    return apiCall(`/assuncao/dl-connector/load-cotas${params}`, {
      method: 'POST',
    });
  },

  loadSalesTree: () => {
    return apiCall('/assuncao/dl-connector/load-sales-tree-data', {
      method: 'GET',
    });
  },

  // Request endpoints
  createRequest: (data) =>
    apiCall('/assuncao/request/create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getRequest: (id) => apiCall(`/assuncao/request/${id}`),

  updateRequest: (id, data) =>
    apiCall(`/assuncao/request/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  searchRequests: (params = {}) =>
    apiCall('/assuncao/request/search', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  cancelRequest: (id) =>
    apiCall(`/assuncao/request/${id}/cancel`, {
      method: 'POST',
    }),

  // CotaBank endpoints
  listCotaBanks: (filters = {}) => {
    return apiCall('/assuncao/cota-bank/list', {
      method: 'POST',
      body: JSON.stringify(filters),
    });
  },

  getCotaBank: (id) => apiCall(`/assuncao/cota-bank/${id}`),

  // Simulação de transferValue - cenário principal: criar DebtTransfer
  simulateTransferValue: (data) =>
    apiCall('/assuncao/debt-transfer-listing/simulate-transfer-value', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Simulação de transferValue - cenário CotaBank: modificar valor
  simulateCotaBankTransferValue: (data) =>
    apiCall('/assuncao/cota-bank/simulate-transfer-value', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateRepasseValue: (data) =>
    apiCall('/assuncao/cota-bank/update-repasse-value', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  confirmRepasseIncrease: (data) =>
    apiCall('/assuncao/cota-bank/confirm-repasse-increase', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // DebtAcquisition endpoints
  listDebtAcquisitions: (filters = {}) => {
    return apiCall('/assuncao/debt-acquisition/list', {
      method: 'POST',
      body: JSON.stringify(filters),
    });
  },

  createAcquisitionFromCotaBank: (data) =>
    apiCall('/assuncao/debt-acquisition/create-from-cotabank', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getDebtAcquisition: (id) =>
    apiCall(`/assuncao/debt-acquisition/${id}`),

  addCotasToAcquisition: (data) =>
    apiCall('/assuncao/debt-acquisition/add-cotas', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  startDebtAcquisition: (id) =>
    apiCall(`/assuncao/debt-acquisition/${id}/start`, {
      method: 'POST',
    }),

  createPayment: (data) =>
    apiCall('/assuncao/debt-acquisition/create-payment', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createCommissions: (data) =>
    apiCall('/assuncao/debt-acquisition/create-commissions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancelDebtAcquisition: (id, data) =>
    apiCall(`/assuncao/debt-acquisition/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Whitelist endpoints
  listWhitelists: (filters = {}) => {
    return apiCall('/assuncao/whitelist/list', {
      method: 'POST',
      body: JSON.stringify(filters),
    });
  },

  listWhitelistsByCommissionedID: (commissionedID) => {
    return apiCall(`/assuncao/whitelist/by-commissioned/${commissionedID}`, {
      method: 'GET',
    });
  },

  createWhitelist: (data) =>
    apiCall('/assuncao/whitelist/create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getWhitelist: (id) => apiCall(`/assuncao/whitelist/${id}`),

  updateWhitelist: (id, data) =>
    apiCall(`/assuncao/whitelist/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteWhitelist: (id) =>
    apiCall(`/assuncao/whitelist/${id}`, {
      method: 'DELETE',
    }),

  checkWhitelist: (data) =>
    apiCall('/assuncao/whitelist/check', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // WhitelistEntry endpoints
  listWhitelistEntries: (whitelistID, filters = {}) => {
    return apiCall('/assuncao/whitelist-entry/list', {
      method: 'POST',
      body: JSON.stringify({
        ...filters,
        whitelistID: whitelistID,
      }),
    });
  },

  getWhitelistEntry: (id) => apiCall(`/assuncao/whitelist-entry/${id}`),

  createWhitelistEntry: (data) =>
    apiCall('/assuncao/whitelist-entry/create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  uploadWhitelistDocument: async (whitelistID, file, documentType, whitelistEntryID = null) => {
    const formData = new FormData();
    formData.append('whitelistID', whitelistID);
    formData.append('documentType', documentType);
    formData.append('document', file);
    if (whitelistEntryID) {
      formData.append('whitelistEntryID', whitelistEntryID);
    }

    const headers = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/assuncao/whitelist-document/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (response.status === 401) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      if (_onUnauthorized) _onUnauthorized();
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.detail || error.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  },

  uploadWhitelistEntryDocument: async (whitelistID, file, propertyAddress, propertyDocument) => {
    const formData = new FormData();
    formData.append('whitelistID', whitelistID);
    formData.append('document', file);
    if (propertyAddress) formData.append('propertyAddress', propertyAddress);
    if (propertyDocument) formData.append('propertyDocument', propertyDocument);

    const headers = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/assuncao/whitelist-entry/upload-document`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (response.status === 401) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      if (_onUnauthorized) _onUnauthorized();
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  },

  updateWhitelistEntry: (id, data) =>
    apiCall(`/assuncao/whitelist-entry/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateAnalysisStatus: (id, data) =>
    apiCall(`/assuncao/whitelist-entry/${id}/update-analysis-status`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  retryAnalysis: (id) =>
    apiCall(`/assuncao/whitelist-entry/${id}/retry-analysis`, {
      method: 'POST',
    }),

  // Payment endpoints
  getAcquisitionPayments: (acquisitionId) =>
    apiCall(`/assuncao/payment/acquisition/${acquisitionId}/payments`),

  getDebtTransferPayments: (debtTransferId) =>
    apiCall(`/assuncao/payment/debt-transfer/${debtTransferId}/payments`),
};

