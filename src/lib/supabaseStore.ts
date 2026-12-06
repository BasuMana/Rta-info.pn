import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AuditLogEntry,
  CmsContent,
  InvestmentApplication,
  InvestmentProduct,
  InvestorHolding,
  InvestorProfile,
  KycSubmission,
  LedgerEntry,
  NotificationItem,
  PublicEnquiry,
  RegulatoryLicenseGate,
  ResearchArticle,
  SupportTicket,
} from './types.ts';

export interface PersistenceResult {
  persisted: boolean;
  reason?: 'not_configured' | 'schema_missing' | 'rls_denied' | 'db_error';
}

let cachedClient: SupabaseClient | null = null;
let cachedKeySignature = '';

export function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  const trimmed = (rawUrl ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.replace(/\/rest\/v1$/i, '');
}

export function isSupabaseConfigured(): boolean {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();
  return Boolean(url && key && url.startsWith('https://'));
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();
  if (!url || !key || !url.startsWith('https://')) {
    return null;
  }
  const sig = `${url}:${key.slice(0, 12)}:${key.length}`;
  if (!cachedClient || cachedKeySignature !== sig) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedKeySignature = sig;
  }
  return cachedClient;
}

function classifySupabaseError(error: { code?: string; message?: string } | null): PersistenceResult {
  if (!error) return { persisted: true };
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  if (code === 'PGRST205' || msg.includes('could not find the table')) {
    return { persisted: false, reason: 'schema_missing' };
  }
  if (code === '42501' || msg.includes('row-level security')) {
    return { persisted: false, reason: 'rls_denied' };
  }
  return { persisted: false, reason: 'db_error' };
}

// Pure row mappers (exported for unit testing)
export function toDbInvestor(inv: InvestorProfile) {
  return {
    uid: inv.uid,
    investor_id: inv.investorId,
    display_name: inv.displayName,
    email: inv.email,
    mobile: inv.mobile,
    investor_type: inv.investorType,
    kyc_status: inv.kycStatus,
    account_status: inv.accountStatus,
    profile_completion: inv.profileCompletion,
    last_login: inv.lastLogin,
    relationship_manager: inv.relationshipManager,
    cash_balance_npr: inv.cashBalanceNpr,
    cash_verified: inv.cashVerified,
    is_demo: inv.isDemo,
    nationality: inv.nationality ?? null,
    pan_number: inv.panNumber ?? null,
    residential_address: inv.residentialAddress ?? null,
    permanent_address: inv.permanentAddress ?? null,
    updated_at: new Date().toISOString(),
  };
}

export function fromDbInvestor(row: Record<string, unknown>): InvestorProfile {
  return {
    uid: String(row.uid ?? ''),
    investorId: String(row.investor_id ?? ''),
    displayName: String(row.display_name ?? ''),
    email: String(row.email ?? ''),
    mobile: String(row.mobile ?? ''),
    investorType: (row.investor_type as InvestorProfile['investorType']) ?? 'individual',
    kycStatus: (row.kyc_status as InvestorProfile['kycStatus']) ?? 'Not Started',
    accountStatus: (row.account_status as InvestorProfile['accountStatus']) ?? 'Active',
    profileCompletion: Number(row.profile_completion ?? 0),
    lastLogin: String(row.last_login ?? ''),
    relationshipManager: String(row.relationship_manager ?? ''),
    cashBalanceNpr: Number(row.cash_balance_npr ?? 0),
    cashVerified: Boolean(row.cash_verified),
    isDemo: Boolean(row.is_demo),
    nationality: row.nationality ? String(row.nationality) : undefined,
    panNumber: row.pan_number ? String(row.pan_number) : undefined,
    residentialAddress: row.residential_address ? String(row.residential_address) : undefined,
    permanentAddress: row.permanent_address ? String(row.permanent_address) : undefined,
  };
}

