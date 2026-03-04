import { createContext, useContext, useState } from 'react';

const CommissionedIDContext = createContext(null);

export function CommissionedIDProvider({ children }) {
  const [commissionedID, setCommissionedID] = useState(
    localStorage.getItem('commissionedID') || ''
  );

  const updateCommissionedID = (id) => {
    setCommissionedID(id);
    if (id) {
      localStorage.setItem('commissionedID', id);
    } else {
      localStorage.removeItem('commissionedID');
    }
  };

  return (
    <CommissionedIDContext.Provider value={{ commissionedID, setCommissionedID: updateCommissionedID }}>
      {children}
    </CommissionedIDContext.Provider>
  );
}

export function useCommissionedID() {
  const context = useContext(CommissionedIDContext);
  if (!context) {
    throw new Error('useCommissionedID must be used within CommissionedIDProvider');
  }
  return context;
}

