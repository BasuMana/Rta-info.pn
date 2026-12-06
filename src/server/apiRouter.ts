import crypto from 'node:crypto';
import express from 'express';
import {
  DEMO_APPLICATIONS,
  DEMO_AUDIT_LOGS,
  DEMO_ENQUIRIES,
  DEMO_HOLDINGS,
  DEMO_INVESTMENT_PRODUCTS,
  DEMO_INVESTORS,
  DEMO_KYC_SUBMISSIONS,
  DEMO_LEDGER_ENTRIES,
  DEMO_NOTIFICATIONS,
  DEMO_RESEARCH_ARTICLES,
  DEMO_TICKETS,
  INITIAL_CMS_CONTENT,
  INITIAL_REGULATORY_GATES,
} from '../lib/demoData.ts';
import { isVerifiedAdminToken, verifyBearerToken } from '../lib/firebaseAdmin.ts';
import {
  ensureInvestorIfMissingInSupabase,
  fetchAdminAllFromSupabase,
  fetchPublicBootstrapFromSupabase,
  fetchUserPortalFromSupabase,
  isSandboxIdentifier,
  isSupabaseConfigured,
  markNotificationReadInSupabase,
  saveApplicationAndLedgerToSupabase,
  saveAuditLogToSupabase,
  saveCmsToSupabase,
  saveEnquiryToSupabase,
  saveHoldingToSupabase,
  saveInvestorToSupabase,
  saveKycToSupabase,
  saveProductToSupabase,
  saveRegulatoryGateToSupabase,
  saveResearchToSupabase,
  saveTicketToSupabase,
  seedInitialCatalogIfEmpty,
  updateEnquiryStatusInSupabase,
} from '../lib/supabaseStore.ts';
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
} from '../lib/types.ts';

interface DemoPaymentIntent {
  reference: string;
  userId: string;
  applicationId: string;
  productTitle: string;
  amountNpr: number;
  channel: string;
  status: 'INITIATED' | 'VERIFIED' | 'FAILED';
  createdAt: string;
  verifiedAt?: string;
}

interface DemoOtpRecord {
  code: string;
  channel: 'email' | 'mobile';
  target: string;
  expiresAt: number;
}

const demoPaymentStore = new Map<string, DemoPaymentIntent>();
const demoOtpStore = new Map<string, DemoOtpRecord>();

// Simple per-IP rate limiter for API routes
const rateBucket = new Map<string, { count: number; resetAt: number }>();
function rateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const key = req.ip ?? 'local';
  const now = Date.now();
  const bucket = rateBucket.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBucket.set(key, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  bucket.count += 1;
  if (bucket.count > 240) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  }
  return next();
}

async function authorizeUserOrDemo(
  req: express.Request,
  targetUserId: string,
  explicitIsDemo?: boolean
): Promise<{ ok: boolean; isAdmin: boolean }> {
  const decoded = await verifyBearerToken(req.headers.authorization);
  if (decoded) {
    const isAdmin = isVerifiedAdminToken(decoded);
    if (isAdmin || decoded.uid === targetUserId) {
      return { ok: true, isAdmin };
    }
    return { ok: false, isAdmin: false };
  }
  if ((explicitIsDemo === true || isSandboxIdentifier(targetUserId)) && isSandboxIdentifier(targetUserId)) {
    return { ok: true, isAdmin: false };
  }
  return { ok: false, isAdmin: false };
}