export function toDbKyc(kyc: KycSubmission) {
  return {
    id: kyc.id,
    user_id: kyc.userId,
    investor_name: kyc.investorName,
    investor_type: kyc.investorType,
    legal_name: kyc.legalName,
    dob_or_incorporation: kyc.dobOrIncorporation,
    gender: kyc.gender ?? null,
    nationality: kyc.nationality,
    citizenship_or_reg_no: kyc.citizenshipOrRegNo,
    passport_no: kyc.passportNo ?? null,
    tax_id: kyc.taxId,
    occupation_or_sector: kyc.occupationOrSector,
    employer_or_directors: kyc.employerOrDirectors,
    residential_address: kyc.residentialAddress,
    permanent_address: kyc.permanentAddress,
    source_of_funds: kyc.sourceOfFunds,
    source_of_wealth: kyc.sourceOfWealth,
    investment_experience: kyc.investmentExperience,
    investment_objectives: kyc.investmentObjectives,
    risk_appetite: kyc.riskAppetite,
    status: kyc.status,
    review_comment: kyc.reviewComment ?? null,
    next_review_date: kyc.nextReviewDate ?? null,
    aml_screening_state: kyc.amlScreeningState,
    pep_flag: kyc.pepFlag,
    documents: kyc.documents,
    submitted_at: kyc.submittedAt ?? null,
    updated_at: kyc.updatedAt || new Date().toISOString(),
  };
}

export function fromDbKyc(row: Record<string, unknown>): KycSubmission {
  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    investorName: String(row.investor_name ?? ''),
    investorType: (row.investor_type as KycSubmission['investorType']) ?? 'individual',
    legalName: String(row.legal_name ?? ''),
    dobOrIncorporation: String(row.dob_or_incorporation ?? ''),
    gender: row.gender ? String(row.gender) : undefined,
    nationality: String(row.nationality ?? ''),
    citizenshipOrRegNo: String(row.citizenship_or_reg_no ?? ''),
    passportNo: row.passport_no ? String(row.passport_no) : undefined,
    taxId: String(row.tax_id ?? ''),
    occupationOrSector: String(row.occupation_or_sector ?? ''),
    employerOrDirectors: String(row.employer_or_directors ?? ''),
    residentialAddress: String(row.residential_address ?? ''),
    permanentAddress: String(row.permanent_address ?? ''),
    sourceOfFunds: String(row.source_of_funds ?? ''),
    sourceOfWealth: String(row.source_of_wealth ?? ''),
    investmentExperience: String(row.investment_experience ?? ''),
    investmentObjectives: String(row.investment_objectives ?? ''),
    riskAppetite: (row.risk_appetite as KycSubmission['riskAppetite']) ?? 'Balanced',
    status: (row.status as KycSubmission['status']) ?? 'Draft',
    reviewComment: row.review_comment ? String(row.review_comment) : undefined,
    nextReviewDate: row.next_review_date ? String(row.next_review_date) : undefined,
    amlScreeningState:
      (row.aml_screening_state as KycSubmission['amlScreeningState']) ?? 'Pending External Provider',
    pepFlag: Boolean(row.pep_flag),
    documents: Array.isArray(row.documents) ? (row.documents as KycSubmission['documents']) : [],
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
    submittedAt: row.submitted_at ? String(row.submitted_at) : undefined,
  };
}

export function toDbProduct(p: InvestmentProduct) {
  return {
    id: p.id,
    title: p.title,
    symbol: p.symbol,
    issuer: p.issuer,
    sector: p.sector,
    category: p.category,
    status: p.status,
    offer_price_npr: p.offerPriceNpr,
    min_investment_npr: p.minInvestmentNpr,
    min_units: p.minUnits,
    issue_size_npr: p.issueSizeNpr,
    opening_date: p.openingDate,
    closing_date: p.closingDate,
    tenure: p.tenure,
    expected_maturity: p.expectedMaturity ?? null,
    indicative_yield_or_coupon: p.indicativeYieldOrCoupon ?? null,
    return_type_note: p.returnTypeNote,
    risk_category: p.riskCategory,
    eligibility: p.eligibility,
    summary: p.summary,
    thesis: p.thesis,
    risk_factors: p.riskFactors,
    disclosures: p.disclosures,
    application_process: p.applicationProcess,
    document_titles: p.documentTitles,
    requires_kyc_approved: p.requiresKycApproved,
    requires_nda: Boolean(p.requiresNda),
    is_demo: p.isDemo,
    updated_at: new Date().toISOString(),
  };
}

