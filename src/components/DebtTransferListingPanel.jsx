import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useCommissionedID } from '../contexts/CommissionedIDContext';

export function DebtTransferListingPanel() {
  const { commissionedID: loggedCommissionedID } = useCommissionedID();
  const [listings, setListings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    cotaInfoID: '',
    debtTransferID: '',
    availableOnly: false,
    activeOnly: true,
    idComissionado: '',
    clientDocument: '',
    currentPage: 1,
    pageSize: 10,
    orderBy: 'createdAt',
    orderDirection: 'asc',
  });

  // Update idComissionado filter when loggedCommissionedID changes
  useEffect(() => {
    if (loggedCommissionedID && !filters.idComissionado) {
      setFilters((prev) => ({ ...prev, idComissionado: loggedCommissionedID }));
    }
  }, [loggedCommissionedID]);
  const [calculateData, setCalculateData] = useState({
    cotaInfoIDs: '',
    idComissionado: '',
  });

  const handleListListings = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        cotaInfoID: filters.cotaInfoID || null,
        debtTransferID: filters.debtTransferID || null,
        idComissionado: filters.idComissionado || loggedCommissionedID || null,
        clientDocument: filters.clientDocument || null,
      };
      const result = await api.listDebtTransferListings(params);
      setListings(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = {};
      
      // Only include cotaInfoIDs if provided
      if (calculateData.cotaInfoIDs && calculateData.cotaInfoIDs.trim()) {
        data.cotaInfoIDs = calculateData.cotaInfoIDs
          .split(',')
          .map((id) => id.trim())
          .filter((id) => id);
      }
      
      // Only include idComissionado if provided
      if (calculateData.idComissionado && calculateData.idComissionado.trim()) {
        data.idComissionado = calculateData.idComissionado.trim();
      }
      
      const result = await api.calculateDebtTransferListings(data);
      alert(`Calculadas ${result.listings_count} listings!`);
      await handleListListings();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', marginBottom: '20px' }}>
      <h2>Debt Transfer Listings</h2>

      <div style={{ marginBottom: '20px' }}>
        <h3>Calcular Listings</h3>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <input
            type="text"
            placeholder="CotaInfoIDs (separados por vírgula)"
            value={calculateData.cotaInfoIDs}
            onChange={(e) =>
              setCalculateData({ ...calculateData, cotaInfoIDs: e.target.value })
            }
            style={{ flex: 1, padding: '8px' }}
          />
          <input
            type="text"
            placeholder="ID Comissionado"
            value={calculateData.idComissionado}
            onChange={(e) =>
              setCalculateData({ ...calculateData, idComissionado: e.target.value })
            }
            style={{ width: '200px', padding: '8px' }}
          />
          <button onClick={handleCalculate} disabled={loading}>
            {loading ? 'Calculando...' : 'Calcular Listings'}
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Filtros</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <input
            type="text"
            placeholder="CotaInfoID"
            value={filters.cotaInfoID}
            onChange={(e) => setFilters({ ...filters, cotaInfoID: e.target.value })}
            style={{ padding: '8px' }}
          />
          <input
            type="text"
            placeholder="DebtTransferID"
            value={filters.debtTransferID}
            onChange={(e) => setFilters({ ...filters, debtTransferID: e.target.value })}
            style={{ padding: '8px' }}
          />
          <input
            type="text"
            placeholder="ID Comissionado"
            value={filters.idComissionado}
            onChange={(e) => setFilters({ ...filters, idComissionado: e.target.value })}
            style={{ padding: '8px' }}
          />
          <input
            type="text"
            placeholder="CPF/CNPJ do Cliente"
            value={filters.clientDocument}
            onChange={(e) => setFilters({ ...filters, clientDocument: e.target.value })}
            style={{ padding: '8px' }}
          />
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <label>
              <input
                type="checkbox"
                checked={filters.availableOnly}
                onChange={(e) =>
                  setFilters({ ...filters, availableOnly: e.target.checked })
                }
              />
              Apenas Disponíveis
            </label>
            <label>
              <input
                type="checkbox"
                checked={filters.activeOnly}
                onChange={(e) =>
                  setFilters({ ...filters, activeOnly: e.target.checked })
                }
              />
              Apenas Ativas
            </label>
          </div>
        </div>
        <button
          onClick={handleListListings}
          disabled={loading}
          style={{ marginTop: '10px', padding: '10px 20px' }}
        >
          {loading ? 'Carregando...' : 'Listar Listings'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px' }}>Erro: {error}</div>
      )}

      {listings && (
        <div>
          <h3>
            Resultados ({listings.totalRecords} total, página {listings.currentPage} de{' '}
            {listings.totalPages})
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0f0f0' }}>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>ID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Cliente (CPF/CNPJ)</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Transfer Value</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>
                    Transferred Credit
                  </th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ativa</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>
                    DebtTransferID
                  </th>
                </tr>
              </thead>
              <tbody>
                {listings.data && listings.data.length > 0 ? (
                  listings.data.map((listing) => (
                    <tr key={listing.debtTransferListingID}>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {listing.debtTransferListingID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {listing.cotaInfoID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {listing.clientDocument || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        R$ {parseFloat(listing.transferValue).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        R$ {parseFloat(listing.transferredCredit).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {listing.isActive ? '✅' : '❌'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {listing.debtTransferID
                          ? listing.debtTransferID.substring(0, 8) + '...'
                          : '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ padding: '20px', textAlign: 'center' }}>
                      Nenhuma listing encontrada
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

