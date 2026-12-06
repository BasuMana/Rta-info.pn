import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAssetAllocation,
  calculateFixedIncomeMaturity,
  calculateKycCompletion,
  calculatePortfolioMetrics,
  projectSipWealth,
  verifyLedgerIntegrity,
} from './financial';
import { hasAdminPermission } from './rbac';
import type { InvestorHolding, LedgerEntry } from './types';

test('calculatePortfolioMetrics computes cost basis, value, and unrealized gains accurately', () => {
  const holdings: InvestorHolding[] = [
    {
      id: 'h1',
      userId: 'u1',
      symbol: 'NABIL-DEMO',
      name: 'Nabil Bank (DEMO)',
      assetClass: 'Equity',
      sector: 'Commercial Banking',
      quantity: 100,
      avgCostNpr: 500,
      currentPriceNpr: 550,
      acquisitionDate: '2026-01-15',
      realizedGainNpr: 2500,
      incomeReceivedNpr: 1500,
      riskCategory: 'Moderate',
    },
    {
      id: 'h2',
      userId: 'u1',
      symbol: 'NRB-BOND-DEMO',
      name: 'Nepal Govt Bond (DEMO)',
      assetClass: 'Government Security',
      sector: 'Sovereign Debt',
      quantity: 50,
      avgCostNpr: 1000,
      currentPriceNpr: 1000,
      acquisitionDate: '2026-02-01',
      realizedGainNpr: 0,
      incomeReceivedNpr: 4250,
      riskCategory: 'Low',
    },
  ];

  const metrics = calculatePortfolioMetrics(holdings);
  assert.equal(metrics.totalInvestedNpr, 100000);
  assert.equal(metrics.currentValueNpr, 105000);
  assert.equal(metrics.unrealizedGainNpr, 5000);
  assert.equal(metrics.unrealizedGainPct, 5);
  assert.equal(metrics.realizedGainNpr, 2500);
  assert.equal(metrics.totalIncomeNpr, 5750);

  const allocation = calculateAssetAllocation(holdings);
  assert.equal(allocation.length, 2);
  const equityShare = allocation.find((a) => a.assetClass === 'Equity')?.sharePct;
  assert.equal(equityShare, 52.38);
});

test('projectSipWealth projects compounding and inflation-adjusted real returns', () => {
  const res = projectSipWealth({
    monthlySipNpr: 10000,
    initialLumpSumNpr: 100000,
    annualReturnPct: 12,
    annualInflationPct: 5,
    years: 5,
  });

  assert.equal(res.totalInvestedNpr, 700000);
  assert.ok(res.finalNominalNpr > res.totalInvestedNpr);
  assert.ok(res.finalRealNpr < res.finalNominalNpr);
  assert.equal(res.series.length, 6);
});

test('calculateFixedIncomeMaturity computes periodic coupons and maturity proceeds', () => {
  const bond = calculateFixedIncomeMaturity({
    principalNpr: 200000,
    annualCouponPct: 8.5,
    years: 5,
    paymentsPerYear: 2,
  });

  assert.equal(bond.periodicCouponNpr, 8500);
  assert.equal(bond.totalCouponIncomeNpr, 85000);
  assert.equal(bond.totalMaturityProceedsNpr, 285000);
});

test('calculateKycCompletion and verifyLedgerIntegrity enforce compliance invariants', () => {
  const pct = calculateKycCompletion({
    legalName: 'Aarav Sharma',
    dobOrIncorporation: '1992-05-14',
    nationality: 'Nepali',
    citizenshipOrRegNo: '27-01-74-09123',
    taxId: '109283746',
    occupationOrSector: 'Software Architect',
    residentialAddress: 'Lalitpur-3, Nepal',
    sourceOfFunds: 'Salary & Savings',
    riskAppetite: 'Balanced',
    documents: [
      { id: 'd1', label: 'Citizenship', fileName: 'cit.pdf', fileSizeKb: 220, uploadedAt: '2026-10-01', status: 'Verified' },
      { id: 'd2', label: 'PAN', fileName: 'pan.pdf', fileSizeKb: 140, uploadedAt: '2026-10-01', status: 'Verified' },
    ],
  });
  assert.equal(pct, 100);

  const ledger: LedgerEntry[] = [
    {
      id: 'L1',
      userId: 'u1',
      referenceId: 'PAY-DEMO-01',
      debitAccount: 'Investor Escrow Cash (DEMO)',
      creditAccount: 'IPO Application Liability (DEMO)',
      amountNpr: 10000,
      narration: 'Demo IPO subscription',
      channel: 'ConnectIPS (DEMO)',
      reconciled: true,
      createdAt: '2026-11-01T10:00:00Z',
    },
  ];
  assert.equal(verifyLedgerIntegrity(ledger).balanced, true);
  assert.equal(verifyLedgerIntegrity(ledger).totalVolumeNpr, 10000);
});

test('RBAC least-privilege enforces role separation across admin personas', () => {
  assert.equal(hasAdminPermission('KYC Officer', 'review_kyc'), true);
  assert.equal(hasAdminPermission('KYC Officer', 'manage_cms'), false);
  assert.equal(hasAdminPermission('Research Analyst', 'publish_research'), true);
  assert.equal(hasAdminPermission('Research Analyst', 'manage_ledger'), false);
  assert.equal(hasAdminPermission('Super Administrator', 'view_audit_logs'), true);
});