export function fromDbProduct(row: Record<string, unknown>): InvestmentProduct {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    symbol: String(row.symbol ?? ''),
    issuer: String(row.issuer ?? ''),
    sector: String(row.sector ?? ''),
    category: row.category as InvestmentProduct['category'],
    status: row.status as InvestmentProduct['status'],
    offerPriceNpr: Number(row.offer_price_npr ?? 0),
    minInvestmentNpr: Number(row.min_investment_npr ?? 0),
    minUnits: Number(row.min_units ?? 1),
    issueSizeNpr: Number(row.issue_size_npr ?? 0),
    openingDate: String(row.opening_date ?? ''),
    closingDate: String(row.closing_date ?? ''),
    tenure: String(row.tenure ?? ''),
    expectedMaturity: row.expected_maturity ? String(row.expected_maturity) : undefined,
    indicativeYieldOrCoupon: row.indicative_yield_or_coupon
      ? String(row.indicative_yield_or_coupon)
      : undefined,
    returnTypeNote: String(row.return_type_note ?? ''),
    riskCategory: (row.risk_category as InvestmentProduct['riskCategory']) ?? 'Moderate',
    eligibility: String(row.eligibility ?? ''),
    summary: String(row.summary ?? ''),
    thesis: String(row.thesis ?? ''),
    riskFactors: Array.isArray(row.risk_factors) ? (row.risk_factors as string[]) : [],
    disclosures: String(row.disclosures ?? ''),
    applicationProcess: String(row.application_process ?? ''),
    documentTitles: Array.isArray(row.document_titles) ? (row.document_titles as string[]) : [],
    requiresKycApproved: Boolean(row.requires_kyc_approved),
    requiresNda: Boolean(row.requires_nda),
    isDemo: Boolean(row.is_demo),
  };
}

export function toDbApplication(a: InvestmentApplication, isDemo = true) {
  return {
    id: a.id,
    user_id: a.userId,
    investor_name: a.investorName,
    product_id: a.productId,
    product_title: a.productTitle,
    category: a.category,
    quantity: a.quantity,
    amount_npr: a.amountNpr,
    status: a.status,
    payment_channel: a.paymentChannel ?? null,
    payment_reference: a.paymentReference ?? null,
    nda_accepted: Boolean(a.ndaAccepted),
    allotted_units: a.allottedUnits ?? null,
    remarks: a.remarks ?? null,
    is_demo: isDemo,
    created_at: a.createdAt,
    updated_at: a.updatedAt,
  };
}

export function fromDbApplication(row: Record<string, unknown>): InvestmentApplication {
  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    investorName: String(row.investor_name ?? ''),
    productId: String(row.product_id ?? ''),
    productTitle: String(row.product_title ?? ''),
    category: row.category as InvestmentApplication['category'],
    quantity: Number(row.quantity ?? 0),
    amountNpr: Number(row.amount_npr ?? 0),
    status: row.status as InvestmentApplication['status'],
    paymentChannel: row.payment_channel
      ? (row.payment_channel as InvestmentApplication['paymentChannel'])
      : undefined,
    paymentReference: row.payment_reference ? String(row.payment_reference) : undefined,
    ndaAccepted: Boolean(row.nda_accepted),
    allottedUnits: row.allotted_units != null ? Number(row.allotted_units) : undefined,
    remarks: row.remarks ? String(row.remarks) : undefined,
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

export function toDbHolding(h: InvestorHolding) {
  return {
    id: h.id,
    user_id: h.userId,
    symbol: h.symbol,
    name: h.name,
    asset_class: h.assetClass,
    sector: h.sector,
    quantity: h.quantity,
    avg_cost_npr: h.avgCostNpr,
    current_price_npr: h.currentPriceNpr,
    acquisition_date: h.acquisitionDate,
    maturity_date: h.maturityDate ?? null,
    realized_gain_npr: h.realizedGainNpr,
    income_received_npr: h.incomeReceivedNpr,
    risk_category: h.riskCategory,
    updated_at: new Date().toISOString(),
  };
}

export function fromDbHolding(row: Record<string, unknown>): InvestorHolding {
  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    symbol: String(row.symbol ?? ''),
    name: String(row.name ?? ''),
    assetClass: row.asset_class as InvestorHolding['assetClass'],
    sector: String(row.sector ?? ''),
    quantity: Number(row.quantity ?? 0),
    avgCostNpr: Number(row.avg_cost_npr ?? 0),
    currentPriceNpr: Number(row.current_price_npr ?? 0),
    acquisitionDate: String(row.acquisition_date ?? ''),
    maturityDate: row.maturity_date ? String(row.maturity_date) : undefined,
    realizedGainNpr: Number(row.realized_gain_npr ?? 0),
    incomeReceivedNpr: Number(row.income_received_npr ?? 0),
    riskCategory: (row.risk_category as InvestorHolding['riskCategory']) ?? 'Moderate',
  };
}

