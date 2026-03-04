import { useAuth } from '../contexts/AuthContext';
import { useCommissionedID } from '../contexts/CommissionedIDContext';

export function Header() {
  const { user, logout } = useAuth();
  const { commissionedID, setCommissionedID } = useCommissionedID();

  return (
    <div
      style={{
        backgroundColor: '#2196F3',
        color: 'white',
        padding: '15px 20px',
        marginBottom: '20px',
        borderRadius: '5px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
      }}
    >
      <h1 style={{ margin: 0, fontSize: '24px' }}>Assunção Engine - Test Frontend</h1>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        {user && (
          <span style={{ fontSize: '14px' }} title={user}>
            {user}
          </span>
        )}
        <label style={{ fontSize: '14px', fontWeight: 'bold' }}>CommissionedID:</label>
        <input
          type="text"
          placeholder="CommissionedID"
          value={commissionedID}
          onChange={(e) => setCommissionedID(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '5px',
            border: 'none',
            fontSize: '14px',
            minWidth: '200px',
          }}
        />
        <button
          onClick={logout}
          style={{
            padding: '8px 12px',
            backgroundColor: '#f44336',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Sair
        </button>
      </div>
    </div>
  );
}

