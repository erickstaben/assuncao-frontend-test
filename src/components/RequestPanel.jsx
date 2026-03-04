import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { CreateDebtTransferModal } from './CreateDebtTransferModal';

export function RequestPanel() {
  const [requests, setRequests] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchParams, setSearchParams] = useState({
    status: '',
    specificCommissionedID: '',
    minCreditValue: '',
    maxCreditValue: '',
    isValid: '',
    page: 1,
    pageSize: 20,
  });
  const [createData, setCreateData] = useState({
    creditValue: '',
    debtAcquisitionShow: false,
    specificCommissionedID: '',
    expirationDate: '',
  });

  // Load user's created requests from localStorage
  const [userCreatedRequests, setUserCreatedRequests] = useState(new Set());
  
  // Modal state
  const [showCreateDebtTransferModal, setShowCreateDebtTransferModal] = useState(false);
  const [selectedRequestForDebtTransfer, setSelectedRequestForDebtTransfer] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('userCreatedRequests');
    if (saved) {
      try {
        setUserCreatedRequests(new Set(JSON.parse(saved)));
      } catch (e) {
        console.error('Error loading user created requests:', e);
      }
    }
  }, []);

  const saveUserCreatedRequest = (requestId) => {
    const newSet = new Set([...userCreatedRequests, requestId]);
    setUserCreatedRequests(newSet);
    localStorage.setItem('userCreatedRequests', JSON.stringify([...newSet]));
  };

  const handleSearchRequests = async (pageOverride = null) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        status: searchParams.status || null,
        specificCommissionedID: searchParams.specificCommissionedID || null,
        minCreditValue: searchParams.minCreditValue ? parseFloat(searchParams.minCreditValue) : null,
        maxCreditValue: searchParams.maxCreditValue ? parseFloat(searchParams.maxCreditValue) : null,
        isValid: searchParams.isValid === '' ? null : searchParams.isValid === 'true',
        page: pageOverride !== null ? pageOverride : searchParams.page,
        pageSize: searchParams.pageSize,
      };
      const result = await api.searchRequests(params);
      setRequests(result);
      if (pageOverride !== null) {
        setSearchParams({ ...searchParams, page: pageOverride });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = {
        creditValue: parseFloat(createData.creditValue),
        debtAcquisitionShow: createData.debtAcquisitionShow,
        specificCommissionedID: createData.specificCommissionedID || null,
        expirationDate: createData.expirationDate || null,
      };
      const result = await api.createRequest(data);
      saveUserCreatedRequest(result.requestID);
      alert(`Request criada com sucesso! ID: ${result.requestID}`);
      // Reset form
      setCreateData({
        creditValue: '',
        debtAcquisitionShow: false,
        specificCommissionedID: '',
        expirationDate: '',
      });
      // Refresh list
      handleSearchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    if (!confirm('Tem certeza que deseja cancelar esta request?')) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.cancelRequest(requestId);
      alert('Request cancelada com sucesso!');
      handleSearchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('pt-BR');
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Requests</h2>

      {/* Create Request Form */}
      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '5px',
          padding: '20px',
          marginBottom: '20px',
          backgroundColor: '#f9f9f9',
        }}
      >
        <h3>Criar Nova Request</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <div>
            <label>
              Valor do Crédito (R$):
              <input
                type="number"
                step="0.01"
                value={createData.creditValue}
                onChange={(e) => setCreateData({ ...createData, creditValue: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
                placeholder="0.00"
              />
            </label>
          </div>
          <div>
            <label>
              ID Comissionado Específico (opcional):
              <input
                type="text"
                value={createData.specificCommissionedID}
                onChange={(e) => setCreateData({ ...createData, specificCommissionedID: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
                placeholder="Deixe vazio para todos"
              />
            </label>
          </div>
          <div>
            <label>
              Data de Expiração (opcional):
              <input
                type="datetime-local"
                value={createData.expirationDate}
                onChange={(e) => setCreateData({ ...createData, expirationDate: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
              />
            </label>
          </div>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', marginTop: '25px' }}>
              <input
                type="checkbox"
                checked={createData.debtAcquisitionShow}
                onChange={(e) => setCreateData({ ...createData, debtAcquisitionShow: e.target.checked })}
                style={{ marginRight: '5px' }}
              />
              Aparecer para Aquisições
            </label>
          </div>
        </div>
        <button
          onClick={handleCreateRequest}
          disabled={loading || !createData.creditValue}
          style={{
            padding: '10px 20px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: loading || !createData.creditValue ? 'not-allowed' : 'pointer',
            opacity: loading || !createData.creditValue ? 0.6 : 1,
          }}
        >
          {loading ? 'Criando...' : 'Criar Request'}
        </button>
      </div>

      {/* Search Form */}
      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '5px',
          padding: '20px',
          marginBottom: '20px',
          backgroundColor: '#f0f0f0',
        }}
      >
        <h3>Buscar Requests</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '10px' }}>
          <div>
            <label>
              Status:
              <select
                value={searchParams.status}
                onChange={(e) => setSearchParams({ ...searchParams, status: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
              >
                <option value="">Todos</option>
                <option value="CREATED">CREATED</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="MATCHED">MATCHED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="SUCCESSFULLY_FINISHED">SUCCESSFULLY_FINISHED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="EXPIRED">EXPIRED</option>
              </select>
            </label>
          </div>
          <div>
            <label>
              ID Comissionado:
              <input
                type="text"
                value={searchParams.specificCommissionedID}
                onChange={(e) => setSearchParams({ ...searchParams, specificCommissionedID: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
                placeholder="Filtrar por comissionado"
              />
            </label>
          </div>
          <div>
            <label>
              Válida:
              <select
                value={searchParams.isValid}
                onChange={(e) => setSearchParams({ ...searchParams, isValid: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
              >
                <option value="">Todas</option>
                <option value="true">Sim</option>
                <option value="false">Não</option>
              </select>
            </label>
          </div>
          <div>
            <label>
              Valor Mínimo (R$):
              <input
                type="number"
                step="0.01"
                value={searchParams.minCreditValue}
                onChange={(e) => setSearchParams({ ...searchParams, minCreditValue: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
                placeholder="0.00"
              />
            </label>
          </div>
          <div>
            <label>
              Valor Máximo (R$):
              <input
                type="number"
                step="0.01"
                value={searchParams.maxCreditValue}
                onChange={(e) => setSearchParams({ ...searchParams, maxCreditValue: e.target.value })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
                placeholder="0.00"
              />
            </label>
          </div>
          <div>
            <label>
              Itens por Página:
              <input
                type="number"
                min="1"
                max="100"
                value={searchParams.pageSize}
                onChange={(e) => setSearchParams({ ...searchParams, pageSize: parseInt(e.target.value) })}
                style={{ width: '100%', padding: '5px', marginTop: '5px' }}
              />
            </label>
          </div>
        </div>
        <button
          onClick={handleSearchRequests}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Buscando...' : 'Buscar Requests'}
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div
          style={{
            padding: '10px',
            backgroundColor: '#ffebee',
            color: '#c62828',
            borderRadius: '5px',
            marginBottom: '20px',
          }}
        >
          ❌ Erro: {error}
        </div>
      )}

      {/* Results Table */}
      {requests && (
        <div>
          <h3>
            Resultados ({requests.totalRecords} total, página {requests.currentPage} de {requests.totalPages})
          </h3>
          {requests.data && requests.data.length > 0 ? (
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                backgroundColor: 'white',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#2196F3', color: 'white' }}>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>ID</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Valor Crédito</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Status</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Aparecer Aquisições</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Comissionado</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Válida</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Criada em</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Expira em</th>
                  <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #ddd' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {requests.data.map((req) => {
                  const isUserCreated = userCreatedRequests.has(req.requestID);
                  const canCancel = isUserCreated && req.status !== 'SUCCESSFULLY_FINISHED' && req.status !== 'CANCELLED';
                  return (
                    <tr key={req.requestID} style={{ borderBottom: '1px solid #ddd' }}>
                      <td style={{ padding: '10px', border: '1px solid #ddd', fontSize: '12px' }}>{req.requestID}</td>
                      <td style={{ padding: '10px', border: '1px solid #ddd' }}>{formatCurrency(req.creditValue)}</td>
                      <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '3px',
                            backgroundColor:
                              req.status === 'SUCCESSFULLY_FINISHED'
                                ? '#4CAF50'
                                : req.status === 'CANCELLED'
                                  ? '#f44336'
                                  : req.status === 'ACTIVE'
                                    ? '#2196F3'
                                    : '#ff9800',
                            color: 'white',
                            fontSize: '12px',
                          }}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'center' }}>
                        {req.debtAcquisitionShow ? '✅' : '❌'}
                      </td>
                      <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                        {req.specificCommissionedID || 'Todos'}
                      </td>
                      <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'center' }}>
                        {req.isValid ? '✅' : '❌'}
                      </td>
                      <td style={{ padding: '10px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {formatDate(req.createdAt)}
                      </td>
                      <td style={{ padding: '10px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {formatDate(req.expirationDate)}
                      </td>
                      <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {req.status !== 'SUCCESSFULLY_FINISHED' && req.status !== 'CANCELLED' && (
                            <button
                              onClick={() => {
                                setSelectedRequestForDebtTransfer(req);
                                setShowCreateDebtTransferModal(true);
                              }}
                              disabled={loading}
                              style={{
                                padding: '5px 10px',
                                backgroundColor: '#4CAF50',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                fontSize: '12px',
                              }}
                            >
                              Criar DebtTransfer
                            </button>
                          )}
                          {canCancel && (
                            <button
                              onClick={() => handleCancelRequest(req.requestID)}
                              disabled={loading}
                              style={{
                                padding: '5px 10px',
                                backgroundColor: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                fontSize: '12px',
                              }}
                            >
                              Cancelar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p>Nenhuma request encontrada.</p>
          )}
          {/* Pagination */}
          {requests.totalPages > 1 && (
            <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={() => {
                  const newPage = Math.max(1, requests.currentPage - 1);
                  handleSearchRequests(newPage);
                }}
                disabled={loading || requests.currentPage === 1}
                style={{
                  padding: '5px 15px',
                  backgroundColor: requests.currentPage === 1 ? '#ccc' : '#2196F3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: requests.currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Anterior
              </button>
              <span style={{ padding: '5px 15px', alignSelf: 'center' }}>
                Página {requests.currentPage} de {requests.totalPages}
              </span>
              <button
                onClick={() => {
                  const newPage = Math.min(requests.totalPages, requests.currentPage + 1);
                  handleSearchRequests(newPage);
                }}
                disabled={loading || requests.currentPage >= requests.totalPages}
                style={{
                  padding: '5px 15px',
                  backgroundColor: requests.currentPage >= requests.totalPages ? '#ccc' : '#2196F3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: requests.currentPage >= requests.totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Próxima
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create DebtTransfer Modal */}
      {showCreateDebtTransferModal && selectedRequestForDebtTransfer && (
        <CreateDebtTransferModal
          request={selectedRequestForDebtTransfer}
          onClose={() => {
            setShowCreateDebtTransferModal(false);
            setSelectedRequestForDebtTransfer(null);
          }}
          onSuccess={() => {
            // Refresh requests list if needed
            handleSearchRequests();
          }}
        />
      )}
    </div>
  );
}

