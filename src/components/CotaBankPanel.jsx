import { useState, useEffect } from 'react';
import { api } from '../services/api';

export function CotaBankPanel() {
  const [cotaBanks, setCotaBanks] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modifyRepasseModal, setModifyRepasseModal] = useState(null);
  const [newTransferValue, setNewTransferValue] = useState('');
  const [simulationResult, setSimulationResult] = useState(null);
  const [simulationLoading, setSimulationLoading] = useState(false);
  const [cotaBankDetails, setCotaBankDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [filters, setFilters] = useState({
    isSold: null,
    status: '',
    debtTransferID: '',
    debtAcquisitionID: '',
    cotaInfoID: '',
    currentPage: 1,
    pageSize: 20,
    orderBy: 'createdAt',
    orderDirection: 'desc',
  });

  const handleListCotaBanks = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        isSold: filters.isSold === '' ? null : filters.isSold === 'true' ? true : filters.isSold === 'false' ? false : null,
        status: filters.status || null,
        debtTransferID: filters.debtTransferID || null,
        debtAcquisitionID: filters.debtAcquisitionID || null,
        cotaInfoID: filters.cotaInfoID || null,
      };
      const result = await api.listCotaBanks(params);
      setCotaBanks(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Simulação de repasse em tempo real ao alterar o valor
  useEffect(() => {
    if (!modifyRepasseModal || !newTransferValue) {
      setSimulationResult(null);
      return;
    }
    const value = parseFloat(newTransferValue);
    if (isNaN(value) || value <= 0) {
      setSimulationResult(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSimulationLoading(true);
      setSimulationResult(null);
      try {
        const result = await api.simulateCotaBankTransferValue({
          cotaBankID: modifyRepasseModal.quotaBankID,
          newTransferValue: value,
        });
        setSimulationResult(result);
      } catch (err) {
        setSimulationResult({ error: err.message });
      } finally {
        setSimulationLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [modifyRepasseModal, newTransferValue]);

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', marginBottom: '20px' }}>
      <h2>CotaBank - Central de Negociação</h2>

      <div style={{ marginBottom: '20px' }}>
        <h3>Filtros</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <div>
            <label>Status:</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              style={{ padding: '8px', width: '100%' }}
            >
              <option value="">Todos</option>
              <option value="AVAILABLE">Disponível</option>
              <option value="RESERVED">Reservado</option>
              <option value="IN_PROGRESS">Em Processo</option>
              <option value="CHANGE_ON_GOING">Modificação em Andamento</option>
              <option value="SOLD">Vendido</option>
              <option value="RETURNED">Devolvido</option>
            </select>
          </div>
          <div>
            <label>Vendido (isSold):</label>
            <select
              value={filters.isSold === null ? '' : filters.isSold ? 'true' : 'false'}
              onChange={(e) => {
                const value = e.target.value;
                setFilters({
                  ...filters,
                  isSold: value === '' ? null : value === 'true',
                });
              }}
              style={{ padding: '8px', width: '100%' }}
            >
              <option value="">Todos</option>
              <option value="false">Não Vendido</option>
              <option value="true">Vendido</option>
            </select>
          </div>
          <div>
            <label>DebtTransferID:</label>
            <input
              type="text"
              placeholder="DebtTransferID (opcional)"
              value={filters.debtTransferID}
              onChange={(e) => setFilters({ ...filters, debtTransferID: e.target.value })}
              style={{ padding: '8px', width: '100%' }}
            />
          </div>
          <div>
            <label>DebtAcquisitionID:</label>
            <input
              type="text"
              placeholder="DebtAcquisitionID (opcional)"
              value={filters.debtAcquisitionID}
              onChange={(e) => setFilters({ ...filters, debtAcquisitionID: e.target.value })}
              style={{ padding: '8px', width: '100%' }}
            />
          </div>
          <div>
            <label>CotaInfoID:</label>
            <input
              type="text"
              placeholder="CotaInfoID (opcional)"
              value={filters.cotaInfoID}
              onChange={(e) => setFilters({ ...filters, cotaInfoID: e.target.value })}
              style={{ padding: '8px', width: '100%' }}
            />
          </div>
          <div>
            <label>Página:</label>
            <input
              type="number"
              min="1"
              value={filters.currentPage}
              onChange={(e) => setFilters({ ...filters, currentPage: parseInt(e.target.value) || 1 })}
              style={{ padding: '8px', width: '100%' }}
            />
          </div>
          <div>
            <label>Itens por página:</label>
            <input
              type="number"
              min="1"
              max="100"
              value={filters.pageSize}
              onChange={(e) => setFilters({ ...filters, pageSize: parseInt(e.target.value) || 20 })}
              style={{ padding: '8px', width: '100%' }}
            />
          </div>
        </div>
        <button
          onClick={handleListCotaBanks}
          disabled={loading}
          style={{
            marginTop: '10px',
            padding: '10px 20px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Carregando...' : 'Listar CotaBanks'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
          Erro: {error}
        </div>
      )}

      {cotaBanks && (
        <div>
          <h3>
            Resultados ({cotaBanks.totalRecords} total, página {cotaBanks.currentPage} de{' '}
            {cotaBanks.totalPages})
          </h3>
          
          {/* Seção para cotas em CHANGE_ON_GOING */}
          {cotaBanks.data && cotaBanks.data.filter(cb => cb.status === 'CHANGE_ON_GOING').length > 0 && (
            <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#fff3e0', border: '2px solid #FF9800', borderRadius: '5px' }}>
              <h4 style={{ marginTop: 0, color: '#E65100' }}>
                ⚠️ Cotas Aguardando Confirmação de Pagamento ({cotaBanks.data.filter(cb => cb.status === 'CHANGE_ON_GOING').length})
              </h4>
              <p style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
                Estas cotas tiveram o valor do repasse aumentado e estão aguardando confirmação do pagamento da diferença.
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#FFE0B2' }}>
                      <th style={{ padding: '8px', border: '1px solid #ddd' }}>QuotaBankID</th>
                      <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                      <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Original</th>
                      <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Atual</th>
                      <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Pendente</th>
                      <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cotaBanks.data
                      .filter(cb => cb.status === 'CHANGE_ON_GOING')
                      .map((cotaBank) => (
                        <tr key={cotaBank.quotaBankID}>
                          <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                            {cotaBank.quotaBankID.substring(0, 8)}...
                          </td>
                          <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                            {cotaBank.cotaInfoID.substring(0, 8)}...
                          </td>
                          <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold' }}>
                            {cotaBank.originalTransferValue
                              ? `R$ ${parseFloat(cotaBank.originalTransferValue).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              : '-'}
                          </td>
                          <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold', color: '#4CAF50' }}>
                            {cotaBank.currentTransferValue
                              ? `R$ ${parseFloat(cotaBank.currentTransferValue).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              : '-'}
                          </td>
                          <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold', color: '#FF9800' }}>
                            {cotaBank.pendingIncreaseAmount
                              ? `R$ ${parseFloat(cotaBank.pendingIncreaseAmount).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              : '-'}
                          </td>
                          <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                            <button
                              onClick={async () => {
                                if (!confirm(`Confirmar pagamento de R$ ${cotaBank.pendingIncreaseAmount ? parseFloat(cotaBank.pendingIncreaseAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0,00'} para esta cota?`)) {
                                  return;
                                }
                                try {
                                  setLoading(true);
                                  await api.confirmRepasseIncrease({
                                    cotaBankID: cotaBank.quotaBankID,
                                  });
                                  alert('Pagamento confirmado! A cota voltou para status DISPONÍVEL.');
                                  await handleListCotaBanks();
                                } catch (err) {
                                  alert(`Erro: ${err.message}`);
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              disabled={loading}
                              style={{
                                padding: '6px 12px',
                                fontSize: '12px',
                                backgroundColor: '#4CAF50',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                fontWeight: 'bold',
                              }}
                            >
                              {loading ? 'Confirmando...' : 'Confirmar Pagamento'}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0f0f0' }}>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>QuotaBankID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>CotaInfoID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Status</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Vendido</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>DebtTransferID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>DebtAcquisitionID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Parcela Paga</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Criado em</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Vendido em</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {cotaBanks.data && cotaBanks.data.length > 0 ? (
                  cotaBanks.data.map((cotaBank) => (
                    <tr key={cotaBank.quotaBankID}>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {cotaBank.quotaBankID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {cotaBank.cotaInfoID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            backgroundColor:
                              cotaBank.status === 'SOLD' || cotaBank.isSold
                                ? '#f44336'
                                : cotaBank.status === 'RETURNED'
                                ? '#795548'
                                : cotaBank.status === 'RESERVED'
                                ? '#FF9800'
                                : cotaBank.status === 'IN_PROGRESS'
                                ? '#FFC107'
                                : cotaBank.status === 'CHANGE_ON_GOING'
                                ? '#9C27B0'
                                : '#4CAF50',
                            color: 'white',
                            fontWeight: 'bold',
                            fontSize: '12px',
                          }}
                        >
                          {cotaBank.status === 'SOLD' || cotaBank.isSold
                            ? 'Vendido'
                            : cotaBank.status === 'RETURNED'
                            ? 'Devolvido'
                            : cotaBank.status === 'RESERVED'
                            ? 'Reservado'
                            : cotaBank.status === 'IN_PROGRESS'
                            ? 'Em Processo'
                            : cotaBank.status === 'CHANGE_ON_GOING'
                            ? 'Modificação em Andamento'
                            : 'Disponível'}
                        </span>
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            backgroundColor: cotaBank.isSold ? '#ffcdd2' : '#c8e6c9',
                            color: cotaBank.isSold ? '#c62828' : '#2e7d32',
                            fontWeight: 'bold',
                          }}
                        >
                          {cotaBank.isSold ? 'Sim' : 'Não'}
                        </span>
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {cotaBank.debtTransferID ? cotaBank.debtTransferID.substring(0, 8) + '...' : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {cotaBank.debtAcquisitionID ? cotaBank.debtAcquisitionID.substring(0, 8) + '...' : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {cotaBank.paidInstallmentValue
                          ? `R$ ${parseFloat(cotaBank.paidInstallmentValue).toFixed(2)}`
                          : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {new Date(cotaBank.createdAt).toLocaleString('pt-BR')}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {cotaBank.soldAt ? new Date(cotaBank.soldAt).toLocaleString('pt-BR') : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {cotaBank.status === 'AVAILABLE' && !cotaBank.isSold && (
                            <button
                              onClick={async () => {
                                try {
                                  setDetailsLoading(true);
                                  const details = await api.getCotaBank(cotaBank.quotaBankID);
                                  setCotaBankDetails(details);
                                  setModifyRepasseModal(cotaBank);
                                } catch (err) {
                                  alert(`Erro ao carregar detalhes: ${err.message}`);
                                } finally {
                                  setDetailsLoading(false);
                                }
                              }}
                              disabled={detailsLoading}
                              style={{
                                padding: '4px 8px',
                                fontSize: '12px',
                                backgroundColor: '#FF9800',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: detailsLoading ? 'not-allowed' : 'pointer',
                              }}
                            >
                              Modificar Repasse
                            </button>
                          )}
                          {cotaBank.status === 'CHANGE_ON_GOING' && (
                            <button
                              onClick={async () => {
                                try {
                                  setLoading(true);
                                  await api.confirmRepasseIncrease({
                                    cotaBankID: cotaBank.quotaBankID,
                                  });
                                  alert('Pagamento da diferença confirmado!');
                                  await handleListCotaBanks();
                                } catch (err) {
                                  alert(`Erro: ${err.message}`);
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              disabled={loading}
                              style={{
                                padding: '4px 8px',
                                fontSize: '12px',
                                backgroundColor: '#4CAF50',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                              }}
                            >
                              Confirmar Pagamento
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" style={{ padding: '20px', textAlign: 'center' }}>
                      Nenhum CotaBank encontrado
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modifyRepasseModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setModifyRepasseModal(null)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              maxWidth: '500px',
              width: '90%',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Modificar Valor do Repasse</h3>
            <p>
              <strong>CotaBankID:</strong> {modifyRepasseModal.quotaBankID.substring(0, 8)}...
            </p>
            <p>
              <strong>CotaInfoID:</strong> {modifyRepasseModal.cotaInfoID.substring(0, 8)}...
            </p>
            {cotaBankDetails && (
              <>
                {cotaBankDetails.originalTransferValue && (
                  <p style={{ color: '#2196F3', fontWeight: 'bold' }}>
                    <strong>Valor Original do Repasse:</strong> R${' '}
                    {parseFloat(cotaBankDetails.originalTransferValue).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                )}
                {cotaBankDetails.currentTransferValue && (
                  <p style={{ color: '#666' }}>
                    <strong>Valor Atual do Repasse:</strong> R${' '}
                    {parseFloat(cotaBankDetails.currentTransferValue).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                )}
              </>
            )}
            {modifyRepasseModal.pendingIncreaseAmount && (
              <p style={{ color: '#FF9800', fontWeight: 'bold' }}>
                <strong>Valor Pendente de Pagamento:</strong> R${' '}
                {parseFloat(modifyRepasseModal.pendingIncreaseAmount).toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            )}
            {modifyRepasseModal.refundAmount && (
              <p style={{ color: '#4CAF50' }}>
                <strong>Valor a Devolver:</strong> R${' '}
                {parseFloat(modifyRepasseModal.refundAmount).toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            )}
            {modifyRepasseModal.status === 'CHANGE_ON_GOING' && (
              <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#fff3e0', borderRadius: '5px', border: '1px solid #FF9800' }}>
                <p style={{ margin: 0, color: '#E65100', fontWeight: 'bold' }}>
                  ⚠️ Este CotaBank está aguardando confirmação de pagamento da diferença.
                </p>
                <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>
                  Após confirmar o pagamento, o status voltará para DISPONÍVEL.
                </p>
              </div>
            )}
            {modifyRepasseModal.status !== 'CHANGE_ON_GOING' && (
              <div style={{ marginTop: '15px' }}>
                <label>
                  Novo Valor do Repasse (transferValue):
                  <input
                    type="number"
                    step="0.01"
                    value={newTransferValue}
                    onChange={(e) => setNewTransferValue(e.target.value)}
                    placeholder="Ex: 10000.00"
                    style={{
                      width: '100%',
                      padding: '8px',
                      marginTop: '5px',
                      fontSize: '14px',
                    }}
                  />
                </label>
                {simulationLoading && (
                  <p style={{ marginTop: '8px', color: '#666', fontSize: '13px' }}>
                    Calculando...
                  </p>
                )}
                {simulationResult && !simulationResult.error && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px',
                      backgroundColor: simulationResult.isIncrease ? '#fff3e0' : '#e8f5e9',
                      borderRadius: '5px',
                      border: `1px solid ${simulationResult.isIncrease ? '#FF9800' : '#4CAF50'}`,
                    }}
                  >
                    {simulationResult.pendingIncreaseAmount != null && (
                      <p style={{ margin: 0, color: '#E65100', fontWeight: 'bold' }}>
                        Valor a pagar:{' '}
                        {parseFloat(simulationResult.pendingIncreaseAmount).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 2,
                        })}
                      </p>
                    )}
                    {simulationResult.refundAmount != null && (
                      <p style={{ margin: 0, color: '#2E7D32', fontWeight: 'bold' }}>
                        Valor a devolver:{' '}
                        {parseFloat(simulationResult.refundAmount).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 2,
                        })}
                      </p>
                    )}
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
                      Novo crédito líquido:{' '}
                      {parseFloat(simulationResult.newTransferredCredit).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                        minimumFractionDigits: 2,
                      })}
                    </p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
                      Intermediação:{' '}
                      {simulationResult.intermediationFeeAmount != null &&
                        parseFloat(simulationResult.intermediationFeeAmount).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 2,
                        })}
                    </p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
                      Comissão transfer:{' '}
                      {simulationResult.transferCommissionAmount != null &&
                        parseFloat(simulationResult.transferCommissionAmount).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 2,
                        })}
                    </p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
                      Comissão aquisição:{' '}
                      {simulationResult.acquisitionCommissionAmount != null &&
                        parseFloat(simulationResult.acquisitionCommissionAmount).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 2,
                        })}
                    </p>
                  </div>
                )}
                {simulationResult?.error && (
                  <p style={{ marginTop: '8px', color: '#c62828', fontSize: '13px' }}>
                    {simulationResult.error}
                  </p>
                )}
              </div>
            )}
            <div
              style={{
                display: 'flex',
                gap: '10px',
                marginTop: '20px',
                justifyContent: 'flex-end',
              }}
            >
              <button
                onClick={() => {
                  setModifyRepasseModal(null);
                  setNewTransferValue('');
                  setCotaBankDetails(null);
                  setSimulationResult(null);
                }}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#ccc',
                  color: 'black',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  if (!newTransferValue || parseFloat(newTransferValue) <= 0) {
                    alert('Por favor, informe um valor válido');
                    return;
                  }
                  try {
                    setLoading(true);
                    await api.updateRepasseValue({
                      cotaBankID: modifyRepasseModal.quotaBankID,
                      newTransferValue: parseFloat(newTransferValue),
                    });
                    alert('Valor do repasse modificado com sucesso!');
                    setModifyRepasseModal(null);
                    setNewTransferValue('');
                    setCotaBankDetails(null);
                    setSimulationResult(null);
                    await handleListCotaBanks();
                  } catch (err) {
                    alert(`Erro: ${err.message}`);
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading || !newTransferValue}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#2196F3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: loading || !newTransferValue ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

