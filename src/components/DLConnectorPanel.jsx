import { useState } from 'react';
import { api } from '../services/api';

export function DLConnectorPanel() {
  const [loading, setLoading] = useState(false);
  const [loadingSalesTree, setLoadingSalesTree] = useState(false);
  const [error, setError] = useState(null);
  const [salesTreeError, setSalesTreeError] = useState(null);
  const [result, setResult] = useState(null);
  const [salesTreeResult, setSalesTreeResult] = useState(null);
  const [limit, setLimit] = useState('');

  const handleLoadCotas = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const limitValue = limit ? parseInt(limit) : null;
      const response = await api.loadCotas(limitValue);
      setResult(response);
      alert(`Cotas carregadas: ${response.totalRecords || response.recordsProcessed || 'N/A'}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSalesTree = async () => {
    setLoadingSalesTree(true);
    setSalesTreeError(null);
    setSalesTreeResult(null);
    try {
      const response = await api.loadSalesTree();
      setSalesTreeResult(response);
      if (response.status === 'success') {
        alert(`Sales Tree carregada com sucesso! ${response.count} registros processados.`);
      } else {
        alert(`Erro ao carregar Sales Tree: ${response.message}`);
      }
    } catch (err) {
      setSalesTreeError(err.message);
    } finally {
      setLoadingSalesTree(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>DL Connector - Carregar Dados do Data Lake</h2>

      {/* Seção de Cotas */}
      <div style={{ padding: '20px', border: '1px solid #ccc', marginBottom: '20px', borderRadius: '5px' }}>
        <h3>Carregar Cotas</h3>

        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="number"
              placeholder="Limite de registros (opcional)"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              style={{ padding: '8px', width: '200px' }}
            />
            <button 
              onClick={handleLoadCotas} 
              disabled={loading}
              style={{
                padding: '8px 16px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? 'Carregando...' : 'Carregar Cotas'}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '4px' }}>
            Erro: {error}
          </div>
        )}

        {result && (
          <div style={{ backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '5px' }}>
            <h4>Resultado:</h4>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', overflow: 'auto', maxHeight: '300px' }}>
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Seção de Sales Tree */}
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '5px' }}>
        <h3>Carregar Sales Tree</h3>
        <p style={{ color: '#666', marginBottom: '15px' }}>
          Carrega a árvore de vendas (sales tree) do data lake. Este processo pode levar alguns minutos.
        </p>

        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={handleLoadSalesTree} 
            disabled={loadingSalesTree}
            style={{
              padding: '10px 20px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loadingSalesTree ? 'not-allowed' : 'pointer',
              opacity: loadingSalesTree ? 0.6 : 1,
              fontSize: '14px',
            }}
          >
            {loadingSalesTree ? 'Carregando Sales Tree...' : '🔄 Carregar Sales Tree'}
          </button>
        </div>

        {salesTreeError && (
          <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#ffebee', borderRadius: '4px' }}>
            Erro: {salesTreeError}
          </div>
        )}

        {salesTreeResult && (
          <div style={{ backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '5px' }}>
            <h4>Resultado:</h4>
            <div style={{ marginBottom: '10px' }}>
              <strong>Status:</strong> {salesTreeResult.status === 'success' ? '✅ Sucesso' : '❌ Erro'}
            </div>
            {salesTreeResult.count !== undefined && (
              <div style={{ marginBottom: '10px' }}>
                <strong>Registros processados:</strong> {salesTreeResult.count}
              </div>
            )}
            {salesTreeResult.message && (
              <div style={{ marginBottom: '10px' }}>
                <strong>Mensagem:</strong> {salesTreeResult.message}
              </div>
            )}
            {salesTreeResult.sales_trees && salesTreeResult.sales_trees.length > 0 && (
              <div style={{ marginTop: '15px' }}>
                <strong>Amostra de registros (primeiros 10):</strong>
                <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', overflow: 'auto', maxHeight: '300px', marginTop: '10px' }}>
                  {JSON.stringify(salesTreeResult.sales_trees, null, 2)}
                </pre>
              </div>
            )}
            <details style={{ marginTop: '15px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>Ver resposta completa</summary>
              <pre style={{ whiteSpace: 'pre-wrap', fontSize: '12px', overflow: 'auto', maxHeight: '400px', marginTop: '10px' }}>
                {JSON.stringify(salesTreeResult, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}