export function toDbLedger(l: LedgerEntry, isDemo = true) {
  return {
    id: l.id,
    user_id: l.userId,
    reference_id: l.referenceId,
    debit_account: l.debitAccount,
    credit_account: l.creditAccount,
    amount_npr: l.amountNpr,
    narration: l.narration,
    channel: l.channel,
    reconciled: l.reconciled,
    is_demo: isDemo,
    created_at: l.createdAt,
  };
}

export function fromDbLedger(row: Record<string, unknown>): LedgerEntry {
  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    referenceId: String(row.reference_id ?? ''),
    debitAccount: String(row.debit_account ?? ''),
    creditAccount: String(row.credit_account ?? ''),
    amountNpr: Number(row.amount_npr ?? 0),
    narration: String(row.narration ?? ''),
    channel: String(row.channel ?? ''),
    reconciled: Boolean(row.reconciled),
    createdAt: String(row.created_at ?? ''),
  };
}

export function toDbEnquiry(e: PublicEnquiry) {
  return {
    id: e.id,
    full_name: e.fullName,
    email: e.email,
    phone: e.phone,
    topic: e.topic,
    appointment_requested: e.appointmentRequested,
    preferred_date: e.preferredDate ?? null,
    message: e.message,
    status: e.status,
    created_at: e.createdAt,
  };
}

export function fromDbEnquiry(row: Record<string, unknown>): PublicEnquiry {
  return {
    id: String(row.id ?? ''),
    fullName: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    topic: String(row.topic ?? ''),
    appointmentRequested: Boolean(row.appointment_requested),
    preferredDate: row.preferred_date ? String(row.preferred_date) : undefined,
    message: String(row.message ?? ''),
    status: (row.status as PublicEnquiry['status']) ?? 'New',
    createdAt: String(row.created_at ?? ''),
  };
}

export function isSandboxIdentifier(idOrUid: string | undefined | null): boolean {
  if (!idOrUid) return false;
  return idOrUid.startsWith('demo-') || idOrUid.startsWith('app-') || idOrUid.startsWith('kyc-demo-') || idOrUid.startsWith('tkt-');
}

// Data Access Methods
export async function fetchPublicBootstrapFromSupabase() {
  const client = getSupabaseServerClient();
  if (!client) return { configured: false, tablesReady: false, data: null };

  try {
    const [cmsRes, prodRes, resRes, gateRes] = await Promise.all([
      client.from('cms_content').select('*').eq('id', 'homepage').maybeSingle(),
      client.from('investment_products').select('*').order('opening_date', { ascending: false }),
      client.from('research_articles').select('*').order('published_date', { ascending: false }),
      client.from('regulatory_gates').select('*').order('id', { ascending: true }),
    ]);

    const firstErr = cmsRes.error || prodRes.error || resRes.error || gateRes.error;
    if (firstErr) {
      const status = classifySupabaseError(firstErr);
      return { configured: true, tablesReady: status.reason !== 'schema_missing', data: null };
    }

    const cms: CmsContent | null = cmsRes.data
      ? {
          announcementActive: Boolean(cmsRes.data.announcement_active),
          announcementText: String(cmsRes.data.announcement_text ?? ''),
          heroHeadline: String(cmsRes.data.hero_headline ?? ''),
          heroSubheadline: String(cmsRes.data.hero_subheadline ?? ''),
          stats: cmsRes.data.stats as CmsContent['stats'],
          officeAddress: String(cmsRes.data.office_address ?? ''),
          officialEmail: String(cmsRes.data.official_email ?? ''),
          officialPhone: String(cmsRes.data.official_phone ?? ''),
        }
      : null;

    const products = (prodRes.data ?? []).map((r) => fromDbProduct(r as Record<string, unknown>));
    const researchArticles = (resRes.data ?? []).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      category: r.category as ResearchArticle['category'],
      summary: String(r.summary),
      body: String(r.body),
      author: String(r.author),
      publishedDate: String(r.published_date),
      readTime: String(r.read_time),
      hasPdfReport: Boolean(r.has_pdf_report),
    }));
    const regulatoryGates = (gateRes.data ?? []).map((r) => ({
      id: String(r.id),
      activity: String(r.activity),
      regulator: r.regulator as RegulatoryLicenseGate['regulator'],
      mode: r.mode as RegulatoryLicenseGate['mode'],
      requiresLicenseVerification: Boolean(r.requires_license_verification),
      notes: String(r.notes),
    }));

    return {
      configured: true,
      tablesReady: true,
      data: { cms, products, researchArticles, regulatoryGates },
    };
  } catch {
    return { configured: true, tablesReady: false, data: null };
  }
}

