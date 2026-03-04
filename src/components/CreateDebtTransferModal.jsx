import { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { useCommissionedID } from '../contexts/CommissionedIDContext';
import { calculateCreditCost, calculateWeightedAverageCapitalCost } from '../utils/financial';

export function CreateDebtTransferModal({ request, onClose, onSuccess }) {
  const { commissionedID: loggedCommissionedID } = useCommissionedID();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedListings, setSelectedListings] = useState(new Map()); // Map<listingID, {listing, customTransferValue}>
  const [filters, setFilters] = useState({
    availableOnly: true,
    activeOnly: true,
    currentPage: 1,
    pageSize: 50,
    idComissionado: loggedCommissionedID || null,
  });

  // Load available listings
  useEffect(() => {
    loadListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.availableOnly, filters.activeOnly, filters.currentPage, filters.pageSize, loggedCommissionedID]);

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

  // Toggle selection of a listing
  const toggleListing = (listing) => {
    const newSelected = new Map(selectedListings);
    if (newSelected.has(listing.debtTransferListingID)) {
      newSelected.delete(listing.debtTransferListingID);
    } else {
      newSelected.set(listing.debtTransferListingID, {
        listing,
        customTransferValue: listing.transferValue, // Start with suggested value
      });
    }
    setSelectedListings(newSelected);
  };

  // Update custom transfer value for a listing
  const updateTransferValue = (listingId, newValue) => {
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

  // Calculate values for selected listings
  const calculatedListings = useMemo(() => {
    return Array.from(selectedListings.values()).map(({ listing, customTransferValue }) => {
      const calculation = calculateCreditCost(
        customTransferValue,
        listing.debtValue || 0,
        listing.installmentToPay || 0,
        listing.installmentValue || 0,
        listing.intermediationRate || 0,
        listing.transferCommission || 0,
        listing.acquisitionCommission || 0,
        listing.installmentMargin || 0
      );

      return {
        ...listing,
        customTransferValue,
        calculatedTransferredCredit: calculation.transferredCredit,
        calculatedCreditCost: calculation.creditCost,
      };
    });
  }, [selectedListings]);

  // Calculate package totals
  const packageTotals = useMemo(() => {
    const totalTransferValue = calculatedListings.reduce((sum, l) => sum + (l.customTransferValue || 0), 0);
    const totalTransferredCredit = calculatedListings.reduce((sum, l) => sum + (l.calculatedTransferredCredit || 0), 0);
    const totalInstallments = calculatedListings.reduce((sum, l) => sum + (l.installmentToPay || 0), 0);
    const weightedAvgCapitalCost = calculateWeightedAverageCapitalCost(calculatedListings);

    return {
      totalTransferValue,
      totalTransferredCredit,
      totalInstallments,
      weightedAvgCapitalCost,
    };
  }, [calculatedListings]);

  // Validate against request requirements
  const validation = useMemo(() => {
    if (!request) return { isValid: true, errors: [] };

    const errors = [];
    const { totalTransferredCredit, totalInstallments, weightedAvgCapitalCost } = packageTotals;

    // Validate credit margin using transferred credit (crédito líquido)
    const margin = request.creditMargin || 0.05;
    const minAcceptable = request.creditValue * (1 - margin);
    const maxAcceptable = request.creditValue * (1 + margin);

    if (totalTransferredCredit < minAcceptable || totalTransferredCredit > maxAcceptable) {
      errors.push(
        `Crédito líquido total (${totalTransferredCredit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}) está fora da margem aceitável (${minAcceptable.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} - ${maxAcceptable.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})`
      );
    }

    // Validate max installments
    if (request.maxInstallments !== null && request.maxInstallments !== undefined) {
      if (totalInstallments > request.maxInstallments) {
        errors.push(
          `Total de parcelas (${totalInstallments}) excede o máximo permitido (${request.maxInstallments})`
        );
      }
    }

    // Validate max capital cost
    if (request.maxCapitalCost !== null && request.maxCapitalCost !== undefined && weightedAvgCapitalCost !== null) {
      if (weightedAvgCapitalCost > request.maxCapitalCost) {
        errors.push(
          `Custo de capital ponderado (${(weightedAvgCapitalCost * 100).toFixed(2)}%) excede o máximo permitido (${(request.maxCapitalCost * 100).toFixed(2)}%)`
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }, [request, packageTotals]);

  // Create DebtTransfer
  const handleCreateDebtTransfer = async () => {
    if (!validation.isValid) {
      alert('Por favor, corrija os erros antes de criar o DebtTransfer:\n' + validation.errors.join('\n'));
      return;
    }

    if (selectedListings.size === 0) {
      alert('Selecione pelo menos uma listing');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Reload listings to ensure they're still available before creating
      const currentListingsResult = await api.listDebtTransferListings({
        availableOnly: true,
        activeOnly: true,
        currentPage: 1,
        pageSize: 1000, // Get all available listings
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

      const transferValueOverrides = Array.from(stillAvailable.map(([_, item]) => item))
        .filter(({ listing, customTransferValue }) => customTransferValue !== listing.transferValue)
        .map(({ listing, customTransferValue }) => ({
          debtTransferListingID: listing.debtTransferListingID,
          transferValue: customTransferValue,
        }));

      const data = {
        requestID: request.requestID,
        commissionedID: null,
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
          <h2>Criar DebtTransfer para Request {request?.requestID}</h2>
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

        {/* Request Requirements */}
        {request && (
          <div
            style={{
              backgroundColor: '#e3f2fd',
              padding: '15px',
              borderRadius: '5px',
              marginBottom: '20px',
            }}
          >
            <h3>Requisitos da Request</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              <div>
                <strong>Valor do Crédito:</strong> {formatCurrency(request.creditValue)}
              </div>
              <div>
                <strong>Margem Aceitável:</strong>{' '}
                {formatPercent(request.creditMargin || 0.05)} (padrão: 5%)
              </div>
              {request.maxInstallments && (
                <div>
                  <strong>Máximo de Parcelas:</strong> {request.maxInstallments}
                </div>
              )}
              {request.maxCapitalCost && (
                <div>
                  <strong>Custo de Capital Máximo:</strong> {formatPercent(request.maxCapitalCost)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Package Summary */}
        {selectedListings.size > 0 && (
          <div
            style={{
              backgroundColor: validation.isValid ? '#e8f5e9' : '#ffebee',
              padding: '15px',
              borderRadius: '5px',
              marginBottom: '20px',
            }}
          >
            <h3>Resumo do Pacote ({selectedListings.size} cotas selecionadas)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '10px' }}>
              <div>
                <strong>Valor Total do Repasse:</strong> {formatCurrency(packageTotals.totalTransferValue)}
              </div>
              <div>
                <strong>Crédito Líquido Total:</strong> {formatCurrency(packageTotals.totalTransferredCredit)}
              </div>
              <div>
                <strong>Total de Parcelas:</strong> {packageTotals.totalInstallments}
              </div>
              <div>
                <strong>Custo de Capital Ponderado:</strong>{' '}
                {packageTotals.weightedAvgCapitalCost !== null
                  ? formatPercent(packageTotals.weightedAvgCapitalCost)
                  : 'N/A'}
              </div>
            </div>
            {validation.errors.length > 0 && (
              <div style={{ color: '#c62828', marginTop: '10px' }}>
                <strong>Erros de Validação:</strong>
                <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
                  {validation.errors.map((error, idx) => (
                    <li key={idx}>{error}</li>
                  ))}
                </ul>
              </div>
            )}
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
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Dívida</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Parcelas</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Parcela</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Valor Repasse</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Crédito Cedido</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>Custo Capital</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((listing) => {
                    const isSelected = selectedListings.has(listing.debtTransferListingID);
                    const selectedItem = selectedListings.get(listing.debtTransferListingID);
                    const customValue = selectedItem?.customTransferValue || listing.transferValue;

                    // Calculate for display
                    const calculation = calculateCreditCost(
                      customValue,
                      listing.debtValue || 0,
                      listing.installmentToPay || 0,
                      listing.installmentValue || 0,
                      listing.intermediationRate || 0,
                      listing.transferCommission || 0,
                      listing.acquisitionCommission || 0,
                      listing.installmentMargin || 0
                    );

                    return (
                      <tr
                        key={listing.debtTransferListingID}
                        style={{
                          backgroundColor: isSelected ? '#e8f5e9' : 'white',
                          borderBottom: '1px solid #ddd',
                        }}
                      >
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleListing(listing)}
                          />
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>{listing.cotaCode || 'N/A'}</td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {formatCurrency(listing.debtValue)}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {listing.installmentToPay || 'N/A'}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {formatCurrency(listing.installmentValue)}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {isSelected ? (
                            <input
                              type="number"
                              step="0.01"
                              value={customValue}
                              onChange={(e) =>
                                updateTransferValue(listing.debtTransferListingID, e.target.value)
                              }
                              style={{ width: '100px', padding: '2px' }}
                            />
                          ) : (
                            formatCurrency(listing.transferValue)
                          )}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {isSelected && calculation.transferredCredit !== null
                            ? formatCurrency(calculation.transferredCredit)
                            : formatCurrency(listing.transferredCredit)}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {isSelected && calculation.creditCost !== null
                            ? formatPercent(calculation.creditCost)
                            : listing.creditCost !== null
                              ? formatPercent(listing.creditCost)
                              : 'N/A'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              padding: '10px 20px',
              backgroundColor: '#ccc',
              color: 'black',
              border: 'none',
              borderRadius: '5px',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            onClick={handleCreateDebtTransfer}
            disabled={loading || !validation.isValid || selectedListings.size === 0}
            style={{
              padding: '10px 20px',
              backgroundColor: validation.isValid && selectedListings.size > 0 ? '#4CAF50' : '#ccc',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: loading || !validation.isValid || selectedListings.size === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Criando...' : 'Criar DebtTransfer'}
          </button>
        </div>
      </div>
    </div>
  );
}