export function createApiRouter(): express.Router {
  const router = express.Router();
  const isProduction = process.env.NODE_ENV === 'production';

  router.use(rateLimit);

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'rta-wealth-platform',
      mode: isProduction ? 'production' : 'development',
      supabaseConfigured: isSupabaseConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // SUPABASE DATA PERSISTENCE API ROUTES
  // ---------------------------------------------------------------------------

  router.get('/data/bootstrap', async (_req, res) => {
    const result = await fetchPublicBootstrapFromSupabase();
    res.json(result);
  });

  router.post('/data/seed-demo', async (_req, res) => {
    const result = await seedInitialCatalogIfEmpty({
      cms: INITIAL_CMS_CONTENT,
      products: DEMO_INVESTMENT_PRODUCTS,
      researchArticles: DEMO_RESEARCH_ARTICLES,
      regulatoryGates: INITIAL_REGULATORY_GATES,
      investors: DEMO_INVESTORS,
      kycSubmissions: DEMO_KYC_SUBMISSIONS,
      applications: DEMO_APPLICATIONS,
      holdings: DEMO_HOLDINGS,
      ledgerEntries: DEMO_LEDGER_ENTRIES,
      tickets: DEMO_TICKETS,
      notifications: DEMO_NOTIFICATIONS,
      enquiries: DEMO_ENQUIRIES,
      auditLogs: DEMO_AUDIT_LOGS,
    });
    res.json(result);
  });

  router.get('/data/investor', async (req, res) => {
    const decoded = await verifyBearerToken(req.headers.authorization);
    const demoUid = typeof req.query.demoUid === 'string' ? req.query.demoUid : '';
    const targetUid = decoded?.uid || (isSandboxIdentifier(demoUid) ? demoUid : '');
    if (!targetUid) {
      return res.status(401).json({ error: 'Authentication or valid sandbox identifier required.' });
    }
    const data = await fetchUserPortalFromSupabase(targetUid);
    res.json({ data });
  });

  router.get('/data/admin', async (req, res) => {
    const decoded = await verifyBearerToken(req.headers.authorization);
    const isVerifiedAdmin = isVerifiedAdminToken(decoded);
    const isDemoAdminReq = req.query.demoAdmin === '1';
    if (!isVerifiedAdmin && !isDemoAdminReq) {
      return res.status(403).json({ error: 'Admin authorization required.' });
    }
    const data = await fetchAdminAllFromSupabase();
    if (!data) return res.json({ data: null });
    if (!isVerifiedAdmin) {
      return res.json({
        data: {
          ...data,
          investors: data.investors.filter((i) => i.isDemo || isSandboxIdentifier(i.uid)),
          kycSubmissions: data.kycSubmissions.filter((k) => isSandboxIdentifier(k.userId)),
          applications: data.applications.filter((a) => isSandboxIdentifier(a.userId)),
          holdings: data.holdings.filter((h) => isSandboxIdentifier(h.userId)),
          ledgerEntries: data.ledgerEntries.filter((l) => isSandboxIdentifier(l.userId)),
          tickets: data.tickets.filter((t) => isSandboxIdentifier(t.userId)),
        },
      });
    }
    res.json({ data });
  });

  router.post('/data/enquiries', async (req, res) => {
    const body = req.body as Partial<PublicEnquiry> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (
      !body ||
      typeof body.id !== 'string' ||
      body.id.trim().length < 3 ||
      body.id.length > 80 ||
      typeof body.fullName !== 'string' ||
      body.fullName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof body.message !== 'string' ||
      body.message.trim().length < 3
    ) {
      return res.status(400).json({ error: 'Valid enquiry details are required.' });
    }
    const enquiry: PublicEnquiry = {
      id: body.id.trim(),
      fullName: body.fullName.trim().slice(0, 120),
      email: email.slice(0, 160),
      phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '',
      topic: typeof body.topic === 'string' ? body.topic.trim().slice(0, 120) : 'General Enquiry',
      appointmentRequested: Boolean(body.appointmentRequested),
      preferredDate: typeof body.preferredDate === 'string' ? body.preferredDate.slice(0, 30) : undefined,
      message: body.message.trim().slice(0, 3000),
      status: 'New',
      createdAt: typeof body.createdAt === 'string' ? body.createdAt : new Date().toISOString(),
    };
    const result = await saveEnquiryToSupabase(enquiry);
    res.json(result);
  });

  router.patch('/data/enquiries/:id', async (req, res) => {
    const id = req.params.id;
    const status = req.body?.status;
    if (!['New', 'Reviewed', 'Scheduled', 'Closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid enquiry status.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    if (!isVerifiedAdminToken(decoded)) {
      return res.status(403).json({ error: 'Verified admin authorization required.' });
    }
    const result = await updateEnquiryStatusInSupabase(id, status);
    res.json(result);
  });

  router.post('/data/investors', async (req, res) => {
    const body = req.body as (InvestorProfile & { createIfMissing?: boolean }) | undefined;
    if (!body || typeof body.uid !== 'string' || typeof body.email !== 'string') {
      return res.status(400).json({ error: 'Valid investor profile is required.' });
    }
    const authz = await authorizeUserOrDemo(req, body.uid, body.isDemo);
    if (!authz.ok) {
      return res.status(401).json({ error: 'Unauthorized investor profile write.' });
    }
    const { createIfMissing, ...inv } = body;
    if (!authz.isAdmin && !isSandboxIdentifier(inv.uid)) {
      const safeInv: InvestorProfile = {
        ...inv,
        kycStatus: inv.kycStatus === 'Approved' ? 'Submitted' : inv.kycStatus,
        cashBalanceNpr: 0,
        cashVerified: false,
        isDemo: false,
      };
      const result = createIfMissing
        ? await ensureInvestorIfMissingInSupabase(safeInv)
        : await saveInvestorToSupabase(safeInv);
      return res.json(result);
    }
    const result = createIfMissing
      ? await ensureInvestorIfMissingInSupabase(inv)
      : await saveInvestorToSupabase(inv);
    res.json(result);
  });

  router.post('/data/kyc', async (req, res) => {
    const kyc = req.body?.kyc as KycSubmission | undefined;
    const investor = req.body?.investor as InvestorProfile | undefined;
    if (!kyc || typeof kyc.id !== 'string' || typeof kyc.userId !== 'string') {
      return res.status(400).json({ error: 'Valid KYC payload is required.' });
    }
    const authz = await authorizeUserOrDemo(req, kyc.userId, investor?.isDemo);
    if (!authz.ok) {
      return res.status(401).json({ error: 'Unauthorized KYC write.' });
    }
    if (!authz.isAdmin && kyc.status === 'Approved') {
      return res.status(403).json({ error: 'Self-approval of KYC is not permitted.' });
    }
    const kycRes = await saveKycToSupabase(kyc);
    if (investor && investor.uid === kyc.userId) {
      const safeInvestor =
        !authz.isAdmin && investor.kycStatus === 'Approved'
          ? { ...investor, kycStatus: kyc.status }
          : investor;
      await saveInvestorToSupabase(safeInvestor);
    }
    res.json(kycRes);
  });

  router.post('/data/kyc/review', async (req, res) => {
    const kyc = req.body?.kyc as KycSubmission | undefined;
    const investor = req.body?.investor as InvestorProfile | undefined;
    const isDemoAdmin = req.body?.isDemoAdmin === true;
    if (!kyc || typeof kyc.id !== 'string' || typeof kyc.userId !== 'string') {
      return res.status(400).json({ error: 'Valid KYC review payload is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    const isAdmin = isVerifiedAdminToken(decoded);
    if (!isAdmin && !(isDemoAdmin && isSandboxIdentifier(kyc.userId))) {
      return res.status(403).json({ error: 'Compliance/Admin authorization required.' });
    }
    const kycRes = await saveKycToSupabase(kyc);
    if (investor) await saveInvestorToSupabase(investor);
    res.json(kycRes);
  });

  router.post('/data/applications', async (req, res) => {
    const appRecord = req.body?.application as InvestmentApplication | undefined;
    const ledger = (req.body?.ledger as LedgerEntry | null) ?? null;
    const notification = (req.body?.notification as NotificationItem | null) ?? null;
    if (
      !appRecord ||
      typeof appRecord.id !== 'string' ||
      typeof appRecord.userId !== 'string' ||
      typeof appRecord.quantity !== 'number' ||
      !Number.isFinite(appRecord.quantity) ||
      appRecord.quantity <= 0 ||
      typeof appRecord.amountNpr !== 'number' ||
      !Number.isFinite(appRecord.amountNpr) ||
      appRecord.amountNpr < 0
    ) {
      return res.status(400).json({ error: 'Valid investment application payload is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    const isAdmin = isVerifiedAdminToken(decoded);
    const isSandbox = isSandboxIdentifier(appRecord.userId);
    if (!decoded && !isSandbox) {
      return res.status(401).json({ error: 'Unauthorized application submission.' });
    }
    if (decoded && !isAdmin && decoded.uid !== appRecord.userId) {
      return res.status(403).json({ error: 'Cross-account application submission denied.' });
    }
    const result = await saveApplicationAndLedgerToSupabase(appRecord, ledger, notification, isSandbox);
    res.json(result);
  });

  router.patch('/data/applications/:id', async (req, res) => {
    const appRecord = req.body?.application as InvestmentApplication | undefined;
    const holding = (req.body?.holding as InvestorHolding | null) ?? null;
    const notification = (req.body?.notification as NotificationItem | null) ?? null;
    const isDemoAdmin = req.body?.isDemoAdmin === true;
    if (!appRecord || appRecord.id !== req.params.id) {
      return res.status(400).json({ error: 'Valid application update payload is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    const isAdmin = isVerifiedAdminToken(decoded);
    if (!isAdmin && !(isDemoAdmin && isSandboxIdentifier(appRecord.userId))) {
      return res.status(403).json({ error: 'Operations/Admin authorization required.' });
    }
    const result = await saveApplicationAndLedgerToSupabase(
      appRecord,
      null,
      notification,
      isSandboxIdentifier(appRecord.userId)
    );
    if (holding) {
      await saveHoldingToSupabase(holding);
    }
    res.json(result);
  });

  router.post('/data/products', async (req, res) => {
    const product = req.body?.product as InvestmentProduct | undefined;
    if (!product || typeof product.id !== 'string' || typeof product.title !== 'string') {
      return res.status(400).json({ error: 'Valid product payload is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    if (!isVerifiedAdminToken(decoded)) {
      return res.status(403).json({ error: 'Verified Product Manager/Admin authorization required.' });
    }
    const result = await saveProductToSupabase(product);
    res.json(result);
  });

  router.put('/data/cms', async (req, res) => {
    const cms = req.body?.cms as CmsContent | undefined;
    if (!cms || typeof cms.heroHeadline !== 'string') {
      return res.status(400).json({ error: 'Valid CMS content is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    if (!isVerifiedAdminToken(decoded)) {
      return res.status(403).json({ error: 'Verified Content Manager/Admin authorization required.' });
    }
    const result = await saveCmsToSupabase(cms);
    res.json(result);
  });

  router.post('/data/research', async (req, res) => {
    const article = req.body?.article as ResearchArticle | undefined;
    if (!article || typeof article.id !== 'string' || typeof article.title !== 'string') {
      return res.status(400).json({ error: 'Valid research article is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    if (!isVerifiedAdminToken(decoded)) {
      return res.status(403).json({ error: 'Verified Research Analyst/Admin authorization required.' });
    }
    const result = await saveResearchToSupabase(article);
    res.json(result);
  });

  router.post('/data/tickets', async (req, res) => {
    const ticket = req.body?.ticket as SupportTicket | undefined;
    const isDemo = Boolean(req.body?.isDemo);
    if (!ticket || typeof ticket.id !== 'string' || typeof ticket.userId !== 'string') {
      return res.status(400).json({ error: 'Valid support ticket is required.' });
    }
    const authz = await authorizeUserOrDemo(req, ticket.userId, isDemo);
    if (!authz.ok) {
      return res.status(401).json({ error: 'Unauthorized ticket write.' });
    }
    const result = await saveTicketToSupabase(ticket);
    res.json(result);
  });

  router.patch('/data/tickets/:id', async (req, res) => {
    const ticket = req.body?.ticket as SupportTicket | undefined;
    const isDemoAdmin = req.body?.isDemoAdmin === true;
    if (!ticket || ticket.id !== req.params.id) {
      return res.status(400).json({ error: 'Valid support ticket update is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    const isAdmin = isVerifiedAdminToken(decoded);
    if (!isAdmin && !(isDemoAdmin && isSandboxIdentifier(ticket.userId))) {
      return res.status(403).json({ error: 'Support/Admin authorization required.' });
    }
    const result = await saveTicketToSupabase(ticket);
    res.json(result);
  });

  router.patch('/data/notifications/:id', async (req, res) => {
    const userId = typeof req.body?.userId === 'string' ? req.body.userId : '';
    const isDemo = Boolean(req.body?.isDemo);
    if (!userId) {
      return res.status(400).json({ error: 'Notification owner userId is required.' });
    }
    const authz = await authorizeUserOrDemo(req, userId, isDemo);
    if (!authz.ok) {
      return res.status(401).json({ error: 'Unauthorized notification update.' });
    }
    const result = await markNotificationReadInSupabase(req.params.id, userId);
    res.json(result);
  });

  router.put('/data/regulatory-gates', async (req, res) => {
    const gate = req.body?.gate as RegulatoryLicenseGate | undefined;
    if (!gate || typeof gate.id !== 'string') {
      return res.status(400).json({ error: 'Valid regulatory gate payload is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    if (!isVerifiedAdminToken(decoded)) {
      return res.status(403).json({ error: 'Verified Compliance/Admin authorization required.' });
    }
    const result = await saveRegulatoryGateToSupabase(gate);
    res.json(result);
  });

  router.post('/data/audit', async (req, res) => {
    const entry = req.body?.entry as AuditLogEntry | undefined;
    if (!entry || typeof entry.id !== 'string' || typeof entry.action !== 'string') {
      return res.status(400).json({ error: 'Valid audit entry is required.' });
    }
    const decoded = await verifyBearerToken(req.headers.authorization);
    const isPublicEnquiryAudit =
      entry.targetType === 'PublicEnquiry' && entry.action === 'PUBLIC_ENQUIRY_SUBMITTED';
    if (!decoded && !isPublicEnquiryAudit) {
      return res.status(401).json({ error: 'Authentication required to record audit entries.' });
    }
    const sanitizedEntry: AuditLogEntry = {
      id: entry.id.slice(0, 80),
      actorName: String(entry.actorName ?? '').slice(0, 140),
      actorRole: String(entry.actorRole ?? '').slice(0, 80),
      action: entry.action.slice(0, 80),
      targetType: String(entry.targetType ?? '').slice(0, 80),
      targetId: String(entry.targetId ?? '').slice(0, 120),
      detail: String(entry.detail ?? '').slice(0, 600),
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date().toISOString(),
    };
    const result = await saveAuditLogToSupabase(sanitizedEntry);
    res.json(result);
  });

  // ---------------------------------------------------------------------------
  // MARKET, OTP, PAYMENT & STATEMENT ENDPOINTS
  // ---------------------------------------------------------------------------

  router.get('/market/nepse-summary', (_req, res) => {
    res.json({
      isDemo: true,
      disclaimer:
        'DEMO MARKET DATA: Illustrative figures for demonstration only. Live NEPSE data feeds require an authorized market-data vendor subscription.',
      asOf: new Date().toISOString(),
      indexValue: 2684.42,
      indexChange: 18.65,
      indexChangePct: 0.7,
      turnoverNprCr: 642.85,
      subIndices: [
        { name: 'Banking', value: 1492.18, changePct: 0.92 },
        { name: 'Hydropower', value: 3118.4, changePct: -0.34 },
        { name: 'Life Insurance', value: 11840.25, changePct: 1.45 },
        { name: 'Manufacturing', value: 6420.1, changePct: 0.51 },
        { name: 'Microfinance', value: 4215.6, changePct: 0.18 },
      ],
    });
  });

  router.post('/otp/demo-request', (req, res) => {
    const { target, channel } = req.body ?? {};
    if (typeof target !== 'string' || target.trim().length < 4) {
      return res.status(400).json({ error: 'Valid email or mobile number is required.' });
    }
    if (channel !== 'email' && channel !== 'mobile') {
      return res.status(400).json({ error: 'Channel must be email or mobile.' });
    }
    const code = String(crypto.randomInt(100000, 999999));
    const key = `${channel}:${target.trim().toLowerCase()}`;
    demoOtpStore.set(key, {
      code,
      channel,
      target: target.trim(),
      expiresAt: Date.now() + 5 * 60_000,
    });
    res.json({
      isDemo: true,
      channel,
      message: `DEMO OTP generated for ${channel} verification. In production, configure an authorized SMS/Email provider.`,
      demoOtpCode: code,
    });
  });

  router.post('/otp/demo-verify', (req, res) => {
    const { target, channel, code } = req.body ?? {};
    if (typeof target !== 'string' || typeof code !== 'string') {
      return res.status(400).json({ error: 'Target and verification code are required.' });
    }
    const key = `${channel}:${target.trim().toLowerCase()}`;
    const record = demoOtpStore.get(key);
    if (!record || Date.now() > record.expiresAt) {
      return res.status(400).json({ verified: false, error: 'Verification code expired or not requested.' });
    }
    if (record.code !== code.trim()) {
      return res.status(400).json({ verified: false, error: 'Invalid verification code.' });
    }
    demoOtpStore.delete(key);
    res.json({ verified: true, channel, verifiedAt: new Date().toISOString() });
  });

  const ALLOWED_CHANNELS = new Set(['ConnectIPS', 'Fonepay', 'eSewa', 'Khalti', 'Bank Transfer']);

  router.post('/payments/demo-initiate', (req, res) => {
    const { userId, applicationId, productTitle, amountNpr, channel } = req.body ?? {};
    if (
      typeof userId !== 'string' ||
      typeof applicationId !== 'string' ||
      typeof productTitle !== 'string' ||
      typeof amountNpr !== 'number' ||
      !Number.isFinite(amountNpr) ||
      amountNpr <= 0 ||
      !ALLOWED_CHANNELS.has(channel)
    ) {
      return res.status(400).json({ error: 'Invalid payment initiation payload.' });
    }

    const shortHash = crypto.randomBytes(3).toString('hex').toUpperCase();
    const channelPrefix = String(channel).replace(/\s+/g, '').slice(0, 4).toUpperCase();
    const reference = `DEMO-${channelPrefix}-${Date.now().toString().slice(-6)}-${shortHash}`;

    const intent: DemoPaymentIntent = {
      reference,
      userId,
      applicationId,
      productTitle,
      amountNpr: Math.round(amountNpr * 100) / 100,
      channel,
      status: 'INITIATED',
      createdAt: new Date().toISOString(),
    };
    demoPaymentStore.set(reference, intent);

    res.json({
      isDemo: true,
      modeNote: 'SANDBOX DEMO ADAPTER — No real funds transferred.',
      intent,
    });
  });

  router.post('/payments/demo-verify', (req, res) => {
    const { reference, expectedAmountNpr } = req.body ?? {};
    if (typeof reference !== 'string' || !demoPaymentStore.has(reference)) {
      return res.status(404).json({ verified: false, error: 'Payment reference not found on server.' });
    }
    const intent = demoPaymentStore.get(reference)!;
    if (
      typeof expectedAmountNpr === 'number' &&
      Math.abs(intent.amountNpr - expectedAmountNpr) > 0.01
    ) {
      intent.status = 'FAILED';
      return res.status(400).json({ verified: false, error: 'Amount reconciliation mismatch.' });
    }
    intent.status = 'VERIFIED';
    intent.verifiedAt = new Date().toISOString();
    res.json({
      verified: true,
      isDemo: true,
      intent,
      ledgerPosting: {
        debitAccount: `Investor Escrow Cash — ${intent.channel} (DEMO)`,
        creditAccount: 'Investment Application Liability (DEMO)',
        amountNpr: intent.amountNpr,
        referenceId: intent.reference,
      },
    });
  });

  router.post('/statements/csv', (req, res) => {
    const { title, rows } = req.body ?? {};
    if (typeof title !== 'string' || !Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Statement rows are required.' });
    }
    const headers = Object.keys(rows[0] as Record<string, unknown>);
    const escapeCell = (val: unknown) => {
      const s = String(val ?? '');
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const lines = [
      `# ${title} (DEMO STATEMENT - RTA WEALTH PVT. LTD. REG NO 395186/82/83)`,
      headers.map(escapeCell).join(','),
      ...rows.slice(0, 500).map((row) =>
        headers.map((h) => escapeCell((row as Record<string, unknown>)[h])).join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.send(lines.join('\n'));
  });

  return router;
}

export function createStandaloneApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const router = createApiRouter();
  // Mount under /api, /.netlify/functions/api, and / so Netlify redirects resolve cleanly regardless of path forwarding mode
  app.use('/api', router);
  app.use('/.netlify/functions/api', router);
  app.use('/', router);

  return app;
}