export async function fetchUserPortalFromSupabase(userId: string) {
  const client = getSupabaseServerClient();
  if (!client) return null;

  try {
    const [invRes, kycRes, appRes, holdRes, ledRes, tktRes, notifRes] = await Promise.all([
      client.from('investors').select('*').eq('uid', userId).maybeSingle(),
      client.from('kyc_submissions').select('*').eq('user_id', userId),
      client.from('investment_applications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('investor_holdings').select('*').eq('user_id', userId),
      client.from('ledger_entries').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('support_tickets').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    if (invRes.error || kycRes.error || appRes.error) return null;

    return {
      investor: invRes.data ? fromDbInvestor(invRes.data as Record<string, unknown>) : null,
      kycSubmissions: (kycRes.data ?? []).map((r) => fromDbKyc(r as Record<string, unknown>)),
      applications: (appRes.data ?? []).map((r) => fromDbApplication(r as Record<string, unknown>)),
      holdings: (holdRes.data ?? []).map((r) => fromDbHolding(r as Record<string, unknown>)),
      ledgerEntries: (ledRes.data ?? []).map((r) => fromDbLedger(r as Record<string, unknown>)),
      tickets: (tktRes.data ?? []).map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        investorName: String(r.investor_name),
        category: r.category as SupportTicket['category'],
        subject: String(r.subject),
        message: String(r.message),
        status: r.status as SupportTicket['status'],
        assignedRm: String(r.assigned_rm),
        adminReply: r.admin_reply ? String(r.admin_reply) : undefined,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      })),
      notifications: (notifRes.data ?? []).map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        category: r.category as NotificationItem['category'],
        title: String(r.title),
        body: String(r.body),
        read: Boolean(r.read),
        createdAt: String(r.created_at),
      })),
    };
  } catch {
    return null;
  }
}

export async function fetchAdminAllFromSupabase() {
  const client = getSupabaseServerClient();
  if (!client) return null;

  try {
    const [invRes, kycRes, appRes, holdRes, ledRes, tktRes, enqRes, audRes] = await Promise.all([
      client.from('investors').select('*').order('created_at', { ascending: false }),
      client.from('kyc_submissions').select('*').order('updated_at', { ascending: false }),
      client.from('investment_applications').select('*').order('created_at', { ascending: false }),
      client.from('investor_holdings').select('*'),
      client.from('ledger_entries').select('*').order('created_at', { ascending: false }),
      client.from('support_tickets').select('*').order('created_at', { ascending: false }),
      client.from('public_enquiries').select('*').order('created_at', { ascending: false }),
      client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    if (invRes.error || kycRes.error || appRes.error) return null;

    return {
      investors: (invRes.data ?? []).map((r) => fromDbInvestor(r as Record<string, unknown>)),
      kycSubmissions: (kycRes.data ?? []).map((r) => fromDbKyc(r as Record<string, unknown>)),
      applications: (appRes.data ?? []).map((r) => fromDbApplication(r as Record<string, unknown>)),
      holdings: (holdRes.data ?? []).map((r) => fromDbHolding(r as Record<string, unknown>)),
      ledgerEntries: (ledRes.data ?? []).map((r) => fromDbLedger(r as Record<string, unknown>)),
      tickets: (tktRes.data ?? []).map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        investorName: String(r.investor_name),
        category: r.category as SupportTicket['category'],
        subject: String(r.subject),
        message: String(r.message),
        status: r.status as SupportTicket['status'],
        assignedRm: String(r.assigned_rm),
        adminReply: r.admin_reply ? String(r.admin_reply) : undefined,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      })),
      enquiries: (enqRes.data ?? []).map((r) => fromDbEnquiry(r as Record<string, unknown>)),
      auditLogs: (audRes.data ?? []).map((r) => ({
        id: String(r.id),
        actorName: String(r.actor_name),
        actorRole: String(r.actor_role),
        action: String(r.action),
        targetType: String(r.target_type),
        targetId: String(r.target_id),
        detail: String(r.detail),
        createdAt: String(r.created_at),
      })),
    };
  } catch {
    return null;
  }
}

