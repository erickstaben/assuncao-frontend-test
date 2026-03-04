// Financial calculation utilities
// RATE function implementation using Newton-Raphson method
// Based on Excel RATE function: solves pv*(1+r)^nper + pmt*((1+r)^nper-1)/r + fv = 0
export function rate(nper, pmt, pv, fv = 0, guess = 0.1) {
  // RATE calculates the interest rate per period
  // nper: number of periods
  // pmt: payment per period (negative for outflow)
  // pv: present value (positive for inflow)
  // fv: future value (default 0)
  // guess: initial guess for the rate (default 10%)

  if (nper <= 0 || pv === 0) {
    return null;
  }

  const maxIterations = 100;
  const tolerance = 1e-8;
  let r = guess;

  for (let i = 0; i < maxIterations; i++) {
    try {
      // Calculate f(r) = pv*(1+r)^nper + pmt*((1+r)^nper-1)/r + fv
      const onePlusR = 1 + r;
      const onePlusRToN = Math.pow(onePlusR, nper);
      
      let f;
      if (Math.abs(r) < tolerance) {
        // When r is close to 0, use limit: pmt * nper
        f = pv + pmt * nper + fv;
      } else {
        f = pv * onePlusRToN + pmt * ((onePlusRToN - 1) / r) + fv;
      }

      // Calculate f'(r) = derivative
      let fPrime;
      if (Math.abs(r) < tolerance) {
        fPrime = pv * nper + pmt * nper * (nper - 1) / 2;
      } else {
        const df1 = nper * pv * Math.pow(onePlusR, nper - 1);
        const df2 = pmt * ((nper * Math.pow(onePlusR, nper - 1) * r - (onePlusRToN - 1)) / (r * r));
        fPrime = df1 + df2;
      }

      if (Math.abs(fPrime) < tolerance) {
        break;
      }

      const newR = r - f / fPrime;

      if (Math.abs(newR - r) < tolerance) {
        return newR;
      }

      // Prevent invalid rates
      if (newR < -0.99 || newR > 10 || isNaN(newR) || !isFinite(newR)) {
        return null;
      }

      r = newR;
    } catch (error) {
      console.error('Error in RATE calculation:', error);
      return null;
    }
  }

  return Math.abs(r) < tolerance ? 0 : r;
}

// Calculate credit cost for a single listing
export function calculateCreditCost(transferValue, debtValue, installmentsToPay, installmentValue, intermediationRate, transferCommission, acquisitionCommission, installmentMargin) {
  try {
    // Calculate intermediation fee
    const intermediationFee = transferValue * intermediationRate;
    
    // Calculate installment margin amount
    const installmentMarginAmount = installmentValue * installmentMargin;
    
    // Calculate transfer commission
    const transferCommissionAmount = transferValue * transferCommission;
    
    // Calculate intermediate credit (without acquisition commission)
    const intermediateCredit = transferValue - intermediationFee - installmentMarginAmount - transferCommissionAmount;
    
    // Calculate final transferred credit (with acquisition commission)
    // creditoCedido = creditoCedidoIntermediario / (1 + comissaoAquisicao)
    const transferredCredit = intermediateCredit / (1 + acquisitionCommission);
    
    // Calculate credit cost using RATE
    // RATE(nper, pmt, pv, fv)
    // nper: installmentsToPay
    // pmt: -installmentValue (negative because it's outflow)
    // pv: transferredCredit (positive because it's inflow)
    if (installmentsToPay > 0 && installmentValue > 0 && transferredCredit > 0) {
      const creditCost = rate(installmentsToPay, -installmentValue, transferredCredit, 0);
      return {
        transferredCredit,
        creditCost: creditCost !== null ? creditCost : null,
      };
    }
    return { transferredCredit: null, creditCost: null };
  } catch (error) {
    console.error('Error calculating credit cost:', error);
    return { transferredCredit: null, creditCost: null };
  }
}

// Calculate weighted average capital cost
export function calculateWeightedAverageCapitalCost(selectedListings) {
  let totalWeightedCost = 0;
  let totalCredit = 0;

  selectedListings.forEach(listing => {
    if (listing.calculatedCreditCost !== null && listing.calculatedTransferredCredit !== null) {
      const weight = listing.calculatedTransferredCredit;
      totalWeightedCost += listing.calculatedCreditCost * weight;
      totalCredit += weight;
    }
  });

  if (totalCredit > 0) {
    return totalWeightedCost / totalCredit;
  }
  return null;
}

