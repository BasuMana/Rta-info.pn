import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fromDbApplication,
  fromDbEnquiry,
  fromDbHolding,
  fromDbInvestor,
  fromDbKyc,
  fromDbLedger,
  fromDbProduct,
  isSandboxIdentifier,
  isSupabaseConfigured,
  normalizeSupabaseUrl,
  toDbApplication,
  toDbEnquiry,
  toDbHolding,
  toDbInvestor,
  toDbKyc,
  toDbLedger,
  toDbProduct,
} from './supabaseStore.ts';
import type {
  InvestmentApplication,
  InvestmentProduct,
  InvestorHolding,
  InvestorProfile,
  KycSubmission,
  LedgerEntry,
  PublicEnquiry,
} from './types.ts';

test('toDbInvestor and fromDbInvestor preserve all profile fields cleanly', () => {
  const sample: InvestorProfile = {
    uid: 'demo-usr-101',
    investorId: 'RTA-IND-2026-1010',
    displayName: 'Sita Gurung',
    email: 'sita@example.com',
    mobile: '+977-9841000001',
    investorType: 'individual',
    kycStatus: 'Approved',
    accountStatus: 'Active',
    profileCompletion: 100,
    lastLogin: '2026-12-06 09:30 NPT',
    relationshipManager: 'Prakash Adhikari',
    cashBalanceNpr: 250000,
    cashVerified: true,
    isDemo: true,
    nationality: 'Nepali',
    panNumber: '601234567',
    residentialAddress: 'Patan, Lalitpur',
    permanentAddress: 'Pokhara, Kaski',
  };

  const dbRow = toDbInvestor(sample);
  assert.equal(dbRow.investor_id, 'RTA-IND-2026-1010');
  assert.equal(dbRow.cash_balance_npr, 250000);
  const restored = fromDbInvestor(dbRow);
  assert.deepEqual(restored, sample);
});

test('toDbKyc and fromDbKyc round-trip nested documents and compliance fields', () => {
  const kyc: KycSubmission = {
    id: 'kyc-demo-1',
    userId: 'demo-usr-101',
    investorName: 'Sita Gurung',
    investorType: 'individual',
    legalName: 'Sita Devi Gurung',
    dobOrIncorporation: '1990-04-12',
    gender: 'Female',
    nationality: 'Nepali',
    citizenshipOrRegNo: '39-01-68-01234',
    passportNo: 'PA123456',
    taxId: '601234567',
    occupationOrSector: 'Civil Engineer',
    employerOrDirectors: 'Himalayan Infra Consult',
    residentialAddress: 'Lalitpur-3',
    permanentAddress: 'Kaski-8',
    sourceOfFunds: 'Salary & Consulting Income',
    sourceOfWealth: 'Accumulated Savings',
    investmentExperience: '5-10 Years',
    investmentObjectives: 'Long-term Wealth Creation',
    riskAppetite: 'Balanced',
    status: 'Submitted',
    reviewComment: 'Pending officer review',
    nextReviewDate: '2027-12-06',
    amlScreeningState: 'Manual Cleared (DEMO)',
    pepFlag: false,
    documents: [
      {
        id: 'doc-1',
        label: 'Citizenship Certificate',
        fileName: 'cit.pdf',
        fileSizeKb: 310,
        uploadedAt: '2026-12-01',
        status: 'Uploaded (Pending Human Review)',
      },
    ],
    updatedAt: '2026-12-06T03:00:00.000Z',
    submittedAt: '2026-12-06T02:59:00.000Z',
  };

  const dbRow = toDbKyc(kyc);
  assert.equal(dbRow.pep_flag, false);
  assert.equal(dbRow.source_of_wealth, 'Accumulated Savings');
  const restored = fromDbKyc(dbRow);
  assert.deepEqual(restored, kyc);
});

test('toDbProduct and fromDbProduct round-trip offering metadata and disclosures', () => {
  const product: InvestmentProduct = {
    id: 'prod-deb-nabil',
    title: 'Nabil 8.5% Debenture 2088',
    symbol: 'NABIL-D88',
    issuer: 'Nabil Bank Ltd.',
    sector: 'Commercial Banking',
    category: 'Debenture & Bond',
    status: 'Open',
    offerPriceNpr: 1000,
    minInvestmentNpr: 25000,
    minUnits: 25,
    issueSizeNpr: 3000000000,
    openingDate: '2026-12-01',
    closingDate: '2026-12-20',
    tenure: '7 Years',
    expectedMaturity: '2033-12-01',
    indicativeYieldOrCoupon: '8.50% p.a. Semi-Annual',
    returnTypeNote: 'Fixed semi-annual coupon subject to withholding tax.',
    riskCategory: 'Low',
    eligibility: 'Nepali Individuals & Institutions',
    summary: 'Senior unsecured redeemable debenture.',
    thesis: 'Strong tier-1 capital adequacy.',
    riskFactors: ['Interest rate sensitivity', 'Secondary liquidity risk'],
    disclosures: 'SEBON prospectus disclosures apply.',
    applicationProcess: 'Submit via C-ASBA or portal instruction.',
    documentTitles: ['Offer Letter', 'ICRA Rating Report'],
    requiresKycApproved: true,
    requiresNda: false,
    isDemo: true,
  };

  const dbRow = toDbProduct(product);
  assert.equal(dbRow.issue_size_npr, 3000000000);
  const restored = fromDbProduct(dbRow);
  assert.deepEqual(restored, product);
});