export async function saveEnquiryToSupabase(e: PublicEnquiry): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('public_enquiries').upsert(toDbEnquiry(e));
  return classifySupabaseError(error);
}

export async function updateEnquiryStatusInSupabase(
  id: string,
  status: PublicEnquiry['status']
): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('public_enquiries').update({ status }).eq('id', id);
  return classifySupabaseError(error);
}

export async function saveInvestorToSupabase(inv: InvestorProfile): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('investors').upsert(toDbInvestor(inv));
  return classifySupabaseError(error);
}

export async function ensureInvestorIfMissingInSupabase(inv: InvestorProfile): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client
    .from('investors')
    .upsert(toDbInvestor(inv), { onConflict: 'uid', ignoreDuplicates: true });
  return classifySupabaseError(error);
}

export async function saveKycToSupabase(kyc: KycSubmission): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('kyc_submissions').upsert(toDbKyc(kyc));
  return classifySupabaseError(error);
}

export async function saveApplicationAndLedgerToSupabase(
  appRecord: InvestmentApplication,
  ledger: LedgerEntry | null,
  notification: NotificationItem | null,
  isDemo: boolean
): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error: appErr } = await client
    .from('investment_applications')
    .upsert(toDbApplication(appRecord, isDemo));
  if (appErr) return classifySupabaseError(appErr);

  if (ledger) {
    const { error: ledErr } = await client.from('ledger_entries').upsert(toDbLedger(ledger, isDemo));
    if (ledErr) return classifySupabaseError(ledErr);
  }
  if (notification) {
    await client.from('notifications').upsert({
      id: notification.id,
      user_id: notification.userId,
      category: notification.category,
      title: notification.title,
      body: notification.body,
      read: notification.read,
      created_at: notification.createdAt,
    });
  }
  return { persisted: true };
}

export async function saveHoldingToSupabase(holding: InvestorHolding): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('investor_holdings').upsert(toDbHolding(holding));
  return classifySupabaseError(error);
}

export async function saveProductToSupabase(product: InvestmentProduct): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('investment_products').upsert(toDbProduct(product));
  return classifySupabaseError(error);
}

export async function saveCmsToSupabase(cms: CmsContent): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('cms_content').upsert({
    id: 'homepage',
    announcement_active: cms.announcementActive,
    announcement_text: cms.announcementText,
    hero_headline: cms.heroHeadline,
    hero_subheadline: cms.heroSubheadline,
    stats: cms.stats,
    office_address: cms.officeAddress,
    official_email: cms.officialEmail,
    official_phone: cms.officialPhone,
    updated_at: new Date().toISOString(),
  });
  return classifySupabaseError(error);
}

export async function saveResearchToSupabase(article: ResearchArticle): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('research_articles').upsert({
    id: article.id,
    title: article.title,
    category: article.category,
    summary: article.summary,
    body: article.body,
    author: article.author,
    published_date: article.publishedDate,
    read_time: article.readTime,
    has_pdf_report: article.hasPdfReport,
    updated_at: new Date().toISOString(),
  });
  return classifySupabaseError(error);
}

export async function saveTicketToSupabase(ticket: SupportTicket): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('support_tickets').upsert({
    id: ticket.id,
    user_id: ticket.userId,
    investor_name: ticket.investorName,
    category: ticket.category,
    subject: ticket.subject,
    message: ticket.message,
    status: ticket.status,
    assigned_rm: ticket.assignedRm,
    admin_reply: ticket.adminReply ?? null,
    created_at: ticket.createdAt,
    updated_at: ticket.updatedAt,
  });
  return classifySupabaseError(error);
}

export async function markNotificationReadInSupabase(
  id: string,
  userId: string
): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
    .eq('user_id', userId);
  return classifySupabaseError(error);
}

export async function saveRegulatoryGateToSupabase(
  gate: RegulatoryLicenseGate
): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('regulatory_gates').upsert({
    id: gate.id,
    activity: gate.activity,
    regulator: gate.regulator,
    mode: gate.mode,
    requires_license_verification: gate.requiresLicenseVerification,
    notes: gate.notes,
    updated_at: new Date().toISOString(),
  });
  return classifySupabaseError(error);
}

