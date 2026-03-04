import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useCommissionedID } from '../contexts/CommissionedIDContext';

export function DebtAcquisitionPanel() {
  const { commissionedID: loggedCommissionedID } = useCommissionedID();
  const [acquisitions, setAcquisitions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cotaBanks, setCotaBanks] = useState(null);
  const [cotaBankLoading, setCotaBankLoading] = useState(false);
  const [cotaBankError, setCotaBankError] = useState(null);
  const [selectedCotaBankIDs, setSelectedCotaBankIDs] = useState(new Set());
  const [filters, setFilters] = useState({
    status: '',
    currentPage: 1,
    pageSize: 10,
  });
  const [cotaBankFilters, setCotaBankFilters] = useState({
    isSold: 'false',
    debtTransferID: '',
    debtAcquisitionID: '',
    cotaInfoID: '',
    currentPage: 1,
    pageSize: 10,
  });
  const [createForm, setCreateForm] = useState({
    whitelistID: '',
    cotaBankIDs: '',
  });
  const [selectedWhitelistEntryIDs, setSelectedWhitelistEntryIDs] = useState(new Set());
  const [availableWhitelists, setAvailableWhitelists] = useState([]);
  const [availableWhitelistEntries, setAvailableWhitelistEntries] = useState([]);
  const [whitelistsLoading, setWhitelistsLoading] = useState(false);
  const [whitelistsError, setWhitelistsError] = useState(null);
  const [whitelistEntriesLoading, setWhitelistEntriesLoading] = useState(false);
  const [whitelistCheck, setWhitelistCheck] = useState({
    clientDocument: '',
  });
  const [whitelistCheckResult, setWhitelistCheckResult] = useState(null);
  const [whitelistCheckLoading, setWhitelistCheckLoading] = useState(false);
  const [whitelistCheckError, setWhitelistCheckError] = useState(null);
  const [selectedAcquisition, setSelectedAcquisition] = useState(null);
  const [acquisitionDetails, setAcquisitionDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [addCotasModal, setAddCotasModal] = useState(null);
  const [selectedCotasToAdd, setSelectedCotasToAdd] = useState(new Set());
  const [paymentsModal, setPaymentsModal] = useState(null);
  const [payments, setPayments] = useState(null);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState(null);

  const handleListAcquisitions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        commissionedID: loggedCommissionedID || null,
        status: filters.status || null,
        currentPage: filters.currentPage,
        pageSize: filters.pageSize,
      };
      const result = await api.listDebtAcquisitions(params);
      setAcquisitions(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleListAcquisitions();
  }, [filters.currentPage, filters.pageSize]);

  const loadAvailableWhitelists = async (commissionedID) => {
    if (!commissionedID) {
      setAvailableWhitelists([]);
      return;
    }
    setWhitelistsLoading(true);
    setWhitelistsError(null);
    try {
      const whitelists = await api.listWhitelistsByCommissionedID(commissionedID);
      setAvailableWhitelists(whitelists || []);
    } catch (err) {
      setWhitelistsError(err.message);
      setAvailableWhitelists([]);
    } finally {
      setWhitelistsLoading(false);
    }
  };

  const loadAvailableWhitelistEntries = async (whitelistID) => {
    if (!whitelistID) {
      setAvailableWhitelistEntries([]);
      return;
    }
    setWhitelistEntriesLoading(true);
    try {
      console.log('Loading whitelist entries for whitelistID:', whitelistID);
      const result = await api.listWhitelistEntries(whitelistID, {
        status: 'AVAILABLE',
        currentPage: 1,
        pageSize: 100,
      });
      console.log('Whitelist entries API response:', result);
      // A API retorna um objeto paginado com 'data', 'totalRecords', etc.
      // Precisamos extrair o array de entries do campo 'data'
      const entries = Array.isArray(result?.data) ? result.data : (Array.isArray(result) ? result : []);
      console.log('Extracted entries:', entries);
      setAvailableWhitelistEntries(entries);
    } catch (err) {
      console.error('Error loading whitelist entries:', err);
      setAvailableWhitelistEntries([]);
    } finally {
      setWhitelistEntriesLoading(false);
    }
  };

  useEffect(() => {
    if (loggedCommissionedID) {
      loadAvailableWhitelists(loggedCommissionedID);
    } else {
      setCreateForm((prev) => ({ ...prev, whitelistID: '' }));
      setAvailableWhitelists([]);
      setAvailableWhitelistEntries([]);
      setWhitelistCheck({ clientDocument: '' });
    }
  }, [loggedCommissionedID]);

  useEffect(() => {
    if (createForm.whitelistID) {
      loadAvailableWhitelistEntries(createForm.whitelistID);
    } else {
      setAvailableWhitelistEntries([]);
    }
  }, [createForm.whitelistID]);

  const handleListCotaBanks = async () => {
    setCotaBankLoading(true);
    setCotaBankError(null);
    try {
      const params = {
        ...cotaBankFilters,
        isSold: cotaBankFilters.isSold === '' ? null : cotaBankFilters.isSold === 'true',
        debtTransferID: cotaBankFilters.debtTransferID || null,
        debtAcquisitionID: cotaBankFilters.debtAcquisitionID || null,
        cotaInfoID: cotaBankFilters.cotaInfoID || null,
        currentPage: cotaBankFilters.currentPage,
        pageSize: cotaBankFilters.pageSize,
      };
      const result = await api.listCotaBanks(params);
      setCotaBanks(result);
    } catch (err) {
      setCotaBankError(err.message);
    } finally {
      setCotaBankLoading(false);
    }
  };

  useEffect(() => {
    handleListCotaBanks();
  }, [cotaBankFilters.currentPage, cotaBankFilters.pageSize]);

  const handleCreateAcquisition = async () => {
    const selectedIDs = Array.from(selectedCotaBankIDs);
    const inputIDs = createForm.cotaBankIDs
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);
    const cotaBankIDs = selectedIDs.length > 0 ? selectedIDs : inputIDs;

    const whitelistEntryIDs = Array.from(selectedWhitelistEntryIDs);
    if (!loggedCommissionedID || !createForm.whitelistID || whitelistEntryIDs.length === 0 || cotaBankIDs.length === 0) {
      alert('Por favor, defina o CommissionedID no cabeçalho, selecione whitelist, pelo menos uma garantia e pelo menos uma cota.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.createAcquisitionFromCotaBank({
        commissionedID: loggedCommissionedID,
        whitelistID: createForm.whitelistID,
        whitelistEntryIDs,
        cotaBankIDs: cotaBankIDs,
      });
      alert('Acquisition criada com sucesso!');
      setCreateForm({ whitelistID: '', cotaBankIDs: '' });
      setSelectedWhitelistEntryIDs(new Set());
      setSelectedCotaBankIDs(new Set());
      await handleListAcquisitions();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartAcquisition = async (id) => {
    if (!window.confirm(`Tem certeza que deseja iniciar a Acquisition ${id}?`)) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.startDebtAcquisition(id);
      alert(`Acquisition ${id} iniciada com sucesso!`);
      await handleListAcquisitions();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayment = async (id) => {
    if (!window.confirm(`Tem certeza que deseja criar o payment para a Acquisition ${id}?`)) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.createPayment({ debtAcquisitionID: id });
      alert(`Payment criado para Acquisition ${id} com sucesso!`);
      await handleListAcquisitions();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCommissions = async (id) => {
    if (
      !window.confirm(
        `Tem certeza que deseja criar as comissões e finalizar a Acquisition ${id}?`
      )
    ) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.createCommissions({ debtAcquisitionID: id });
      alert(`Comissões criadas e Acquisition ${id} finalizada com sucesso!`);
      await handleListAcquisitions();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({ ...prev, currentPage: newPage }));
  };

  const handleCotaBankPageChange = (newPage) => {
    setCotaBankFilters((prev) => ({ ...prev, currentPage: newPage }));
  };

  const handleViewAcquisitionDetails = async (id) => {
    setSelectedAcquisition(id);
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const result = await api.getDebtAcquisition(id);
      setAcquisitionDetails(result);
    } catch (err) {
      setDetailsError(err.message);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCloseDetails = () => {
    setSelectedAcquisition(null);
    setAcquisitionDetails(null);
    setDetailsError(null);
  };

  const handleViewPayments = async (id) => {
    setPaymentsModal(id);
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const result = await api.getAcquisitionPayments(id);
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

  const toggleCotaBankSelection = (id) => {
    setSelectedCotaBankIDs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllCotaBanks = (checked) => {
    if (!cotaBanks?.data) {
      return;
    }
    setSelectedCotaBankIDs((prev) => {
      const next = new Set(prev);
      cotaBanks.data.forEach((item) => {
        if (item.isSold) {
          return;
        }
        if (checked) {
          next.add(item.quotaBankID);
        } else {
          next.delete(item.quotaBankID);
        }
      });
      return next;
    });
  };

  const clearCotaBankSelection = () => {
    setSelectedCotaBankIDs(new Set());
  };

  const handleCheckWhitelist = async () => {
    if (!whitelistCheck.clientDocument) {
      alert('Por favor, selecione uma whitelist primeiro para verificar o documento do cliente');
      return;
    }

    setWhitelistCheckLoading(true);
    setWhitelistCheckError(null);
    setWhitelistCheckResult(null);
    try {
      const result = await api.checkWhitelist({
        clientDocument: whitelistCheck.clientDocument,
      });
      setWhitelistCheckResult(result);
    } catch (err) {
      setWhitelistCheckError(err.message);
    } finally {
      setWhitelistCheckLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', marginBottom: '20px' }}>
      <h2>Debt Acquisitions</h2>

      {createForm.whitelistID && (
        <div style={{ marginBottom: '20px', border: '1px solid #ddd', padding: '15px', borderRadius: '5px' }}>
          <h3>Verificar Whitelist Selecionada</h3>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
            <div style={{ flex: 1, padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px' }}>
              <strong>Documento do Cliente:</strong> {whitelistCheck.clientDocument || 'N/A'}
            </div>
            <button
              onClick={handleCheckWhitelist}
              disabled={whitelistCheckLoading || !whitelistCheck.clientDocument}
              style={{
                padding: '10px 20px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: whitelistCheckLoading || !whitelistCheck.clientDocument ? 'not-allowed' : 'pointer',
                opacity: whitelistCheckLoading || !whitelistCheck.clientDocument ? 0.6 : 1,
              }}
            >
              {whitelistCheckLoading ? 'Verificando...' : 'Verificar Whitelist'}
            </button>
          </div>

        {whitelistCheckError && (
          <div
            style={{
              color: 'red',
              marginTop: '10px',
              padding: '10px',
              backgroundColor: '#ffebee',
              borderRadius: '5px',
            }}
          >
            Erro: {whitelistCheckError}
          </div>
        )}

        {whitelistCheckResult && (
          <div
            style={{
              marginTop: '15px',
              padding: '15px',
              backgroundColor: whitelistCheckResult.hasWhitelist ? '#e8f5e9' : '#fff3e0',
              borderRadius: '5px',
              border: `1px solid ${whitelistCheckResult.hasWhitelist ? '#4CAF50' : '#FF9800'}`,
            }}
          >
            <h4 style={{ marginTop: 0, marginBottom: '10px' }}>
              {whitelistCheckResult.hasWhitelist ? '✅ Whitelist Encontrada' : '⚠️ Nenhuma Whitelist Ativa'}
            </h4>
            {whitelistCheckResult.hasWhitelist ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
                <div>
                  <strong>Documento:</strong>
                  <div style={{ fontSize: '16px', marginTop: '5px' }}>
                    {whitelistCheckResult.clientDocument || 'N/A'}
                  </div>
                </div>
                <div>
                  <strong>Crédito Disponível:</strong>
                  <div style={{ fontSize: '18px', color: '#2e7d32', fontWeight: 'bold', marginTop: '5px' }}>
                    {whitelistCheckResult.availableCredit !== null && whitelistCheckResult.availableCredit !== undefined
                      ? `R$ ${parseFloat(whitelistCheckResult.availableCredit).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não definido'}
                  </div>
                </div>
                <div>
                  <strong>Parcela Máxima:</strong>
                  <div style={{ fontSize: '18px', color: '#2e7d32', fontWeight: 'bold', marginTop: '5px' }}>
                    {whitelistCheckResult.maxInstalmentValue
                      ? `R$ ${parseFloat(whitelistCheckResult.maxInstalmentValue).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não definido'}
                  </div>
                </div>
                <div>
                  <strong>Crédito Usado:</strong>
                  <div style={{ fontSize: '18px', color: '#d32f2f', fontWeight: 'bold', marginTop: '5px' }}>
                    R${' '}
                    {parseFloat(whitelistCheckResult.usedCredit).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div>
                  <strong>Crédito Disponível:</strong>
                  <div style={{ fontSize: '18px', color: '#1976d2', fontWeight: 'bold', marginTop: '5px' }}>
                    {whitelistCheckResult.availableCredit !== null
                      ? `R$ ${parseFloat(whitelistCheckResult.availableCredit).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não calculável'}
                  </div>
                </div>
                <div>
                  <strong>Parcela Usada:</strong>
                  <div style={{ fontSize: '18px', color: '#d32f2f', fontWeight: 'bold', marginTop: '5px' }}>
                    R${' '}
                    {parseFloat(whitelistCheckResult.usedInstalmentValue || 0).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div>
                  <strong>Parcela Disponível:</strong>
                  <div style={{ fontSize: '18px', color: '#1976d2', fontWeight: 'bold', marginTop: '5px' }}>
                    {whitelistCheckResult.availableInstalmentValue !== null
                      ? `R$ ${parseFloat(whitelistCheckResult.availableInstalmentValue).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não calculável'}
                  </div>
                </div>
                {whitelistCheckResult.expirationDate && (
                  <div style={{ gridColumn: '1 / -1', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #ccc' }}>
                    <strong>Data de Expiração:</strong>{' '}
                    {new Date(whitelistCheckResult.expirationDate).toLocaleString('pt-BR')}
                  </div>
                )}
              </div>
            ) : (
              <p style={{ margin: 0, color: '#666' }}>
                Não foi encontrada nenhuma Whitelist ativa para este cliente. É necessário criar uma Whitelist antes de criar uma Acquisition.
              </p>
            )}
          </div>
        )}
        </div>
      )}

      <div style={{ marginBottom: '20px', border: '1px solid #ddd', padding: '15px', borderRadius: '5px' }}>
        <h3>Criar Nova Acquisition</h3>
        <div style={{ marginBottom: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span>
            Selecionadas: {selectedCotaBankIDs.size} | Total: R${' '}
            {cotaBanks && cotaBanks.data
              ? cotaBanks.data
                  .filter((item) => selectedCotaBankIDs.has(item.quotaBankID))
                  .reduce((sum, item) => {
                    const value = item.currentTransferredCredit ? parseFloat(item.currentTransferredCredit) : 0;
                    return sum + value;
                  }, 0)
                  .toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
              : '0,00'}
          </span>
          <button
            onClick={clearCotaBankSelection}
            disabled={selectedCotaBankIDs.size === 0 || loading}
            style={{ padding: '6px 12px' }}
          >
            Limpar Seleção
          </button>
        </div>
        {loggedCommissionedID && (
          <div style={{ marginBottom: '15px', padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px', fontSize: '14px' }}>
            <strong>Seu CommissionedID:</strong> {loggedCommissionedID}
          </div>
        )}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Whitelist do Cliente <span style={{ color: 'red' }}>*</span>:
          </label>
          {whitelistsLoading ? (
            <div style={{ padding: '8px', color: '#666' }}>Carregando whitelists...</div>
          ) : whitelistsError ? (
            <div style={{ padding: '8px', color: 'red', backgroundColor: '#ffebee', borderRadius: '5px' }}>
              Erro ao carregar whitelists: {whitelistsError}
            </div>
          ) : availableWhitelists.length === 0 ? (
            <div style={{ padding: '8px', color: '#666', backgroundColor: '#fff3e0', borderRadius: '5px' }}>
              Nenhuma whitelist disponível para este commissionedID
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '5px' }}>
              <select
                value={createForm.whitelistID}
                onChange={(e) => {
                  const selectedWhitelist = availableWhitelists.find(w => w.whitelistID === e.target.value);
                  setCreateForm({ ...createForm, whitelistID: e.target.value });
                  setSelectedWhitelistEntryIDs(new Set());
                  setAvailableWhitelistEntries([]);
                  if (selectedWhitelist) {
                    setWhitelistCheck({ clientDocument: selectedWhitelist.clientDocument || '' });
                  }
                }}
                style={{ padding: '8px', flex: 1 }}
                required
              >
                <option value="">Selecione uma Whitelist</option>
                {availableWhitelists.map((wl) => (
                  <option key={wl.whitelistID} value={wl.whitelistID}>
                    {wl.clientDocument || 'Sem documento'} - 
                    Parcela Máx: {wl.maxInstalmentValue ? `R$ ${parseFloat(wl.maxInstalmentValue).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A'}
                  </option>
                ))}
              </select>
              {createForm.whitelistID && (
                <button
                  onClick={handleCheckWhitelist}
                  disabled={whitelistCheckLoading || !whitelistCheck.clientDocument}
                  type="button"
                  style={{
                    padding: '8px 12px',
                    backgroundColor: '#2196F3',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: whitelistCheckLoading || !whitelistCheck.clientDocument ? 'not-allowed' : 'pointer',
                    fontSize: '12px',
                    opacity: whitelistCheckLoading || !whitelistCheck.clientDocument ? 0.6 : 1,
                  }}
                  title="Verificar Whitelist"
                >
                  {whitelistCheckLoading ? '...' : '✓'}
                </button>
              )}
            </div>
          )}
        </div>

        {createForm.whitelistID && (
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Garantias (WhitelistEntry) <span style={{ color: 'red' }}>*</span> — selecione uma ou mais para somar o crédito:
            </label>
            {whitelistEntriesLoading ? (
              <div style={{ padding: '8px', color: '#666' }}>Carregando garantias disponíveis...</div>
            ) : availableWhitelistEntries.length === 0 ? (
              <div style={{ padding: '8px', color: '#f44336', backgroundColor: '#ffebee', borderRadius: '5px' }}>
                ⚠️ Nenhuma garantia disponível (AVAILABLE) para esta Whitelist. É necessário criar uma WhitelistEntry com status AVAILABLE.
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '8px', fontSize: '14px', color: '#1976d2' }}>
                  Selecionadas: {selectedWhitelistEntryIDs.size} | Crédito total: R${' '}
                  {availableWhitelistEntries
                    .filter((e) => selectedWhitelistEntryIDs.has(e.whitelistEntryID))
                    .reduce(
                      (sum, e) => sum + (e.propertyEvaluationValue ? parseFloat(e.propertyEvaluationValue) : 0),
                      0
                    )
                    .toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '5px', padding: '8px' }}>
                  {availableWhitelistEntries.map((entry) => (
                    <label
                      key={entry.whitelistEntryID}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 0',
                        borderBottom: '1px solid #eee',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedWhitelistEntryIDs.has(entry.whitelistEntryID)}
                        onChange={() => {
                          setSelectedWhitelistEntryIDs((prev) => {
                            const next = new Set(prev);
                            if (next.has(entry.whitelistEntryID)) {
                              next.delete(entry.whitelistEntryID);
                            } else {
                              next.add(entry.whitelistEntryID);
                            }
                            return next;
                          });
                        }}
                      />
                      <span style={{ flex: 1, fontSize: '13px' }}>
                        {entry.propertyAddress || 'Sem endereço'} —{' '}
                        {entry.propertyEvaluationValue
                          ? `R$ ${parseFloat(entry.propertyEvaluationValue).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : 'N/A'}
                      </span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWhitelistEntryIDs(new Set())}
                  disabled={selectedWhitelistEntryIDs.size === 0}
                  style={{ marginTop: '6px', padding: '4px 10px', fontSize: '12px' }}
                >
                  Limpar seleção de garantias
                </button>
              </>
            )}
          </div>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            CotaBankIDs (separados por vírgula) ou selecione abaixo:
          </label>
          <input
            type="text"
            placeholder="CotaBankIDs (separados por vírgula)"
            value={createForm.cotaBankIDs}
            onChange={(e) => setCreateForm({ ...createForm, cotaBankIDs: e.target.value })}
            style={{ padding: '8px', width: '100%' }}
          />
        </div>
        <button
          onClick={handleCreateAcquisition}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
          }}
        >
          {loading ? 'Criando...' : 'Criar Acquisition'}
        </button>
      </div>

      <div style={{ marginBottom: '20px', border: '1px solid #ddd', padding: '15px', borderRadius: '5px' }}>
        <h3>CotaBank Disponíveis</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <select
            value={cotaBankFilters.isSold}
            onChange={(e) =>
              setCotaBankFilters({
                ...cotaBankFilters,
                isSold: e.target.value,
              })
            }
            style={{ padding: '8px' }}
          >
            <option value="">Todos</option>
            <option value="false">Disponível</option>
            <option value="true">Vendido</option>
          </select>
          <input
            type="text"
            placeholder="DebtTransferID"
            value={cotaBankFilters.debtTransferID}
            onChange={(e) =>
              setCotaBankFilters({ ...cotaBankFilters, debtTransferID: e.target.value })
            }
            style={{ padding: '8px' }}
          />
          <input
            type="text"
            placeholder="DebtAcquisitionID"
            value={cotaBankFilters.debtAcquisitionID}
            onChange={(e) =>
              setCotaBankFilters({ ...cotaBankFilters, debtAcquisitionID: e.target.value })
            }
            style={{ padding: '8px' }}
          />
          <input
            type="text"
            placeholder="CotaInfoID"
            value={cotaBankFilters.cotaInfoID}
            onChange={(e) =>
              setCotaBankFilters({ ...cotaBankFilters, cotaInfoID: e.target.value })
            }
            style={{ padding: '8px' }}
          />
        </div>
        <button
          onClick={handleListCotaBanks}
          disabled={cotaBankLoading}
          style={{ marginTop: '10px', padding: '10px 20px' }}
        >
          {cotaBankLoading ? 'Carregando...' : 'Listar CotaBank'}
        </button>

        {cotaBankError && (
          <div
            style={{
              color: 'red',
              marginTop: '10px',
              padding: '10px',
              backgroundColor: '#ffebee',
              borderRadius: '5px',
            }}
          >
            Erro: {cotaBankError}
          </div>
        )}

        {cotaBanks && (
          <div style={{ marginTop: '15px' }}>
            <h4>
              Resultados ({cotaBanks.totalRecords} total, página {cotaBanks.currentPage} de{' '}
              {cotaBanks.totalPages})
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f0f0f0' }}>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>
                      <input
                        type="checkbox"
                        onChange={(e) => toggleSelectAllCotaBanks(e.target.checked)}
                        checked={
                          cotaBanks.data &&
                          cotaBanks.data.length > 0 &&
                          cotaBanks.data
                            .filter((item) => !item.isSold)
                            .every((item) => selectedCotaBankIDs.has(item.quotaBankID))
                        }
                      />
                    </th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>QuotaBankID</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Repasse</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>DebtTransferID</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>DebtAcquisitionID</th>
                  </tr>
                </thead>
                <tbody>
                  {cotaBanks.data && cotaBanks.data.length > 0 ? (
                    cotaBanks.data.map((item) => (
                      <tr key={item.quotaBankID}>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          <input
                            type="checkbox"
                            disabled={item.isSold || item.status === 'RESERVED' || item.status === 'IN_PROGRESS' || item.status === 'SOLD'}
                            checked={selectedCotaBankIDs.has(item.quotaBankID)}
                            onChange={() => toggleCotaBankSelection(item.quotaBankID)}
                          />
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                          {item.quotaBankID.substring(0, 8)}...
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {item.cotaInfoID}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold' }}>
                          {item.currentTransferredCredit
                            ? `R$ ${parseFloat(item.currentTransferredCredit).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}`
                            : '-'}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          <span
                            style={{
                              padding: '4px 8px',
                              borderRadius: '3px',
                              backgroundColor:
                                item.status === 'SOLD' || item.isSold
                                  ? '#f44336'
                                  : item.status === 'RESERVED'
                                  ? '#FF9800'
                                  : item.status === 'IN_PROGRESS'
                                  ? '#FFC107'
                                  : '#4CAF50',
                              color: 'white',
                              fontSize: '12px',
                            }}
                          >
                            {item.status === 'SOLD' || item.isSold
                              ? 'Vendido'
                              : item.status === 'RESERVED'
                              ? 'Reservado'
                              : item.status === 'IN_PROGRESS'
                              ? 'Em Processo'
                              : 'Disponível'}
                          </span>
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                          {item.debtTransferID ? `${item.debtTransferID.substring(0, 8)}...` : '-'}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                          {item.debtAcquisitionID
                            ? `${item.debtAcquisitionID.substring(0, 8)}...`
                            : '-'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" style={{ padding: '20px', textAlign: 'center' }}>
                        Nenhuma CotaBank encontrada
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: '20px', textAlign: 'center' }}>
              <button
                onClick={() => handleCotaBankPageChange(cotaBankFilters.currentPage - 1)}
                disabled={cotaBankFilters.currentPage === 1}
                style={{ padding: '8px 15px', marginRight: '10px' }}
              >
                Anterior
              </button>
              <span>
                Página {cotaBanks?.currentPage} de {cotaBanks?.totalPages}
              </span>
              <button
                onClick={() => handleCotaBankPageChange(cotaBankFilters.currentPage + 1)}
                disabled={cotaBankFilters.currentPage === cotaBanks?.totalPages}
                style={{ padding: '8px 15px', marginLeft: '10px' }}
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Filtros</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            style={{ padding: '8px' }}
          >
            <option value="">Todos os Status</option>
            <option value="CREATED">CREATED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="PAYMENT_CREATED">PAYMENT_CREATED</option>
            <option value="COMMISSION_CREATED">COMMISSION_CREATED</option>
            <option value="SUCCESSFULLY_FINISHED">SUCCESSFULLY_FINISHED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
        <button
          onClick={handleListAcquisitions}
          disabled={loading}
          style={{ marginTop: '10px', padding: '10px 20px' }}
        >
          {loading ? 'Carregando...' : 'Listar Acquisitions'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
          Erro: {error}
        </div>
      )}

      {acquisitions && (
        <div>
          <h3>
            Resultados ({acquisitions.totalRecords} total, página {acquisitions.currentPage} de{' '}
            {acquisitions.totalPages})
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0f0f0' }}>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>ID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>CommissionedID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Criado Em</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Iniciado Em</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Finalizado Em</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {acquisitions.data && acquisitions.data.length > 0 ? (
                  acquisitions.data.map((acquisition) => (
                    <tr key={acquisition.debtAcquisitionID}>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {acquisition.debtAcquisitionID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {acquisition.commissionedID || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '3px',
                            backgroundColor:
                              acquisition.status === 'SUCCESSFULLY_FINISHED'
                                ? '#4CAF50'
                                : acquisition.status === 'COMMISSION_CREATED'
                                ? '#8BC34A'
                                : acquisition.status === 'PAYMENT_CREATED'
                                ? '#FF9800'
                                : acquisition.status === 'IN_PROGRESS'
                                ? '#FFC107'
                                : acquisition.status === 'CANCELLED'
                                ? '#f44336'
                                : '#2196F3',
                            color: 'white',
                            fontSize: '12px',
                          }}
                        >
                          {acquisition.status}
                        </span>
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {new Date(acquisition.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {acquisition.startedAt ? new Date(acquisition.startedAt).toLocaleString() : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {acquisition.finishedAt ? new Date(acquisition.finishedAt).toLocaleString() : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {acquisition.status === 'CREATED' && (
                          <button
                            onClick={() => handleStartAcquisition(acquisition.debtAcquisitionID)}
                            disabled={loading}
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#2196F3',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              marginRight: '5px',
                            }}
                          >
                            Start
                          </button>
                        )}
                        {acquisition.status === 'IN_PROGRESS' && (
                          <button
                            onClick={() => handleCreatePayment(acquisition.debtAcquisitionID)}
                            disabled={loading}
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#FF9800',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Create Payment
                          </button>
                        )}
                        {acquisition.status === 'PAYMENT_CREATED' && (
                          <button
                            onClick={() => handleCreateCommissions(acquisition.debtAcquisitionID)}
                            disabled={loading}
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#4CAF50',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Create Commissions
                          </button>
                        )}
                        {(acquisition.status === 'CREATED' || acquisition.status === 'IN_PROGRESS') && (
                          <>
                            <button
                              onClick={() => {
                                setAddCotasModal(acquisition);
                                setSelectedCotasToAdd(new Set());
                                handleListCotaBanks();
                              }}
                              disabled={loading}
                              style={{
                                padding: '5px 10px',
                                backgroundColor: '#FF5722',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: 'pointer',
                                marginLeft: '5px',
                              }}
                            >
                              Adicionar Cotas
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm('Tem certeza que deseja cancelar esta Acquisition? Isso irá liberar as cotas de volta para o CotaBank.')) {
                                  return;
                                }
                                try {
                                  setLoading(true);
                                  await api.cancelDebtAcquisition(acquisition.debtAcquisitionID, {
                                    cancellationDate: null,
                                  });
                                  alert('Acquisition cancelada com sucesso!');
                                  await handleListAcquisitions();
                                } catch (err) {
                                  alert(`Erro: ${err.message}`);
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              disabled={loading}
                              style={{
                                padding: '5px 10px',
                                backgroundColor: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '3px',
                                cursor: 'pointer',
                                marginLeft: '5px',
                              }}
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button
                            onClick={() => handleViewAcquisitionDetails(acquisition.debtAcquisitionID)}
                            disabled={loading}
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#9C27B0',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Detalhes
                          </button>
                          <button
                            onClick={() => handleViewPayments(acquisition.debtAcquisitionID)}
                            disabled={loading}
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#2196F3',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Pagamentos
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" style={{ padding: '20px', textAlign: 'center' }}>
                      Nenhuma Acquisition encontrada
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: '20px', textAlign: 'center' }}>
            <button
              onClick={() => handlePageChange(filters.currentPage - 1)}
              disabled={filters.currentPage === 1}
              style={{ padding: '8px 15px', marginRight: '10px' }}
            >
              Anterior
            </button>
            <span>
              Página {acquisitions?.currentPage} de {acquisitions?.totalPages}
            </span>
            <button
              onClick={() => handlePageChange(filters.currentPage + 1)}
              disabled={filters.currentPage === acquisitions?.totalPages}
              style={{ padding: '8px 15px', marginLeft: '10px' }}
            >
              Próxima
            </button>
          </div>
        </div>
      )}

      {selectedAcquisition && (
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
          onClick={handleCloseDetails}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '10px',
              maxWidth: '90%',
              maxHeight: '90%',
              overflow: 'auto',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={handleCloseDetails}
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

            <h2 style={{ marginTop: 0 }}>Detalhes da Acquisition</h2>

            {detailsLoading && <p>Carregando detalhes...</p>}
            {detailsError && (
              <div style={{ color: 'red', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
                Erro: {detailsError}
              </div>
            )}

            {acquisitionDetails && (
              <div>
                <div style={{ marginBottom: '20px' }}>
                  <h3>Informações Gerais</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <strong>ID:</strong> {acquisitionDetails.debtAcquisitionID}
                    </div>
                    <div>
                      <strong>CommissionedID:</strong> {acquisitionDetails.commissionedID || '-'}
                    </div>
                    <div>
                      <strong>Status:</strong>{' '}
                      <span
                        style={{
                          padding: '4px 8px',
                          borderRadius: '3px',
                          backgroundColor:
                            acquisitionDetails.status === 'SUCCESSFULLY_FINISHED'
                              ? '#4CAF50'
                              : acquisitionDetails.status === 'COMMISSION_CREATED'
                              ? '#8BC34A'
                              : acquisitionDetails.status === 'PAYMENT_CREATED'
                              ? '#FF9800'
                              : acquisitionDetails.status === 'IN_PROGRESS'
                              ? '#FFC107'
                              : acquisitionDetails.status === 'CANCELLED'
                              ? '#f44336'
                              : '#2196F3',
                          color: 'white',
                          fontSize: '12px',
                        }}
                      >
                        {acquisitionDetails.status}
                      </span>
                    </div>
                    <div>
                      <strong>Criado em:</strong>{' '}
                      {new Date(acquisitionDetails.createdAt).toLocaleString('pt-BR')}
                    </div>
                    {acquisitionDetails.startedAt && (
                      <div>
                        <strong>Iniciado em:</strong>{' '}
                        {new Date(acquisitionDetails.startedAt).toLocaleString('pt-BR')}
                      </div>
                    )}
                    {acquisitionDetails.finishedAt && (
                      <div>
                        <strong>Finalizado em:</strong>{' '}
                        {new Date(acquisitionDetails.finishedAt).toLocaleString('pt-BR')}
                      </div>
                    )}
                  </div>
                </div>

                {acquisitionDetails.whitelistEntries && acquisitionDetails.whitelistEntries.length > 0 && (
                  <div style={{ marginBottom: '20px' }}>
                    <h3>Garantias vinculadas ({acquisitionDetails.whitelistEntries.length})</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f0f0f0' }}>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Endereço</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor avaliação</th>
                            <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {acquisitionDetails.whitelistEntries.map((entry) => (
                            <tr key={entry.whitelistEntryID}>
                              <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                {entry.propertyAddress || '-'}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                {entry.propertyEvaluationValue
                                  ? `R$ ${parseFloat(entry.propertyEvaluationValue).toLocaleString('pt-BR', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}`
                                  : '-'}
                              </td>
                              <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                <span
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '3px',
                                    backgroundColor:
                                      entry.status === 'AVAILABLE'
                                        ? '#4CAF50'
                                        : entry.status === 'IN_USE'
                                        ? '#FF9800'
                                        : entry.status === 'USED'
                                        ? '#757575'
                                        : '#2196F3',
                                    color: 'white',
                                    fontSize: '12px',
                                  }}
                                >
                                  {entry.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {acquisitionDetails.debtAcquisitionListings &&
                  acquisitionDetails.debtAcquisitionListings.length > 0 && (
                    <div>
                      <h3>CotaBanks Associados ({acquisitionDetails.debtAcquisitionListings.length})</h3>
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ backgroundColor: '#f0f0f0' }}>
                              <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaBankID</th>
                              <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                              <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Calculado</th>
                              <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                              <th style={{ padding: '8px', border: '1px solid #ddd' }}>Parcela Paga</th>
                            </tr>
                          </thead>
                          <tbody>
                            {acquisitionDetails.debtAcquisitionListings.map((listing) => (
                              <tr key={listing.debtAcquisitionListingID}>
                                <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                                  {listing.cotaBank?.quotaBankID
                                    ? `${listing.cotaBank.quotaBankID.substring(0, 8)}...`
                                    : listing.cotaBankID.substring(0, 8) + '...'}
                                </td>
                                <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                  {listing.cotaBank?.cotaInfoID || '-'}
                                </td>
                                <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                  {listing.calculatedValue
                                    ? `R$ ${parseFloat(listing.calculatedValue).toLocaleString('pt-BR', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })}`
                                    : '-'}
                                </td>
                                <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                  {listing.cotaBank ? (
                                    <span
                                      style={{
                                        padding: '4px 8px',
                                        borderRadius: '3px',
                                        backgroundColor:
                                          listing.cotaBank.status === 'SOLD' || listing.cotaBank.isSold
                                            ? '#f44336'
                                            : listing.cotaBank.status === 'RESERVED'
                                            ? '#FF9800'
                                            : listing.cotaBank.status === 'IN_PROGRESS'
                                            ? '#FFC107'
                                            : '#4CAF50',
                                        color: 'white',
                                        fontSize: '12px',
                                      }}
                                    >
                                      {listing.cotaBank.status === 'SOLD' || listing.cotaBank.isSold
                                        ? 'Vendido'
                                        : listing.cotaBank.status === 'RESERVED'
                                        ? 'Reservado'
                                        : listing.cotaBank.status === 'IN_PROGRESS'
                                        ? 'Em Processo'
                                        : 'Disponível'}
                                    </span>
                                  ) : (
                                    '-'
                                  )}
                                </td>
                                <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                                  {listing.cotaBank?.paidInstallmentValue
                                    ? `R$ ${parseFloat(listing.cotaBank.paidInstallmentValue).toLocaleString('pt-BR', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })}`
                                    : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}

      {addCotasModal && (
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
            overflow: 'auto',
          }}
          onClick={() => {
            setAddCotasModal(null);
            setSelectedCotasToAdd(new Set());
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              maxWidth: '900px',
              width: '90%',
              maxHeight: '90vh',
              overflow: 'auto',
              margin: '20px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Adicionar Cotas à Acquisition</h3>
            <p>
              <strong>AcquisitionID:</strong> {addCotasModal.debtAcquisitionID.substring(0, 8)}...
            </p>
            <p>
              <strong>Status:</strong> {addCotasModal.status}
            </p>
            <p>
              <strong>CommissionedID:</strong> {addCotasModal.commissionedID || '-'}
            </p>

            <div style={{ marginTop: '20px' }}>
              <h4>
                CotaBanks Disponíveis{' '}
                {selectedCotasToAdd.size > 0 && (
                  <span style={{ fontSize: '14px', color: '#2196F3', fontWeight: 'normal' }}>
                    | Selecionadas: {selectedCotasToAdd.size} | Total: R${' '}
                    {cotaBanks && cotaBanks.data
                      ? cotaBanks.data
                          .filter((cb) =>
                            cb.status === 'AVAILABLE' &&
                            !cb.isSold &&
                            (!cb.debtAcquisitionID || cb.debtAcquisitionID === addCotasModal.debtAcquisitionID) &&
                            selectedCotasToAdd.has(cb.quotaBankID)
                          )
                          .reduce((sum, cb) => {
                            const value = cb.currentTransferredCredit ? parseFloat(cb.currentTransferredCredit) : 0;
                            return sum + value;
                          }, 0)
                          .toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                      : '0,00'}
                  </span>
                )}
              </h4>
              {cotaBankLoading && <p>Carregando...</p>}
              {cotaBankError && (
                <p style={{ color: 'red' }}>Erro: {cotaBankError}</p>
              )}
              {cotaBanks && cotaBanks.data && (
                <div style={{ overflowX: 'auto', maxHeight: '400px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f0f0f0', position: 'sticky', top: 0 }}>
                        <th style={{ padding: '8px', border: '1px solid #ddd' }}>Selecionar</th>
                        <th style={{ padding: '8px', border: '1px solid #ddd' }}>QuotaBankID</th>
                        <th style={{ padding: '8px', border: '1px solid #ddd' }}>CotaInfoID</th>
                        <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Repasse</th>
                        <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cotaBanks.data
                        .filter(
                          (cb) =>
                            cb.status === 'AVAILABLE' &&
                            !cb.isSold &&
                            (!cb.debtAcquisitionID || cb.debtAcquisitionID === addCotasModal.debtAcquisitionID)
                        )
                        .map((cotaBank) => (
                          <tr key={cotaBank.quotaBankID}>
                            <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                              <input
                                type="checkbox"
                                checked={selectedCotasToAdd.has(cotaBank.quotaBankID)}
                                onChange={() => {
                                  const newSet = new Set(selectedCotasToAdd);
                                  if (newSet.has(cotaBank.quotaBankID)) {
                                    newSet.delete(cotaBank.quotaBankID);
                                  } else {
                                    newSet.add(cotaBank.quotaBankID);
                                  }
                                  setSelectedCotasToAdd(newSet);
                                }}
                              />
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {cotaBank.quotaBankID.substring(0, 8)}...
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {cotaBank.cotaInfoID.substring(0, 8)}...
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontWeight: 'bold', fontSize: '11px' }}>
                              {cotaBank.currentTransferredCredit
                                ? `R$ ${parseFloat(cotaBank.currentTransferredCredit).toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}`
                                : '-'}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                              <span
                                style={{
                                  padding: '2px 6px',
                                  borderRadius: '3px',
                                  backgroundColor: '#4CAF50',
                                  color: 'white',
                                  fontSize: '11px',
                                }}
                              >
                                {cotaBank.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {cotaBanks.data.filter(
                    (cb) =>
                      cb.status === 'AVAILABLE' &&
                      !cb.isSold &&
                      (!cb.debtAcquisitionID || cb.debtAcquisitionID === addCotasModal.debtAcquisitionID)
                  ).length === 0 && (
                    <p style={{ padding: '20px', textAlign: 'center' }}>
                      Nenhuma cota disponível para adicionar
                    </p>
                  )}
                </div>
              )}
            </div>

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
                  setAddCotasModal(null);
                  setSelectedCotasToAdd(new Set());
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
                  if (selectedCotasToAdd.size === 0) {
                    alert('Selecione pelo menos uma cota para adicionar');
                    return;
                  }
                  try {
                    setLoading(true);
                    await api.addCotasToAcquisition({
                      debtAcquisitionID: addCotasModal.debtAcquisitionID,
                      cotaBankIDs: Array.from(selectedCotasToAdd),
                    });
                    alert(`${selectedCotasToAdd.size} cota(s) adicionada(s) com sucesso!`);
                    setAddCotasModal(null);
                    setSelectedCotasToAdd(new Set());
                    await handleListAcquisitions();
                  } catch (err) {
                    alert(`Erro: ${err.message}`);
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading || selectedCotasToAdd.size === 0}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: loading || selectedCotasToAdd.size === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? 'Adicionando...' : `Adicionar ${selectedCotasToAdd.size} Cota(s)`}
              </button>
            </div>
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

            <h2 style={{ marginTop: 0 }}>Pagamentos da Acquisition</h2>

            {paymentsLoading && <p>Carregando pagamentos...</p>}
            {paymentsError && (
              <div style={{ color: 'red', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
                Erro: {paymentsError}
              </div>
            )}
            {payments && !paymentsLoading && (
              <div>
                <p>
                  <strong>Total de pagamentos:</strong> {payments.totalRecords}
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
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Comissionado</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>CNPJ/CPF</th>
                          <th style={{ padding: '8px', border: '1px solid #ddd' }}>Fornecedor</th>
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
                                    payment.paymentPrefix === 'ASS'
                                      ? '#2196F3'
                                      : payment.paymentPrefix === 'CAS'
                                      ? '#4CAF50'
                                      : payment.paymentPrefix === 'REP'
                                      ? '#FF9800'
                                      : payment.paymentPrefix === 'DEV'
                                      ? '#f44336'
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
                              {payment.commissionedID || '-'}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {payment.documentNumber || '-'}
                            </td>
                            <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '11px' }}>
                              {payment.supplierName || '-'}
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
                    Nenhum pagamento encontrado para esta acquisition.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