test('toDbApplication, toDbHolding, toDbLedger, and toDbEnquiry round-trip accurately', () => {
  const app: InvestmentApplication = {
    id: 'app-9001',
    userId: 'demo-usr-101',
    investorName: 'Sita Gurung',
    productId: 'prod-deb-nabil',
    productTitle: 'Nabil 8.5% Debenture 2088',
    category: 'Debenture & Bond',
    quantity: 30,
    amountNpr: 30000,
    status: 'Payment Confirmed',
    paymentChannel: 'ConnectIPS',
    paymentReference: 'DEMO-CONN-1234',
    ndaAccepted: true,
    allottedUnits: 30,
    remarks: 'Verified in sandbox',
    createdAt: '2026-12-06T01:00:00.000Z',
    updatedAt: '2026-12-06T01:05:00.000Z',
  };
  assert.deepEqual(fromDbApplication(toDbApplication(app, true)), app);

  const holding: InvestorHolding = {
    id: 'hold-app-9001',
    userId: 'demo-usr-101',
    symbol: 'NABIL-D88',
    name: 'Nabil 8.5% Debenture 2088',
    assetClass: 'Fixed Income',
    sector: 'Commercial Banking',
    quantity: 30,
    avgCostNpr: 1000,
    currentPriceNpr: 1020,
    acquisitionDate: '2026-12-06',
    maturityDate: '2033-12-01',
    realizedGainNpr: 0,
    incomeReceivedNpr: 1275,
    riskCategory: 'Low',
  };
  assert.deepEqual(fromDbHolding(toDbHolding(holding)), holding);

  const ledger: LedgerEntry = {
    id: 'led-9001',
    userId: 'demo-usr-101',
    referenceId: 'DEMO-CONN-1234',
    debitAccount: 'Investor Escrow Cash — ConnectIPS (DEMO)',
    creditAccount: 'Debenture & Bond Subscription Liability (DEMO)',
    amountNpr: 30000,
    narration: 'Subscription payment',
    channel: 'ConnectIPS (DEMO)',
    reconciled: true,
    createdAt: '2026-12-06T01:00:00.000Z',
  };
  assert.deepEqual(fromDbLedger(toDbLedger(ledger, true)), ledger);

  const enquiry: PublicEnquiry = {
    id: 'enq-501',
    fullName: 'Ramesh Thapa',
    email: 'ramesh@example.com',
    phone: '+977-9801112233',
    topic: 'Corporate Treasury Advisory',
    appointmentRequested: true,
    preferredDate: '2026-12-12',
    message: 'Requesting institutional liquidity consultation.',
    status: 'New',
    createdAt: '2026-12-06T02:00:00.000Z',
  };
  assert.deepEqual(fromDbEnquiry(toDbEnquiry(enquiry)), enquiry);
});

test('isSandboxIdentifier and isSupabaseConfigured enforce safe boundaries', () => {
  assert.equal(isSandboxIdentifier('demo-usr-1'), true);
  assert.equal(isSandboxIdentifier('kyc-demo-1'), true);
  assert.equal(isSandboxIdentifier('firebase-uid-live-user'), false);
  assert.equal(isSandboxIdentifier(''), false);
  assert.equal(isSandboxIdentifier(null), false);

  const prevUrl = process.env.SUPABASE_URL;
  const prevNextUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const prevNextPub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const prevSrv = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevSec = process.env.SUPABASE_SECRET_KEY;
  try {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    process.env.SUPABASE_URL = 'https://example.supabase.co/rest/v1/';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    assert.equal(normalizeSupabaseUrl(process.env.SUPABASE_URL), 'https://example.supabase.co');
    assert.equal(isSupabaseConfigured(), true);

    delete process.env.SUPABASE_PUBLISHABLE_KEY;
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
    assert.equal(isSupabaseConfigured(), true);

    process.env.SUPABASE_URL = 'http://insecure.example.com';
    assert.equal(isSupabaseConfigured(), false);
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevNextUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevNextUrl;
    if (prevPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = prevPub;
    if (prevNextPub === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevNextPub;
    if (prevSrv === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevSrv;
    if (prevSec === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = prevSec;
  }
});