export async function saveAuditLogToSupabase(entry: AuditLogEntry): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };
  const { error } = await client.from('audit_logs').upsert({
    id: entry.id,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    target_type: entry.targetType,
    target_id: entry.targetId,
    detail: entry.detail,
    created_at: entry.createdAt,
  });
  return classifySupabaseError(error);
}

export async function seedInitialCatalogIfEmpty(seed: {
  cms: CmsContent;
  products: InvestmentProduct[];
  researchArticles: ResearchArticle[];
  regulatoryGates: RegulatoryLicenseGate[];
  investors: InvestorProfile[];
  kycSubmissions: KycSubmission[];
  applications: InvestmentApplication[];
  holdings: InvestorHolding[];
  ledgerEntries: LedgerEntry[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  enquiries: PublicEnquiry[];
  auditLogs: AuditLogEntry[];
}): Promise<PersistenceResult> {
  const client = getSupabaseServerClient();
  if (!client) return { persisted: false, reason: 'not_configured' };

  const { data: existingCms, error: probeErr } = await client
    .from('cms_content')
    .select('id')
    .eq('id', 'homepage')
    .maybeSingle();

  if (probeErr) return classifySupabaseError(probeErr);
  if (existingCms) return { persisted: true };

  // Seed initial catalog & demo baseline rows
  const cmsRes = await saveCmsToSupabase(seed.cms);
  if (!cmsRes.persisted) return cmsRes;

  if (seed.products.length > 0) {
    await client.from('investment_products').upsert(seed.products.map(toDbProduct));
  }
  if (seed.researchArticles.length > 0) {
    await client.from('research_articles').upsert(
      seed.researchArticles.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        summary: a.summary,
        body: a.body,
        author: a.author,
        published_date: a.publishedDate,
        read_time: a.readTime,
        has_pdf_report: a.hasPdfReport,
      }))
    );
  }
  if (seed.regulatoryGates.length > 0) {
    await client.from('regulatory_gates').upsert(
      seed.regulatoryGates.map((g) => ({
        id: g.id,
        activity: g.activity,
        regulator: g.regulator,
        mode: g.mode,
        requires_license_verification: g.requiresLicenseVerification,
        notes: g.notes,
      }))
    );
  }
  if (seed.investors.length > 0) {
    await client.from('investors').upsert(seed.investors.map(toDbInvestor));
  }
  if (seed.kycSubmissions.length > 0) {
    await client.from('kyc_submissions').upsert(seed.kycSubmissions.map(toDbKyc));
  }
  if (seed.applications.length > 0) {
    await client
      .from('investment_applications')
      .upsert(seed.applications.map((a) => toDbApplication(a, true)));
  }
  if (seed.holdings.length > 0) {
    await client.from('investor_holdings').upsert(seed.holdings.map(toDbHolding));
  }
  if (seed.ledgerEntries.length > 0) {
    await client
      .from('ledger_entries')
      .upsert(seed.ledgerEntries.map((l) => toDbLedger(l, true)));
  }
  if (seed.tickets.length > 0) {
    await client.from('support_tickets').upsert(
      seed.tickets.map((t) => ({
        id: t.id,
        user_id: t.userId,
        investor_name: t.investorName,
        category: t.category,
        subject: t.subject,
        message: t.message,
        status: t.status,
        assigned_rm: t.assignedRm,
        admin_reply: t.adminReply ?? null,
        created_at: t.createdAt,
        updated_at: t.updatedAt,
      }))
    );
  }
  if (seed.notifications.length > 0) {
    await client.from('notifications').upsert(
      seed.notifications.map((n) => ({
        id: n.id,
        user_id: n.userId,
        category: n.category,
        title: n.title,
        body: n.body,
        read: n.read,
        created_at: n.createdAt,
      }))
    );
  }
  if (seed.enquiries.length > 0) {
    await client.from('public_enquiries').upsert(seed.enquiries.map(toDbEnquiry));
  }
  if (seed.auditLogs.length > 0) {
    await client.from('audit_logs').upsert(
      seed.auditLogs.map((l) => ({
        id: l.id,
        actor_name: l.actorName,
        actor_role: l.actorRole,
        action: l.action,
        target_type: l.targetType,
        target_id: l.targetId,
        detail: l.detail,
        created_at: l.createdAt,
      }))
    );
  }

  return { persisted: true };
}
