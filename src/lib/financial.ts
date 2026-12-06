import type { InvestorHolding, KycSubmission, LedgerEntry } from './types';

export interface PortfolioMetrics {
  totalInvestedNpr: number;
  currentValueNpr: number;
  unrealizedGainNpr: number;
  unrealizedGainPct: number;
  realizedGainNpr: number;
  totalIncomeNpr: number;
}

export interface ProjectionPoint {
  year: number;
  investedNpr: number;
  projectedValueNpr: number;
  inflationAdjustedValueNpr: number;
}

export function formatNpr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `NPR ${safe.toLocaleString('en-NP', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function calculatePortfolioMetrics(holdings: InvestorHolding[]): PortfolioMetrics {
  let totalInvestedNpr = 0;
  let currentValueNpr = 0;
  let realizedGainNpr = 0;
  let totalIncomeNpr = 0;

  for (const h of holdings) {
    const qty = Math.max(0, h.quantity);
    totalInvestedNpr += qty * h.avgCostNpr;
    currentValueNpr += qty * h.currentPriceNpr;
    realizedGainNpr += h.realizedGainNpr;
    totalIncomeNpr += h.incomeReceivedNpr;
  }

  const unrealizedGainNpr = currentValueNpr - totalInvestedNpr;
  const unrealizedGainPct =
    totalInvestedNpr > 0 ? (unrealizedGainNpr / totalInvestedNpr) * 100 : 0;

  return {
    totalInvestedNpr: round2(totalInvestedNpr),
    currentValueNpr: round2(currentValueNpr),
    unrealizedGainNpr: round2(unrealizedGainNpr),
    unrealizedGainPct: round2(unrealizedGainPct),
    realizedGainNpr: round2(realizedGainNpr),
    totalIncomeNpr: round2(totalIncomeNpr),
  };
}

export function calculateAssetAllocation(holdings: InvestorHolding[]): Array<{
  assetClass: string;
  valueNpr: number;
  sharePct: number;
}> {
  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const h of holdings) {
    const val = Math.max(0, h.quantity) * h.currentPriceNpr;
    grandTotal += val;
    totals.set(h.assetClass, (totals.get(h.assetClass) ?? 0) + val);
  }

  return Array.from(totals.entries()).map(([assetClass, valueNpr]) => ({
    assetClass,
    valueNpr: round2(valueNpr),
    sharePct: grandTotal > 0 ? round2((valueNpr / grandTotal) * 100) : 0,
  }));
}

export function projectSipWealth(params: {
  monthlySipNpr: number;
  initialLumpSumNpr: number;
  annualReturnPct: number;
  annualInflationPct: number;
  years: number;
}): {
  finalNominalNpr: number;
  finalRealNpr: number;
  totalInvestedNpr: number;
  estimatedGainNpr: number;
  series: ProjectionPoint[];
} {
  const years = Math.max(1, Math.min(45, Math.floor(params.years)));
  const monthlyRate = Math.max(0, params.annualReturnPct) / 100 / 12;
  const inflationRate = Math.max(0, params.annualInflationPct) / 100;
  const monthlySip = Math.max(0, params.monthlySipNpr);
  let balance = Math.max(0, params.initialLumpSumNpr);
  let invested = balance;

  const series: ProjectionPoint[] = [
    {
      year: 0,
      investedNpr: round2(invested),
      projectedValueNpr: round2(balance),
      inflationAdjustedValueNpr: round2(balance),
    },
  ];

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = (balance + monthlySip) * (1 + monthlyRate);
      invested += monthlySip;
    }
    const realValue = balance / Math.pow(1 + inflationRate, y);
    series.push({
      year: y,
      investedNpr: round2(invested),
      projectedValueNpr: round2(balance),
      inflationAdjustedValueNpr: round2(realValue),
    });
  }

  const last = series[series.length - 1];
  return {
    finalNominalNpr: last.projectedValueNpr,
    finalRealNpr: last.inflationAdjustedValueNpr,
    totalInvestedNpr: last.investedNpr,
    estimatedGainNpr: round2(last.projectedValueNpr - last.investedNpr),
    series,
  };
}

export function calculateFixedIncomeMaturity(params: {
  principalNpr: number;
  annualCouponPct: number;
  years: number;
  paymentsPerYear: number;
}): {
  periodicCouponNpr: number;
  totalCouponIncomeNpr: number;
  totalMaturityProceedsNpr: number;
} {
  const principal = Math.max(0, params.principalNpr);
  const couponRate = Math.max(0, params.annualCouponPct) / 100;
  const years = Math.max(0.5, params.years);
  const freq = Math.max(1, Math.floor(params.paymentsPerYear));

  const annualCoupon = principal * couponRate;
  const periodicCouponNpr = round2(annualCoupon / freq);
  const totalCouponIncomeNpr = round2(annualCoupon * years);
  const totalMaturityProceedsNpr = round2(principal + totalCouponIncomeNpr);

  return {
    periodicCouponNpr,
    totalCouponIncomeNpr,
    totalMaturityProceedsNpr,
  };
}

export function calculateKycCompletion(kyc: Partial<KycSubmission>): number {
  const requiredFields: Array<keyof KycSubmission> = [
    'legalName',
    'dobOrIncorporation',
    'nationality',
    'citizenshipOrRegNo',
    'taxId',
    'occupationOrSector',
    'residentialAddress',
    'sourceOfFunds',
    'riskAppetite',
  ];
  let filled = 0;
  for (const key of requiredFields) {
    const val = kyc[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      filled += 1;
    }
  }
  const hasDocs = Array.isArray(kyc.documents) && kyc.documents.length >= 2 ? 1 : 0;
  return Math.round(((filled + hasDocs) / (requiredFields.length + 1)) * 100);
}

export function verifyLedgerIntegrity(entries: LedgerEntry[]): {
  balanced: boolean;
  totalVolumeNpr: number;
  entryCount: number;
} {
  let totalDebit = 0;
  let totalCredit = 0;

  for (const entry of entries) {
    if (entry.amountNpr <= 0 || !entry.debitAccount || !entry.creditAccount) {
      return { balanced: false, totalVolumeNpr: 0, entryCount: entries.length };
    }
    totalDebit += entry.amountNpr;
    totalCredit += entry.amountNpr;
  }

  return {
    balanced: Math.abs(totalDebit - totalCredit) < 0.01,
    totalVolumeNpr: round2(totalDebit),
    entryCount: entries.length,
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
