import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useCommissionedID } from '../contexts/CommissionedIDContext';

export function WhitelistPanel() {
  const { commissionedID: loggedCommissionedID } = useCommissionedID();
  const [whitelists, setWhitelists] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [checkResult, setCheckResult] = useState(null);
  const [checkLoading, setCheckLoading] = useState(false);
  const [checkError, setCheckError] = useState(null);
  const [checkForm, setCheckForm] = useState({
    clientDocument: '',
  });
  const [filters, setFilters] = useState({
    isActive: '',
    currentPage: 1,
    pageSize: 10,
  });
  const [createForm, setCreateForm] = useState({
    clientDocument: '',
    maxInstalmentValue: '',
    expirationDate: '',
    isActive: true,
  });
  const [selectedWhitelistForEntries, setSelectedWhitelistForEntries] = useState(null);
  const [whitelistEntries, setWhitelistEntries] = useState([]);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [entriesError, setEntriesError] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDocumentUploadModal, setShowDocumentUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    whitelistID: '',
    propertyAddress: '',
    propertyDocument: '',
    documentFile: null,
  });
  const [documentUploadForm, setDocumentUploadForm] = useState({
    whitelistID: '',
    whitelistEntryID: '',
    documentType: 'APPRAISAL',
    documentFile: null,
  });
  const [uploading, setUploading] = useState(false);
  const [editingWhitelist, setEditingWhitelist] = useState(null);
  const [editForm, setEditForm] = useState({
    maxInstalmentValue: '',
    expirationDate: '',
    isActive: true,
  });
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingWhitelist, setDeletingWhitelist] = useState(null);
  const [retryingEntry, setRetryingEntry] = useState(null);

  const handleListWhitelists = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        commissionedID: loggedCommissionedID || null,
        isActive: filters.isActive === '' ? null : filters.isActive === 'true',
        currentPage: filters.currentPage,
        pageSize: filters.pageSize,
      };
      const result = await api.listWhitelists(params);
      setWhitelists(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleListWhitelists();
  }, [filters.currentPage, filters.pageSize, loggedCommissionedID]);

  const handleCreateWhitelist = async () => {
    if (!createForm.clientDocument || !loggedCommissionedID) {
      alert('Por favor, informe o Documento do Cliente (CPF/CNPJ). Você deve estar logado (CommissionedID definido no cabeçalho).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.createWhitelist({
        clientDocument: createForm.clientDocument,
        commissionedID: loggedCommissionedID,
        maxInstalmentValue: createForm.maxInstalmentValue
          ? parseFloat(createForm.maxInstalmentValue)
          : null,
        expirationDate: createForm.expirationDate || null,
        isActive: createForm.isActive,
      });
      alert('Whitelist criada com sucesso! Agora você pode adicionar garantias (entries) através do upload de documentos.');
      setCreateForm({
        clientDocument: '',
        maxInstalmentValue: '',
        expirationDate: '',
        isActive: true,
      });
      await handleListWhitelists();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadWhitelistEntries = async (whitelistID) => {
    setSelectedWhitelistForEntries(whitelistID);
    setEntriesLoading(true);
    setEntriesError(null);
    try {
      const result = await api.listWhitelistEntries(whitelistID, {
        currentPage: 1,
        pageSize: 100,
      });
      setWhitelistEntries(result?.data || []);
    } catch (err) {
      setEntriesError(err.message);
      setWhitelistEntries([]);
    } finally {
      setEntriesLoading(false);
    }
  };

  const handleRetryAnalysis = async (entryID) => {
    if (!confirm('Deseja re-tentar a análise deste documento?')) {
      return;
    }

    setRetryingEntry(entryID);
    setError(null);
    try {
      await api.retryAnalysis(entryID);
      alert('Re-análise iniciada! Aguarde alguns segundos e atualize a lista.');
      // Recarregar entries após um delay
      setTimeout(() => {
        if (selectedWhitelistForEntries) {
          handleLoadWhitelistEntries(selectedWhitelistForEntries);
        }
      }, 2000);
    } catch (err) {
      setError(err.message);
      alert(`Erro ao re-tentar análise: ${err.message}`);
    } finally {
      setRetryingEntry(null);
    }
  };

  const handleUploadDocument = async () => {
    if (!uploadForm.whitelistID || !uploadForm.documentFile) {
      alert('Por favor, selecione uma Whitelist e um arquivo PDF');
      return;
    }

    if (!uploadForm.documentFile.name.toLowerCase().endsWith('.pdf')) {
      alert('Por favor, selecione apenas arquivos PDF');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      await api.uploadWhitelistEntryDocument(
        uploadForm.whitelistID,
        uploadForm.documentFile,
        uploadForm.propertyAddress || null,
        uploadForm.propertyDocument || null
      );
      alert('Documento enviado com sucesso! A análise pela IA será iniciada em breve.');
      setShowUploadModal(false);
      setUploadForm({
        whitelistID: '',
        propertyAddress: '',
        propertyDocument: '',
        documentFile: null,
      });
      if (selectedWhitelistForEntries === uploadForm.whitelistID) {
        await handleLoadWhitelistEntries(uploadForm.whitelistID);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({ ...prev, currentPage: newPage }));
  };

  const handleCheckWhitelist = async () => {
    if (!checkForm.clientDocument) {
      alert('Por favor, informe o Documento do Cliente (CPF/CNPJ)');
      return;
    }

    setCheckLoading(true);
    setCheckError(null);
    setCheckResult(null);
    try {
      const result = await api.checkWhitelist({
        clientDocument: checkForm.clientDocument,
      });
      setCheckResult(result);
    } catch (err) {
      setCheckError(err.message);
    } finally {
      setCheckLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'AVAILABLE':
        return '#4CAF50';
      case 'IN_USE':
        return '#FF9800';
      case 'USED':
        return '#757575';
      case 'DOCUMENT_ANALYSIS_ONGOING':
        return '#2196F3';
      case 'DENIED':
        return '#f44336';
      default:
        return '#757575';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'AVAILABLE':
        return 'Disponível';
      case 'IN_USE':
        return 'Em Uso';
      case 'USED':
        return 'Usada';
      case 'DOCUMENT_ANALYSIS_ONGOING':
        return 'Análise em Andamento';
      case 'DENIED':
        return 'Negada';
      default:
        return status;
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', marginBottom: '20px' }}>
      <h2>Whitelist</h2>

      <div style={{ marginBottom: '20px', border: '1px solid #ddd', padding: '15px', borderRadius: '5px' }}>
        <h3>Verificar Status da Whitelist</h3>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <input
            type="text"
            placeholder="Documento do Cliente (CPF/CNPJ) *"
            value={checkForm.clientDocument}
            onChange={(e) => setCheckForm({ clientDocument: e.target.value })}
            style={{ padding: '8px', flex: 1 }}
          />
          <button
            onClick={handleCheckWhitelist}
            disabled={checkLoading}
            style={{
              padding: '10px 20px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            {checkLoading ? 'Verificando...' : 'Verificar'}
          </button>
        </div>

        {checkError && (
          <div
            style={{
              color: 'red',
              marginTop: '10px',
              padding: '10px',
              backgroundColor: '#ffebee',
              borderRadius: '5px',
            }}
          >
            Erro: {checkError}
          </div>
        )}

        {checkResult && (
          <div
            style={{
              marginTop: '15px',
              padding: '15px',
              backgroundColor: checkResult.hasWhitelist ? '#e8f5e9' : '#fff3e0',
              borderRadius: '5px',
              border: `1px solid ${checkResult.hasWhitelist ? '#4CAF50' : '#FF9800'}`,
            }}
          >
            <h4 style={{ marginTop: 0, marginBottom: '10px' }}>
              {checkResult.hasWhitelist ? '✅ Whitelist Encontrada' : '⚠️ Nenhuma Whitelist Ativa'}
            </h4>
            {checkResult.hasWhitelist ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <strong>Documento do Cliente:</strong>
                  <div style={{ fontSize: '16px', color: '#1976d2', fontWeight: 'bold', marginTop: '5px' }}>
                    {checkResult.clientDocument}
                  </div>
                </div>
                <div>
                  <strong>Parcela Máxima:</strong>
                  <div style={{ fontSize: '18px', color: '#2e7d32', fontWeight: 'bold' }}>
                    {checkResult.maxInstalmentValue
                      ? `R$ ${parseFloat(checkResult.maxInstalmentValue).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não definido'}
                  </div>
                </div>
                <div>
                  <strong>Crédito Disponível:</strong>
                  <div style={{ fontSize: '18px', color: '#1976d2', fontWeight: 'bold' }}>
                    {checkResult.availableCredit !== null
                      ? `R$ ${parseFloat(checkResult.availableCredit).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não calculável'}
                  </div>
                </div>
                <div>
                  <strong>Crédito Usado:</strong>
                  <div style={{ fontSize: '18px', color: '#d32f2f', fontWeight: 'bold' }}>
                    R${' '}
                    {parseFloat(checkResult.usedCredit).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div>
                  <strong>Parcela Usada:</strong>
                  <div style={{ fontSize: '18px', color: '#d32f2f', fontWeight: 'bold' }}>
                    R${' '}
                    {parseFloat(checkResult.usedInstalmentValue || 0).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div>
                  <strong>Parcela Disponível:</strong>
                  <div style={{ fontSize: '18px', color: '#1976d2', fontWeight: 'bold' }}>
                    {checkResult.availableInstalmentValue !== null
                      ? `R$ ${parseFloat(checkResult.availableInstalmentValue).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : 'Não calculável'}
                  </div>
                </div>
                {checkResult.expirationDate && (
                  <div style={{ gridColumn: '1 / -1', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #ccc' }}>
                    <strong>Data de Expiração:</strong>{' '}
                    {new Date(checkResult.expirationDate).toLocaleString('pt-BR')}
                  </div>
                )}
              </div>
            ) : (
              <p style={{ margin: 0, color: '#666' }}>
                Não foi encontrada nenhuma Whitelist ativa para este cliente.
              </p>
            )}
          </div>
        )}
      </div>

      <div style={{ marginBottom: '20px', border: '1px solid #ddd', padding: '15px', borderRadius: '5px' }}>
        <h3>Criar Nova Whitelist</h3>
        <p style={{ fontSize: '14px', color: '#666', marginBottom: '15px' }}>
          O crédito disponível será determinado pelas garantias (entries) adicionadas posteriormente através do upload de documentos de avaliação.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <input
            type="text"
            placeholder="Documento do Cliente (CPF/CNPJ) *"
            value={createForm.clientDocument}
            onChange={(e) => setCreateForm({ ...createForm, clientDocument: e.target.value })}
            style={{ padding: '8px' }}
          />
          {loggedCommissionedID && (
            <div style={{ padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px', fontSize: '14px' }}>
              <strong>Seu CommissionedID:</strong> {loggedCommissionedID}
            </div>
          )}
          <input
            type="number"
            placeholder="Valor Máximo de Parcela (opcional)"
            value={createForm.maxInstalmentValue}
            onChange={(e) => setCreateForm({ ...createForm, maxInstalmentValue: e.target.value })}
            style={{ padding: '8px' }}
            step="0.01"
          />
          <input
            type="datetime-local"
            placeholder="Data de Expiração (opcional)"
            value={createForm.expirationDate}
            onChange={(e) => setCreateForm({ ...createForm, expirationDate: e.target.value })}
            style={{ padding: '8px' }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              type="checkbox"
              checked={createForm.isActive}
              onChange={(e) => setCreateForm({ ...createForm, isActive: e.target.checked })}
            />
            Ativo
          </label>
        </div>
        <button
          onClick={handleCreateWhitelist}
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
          {loading ? 'Criando...' : 'Criar Whitelist'}
        </button>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Filtros</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <select
            value={filters.isActive}
            onChange={(e) => setFilters({ ...filters, isActive: e.target.value })}
            style={{ padding: '8px' }}
          >
            <option value="">Todos os Status</option>
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </div>
        <button
          onClick={handleListWhitelists}
          disabled={loading}
          style={{ marginTop: '10px', padding: '10px 20px' }}
        >
          {loading ? 'Carregando...' : 'Listar Whitelists'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
          Erro: {error}
        </div>
      )}

      {whitelists && (
        <div>
          <h3>
            Resultados ({whitelists.totalRecords} total, página {whitelists.currentPage} de{' '}
            {whitelists.totalPages})
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0f0f0' }}>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>ID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Documento Cliente</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>CommissionedID</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Max Parcela</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Expiration Date</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Criado Em</th>
                  <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {whitelists.data && whitelists.data.length > 0 ? (
                  whitelists.data.map((whitelist) => (
                    <tr key={whitelist.whitelistID}>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {whitelist.whitelistID.substring(0, 8)}...
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {whitelist.clientDocument || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {whitelist.commissionedID}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {whitelist.maxInstalmentValue
                          ? `R$ ${parseFloat(whitelist.maxInstalmentValue).toLocaleString('pt-BR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {whitelist.expirationDate
                          ? new Date(whitelist.expirationDate).toLocaleString()
                          : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '3px',
                            backgroundColor: whitelist.isActive ? '#4CAF50' : '#f44336',
                            color: 'white',
                            fontSize: '12px',
                          }}
                        >
                          {whitelist.isActive ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {new Date(whitelist.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => handleLoadWhitelistEntries(whitelist.whitelistID)}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: '#9C27B0',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Ver Entries
                          </button>
                          <button
                            onClick={() => {
                              setDocumentUploadForm({ ...documentUploadForm, whitelistID: whitelist.whitelistID });
                              setShowDocumentUploadModal(true);
                            }}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: '#00BCD4',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              marginLeft: '5px',
                            }}
                          >
                            Upload Documento
                          </button>
                          <button
                            onClick={() => {
                              setUploadForm({ ...uploadForm, whitelistID: whitelist.whitelistID });
                              setShowUploadModal(true);
                            }}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: '#FF9800',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Adicionar Garantia
                          </button>
                          <button
                            onClick={() => {
                              setEditingWhitelist(whitelist);
                              setEditForm({
                                maxInstalmentValue: whitelist.maxInstalmentValue?.toString() || '',
                                expirationDate: whitelist.expirationDate
                                  ? new Date(whitelist.expirationDate).toISOString().slice(0, 16)
                                  : '',
                                isActive: whitelist.isActive,
                              });
                              setShowEditModal(true);
                            }}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: '#2196F3',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => {
                              setDeletingWhitelist(whitelist);
                              setShowDeleteModal(true);
                            }}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: '#f44336',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: 'pointer',
                            }}
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" style={{ padding: '20px', textAlign: 'center' }}>
                      Nenhuma Whitelist encontrada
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
              Página {whitelists?.currentPage} de {whitelists?.totalPages}
            </span>
            <button
              onClick={() => handlePageChange(filters.currentPage + 1)}
              disabled={filters.currentPage === whitelists?.totalPages}
              style={{ padding: '8px 15px', marginLeft: '10px' }}
            >
              Próxima
            </button>
          </div>
        </div>
      )}

      {selectedWhitelistForEntries && (
        <div style={{ marginTop: '30px', border: '1px solid #ddd', padding: '15px', borderRadius: '5px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3>Garantias (Entries) da Whitelist</h3>
            <button
              onClick={() => {
                setSelectedWhitelistForEntries(null);
                setWhitelistEntries([]);
              }}
              style={{
                padding: '6px 12px',
                backgroundColor: '#757575',
                color: 'white',
                border: 'none',
                borderRadius: '3px',
                cursor: 'pointer',
              }}
            >
              Fechar
            </button>
          </div>
          {entriesLoading ? (
            <p>Carregando entries...</p>
          ) : entriesError ? (
            <div style={{ color: 'red', padding: '10px', backgroundColor: '#ffebee', borderRadius: '5px' }}>
              Erro: {entriesError}
            </div>
          ) : whitelistEntries.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f0f0f0' }}>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Status</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Endereço</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Documento</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Valor Avaliação</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Motivo Negação</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Criado Em</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {whitelistEntries.map((entry) => (
                    <tr key={entry.whitelistEntryID}>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '3px',
                            backgroundColor: getStatusColor(entry.status),
                            color: 'white',
                            fontSize: '12px',
                          }}
                        >
                          {getStatusLabel(entry.status)}
                        </span>
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {entry.propertyAddress || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {entry.propertyDocument || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {entry.propertyEvaluationValue
                          ? `R$ ${parseFloat(entry.propertyEvaluationValue).toLocaleString('pt-BR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {entry.denialReason || '-'}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd', fontSize: '12px' }}>
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                        {(entry.status === 'DENIED' || entry.status === 'DOCUMENT_ANALYSIS_ONGOING') && entry.documentStoragePath && (
                          <button
                            onClick={() => handleRetryAnalysis(entry.whitelistEntryID)}
                            disabled={retryingEntry === entry.whitelistEntryID}
                            style={{
                              padding: '4px 8px',
                              fontSize: '12px',
                              backgroundColor: retryingEntry === entry.whitelistEntryID ? '#757575' : '#FF9800',
                              color: 'white',
                              border: 'none',
                              borderRadius: '3px',
                              cursor: retryingEntry === entry.whitelistEntryID ? 'not-allowed' : 'pointer',
                            }}
                            title="Re-tentar análise do documento"
                          >
                            {retryingEntry === entry.whitelistEntryID ? 'Re-analisando...' : '🔄 Re-analisar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#666', textAlign: 'center', padding: '20px' }}>
              Nenhuma garantia (entry) encontrada. Use o botão "Adicionar Garantia" para fazer upload de um documento de avaliação.
            </p>
          )}
        </div>
      )}

      {/* Modal de Upload de Documento */}
      {showUploadModal && (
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
          onClick={() => setShowUploadModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '30px',
              borderRadius: '8px',
              maxWidth: '500px',
              width: '90%',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0 }}>Adicionar Garantia (Upload de Documento)</h3>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
              Faça upload de um PDF com o laudo de avaliação da propriedade. A IA analisará o documento automaticamente.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Whitelist ID:
                </label>
                <input
                  type="text"
                  value={uploadForm.whitelistID}
                  onChange={(e) => setUploadForm({ ...uploadForm, whitelistID: e.target.value })}
                  placeholder="ID da Whitelist"
                  style={{ padding: '8px', width: '100%' }}
                  disabled
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Endereço da Propriedade (opcional):
                </label>
                <input
                  type="text"
                  value={uploadForm.propertyAddress}
                  onChange={(e) => setUploadForm({ ...uploadForm, propertyAddress: e.target.value })}
                  placeholder="Ex: Rua Exemplo, 123"
                  style={{ padding: '8px', width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Documento da Propriedade (opcional):
                </label>
                <input
                  type="text"
                  value={uploadForm.propertyDocument}
                  onChange={(e) => setUploadForm({ ...uploadForm, propertyDocument: e.target.value })}
                  placeholder="Ex: Matrícula, Escritura, etc."
                  style={{ padding: '8px', width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Arquivo PDF *:
                </label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setUploadForm({ ...uploadForm, documentFile: e.target.files[0] })}
                  style={{ padding: '8px', width: '100%' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                onClick={handleUploadDocument}
                disabled={uploading || !uploadForm.whitelistID || !uploadForm.documentFile}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: uploading || !uploadForm.whitelistID || !uploadForm.documentFile ? 'not-allowed' : 'pointer',
                  flex: 1,
                }}
              >
                {uploading ? 'Enviando...' : 'Enviar Documento'}
              </button>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadForm({
                    whitelistID: '',
                    propertyAddress: '',
                    propertyDocument: '',
                    documentFile: null,
                  });
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#757575',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edição */}
      {showEditModal && editingWhitelist && (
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
          onClick={() => setShowEditModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '30px',
              borderRadius: '8px',
              maxWidth: '500px',
              width: '90%',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0 }}>Editar Whitelist</h3>
            <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
              Cliente: <strong>{editingWhitelist.clientDocument}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Valor Máximo de Parcela:
                </label>
                <input
                  type="number"
                  value={editForm.maxInstalmentValue}
                  onChange={(e) =>
                    setEditForm({ ...editForm, maxInstalmentValue: e.target.value })
                  }
                  placeholder="Ex: 5000.00"
                  style={{ padding: '8px', width: '100%' }}
                  step="0.01"
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Data de Expiração:
                </label>
                <input
                  type="datetime-local"
                  value={editForm.expirationDate}
                  onChange={(e) => setEditForm({ ...editForm, expirationDate: e.target.value })}
                  style={{ padding: '8px', width: '100%' }}
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                />
                <span style={{ fontWeight: 'bold' }}>Ativo</span>
              </label>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                onClick={async () => {
                  try {
                    setLoading(true);
                    await api.updateWhitelist(editingWhitelist.whitelistID, {
                      maxInstalmentValue: editForm.maxInstalmentValue
                        ? parseFloat(editForm.maxInstalmentValue)
                        : null,
                      expirationDate: editForm.expirationDate || null,
                      isActive: editForm.isActive,
                    });
                    alert('Whitelist atualizada com sucesso!');
                    setShowEditModal(false);
                    setEditingWhitelist(null);
                    await handleListWhitelists();
                  } catch (err) {
                    alert(`Erro ao atualizar: ${err.message}`);
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  flex: 1,
                }}
              >
                {loading ? 'Salvando...' : 'Salvar'}
              </button>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingWhitelist(null);
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#757575',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Exclusão */}
      {showDeleteModal && deletingWhitelist && (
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
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '30px',
              borderRadius: '8px',
              maxWidth: '400px',
              width: '90%',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, color: '#f44336' }}>Confirmar Exclusão</h3>
            <p style={{ marginBottom: '20px' }}>
              Tem certeza que deseja excluir a Whitelist do cliente{' '}
              <strong>{deletingWhitelist.clientDocument}</strong>?
            </p>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
              ⚠️ Esta ação não pode ser desfeita. A Whitelist só pode ser excluída se não houver
              acquisitions ativas associadas.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={async () => {
                  try {
                    setLoading(true);
                    await api.deleteWhitelist(deletingWhitelist.whitelistID);
                    alert('Whitelist excluída com sucesso!');
                    setShowDeleteModal(false);
                    setDeletingWhitelist(null);
                    await handleListWhitelists();
                  } catch (err) {
                    alert(`Erro ao excluir: ${err.message}`);
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#f44336',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  flex: 1,
                }}
              >
                {loading ? 'Excluindo...' : 'Excluir'}
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingWhitelist(null);
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#757575',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Upload de Documento Genérico */}
      {showDocumentUploadModal && (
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
          onClick={() => setShowDocumentUploadModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '30px',
              borderRadius: '8px',
              maxWidth: '500px',
              width: '90%',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0 }}>Upload de Documento</h3>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
              Faça upload de um documento PDF (laudo, comprovante de renda, etc.)
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Whitelist ID:
                </label>
                <input
                  type="text"
                  value={documentUploadForm.whitelistID}
                  onChange={(e) => setDocumentUploadForm({ ...documentUploadForm, whitelistID: e.target.value })}
                  placeholder="ID da Whitelist"
                  style={{ padding: '8px', width: '100%' }}
                  disabled
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Tipo de Documento *:
                </label>
                <select
                  value={documentUploadForm.documentType}
                  onChange={(e) => setDocumentUploadForm({ ...documentUploadForm, documentType: e.target.value })}
                  style={{ padding: '8px', width: '100%' }}
                >
                  <option value="APPRAISAL">Laudo de Avaliação</option>
                  <option value="INCOME_PROOF">Comprovante de Renda</option>
                  <option value="OTHER">Outros</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Whitelist Entry ID (opcional - apenas para laudos):
                </label>
                <input
                  type="text"
                  value={documentUploadForm.whitelistEntryID}
                  onChange={(e) => setDocumentUploadForm({ ...documentUploadForm, whitelistEntryID: e.target.value })}
                  placeholder="ID da WhitelistEntry (deixe vazio se não for laudo)"
                  style={{ padding: '8px', width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                  Arquivo PDF *:
                </label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setDocumentUploadForm({ ...documentUploadForm, documentFile: e.target.files[0] })}
                  style={{ padding: '8px', width: '100%' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                onClick={handleUploadGenericDocument}
                disabled={uploading || !documentUploadForm.whitelistID || !documentUploadForm.documentFile || !documentUploadForm.documentType}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: uploading || !documentUploadForm.whitelistID || !documentUploadForm.documentFile || !documentUploadForm.documentType ? 'not-allowed' : 'pointer',
                  flex: 1,
                }}
              >
                {uploading ? 'Enviando...' : 'Enviar Documento'}
              </button>
              <button
                onClick={() => {
                  setShowDocumentUploadModal(false);
                  setDocumentUploadForm({
                    whitelistID: '',
                    whitelistEntryID: '',
                    documentType: 'APPRAISAL',
                    documentFile: null,
                  });
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#757575',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
