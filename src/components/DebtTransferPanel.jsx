import { useState } from 'react';
import { api } from '../services/api';
import { useCommissionedID } from '../contexts/CommissionedIDContext';
import { CreateDebtTransferModalSimple } from './CreateDebtTransferModalSimple';

export function DebtTransferPanel() {
  const { commissionedID: loggedCommissionedID } = useCommissionedID();
  const [transfers, setTransfers] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    requestID: '',
    currentPage: 1,
    pageSize: 10,
  });
  const [createData, setCreateData] = useState({
    requestID: '',
    pointOfSaleID: '',
    debtTransferListingIDs: '',
    transferValueOverrides: '',
  });
  const [paymentsModal, setPaymentsModal] = useState(null);
  const [payments, setPayments] = useState(null);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState(null);
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelCalculation, setCancelCalculation] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  const handleListTransfers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        status: filters.status || null,
        commissionedID: loggedCommissionedID || null,
        requestID: filters.requestID || null,
      };
      const result = await api.listDebtTransfers(params);
      setTransfers(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewPayments = async (id) => {
    setPaymentsModal(id);
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const result = await api.getDebtTransferPayments(id);
      setPayments(result);
    } catch (err) {
      setPaymentsError(err.message);
    } finally {
      setPaymentsLoading(false);
    }
  };

  const handleClosePayments = () => {
    setPaymentsModal(null);
    setPayments(null);
    setPaymentsError(null);
  };

  const handleViewCancelCalculation = async (id) => {
    setCancelModal(id);
    setCancelLoading(true);
    setCancelError(null);
    try {
      // Buscar informações do DebtTransfer
      const transfer = await api.getDebtTransfer(id);
      
      // Buscar payments relacionados
      const paymentsResult = await api.getDebtTransferPayments(id);
      const allPayments = paymentsResult.data || [];
      
      // Verificar se há pagamentos PAID - se houver, não pode cancelar
      const paidPayments = allPayments.filter(p => p.paymentStatus === 'PAID');
      if (paidPayments.length > 0) {
        const paidPrefixes = [...new Set(paidPayments.map(p => p.paymentPrefix))];
        setCancelError(
          `Não é possível cancelar este repasse porque existem ${paidPayments.length} título(s) com status PAID ` +
          `(prefixos: ${paidPrefixes.join(', ')}). ` +
          `Os títulos devem ser cancelados no sistema externo de pagamentos primeiro.`
        );
        setCancelLoading(false);
        return;
      }
      
      // Verificar se há pagamentos CREATED - se houver, precisam ser cancelados primeiro
      const createdPayments = allPayments.filter(p => p.paymentStatus === 'CREATED');
      
      // Se o status for CREATED e não houver payments, não precisa calcular nada (cancelamento simples)
      if (transfer.status === 'CREATED' && allPayments.length === 0) {
        const calculation = {
          transfer,
          payments: [],
          cotaBanks: [],
          calculations: [],
          isSimpleCancel: true,
          createdPayments: [],
          hasCreatedPayments: false,
        };
        setCancelCalculation(calculation);
        setCancelLoading(false);
        return;
      }

      // Se houver pagamentos CREATED, informar que precisam ser cancelados primeiro
      if (createdPayments.length > 0) {
        const calculation = {
          transfer,
          payments: allPayments,
          cotaBanks: [],
          calculations: [],
          isSimpleCancel: false,
          createdPayments: createdPayments,
          hasCreatedPayments: true,
        };
        setCancelCalculation(calculation);
        setCancelLoading(false);
        return;
      }

      // Para outros status, buscar CotaBanks para calcular devolução
      const cotaBanksResult = await api.listCotaBanks({
        debtTransferID: id,
        currentPage: 1,
        pageSize: 1000,
      });

      // Calcular valores de cancelamento
      const calculation = {
        transfer,
        payments: allPayments,
        cotaBanks: cotaBanksResult.data || [],
        calculations: [],
        isSimpleCancel: false,
        createdPayments: [],
        hasCreatedPayments: false,
      };

      // Para cada CotaBank, calcular devolução
      if (calculation.cotaBanks.length > 0 && calculation.payments.length > 0) {
        const repPayments = calculation.payments.filter(p => p.paymentPrefix === 'REP');
        
        calculation.cotaBanks.forEach(cotaBank => {
          const repPayment = repPayments.find(p => p.cotaInfoID === cotaBank.cotaInfoID);
          if (repPayment && repPayment.paymentDate) {
            const paymentDate = new Date(repPayment.paymentDate);
            const cancelDate = new Date();
            const daysDiff = Math.max(0, Math.floor((cancelDate - paymentDate) / (1000 * 60 * 60 * 24)));
            
            // Assumir adjustmentRate de 0.01% ao dia (será buscado do backend)
            const adjustmentRate = 0.0001; // 0.01% = 0.0001
            const valorRepassado = parseFloat(repPayment.amount);
            const correcaoDiaria = valorRepassado * adjustmentRate * daysDiff;
            const parcelasPagas = parseFloat(cotaBank.paidInstallmentValue || 0);
            const valorDevolucao = Math.max(0, valorRepassado + correcaoDiaria - parcelasPagas);

            calculation.calculations.push({
              cotaBank,
              repPayment,
              paymentDate: paymentDate.toLocaleDateString('pt-BR'),
              cancelDate: cancelDate.toLocaleDateString('pt-BR'),
              daysDiff,
              valorRepassado,
              correcaoDiaria,
              parcelasPagas,
              valorDevolucao,
            });
          }
        });
      }

      setCancelCalculation(calculation);
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelLoading(false);
    }
  };

  const handleCloseCancel = () => {
    setCancelModal(null);
    setCancelCalculation(null);
    setCancelError(null);
  };

  const handleCancelPayment = async (paymentId) => {
    if (!confirm('Tem certeza que deseja cancelar este título? Isso irá alterar o status para CANCELLED.')) {
      return;
    }
    
    try {
      setLoading(true);
      await api.cancelPayment(paymentId);
      alert('Título cancelado com sucesso!');
      // Recarregar o cálculo de cancelamento para atualizar a lista de CREATED
      if (cancelModal) {
        await handleViewCancelCalculation(cancelModal);
      }
      await handleListTransfers();
    } catch (err) {
      alert(`Erro ao cancelar título: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelModal) return;
    
    const transfer = cancelCalculation?.transfer;
    const isSimpleCancel = transfer?.status === 'CREATED' || cancelCalculation?.isSimpleCancel;
    
    // Se houver pagamentos CREATED, não permitir cancelar o repasse
    if (cancelCalculation?.hasCreatedPayments && cancelCalculation?.createdPayments?.length > 0) {
      alert('Não é possível cancelar o repasse enquanto houver títulos com status CREATED. Por favor, cancele os títulos primeiro.');
      return;
    }
    
    const confirmMessage = isSimpleCancel
      ? 'Tem certeza que deseja cancelar este DebtTransfer? Como ele ainda não foi iniciado, não haverá cálculos de devolução.'
      : 'Tem certeza que deseja cancelar este DebtTransfer? Isso irá calcular devoluções e marcar CotaBanks como RETURNED.';
    
    if (!confirm(confirmMessage)) {
      return;
    }
    
    try {
      setLoading(true);
      await api.cancelDebtTransfer(cancelModal, {
        cancellationDate: null,
      });
      alert('DebtTransfer cancelado com sucesso!');
      handleCloseCancel();
      await handleListTransfers();
    } catch (err) {
      alert(`Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTransfer = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!createData.pointOfSaleID || createData.pointOfSaleID.trim() === '') {
        alert('Point of Sale ID é obrigatório');
        return;
      }

      const data = {
        requestID: createData.requestID || null,
        commissionedID: loggedCommissionedID || null,
        pointOfSaleID: createData.pointOfSaleID || null,
        debtTransferListingIDs: createData.debtTransferListingIDs
          .split(',')
          .map((id) => id.trim())
          .filter((id) => id),
        transferValueOverrides: [],
      };
      const result = await api.createDebtTransfer(data);
      alert(`DebtTransfer criado: ${result.debtTransferID}`);
      await handleListTransfers();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', marginBottom: '20px' }}>
      <h2>Debt Transfers</h2>

      <div style={{ marginBottom: '20px' }}>
        <h3>Criar DebtTransfer</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: '10px 20px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            ✨ Criar DebtTransfer (Selecionar Listings)
          </button>
          <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '5px' }}>
            <strong>Método Simples:</strong> Use o botão acima para abrir um modal onde você pode selecionar múltiplas listings visualmente.
          </div>
          <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#fff3cd', borderRadius: '5px' }}>
            <strong>Método Manual (Avançado):</strong> Use os campos abaixo para criar via IDs.
          </div>
          <input
            type="text"
            placeholder="RequestID (opcional)"
            value={createData.requestID}
            onChange={(e) => setCreateData({ ...createData, requestID: e.target.value })}
            style={{ padding: '8px' }}
          />
          {loggedCommissionedID && (
            <div style={{ padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px', fontSize: '14px' }}>
              <strong>Seu CommissionedID:</strong> {loggedCommissionedID}
            </div>
          )}
          <input
            type="text"
            placeholder="Point of Sale ID *"
            value={createData.pointOfSaleID}
            onChange={(e) =>
              setCreateData({ ...createData, pointOfSaleID: e.target.value })
            }
            style={{ padding: '8px', border: '2px solid #FF9800' }}
            required
          />
          <input
            type="text"
            placeholder="DebtTransferListingIDs (separados por vírgula)"
            value={createData.debtTransferListingIDs}
            onChange={(e) =>
              setCreateData({ ...createData, debtTransferListingIDs: e.target.value })
            }
            style={{ padding: '8px' }}
          />
          <button onClick={handleCreateTransfer} disabled={loading}>
            {loading ? 'Criando...' : 'Criar DebtTransfer (Manual)'}
          </button>
        </div>
      </div>

      {showCreateModal && (
        <CreateDebtTransferModalSimple
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            handleListTransfers();
          }}
        />
      )}

      <div style={{ marginBottom: '20px' }}>
        <h3>Filtros</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <input
            type="text"
            placeholder="Status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            style={{ padding: '8px' }}
          />
          <input
            type="text"
            placeholder="RequestID"
            value={filters.requestID}
            onChange={(e) => setFilters({ ...filters, requestID: e.target.value })}
            style={{ padding: '8px' }}
          />
        </div>
        <button
          onClick={handleListTransfers}
          disabled={loading}
          style={{ marginTop: '10px', padding: '10px 20px' }}
        >
          {loading ? 'Carregando...' : 'Listar DebtTransfers'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px' }}>Erro: {error}</div>
      )}

      {transfers && (
        <div>
          <h3>
            Resultados ({transfers.totalRecords} total, página {transfers.currentPage} de{' '}
            {transfers.totalPages})
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0f0f0' }}>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>ID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>
                    CommissionedID
                  </th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>RequestID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Listings</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {transfers.data && transfers.data.length > 0 ? (
                  transfers.data.map((transfer) => (
                    <tr key={transfer.debtTransferID}>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {transfer.debtTransferID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            backgroundColor:
                              transfer.status === 'SUCCESSFULLY_FINISHED'
                                ? '#c8e6c9'
                                : transfer.status === 'BILLING_PENDING'
                                ? '#ffe0b2'
                                : transfer.status === 'IN_PROGRESS'
                                  ? '#fff9c4'
                                  : transfer.status === 'CANCELLED'
                                    ? '#ffcdd2'
                                    : '#e3f2fd',
                            color:
                              transfer.status === 'SUCCESSFULLY_FINISHED'
                                ? '#2e7d32'
                                : transfer.status === 'BILLING_PENDING'
                                ? '#e65100'
                                : transfer.status === 'IN_PROGRESS'
                                  ? '#f57f17'
                                  : transfer.status === 'CANCELLED'
                                    ? '#c62828'
                                    : '#1565c0',
                            fontWeight: 'bold',
                          }}
                        >
                        {transfer.status}
                        </span>
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {transfer.commissionedID || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {transfer.requestID || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {transfer.debtTransferListings?.length || 0}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {transfer.status === 'CREATED' && (
                            <button
                              onClick={async () => {
                                try {
                                  setLoading(true);
                                  await api.startDebtTransfer(transfer.debtTransferID);
                                  alert('DebtTransfer iniciado com sucesso!');
                                  await handleListTransfers();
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
                              Start
                            </button>
                          )}
                          {transfer.status === 'IN_PROGRESS' && (
                            <button
                              onClick={async () => {
                                try {
                                  setLoading(true);
                                  await api.createBilling({
                                    debtTransferID: transfer.debtTransferID,
                                  });
                                  alert('Billing criado com sucesso!');
                                  await handleListTransfers();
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
                                backgroundColor: '#FF9800',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                              }}
                            >
                              Create Billing
                            </button>
                          )}
                          {transfer.status === 'BILLING_PENDING' && (
                            <button
                              onClick={async () => {
                                try {
                                  setLoading(true);
                                  await api.finishDebtTransfer({
                                    debtTransferID: transfer.debtTransferID,
                                  });
                                  alert('DebtTransfer finalizado com sucesso! CotaBank criado.');
                                  await handleListTransfers();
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
                              Finish
                            </button>
                          )}
                          <button
                            onClick={() => handleViewPayments(transfer.debtTransferID)}
                            disabled={loading}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: '#2196F3',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: loading ? 'not-allowed' : 'pointer',
                              marginLeft: '5px',
                            }}
                          >
                            Pagamentos
                          </button>
                          {transfer.status !== 'SUCCESSFULLY_FINISHED' && transfer.status !== 'CANCELLED' && (
                            <button
                              onClick={() => handleViewCancelCalculation(transfer.debtTransferID)}
                              disabled={loading}
                              style={{
                                padding: '4px 8px',
                                fontSize: '12px',
                                backgroundColor: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                marginLeft: '5px',
                              }}
                            >
                              Cancelar Repasse
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" style={{ padding: '20px', textAlign: 'center' }}>
                      Nenhum DebtTransfer encontrado
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Pagamentos */}
      {paymentsModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={handleClosePayments}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '10px',
              maxWidth: '95%',
              maxHeight: '90%',
              overflow: 'auto',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={handleClosePayments}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                padding: '5px 10px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
              }}
            >
              ✕ Fechar
            </button>

            <h2 style={{ marginTop: 0 }}>Títulos do Repasse</h2>

            {paymentsLoading && <p>Carregando pagamentos...</p>}
            {paymentsError && (
              <div style={{ color: 'red', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
                Erro: {paymentsError}
              </div>
            )}
            {payments && !paymentsLoading && (
              <div>
                <p>
                  <strong>Total de títulos:</strong> {payments.totalRecords}
                </p>
                {payments.data && payments.data.length > 0 ? (
                  <div style={{ overflowX: 'auto', marginTop: '20px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f0f0f0' }}>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Tipo</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Número do Título</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Vencimento</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Pagamento</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.data.map((payment) => (
                          <tr key={payment.paymentID}>
                            <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                              <span
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '3px',
                                  backgroundColor:
                                    payment.paymentPrefix === 'REP'
                                      ? '#FF9800'
                                      : payment.paymentPrefix === 'DEV'
                                      ? '#f44336'
                                      : payment.paymentPrefix === 'PAS'
                                      ? '#9C27B0'
                                      : '#9E9E9E',
                                  color: 'white',
                                  fontSize: '11px',
                                }}
                              >
                                {payment.paymentPrefix}
                              </span>
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                              <span
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '3px',
                                  backgroundColor:
                                    payment.paymentStatus === 'PAID'
                                      ? '#4CAF50'
                                      : payment.paymentStatus === 'CREATED'
                                      ? '#FFC107'
                                      : payment.paymentStatus === 'FAILED'
                                      ? '#f44336'
                                      : '#9E9E9E',
                                  color: 'white',
                                  fontSize: '11px',
                                }}
                              >
                                {payment.paymentStatus}
                              </span>
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold' }}>
                              R$ {parseFloat(payment.amount).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {payment.billNumber}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {new Date(payment.dueDate).toLocaleDateString('pt-BR')}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {payment.paymentDate
                                ? new Date(payment.paymentDate).toLocaleDateString('pt-BR')
                                : '-'}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {payment.cotaInfoID ? `${payment.cotaInfoID.substring(0, 8)}...` : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {payments.data.length > 0 && (
                      <div style={{ marginTop: '15px', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '5px' }}>
                        <strong>Total:</strong>{' '}
                        R${' '}
                        {payments.data
                          .reduce((sum, p) => sum + parseFloat(p.amount), 0)
                          .toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                    Nenhum título encontrado para este repasse.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Cancelamento com Cálculo */}
      {cancelModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={handleCloseCancel}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '10px',
              maxWidth: '95%',
              maxHeight: '90%',
              overflow: 'auto',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={handleCloseCancel}
              style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                padding: '5px 10px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
              }}
            >
              ✕ Fechar
            </button>

            <h2 style={{ marginTop: 0, color: '#f44336' }}>Cancelamento de Repasse</h2>

            {cancelLoading && <p>Calculando valores de cancelamento...</p>}
            {cancelError && (
              <div style={{ color: 'red', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
                Erro: {cancelError}
              </div>
            )}
            {cancelCalculation && !cancelLoading && (
              <div>
                <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#fff3e0', borderRadius: '5px', border: '2px solid #FF9800' }}>
                  <h3 style={{ marginTop: 0 }}>Informações do Repasse</h3>
                  <p><strong>ID:</strong> {cancelCalculation.transfer.debtTransferID}</p>
                  <p><strong>Status:</strong> {cancelCalculation.transfer.status}</p>
                  <p><strong>Comissionado:</strong> {cancelCalculation.transfer.commissionedID || '-'}</p>
                  <p><strong>Criado em:</strong> {new Date(cancelCalculation.transfer.createdAt).toLocaleString('pt-BR')}</p>
                </div>

                {cancelCalculation.hasCreatedPayments ? (
                  <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#fff3e0', borderRadius: '5px', border: '2px solid #FF9800' }}>
                    <h3 style={{ marginTop: 0, color: '#E65100' }}>⚠️ Títulos Pendentes de Cancelamento</h3>
                    <p style={{ fontSize: '14px', lineHeight: '1.6', marginBottom: '15px' }}>
                      Este repasse possui <strong>{cancelCalculation.createdPayments.length}</strong> título(s) com status <strong>CREATED</strong> que precisam ser cancelados antes de cancelar o repasse.
                    </p>
                    <div style={{ overflowX: 'auto', marginTop: '15px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f0f0f0' }}>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Tipo</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Número do Título</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cancelCalculation.createdPayments.map((payment) => (
                            <tr key={payment.paymentID}>
                              <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                <span
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '3px',
                                    backgroundColor: '#FF9800',
                                    color: 'white',
                                    fontSize: '11px',
                                  }}
                                >
                                  {payment.paymentPrefix}
                                </span>
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                <span
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '3px',
                                    backgroundColor: '#FFC107',
                                    color: 'white',
                                    fontSize: '11px',
                                  }}
                                >
                                  {payment.paymentStatus}
                                </span>
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold' }}>
                                R$ {parseFloat(payment.amount).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                {payment.billNumber}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                <button
                                  onClick={() => handleCancelPayment(payment.paymentID)}
                                  disabled={loading}
                                  style={{
                                    padding: '4px 8px',
                                    fontSize: '11px',
                                    backgroundColor: '#f44336',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '3px',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                  }}
                                >
                                  Cancelar Título
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p style={{ fontSize: '12px', color: '#666', marginTop: '15px', fontStyle: 'italic' }}>
                      {cancelCalculation.createdPayments.length > 0 
                        ? 'Após cancelar todos os títulos CREATED, você poderá cancelar o repasse.'
                        : 'Todos os títulos CREATED foram cancelados. Agora você pode cancelar o repasse.'}
                    </p>
                    <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={handleCloseCancel}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: '#9E9E9E',
                          color: 'white',
                          border: 'none',
                          borderRadius: '5px',
                          cursor: 'pointer',
                        }}
                      >
                        Fechar
                      </button>
                      {cancelCalculation.createdPayments.length === 0 && (
                        <button
                          onClick={handleConfirmCancel}
                          disabled={loading}
                          style={{
                            padding: '10px 20px',
                            backgroundColor: '#f44336',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            opacity: loading ? 0.6 : 1,
                          }}
                        >
                          {loading ? 'Cancelando...' : 'Cancelar Repasse'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : cancelCalculation.isSimpleCancel ? (
                  <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#e3f2fd', borderRadius: '5px', border: '2px solid #2196F3' }}>
                    <h3 style={{ marginTop: 0, color: '#1976d2' }}>Cancelamento Simples</h3>
                    <p style={{ fontSize: '14px', lineHeight: '1.6' }}>
                      Este repasse ainda não foi iniciado (status CREATED). O cancelamento será realizado sem cálculos de devolução, 
                      pois não há payments REP ou CotaBanks criados ainda.
                    </p>
                    <p style={{ fontSize: '14px', lineHeight: '1.6', marginTop: '10px', fontWeight: 'bold' }}>
                      Nenhum valor será debitado ou creditado. O repasse será simplesmente marcado como cancelado.
                    </p>
                    <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={handleCloseCancel}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: '#9E9E9E',
                          color: 'white',
                          border: 'none',
                          borderRadius: '5px',
                          cursor: 'pointer',
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleConfirmCancel}
                        disabled={loading}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: '#f44336',
                          color: 'white',
                          border: 'none',
                          borderRadius: '5px',
                          cursor: loading ? 'not-allowed' : 'pointer',
                          opacity: loading ? 0.6 : 1,
                        }}
                      >
                        {loading ? 'Cancelando...' : 'Confirmar Cancelamento'}
                      </button>
                    </div>
                  </div>
                ) : cancelCalculation.calculations.length > 0 ? (
                  <div>
                    <h3>Cálculo de Devolução por Cota</h3>
                    <div style={{ overflowX: 'auto', marginTop: '15px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f0f0f0' }}>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Data Pagamento</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Dias Decorridos</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Repassado</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Correção Diária</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Parcelas Pagas</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd', backgroundColor: '#ffebee' }}>Valor Devolução</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cancelCalculation.calculations.map((calc, idx) => (
                            <tr key={idx}>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                {calc.cotaBank.cotaInfoID ? `${calc.cotaBank.cotaInfoID.substring(0, 8)}...` : '-'}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                {calc.paymentDate}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                {calc.daysDiff} dias
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                R$ {calc.valorRepassado.toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                R$ {calc.correcaoDiaria.toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                                R$ {calc.parcelasPagas.toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px', fontWeight: 'bold', backgroundColor: '#ffebee' }}>
                                R$ {calc.valorDevolucao.toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#e8f5e9', borderRadius: '5px', border: '2px solid #4CAF50' }}>
                      <h3 style={{ marginTop: 0 }}>Total de Devolução</h3>
                      <p style={{ fontSize: '18px', fontWeight: 'bold' }}>
                        R${' '}
                        {cancelCalculation.calculations
                          .reduce((sum, calc) => sum + calc.valorDevolucao, 0)
                          .toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                      </p>
                      <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
                        Este valor será gerado em títulos DEV (Devolução) para cada cota.
                      </p>
                    </div>
                    <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={handleCloseCancel}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: '#9E9E9E',
                          color: 'white',
                          border: 'none',
                          borderRadius: '5px',
                          cursor: 'pointer',
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleConfirmCancel}
                        disabled={loading}
                        style={{
                          padding: '10px 20px',
                          backgroundColor: '#f44336',
                          color: 'white',
                          border: 'none',
                          borderRadius: '5px',
                          cursor: loading ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {loading ? 'Processando...' : 'Confirmar Cancelamento'}
                      </button>
                    </div>
                  </div>
                ) : !cancelCalculation.isSimpleCancel ? (
                  <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                    Não foi possível calcular os valores de cancelamento. Verifique se há payments REP e CotaBanks relacionados.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

