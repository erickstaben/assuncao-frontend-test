import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useCommissionedID } from '../contexts/CommissionedIDContext';

export function CreateDebtTransferModalSimple({ onClose, onSuccess }) {
  const { commissionedID: loggedCommissionedID } = useCommissionedID();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedListings, setSelectedListings] = useState(new Map()); // Map<listingID, { listing, customTransferValue }>
  const [formData, setFormData] = useState({
    requestID: '',
    pointOfSaleID: 'POS001',
    pipefyCardID: '',
  });
  const [clientInfo, setClientInfo] = useState({
    documentNumber: '12345678900',
    commissionedID: '',
    name: 'João da Silva',
    shortName: 'João da Si',
    email: 'joao.silva@example.com',
    street: 'Rua das Flores',
    number: '123',
    neighborhood: 'Centro',
    city: 'São Paulo',
    state: 'SP',
    zipCode: '01234567',
    phoneAreaCode: '11',
    phoneNumber: '987654321',
    bank: '001',
    bankName: 'Banco do Brasil',
    agency: '1234',
    agencyDigit: '5',
    accountNumber: '123456',
    accountDigit: '7',
    accountType: 'C',
  });
  
  const filters = {
    availableOnly: true,
    activeOnly: true,
    currentPage: 1,
    pageSize: 1000,
    idComissionado: loggedCommissionedID || null,
  };

  const loadListings = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listDebtTransferListings(filters);
      const newListings = result.data || [];
      setListings(newListings);
      
      // Remove selected listings that are no longer available
      const availableIds = new Set(newListings.map(l => l.debtTransferListingID));
      const newSelected = new Map();
      let removedCount = 0;
      
      for (const [listingId, item] of selectedListings.entries()) {
        if (availableIds.has(listingId)) {
          // Update listing data in case it changed
          const updatedListing = newListings.find(l => l.debtTransferListingID === listingId);
          if (updatedListing) {
            newSelected.set(listingId, {
              listing: updatedListing,
              customTransferValue: item.customTransferValue,
            });
          }
        } else {
          removedCount++;
        }
      }
      
      if (removedCount > 0) {
        setSelectedListings(newSelected);
        setError(`⚠️ ${removedCount} listing(s) selecionada(s) não está(ão) mais disponível(eis) e foi(ram) removida(s) da seleção.`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleListing = (listing) => {
    const newSelected = new Map(selectedListings);
    if (newSelected.has(listing.debtTransferListingID)) {
      newSelected.delete(listing.debtTransferListingID);
    } else {
      newSelected.set(listing.debtTransferListingID, {
        listing,
        customTransferValue: listing.transferValue,
      });
      
      // Preencher automaticamente o documentNumber do cliente se ainda não estiver preenchido
      if (listing.clientDocument && !clientInfo.documentNumber) {
        setClientInfo({ ...clientInfo, documentNumber: listing.clientDocument });
      }
    }
    setSelectedListings(newSelected);
  };

  const handleTransferValueChange = (listingId, newValue) => {
    const newSelected = new Map(selectedListings);
    const item = newSelected.get(listingId);
    if (item) {
      newSelected.set(listingId, {
        ...item,
        customTransferValue: parseFloat(newValue) || 0,
      });
      setSelectedListings(newSelected);
    }
  };

  // Simulação via API - valores calculados conforme usuário altera transferValue
  const [simulationResult, setSimulationResult] = useState(null);
  const [simulationLoading, setSimulationLoading] = useState(false);

  useEffect(() => {
    if (selectedListings.size === 0) {
      setSimulationResult(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSimulationLoading(true);
      setSimulationResult(null);
      try {
        const requestListings = Array.from(selectedListings.values()).map(
          ({ listing, customTransferValue }) => ({
            debtTransferListingID: listing.debtTransferListingID,
            transferValue: customTransferValue ?? listing.transferValue,
          })
        );
        const result = await api.simulateTransferValue({ listings: requestListings });
        setSimulationResult(result);
      } catch (err) {
        setSimulationResult({ error: err.message });
      } finally {
        setSimulationLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [selectedListings]);

  // Mapear resultado da API para formato usado na UI (fallback para valores originais da listing)
  const calculatedListings = Array.from(selectedListings.values()).map(
    ({ listing, customTransferValue }) => {
      const apiListing = simulationResult?.listings?.find(
        (l) => l.debtTransferListingID === listing.debtTransferListingID
      );
      return {
        ...listing,
        customTransferValue,
        calculatedTransferredCredit: apiListing?.transferredCredit ?? listing.transferredCredit ?? null,
        calculatedCreditCost: apiListing?.creditCost ?? listing.creditCost ?? null,
        calculatedIntermediationFee: apiListing?.intermediationFeeAmount ?? listing.intermediationFeeAmount ?? null,
        calculatedTransferCommission: apiListing?.transferCommissionAmount ?? listing.transferCommissionAmount ?? null,
        calculatedAcquisitionCommission: apiListing?.acquisitionCommissionAmount ?? listing.acquisitionCommissionAmount ?? null,
      };
    }
  );

  const packageTotals = simulationResult?.packageTotals
    ? {
        totalTransferValue: Number.parseFloat(simulationResult.packageTotals.totalTransferValue) || 0,
        totalTransferredCredit: Number.parseFloat(simulationResult.packageTotals.totalTransferredCredit) || 0,
        totalInstallments: Number.parseInt(simulationResult.packageTotals.totalInstallments, 10) || 0,
        totalIntermediationAmount: Number.parseFloat(simulationResult.packageTotals.totalIntermediationAmount) || 0,
        totalCommissionAmount: Number.parseFloat(simulationResult.packageTotals.totalCommissionAmount) || 0,
        weightedAvgCapitalCost:
          simulationResult.packageTotals.weightedAvgCapitalCost == null
            ? null
            : Number.parseFloat(simulationResult.packageTotals.weightedAvgCapitalCost),
      }
    : {
        totalTransferValue: 0,
        totalTransferredCredit: 0,
        totalInstallments: 0,
        totalIntermediationAmount: 0,
        totalCommissionAmount: 0,
        weightedAvgCapitalCost: null,
      };

  // Create DebtTransfer
  const handleCreateDebtTransfer = async () => {
    if (selectedListings.size === 0) {
      alert('Selecione pelo menos uma listing');
      return;
    }

    if (!formData.pointOfSaleID || formData.pointOfSaleID.trim() === '') {
      alert('Point of Sale ID é obrigatório');
      return;
    }

    // Validar que todas as listings são do mesmo cliente
    const selectedListingObjects = Array.from(selectedListings.values()).map(item => item.listing);
    const clientDocuments = new Set(
      selectedListingObjects
        .map(l => l.clientDocument)
        .filter(doc => doc && doc.trim() !== '')
    );

    if (clientDocuments.size === 0) {
      alert('Erro: Nenhuma das listings selecionadas possui documento do cliente (CPF/CNPJ). Não é possível criar o repasse.');
      return;
    }

    if (clientDocuments.size > 1) {
      alert(
        `Erro: As listings selecionadas pertencem a clientes diferentes.\n` +
        `Documentos encontrados: ${Array.from(clientDocuments).join(', ')}\n` +
        `Um repasse só pode ser criado com múltiplas cotas do MESMO cliente.`
      );
      return;
    }

    // Preencher automaticamente o documentNumber do cliente se ainda não estiver preenchido
    const clientDocument = Array.from(clientDocuments)[0];
    if (clientDocument && !clientInfo.documentNumber) {
      setClientInfo({ ...clientInfo, documentNumber: clientDocument });
    }

    setLoading(true);
    setError(null);
    try {
      // Reload listings to ensure they're still available before creating
      const currentListingsResult = await api.listDebtTransferListings({
        availableOnly: true,
        activeOnly: true,
        currentPage: 1,
        pageSize: 1000,
        idComissionado: loggedCommissionedID || null,
      });
      
      const availableListingIds = new Set(
        (currentListingsResult.data || []).map(l => l.debtTransferListingID)
      );
      
      // Filter out listings that are no longer available
      const stillAvailable = Array.from(selectedListings.entries()).filter(
        ([listingId]) => availableListingIds.has(listingId)
      );
      
      if (stillAvailable.length !== selectedListings.size) {
        const unavailableIds = Array.from(selectedListings.keys()).filter(
          id => !availableListingIds.has(id)
        );
        alert(
          `Algumas listings não estão mais disponíveis e foram removidas da seleção:\n${unavailableIds.join(', ')}\n\nPor favor, selecione outras listings ou recarregue a lista.`
        );
        
        // Update selected listings to only include available ones
        const newSelected = new Map(stillAvailable);
        setSelectedListings(newSelected);
        
        if (newSelected.size === 0) {
          setLoading(false);
          return;
        }
      }

      // Validar novamente que todas as listings são do mesmo cliente após recarregar
      const finalSelectedListingObjects = stillAvailable.map(([_, item]) => item.listing);
      const finalClientDocuments = new Set(
        finalSelectedListingObjects
          .map(l => l.clientDocument)
          .filter(doc => doc && doc.trim() !== '')
      );

      if (finalClientDocuments.size === 0) {
        alert('Erro: Nenhuma das listings selecionadas possui documento do cliente (CPF/CNPJ). Não é possível criar o repasse.');
        setLoading(false);
        return;
      }

      if (finalClientDocuments.size > 1) {
        alert(
          `Erro: As listings selecionadas pertencem a clientes diferentes.\n` +
          `Documentos encontrados: ${Array.from(finalClientDocuments).join(', ')}\n` +
          `Um repasse só pode ser criado com múltiplas cotas do MESMO cliente.`
        );
        setLoading(false);
        return;
      }

      // Preencher automaticamente o documentNumber do cliente se ainda não estiver preenchido
      const clientDocument = Array.from(finalClientDocuments)[0];
      if (clientDocument && !clientInfo.documentNumber) {
        setClientInfo({ ...clientInfo, documentNumber: clientDocument });
      }

      const transferValueOverrides = Array.from(stillAvailable.map(([_, item]) => item))
        .filter(({ listing, customTransferValue }) => customTransferValue !== listing.transferValue)
        .map(({ listing, customTransferValue }) => ({
          debtTransferListingID: listing.debtTransferListingID,
          transferValue: customTransferValue,
        }));

      const data = {
        requestID: formData.requestID || null,
        commissionedID: loggedCommissionedID || null,
        pointOfSaleID: formData.pointOfSaleID || null,
        pipefyCardID: formData.pipefyCardID || null,
        clientInfo: clientInfo.documentNumber ? clientInfo : null,
        debtTransferListingIDs: Array.from(stillAvailable.map(([id]) => id)),
        transferValueOverrides,
      };

      const result = await api.createDebtTransfer(data);
      alert(`DebtTransfer criado com sucesso! ID: ${result.debtTransferID}`);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined) return 'N/A';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatPercent = (value) => {
    if (value === null || value === undefined) return 'N/A';
    return `${(value * 100).toFixed(2)}%`;
  };

  return (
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
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '20px',
          maxWidth: '90vw',
          maxHeight: '90vh',
          overflow: 'auto',
          width: '1200px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>Criar DebtTransfer</h2>
          <button
            onClick={onClose}
            style={{
              padding: '5px 15px',
              backgroundColor: '#f44336',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            Fechar
          </button>
        </div>

        {/* Form Fields */}
        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '5px' }}>
          <h3 style={{ marginTop: 0 }}>Informações do Repasse</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                RequestID (opcional)
              </label>
              <input
                type="text"
                placeholder="RequestID"
                value={formData.requestID}
                onChange={(e) => setFormData({ ...formData, requestID: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            {loggedCommissionedID && (
              <div style={{ padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '5px', fontSize: '14px' }}>
                <strong>Seu CommissionedID:</strong> {loggedCommissionedID}
              </div>
            )}
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Point of Sale ID <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Point of Sale ID"
                value={formData.pointOfSaleID}
                onChange={(e) => setFormData({ ...formData, pointOfSaleID: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Pipefy Card ID
              </label>
              <input
                type="text"
                placeholder="Pipefy Card ID"
                value={formData.pipefyCardID}
                onChange={(e) => setFormData({ ...formData, pipefyCardID: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
          </div>
        </div>

        {/* Client Info Form */}
        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#fff3e0', borderRadius: '5px' }}>
          <h3 style={{ marginTop: 0 }}>Informações do Cliente (para cadastro no Protheus)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                CPF/CNPJ <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="CPF ou CNPJ"
                value={clientInfo.documentNumber}
                onChange={(e) => setClientInfo({ ...clientInfo, documentNumber: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Nome Completo <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Nome completo"
                value={clientInfo.name}
                onChange={(e) => setClientInfo({ ...clientInfo, name: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Nome Curto <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Nome curto (primeiros 10 caracteres do nome)"
                value={clientInfo.shortName}
                onChange={(e) => setClientInfo({ ...clientInfo, shortName: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
              {clientInfo.name && !clientInfo.shortName && (
                <button
                  type="button"
                  onClick={() => setClientInfo({ ...clientInfo, shortName: clientInfo.name.substring(0, 10) })}
                  style={{ marginTop: '5px', padding: '4px 8px', fontSize: '12px', cursor: 'pointer' }}
                >
                  Preencher automaticamente
                </button>
              )}
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Email
              </label>
              <input
                type="email"
                placeholder="Email"
                value={clientInfo.email}
                onChange={(e) => setClientInfo({ ...clientInfo, email: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
          </div>
          
          <h4 style={{ marginTop: '15px', marginBottom: '10px' }}>Endereço</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Rua</label>
              <input
                type="text"
                placeholder="Rua"
                value={clientInfo.street}
                onChange={(e) => setClientInfo({ ...clientInfo, street: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Número</label>
              <input
                type="text"
                placeholder="Número"
                value={clientInfo.number}
                onChange={(e) => setClientInfo({ ...clientInfo, number: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Bairro</label>
              <input
                type="text"
                placeholder="Bairro"
                value={clientInfo.neighborhood}
                onChange={(e) => setClientInfo({ ...clientInfo, neighborhood: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Cidade</label>
              <input
                type="text"
                placeholder="Cidade"
                value={clientInfo.city}
                onChange={(e) => setClientInfo({ ...clientInfo, city: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Estado (UF)</label>
              <input
                type="text"
                placeholder="UF"
                value={clientInfo.state}
                onChange={(e) => setClientInfo({ ...clientInfo, state: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
                maxLength={2}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>CEP</label>
              <input
                type="text"
                placeholder="CEP"
                value={clientInfo.zipCode}
                onChange={(e) => setClientInfo({ ...clientInfo, zipCode: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
          </div>

          <h4 style={{ marginTop: '15px', marginBottom: '10px' }}>Telefone</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>DDD</label>
              <input
                type="text"
                placeholder="DDD"
                value={clientInfo.phoneAreaCode}
                onChange={(e) => setClientInfo({ ...clientInfo, phoneAreaCode: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
                maxLength={3}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Número do Telefone</label>
              <input
                type="text"
                placeholder="Número do telefone"
                value={clientInfo.phoneNumber}
                onChange={(e) => setClientInfo({ ...clientInfo, phoneNumber: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
          </div>

          <h4 style={{ marginTop: '15px', marginBottom: '10px' }}>Dados Bancários <span style={{ color: 'red' }}>*</span></h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Banco (código) <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Código do banco (ex: 001, 237)"
                value={clientInfo.bank}
                onChange={(e) => setClientInfo({ ...clientInfo, bank: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Nome do Banco</label>
              <input
                type="text"
                placeholder="Nome do banco (opcional)"
                value={clientInfo.bankName}
                onChange={(e) => setClientInfo({ ...clientInfo, bankName: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Agência <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Agência"
                value={clientInfo.agency}
                onChange={(e) => setClientInfo({ ...clientInfo, agency: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Dígito da Agência <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Dígito"
                value={clientInfo.agencyDigit}
                onChange={(e) => setClientInfo({ ...clientInfo, agencyDigit: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
                maxLength={1}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Conta <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Número da conta"
                value={clientInfo.accountNumber}
                onChange={(e) => setClientInfo({ ...clientInfo, accountNumber: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Dígito da Conta <span style={{ color: 'red' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Dígito"
                value={clientInfo.accountDigit}
                onChange={(e) => setClientInfo({ ...clientInfo, accountDigit: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
                maxLength={1}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Tipo de Conta</label>
              <select
                value={clientInfo.accountType}
                onChange={(e) => setClientInfo({ ...clientInfo, accountType: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '3px', border: '1px solid #ddd' }}
              >
                <option value="C">Corrente</option>
                <option value="P">Poupança</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#fff9c4', borderRadius: '5px', fontSize: '12px' }}>
            <strong>Nota:</strong> Os campos de endereço e telefone são opcionais. Se não preenchidos, serão usados valores padrão (São Paulo, SP, telefone 11-00000000, etc.)
          </div>
        </div>

        {/* Package Summary */}
        {selectedListings.size > 0 && (
          <div
            style={{
              backgroundColor: '#e8f5e9',
              padding: '15px',
              borderRadius: '5px',
              marginBottom: '20px',
            }}
          >
            <h3>Resumo do Pacote ({selectedListings.size} cotas selecionadas){simulationLoading && ' - Calculando...'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '10px' }}>
              <div>
                <strong>Valor Total do Transfer:</strong> {formatCurrency(packageTotals.totalTransferValue)}
              </div>
              <div>
                <strong>Crédito Líquido Total:</strong> {formatCurrency(packageTotals.totalTransferredCredit)}
              </div>
              <div>
                <strong>Total de Parcelas:</strong> {packageTotals.totalInstallments}
              </div>
              <div>
                <strong>Total Intermediação:</strong> {formatCurrency(packageTotals.totalIntermediationAmount)}
              </div>
              <div>
                <strong>Total Comissão:</strong> {formatCurrency(packageTotals.totalCommissionAmount)}
              </div>
              <div>
                <strong>Custo de Capital Ponderado:</strong>{' '}
                {packageTotals.weightedAvgCapitalCost !== null
                  ? formatPercent(packageTotals.weightedAvgCapitalCost)
                  : 'N/A'}
              </div>
            </div>
          </div>
        )}

        {/* Simulation Error */}
        {simulationResult?.error && (
          <div
            style={{
              padding: '10px',
              backgroundColor: '#ffebee',
              color: '#c62828',
              borderRadius: '5px',
              marginBottom: '20px',
            }}
          >
            Erro na simulação: {simulationResult.error}
          </div>
        )}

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

        {/* Listings Table */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3>Listings Disponíveis</h3>
            <button
              onClick={loadListings}
              disabled={loading}
              style={{
                padding: '5px 15px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontSize: '12px',
              }}
            >
              {loading ? 'Carregando...' : 'Recarregar Listings'}
            </button>
          </div>
          {loading ? (
            <div>Carregando...</div>
          ) : listings.length === 0 ? (
            <div>Nenhuma listing disponível</div>
          ) : (
            <div style={{ maxHeight: '400px', overflow: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12px',
                }}
              >
                <thead style={{ position: 'sticky', top: 0, backgroundColor: '#2196F3', color: 'white' }}>
                  <tr>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Selecionar</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Cota Code</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Cliente (CPF/CNPJ)</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Dívida</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Parcelas</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Parcela</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Repasse</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Crédito Líquido</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Custo Capital</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((listing) => {
                    const isSelected = selectedListings.has(listing.debtTransferListingID);
                    const selectedItem = selectedListings.get(listing.debtTransferListingID);
                    const calculated = calculatedListings.find(
                      (l) => l.debtTransferListingID === listing.debtTransferListingID
                    );

                    return (
                      <tr
                        key={listing.debtTransferListingID}
                        style={{
                          backgroundColor: isSelected ? '#e3f2fd' : 'white',
                        }}
                      >
                        <td style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleListing(listing)}
                          />
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>{listing.cotaCode || '-'}</td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {listing.clientDocument || '-'}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {formatCurrency(listing.debtValue)}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {listing.installmentToPay || '-'}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {formatCurrency(listing.installmentValue)}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {isSelected ? (
                            <input
                              type="number"
                              value={selectedItem?.customTransferValue || listing.transferValue}
                              onChange={(e) =>
                                handleTransferValueChange(
                                  listing.debtTransferListingID,
                                  e.target.value
                                )
                              }
                              style={{ width: '100px', padding: '2px' }}
                              step="0.01"
                            />
                          ) : (
                            formatCurrency(listing.transferValue)
                          )}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {calculated
                            ? formatCurrency(calculated.calculatedTransferredCredit)
                            : formatCurrency(listing.transferredCredit)}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {calculated
                            ? formatPercent(calculated.calculatedCreditCost)
                            : formatPercent(listing.creditCost)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 20px',
              backgroundColor: '#757575',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            onClick={handleCreateDebtTransfer}
            disabled={loading || selectedListings.size === 0}
            style={{
              padding: '10px 20px',
              backgroundColor: selectedListings.size === 0 ? '#ccc' : '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: selectedListings.size === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Criando...' : `Criar DebtTransfer (${selectedListings.size} cotas)`}
          </button>
        </div>
      </div>
    </div>
  );
}

