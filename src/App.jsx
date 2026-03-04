import { useState } from 'react';
import { CotaBankPanel } from './components/CotaBankPanel';
import { DebtAcquisitionPanel } from './components/DebtAcquisitionPanel';
import { DebtTransferListingPanel } from './components/DebtTransferListingPanel';
import { DebtTransferPanel } from './components/DebtTransferPanel';
import { DLConnectorPanel } from './components/DLConnectorPanel';
import { Header } from './components/Header';
import { LoginForm } from './components/LoginForm';
import { RequestPanel } from './components/RequestPanel';
import { WhitelistPanel } from './components/WhitelistPanel';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CommissionedIDProvider } from './contexts/CommissionedIDContext';
import { api } from './services/api';

function AppContent() {
  const { isAuthenticated, authCheckDone } = useAuth();
  const [healthStatus, setHealthStatus] = useState(null);
  const [activeTab, setActiveTab] = useState('listings');

  const checkHealth = async () => {
    try {
      const result = await api.healthCheck();
      setHealthStatus(result);
    } catch (error) {
      setHealthStatus({ error: error.message });
    }
  };

  if (!authCheckDone) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <p>Verificando autenticação...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return (
    <CommissionedIDProvider>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
        <Header />

      <div style={{ marginBottom: '20px', textAlign: 'center' }}>
        <button
          onClick={checkHealth}
          style={{
            padding: '10px 20px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
          }}
        >
          Verificar Health Check
        </button>
        {healthStatus && (
          <div
            style={{
              marginTop: '10px',
              padding: '10px',
              backgroundColor: healthStatus.error ? '#ffebee' : '#e8f5e9',
              borderRadius: '5px',
              display: 'inline-block',
            }}
          >
            {healthStatus.error ? (
              <span style={{ color: 'red' }}>❌ {healthStatus.error}</span>
            ) : (
              <span style={{ color: 'green' }}>
                ✅ {healthStatus.service} - {healthStatus.status}
              </span>
            )}
          </div>
        )}
      </div>

      <div style={{ marginBottom: '20px', borderBottom: '2px solid #ccc' }}>
        <button
          onClick={() => setActiveTab('listings')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: activeTab === 'listings' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'listings' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          Debt Transfer Listings
        </button>
        <button
          onClick={() => setActiveTab('transfers')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: activeTab === 'transfers' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'transfers' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          Debt Transfers
        </button>
        <button
          onClick={() => setActiveTab('dl-connector')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: activeTab === 'dl-connector' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'dl-connector' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          DL Connector
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: activeTab === 'requests' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'requests' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          Requests
        </button>
        <button
          onClick={() => setActiveTab('cota-bank')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: activeTab === 'cota-bank' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'cota-bank' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          CotaBank
        </button>
        <button
          onClick={() => setActiveTab('acquisitions')}
          style={{
            padding: '10px 20px',
            marginRight: '10px',
            backgroundColor: activeTab === 'acquisitions' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'acquisitions' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          Acquisitions
        </button>
        <button
          onClick={() => setActiveTab('whitelist')}
          style={{
            padding: '10px 20px',
            backgroundColor: activeTab === 'whitelist' ? '#2196F3' : '#e0e0e0',
            color: activeTab === 'whitelist' ? 'white' : 'black',
            border: 'none',
            borderRadius: '5px 5px 0 0',
            cursor: 'pointer',
          }}
        >
          Whitelist
        </button>
      </div>

        {activeTab === 'listings' && <DebtTransferListingPanel />}
        {activeTab === 'transfers' && <DebtTransferPanel />}
        {activeTab === 'dl-connector' && <DLConnectorPanel />}
        {activeTab === 'requests' && <RequestPanel />}
        {activeTab === 'cota-bank' && <CotaBankPanel />}
        {activeTab === 'acquisitions' && <DebtAcquisitionPanel />}
        {activeTab === 'whitelist' && <WhitelistPanel />}
      </div>
    </CommissionedIDProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;

