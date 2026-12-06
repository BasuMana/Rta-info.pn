import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEMO_APPLICATIONS,
  DEMO_AUDIT_LOGS,
  DEMO_ENQUIRIES,
  DEMO_HOLDINGS,
  DEMO_INVESTMENT_PRODUCTS,
  DEMO_INVESTORS,
  DEMO_KYC_SUBMISSIONS,
  DEMO_LEDGER_ENTRIES,
  DEMO_NEPSE_TICKERS,
  DEMO_NOTIFICATIONS,
  DEMO_RESEARCH_ARTICLES,
  DEMO_TICKETS,
  INITIAL_CMS_CONTENT,
  INITIAL_REGULATORY_GATES,
} from '../lib/demoData';
import {
  auth,
  db,
  OperationType,
  signInWithGooglePopup,
  signOutFirebase,
  testFirestoreConnection,
} from '../lib/firebase';
import { calculateKycCompletion } from '../lib/financial';
import type {
  AdminRole,
  ApplicationStatus,
  AuditLogEntry,
  CmsContent,
  InvestmentApplication,
  InvestmentProduct,
  InvestorHolding,
  InvestorProfile,
  InvestorType,
  KycStatus,
  KycSubmission,
  LedgerEntry,
  NepseMarketTicker,
  NotificationItem,
  PaymentChannel,
  PublicEnquiry,
  RegulatoryLicenseGate,
  ResearchArticle,
  SupportTicket,
} from '../lib/types';

export type AppEnvironment = 'public' | 'investor' | 'admin';

export interface SessionInfo {
  mode: 'guest' | 'demo-investor' | 'demo-admin' | 'firebase';
  activeInvestorUid: string | null;
  adminRole: AdminRole;
  firebaseUser: User | null;
  isAdminVerified: boolean;
}

interface PlatformContextValue {
  environment: AppEnvironment;
  setEnvironment: (env: AppEnvironment) => void;
  session: SessionInfo;
  firestoreConnected: boolean;
  cmsContent: CmsContent;
  products: InvestmentProduct[];
  investors: InvestorProfile[];
  kycSubmissions: KycSubmission[];
  applications: InvestmentApplication[];
  holdings: InvestorHolding[];
  ledgerEntries: LedgerEntry[];
  researchArticles: ResearchArticle[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  enquiries: PublicEnquiry[];
  auditLogs: AuditLogEntry[];
  regulatoryGates: RegulatoryLicenseGate[];
  nepseTickers: NepseMarketTicker[];
  watchlistSymbols: string[];
  activeInvestor: InvestorProfile | null;
  activeKyc: KycSubmission | null;
  toggleWatchlist: (symbol: string) => void;
  loginAsDemoInvestor: (uid: string) => void;
  loginAsDemoAdmin: (role?: AdminRole) => void;
  setDemoAdminRole: (role: AdminRole) => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  registerDemoInvestor: (input: {
    displayName: string;
    email: string;
    mobile: string;
    investorType: InvestorType;
    nationality: string;
    panNumber: string;
    residentialAddress: string;
  }) => InvestorProfile;
  saveOrSubmitKyc: (payload: Omit<KycSubmission, 'id' | 'updatedAt'>, submitNow: boolean) => Promise<void>;
  reviewKyc: (
    kycId: string,
    status: KycStatus,
    comment: string,
    nextReviewDate?: string,
    amlState?: KycSubmission['amlScreeningState']
  ) => Promise<void>;
  submitInvestmentApplication: (input: {
    product: InvestmentProduct;
    quantity: number;
    paymentChannel?: PaymentChannel;
    paymentReference?: string;
    ndaAccepted?: boolean;
    paidViaSandbox?: boolean;
  }) => Promise<InvestmentApplication>;
  updateApplicationStatus: (
    appId: string,
    status: ApplicationStatus,
    allottedUnits?: number,
    remarks?: string
  ) => Promise<void>;
  createOrUpdateProduct: (product: InvestmentProduct) => Promise<void>;
  updateCmsContent: (next: CmsContent) => Promise<void>;
  publishResearchArticle: (article: Omit<ResearchArticle, 'id'>) => Promise<void>;
  submitPublicEnquiry: (
    enquiry: Omit<PublicEnquiry, 'id' | 'status' | 'createdAt'>
  ) => Promise<PublicEnquiry>;
  updateEnquiryStatus: (id: string, status: PublicEnquiry['status']) => void;
  createSupportTicket: (input: {
    category: SupportTicket['category'];
    subject: string;
    message: string;
  }) => Promise<void>;
  replySupportTicket: (id: string, reply: string, status: SupportTicket['status']) => void;
  markNotificationRead: (id: string) => void;
  updateRegulatoryGate: (id: string, mode: RegulatoryLicenseGate['mode']) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const BOOTSTRAP_ADMIN_EMAIL = 'joshi.pashupati@gmail.com';

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironment] = useState<AppEnvironment>('public');
  const [firestoreConnected, setFirestoreConnected] = useState(false);

  const [session, setSession] = useState<SessionInfo>({
    mode: 'guest',
    activeInvestorUid: null,
    adminRole: 'Super Administrator',
    firebaseUser: null,
    isAdminVerified: false,
  });

  const [cmsContent, setCmsContent] = useState<CmsContent>(INITIAL_CMS_CONTENT);
  const [products, setProducts] = useState<InvestmentProduct[]>(DEMO_INVESTMENT_PRODUCTS);
  const [investors, setInvestors] = useState<InvestorProfile[]>(DEMO_INVESTORS);
  const [kycSubmissions, setKycSubmissions] = useState<KycSubmission[]>(DEMO_KYC_SUBMISSIONS);
  const [applications, setApplications] = useState<InvestmentApplication[]>(DEMO_APPLICATIONS);
  const [holdings, setHoldings] = useState<InvestorHolding[]>(DEMO_HOLDINGS);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>(DEMO_LEDGER_ENTRIES);
  const [researchArticles, setResearchArticles] = useState<ResearchArticle[]>(DEMO_RESEARCH_ARTICLES);
  const [tickets, setTickets] = useState<SupportTicket[]>(DEMO_TICKETS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEMO_NOTIFICATIONS);
  const [enquiries, setEnquiries] = useState<PublicEnquiry[]>(DEMO_ENQUIRIES);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(DEMO_AUDIT_LOGS);
  const [regulatoryGates, setRegulatoryGates] = useState<RegulatoryLicenseGate[]>(INITIAL_REGULATORY_GATES);
  const [watchlistSymbols, setWatchlistSymbols] = useState<string[]>(['NABIL-D', 'SHPC-D']);

  const apiSync = async (
    path: string,
    method: 'GET' | 'POST' | 'PUT' | 'PATCH',
    body?: unknown,
    fbUserOverride?: User | null
  ) => {
    try {
      const headers: Record<string, string> = {};
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }
      const userObj = fbUserOverride ?? session.firebaseUser;
      if (userObj) {
        const token = await userObj.getIdToken();
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  useEffect(() => {
    let mounted = true;
    testFirestoreConnection().then((ok) => {
      if (mounted) setFirestoreConnected(ok);
    });

    // Hydrate public catalog from Supabase if tables are provisioned
    fetch('/api/data/bootstrap')
      .then((r) => (r.ok ? r.json() : null))
      .then(async (payload) => {
        if (!mounted || !payload) return;
        if (payload.tablesReady && !payload.data?.cms) {
          await fetch('/api/data/seed-demo', { method: 'POST' });
          const seeded = await fetch('/api/data/bootstrap').then((r) => (r.ok ? r.json() : null));
          if (seeded?.data) payload = seeded;
        }
        if (!mounted || !payload?.data) return;
        if (payload.data.cms) setCmsContent(payload.data.cms);
        if (Array.isArray(payload.data.products) && payload.data.products.length > 0) {
          setProducts(payload.data.products);
        }
        if (
          Array.isArray(payload.data.researchArticles) &&
          payload.data.researchArticles.length > 0
        ) {
          setResearchArticles(payload.data.researchArticles);
        }
        if (
          Array.isArray(payload.data.regulatoryGates) &&
          payload.data.regulatoryGates.length > 0
        ) {
          setRegulatoryGates(payload.data.regulatoryGates);
        }
      })
      .catch(() => {});

    // Support ?autostart=investor or ?autostart=admin for direct portal testing
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal') || params.get('autostart');
    if (portal === 'investor') {
      setSession((prev) => ({
        ...prev,
        mode: 'demo-investor',
        activeInvestorUid: DEMO_INVESTORS[0].uid,
      }));
      setEnvironment('investor');
      fetch(`/api/data/investor?demoUid=${encodeURIComponent(DEMO_INVESTORS[0].uid)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (!mounted || !res?.data) return;
          if (res.data.investor) {
            setInvestors((prev) => [
              res.data.investor,
              ...prev.filter((i) => i.uid !== res.data.investor.uid),
            ]);
          }
          if (res.data.kycSubmissions?.length) setKycSubmissions((prev) => [...res.data.kycSubmissions, ...prev.filter((k) => k.userId !== DEMO_INVESTORS[0].uid)]);
          if (res.data.applications?.length) setApplications(res.data.applications);
          if (res.data.holdings?.length) setHoldings(res.data.holdings);
          if (res.data.ledgerEntries?.length) setLedgerEntries(res.data.ledgerEntries);
          if (res.data.tickets?.length) setTickets(res.data.tickets);
          if (res.data.notifications?.length) setNotifications(res.data.notifications);
        })
        .catch(() => {});
    } else if (portal === 'admin') {
      setSession((prev) => ({
        ...prev,
        mode: 'demo-admin',
        activeInvestorUid: DEMO_INVESTORS[0].uid,
        isAdminVerified: true,
      }));
      setEnvironment('admin');
      fetch('/api/data/admin?demoAdmin=1')
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (!mounted || !res?.data) return;
          if (res.data.investors?.length) setInvestors(res.data.investors);
          if (res.data.kycSubmissions?.length) setKycSubmissions(res.data.kycSubmissions);
          if (res.data.applications?.length) setApplications(res.data.applications);
          if (res.data.holdings?.length) setHoldings(res.data.holdings);
          if (res.data.ledgerEntries?.length) setLedgerEntries(res.data.ledgerEntries);
          if (res.data.tickets?.length) setTickets(res.data.tickets);
          if (res.data.enquiries?.length) setEnquiries(res.data.enquiries);
          if (res.data.auditLogs?.length) setAuditLogs(res.data.auditLogs);
        })
        .catch(() => {});
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      if (!fbUser) return;

      const isBootstrapAdmin =
        fbUser.email === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified;

      // Ensure user profile exists in Firestore safely
      try {
        const userRef = doc(db, 'users', fbUser.uid);
        await setDoc(
          userRef,
          {
            uid: fbUser.uid,
            investorId: `RTA-FB-${fbUser.uid.slice(0, 6).toUpperCase()}`,
            displayName: fbUser.displayName || fbUser.email || 'Authenticated Investor',
            investorType: 'individual',
            kycStatus: 'Not Started',
            accountStatus: 'Active',
            profileCompletion: 25,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Ignore if already created with immutable createdAt; update path handles edits
      }

      const existingLocal = investors.find((i) => i.uid === fbUser.uid);
      if (!existingLocal) {
        const newProfile: InvestorProfile = {
          uid: fbUser.uid,
          investorId: `RTA-FB-${fbUser.uid.slice(0, 6).toUpperCase()}`,
          displayName: fbUser.displayName || fbUser.email || 'Authenticated Investor',
          email: fbUser.email || '',
          mobile: fbUser.phoneNumber || 'Not Provided',
          investorType: 'individual',
          kycStatus: 'Not Started',
          accountStatus: 'Active',
          profileCompletion: 35,
          lastLogin: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
          relationshipManager: 'Assigned Upon KYC Submission',
          cashBalanceNpr: 0,
          cashVerified: false,
          isDemo: false,
        };
        setInvestors((prev) => [newProfile, ...prev]);
      }

      // Sync user-scoped Firestore records if authenticated
      try {
        const kycSnap = await getDocs(
          query(collection(db, 'kycSubmissions'), where('userId', '==', fbUser.uid), limit(10))
        );
        if (!kycSnap.empty) {
          const syncedKyc = kycSnap.docs.map((d) => ({
            ...(d.data() as Omit<KycSubmission, 'updatedAt'>),
            updatedAt: new Date().toISOString(),
          })) as KycSubmission[];
          setKycSubmissions((prev) => {
            const others = prev.filter((k) => k.userId !== fbUser.uid);
            return [...syncedKyc, ...others];
          });
        }
      } catch (err) {
        console.warn('Firestore user KYC sync skipped:', OperationType.LIST, err);
      }

      // Sync user profile & records from Supabase
      const liveProfile: InvestorProfile = existingLocal ?? {
        uid: fbUser.uid,
        investorId: `RTA-FB-${fbUser.uid.slice(0, 6).toUpperCase()}`,
        displayName: fbUser.displayName || fbUser.email || 'Authenticated Investor',
        email: fbUser.email || '',
        mobile: fbUser.phoneNumber || 'Not Provided',
        investorType: 'individual',
        kycStatus: 'Not Started',
        accountStatus: 'Active',
        profileCompletion: 35,
        lastLogin: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
        relationshipManager: 'Assigned Upon KYC Submission',
        cashBalanceNpr: 0,
        cashVerified: false,
        isDemo: false,
      };
      void apiSync('/api/data/investors', 'POST', { ...liveProfile, createIfMissing: true }, fbUser);
      void apiSync('/api/data/investor', 'GET', undefined, fbUser).then((res) => {
        if (!mounted || !res?.data) return;
        if (res.data.investor) {
          setInvestors((prev) => [
            res.data.investor,
            ...prev.filter((i) => i.uid !== res.data.investor.uid),
          ]);
        }
        if (res.data.kycSubmissions?.length) {
          setKycSubmissions((prev) => [
            ...res.data.kycSubmissions,
            ...prev.filter((k) => k.userId !== fbUser.uid),
          ]);
        }
        if (res.data.applications?.length) {
          setApplications((prev) => [
            ...res.data.applications,
            ...prev.filter((a) => a.userId !== fbUser.uid),
          ]);
        }
        if (res.data.holdings?.length) {
          setHoldings((prev) => [
            ...res.data.holdings,
            ...prev.filter((h) => h.userId !== fbUser.uid),
          ]);
        }
        if (res.data.ledgerEntries?.length) {
          setLedgerEntries((prev) => [
            ...res.data.ledgerEntries,
            ...prev.filter((l) => l.userId !== fbUser.uid),
          ]);
        }
        if (res.data.tickets?.length) {
          setTickets((prev) => [
            ...res.data.tickets,
            ...prev.filter((t) => t.userId !== fbUser.uid),
          ]);
        }
        if (res.data.notifications?.length) {
          setNotifications((prev) => [
            ...res.data.notifications,
            ...prev.filter((n) => n.userId !== fbUser.uid),
          ]);
        }
      });

      if (isBootstrapAdmin) {
        void apiSync('/api/data/admin', 'GET', undefined, fbUser).then((res) => {
          if (!mounted || !res?.data) return;
          if (res.data.investors?.length) setInvestors(res.data.investors);
          if (res.data.kycSubmissions?.length) setKycSubmissions(res.data.kycSubmissions);
          if (res.data.applications?.length) setApplications(res.data.applications);
          if (res.data.holdings?.length) setHoldings(res.data.holdings);
          if (res.data.ledgerEntries?.length) setLedgerEntries(res.data.ledgerEntries);
          if (res.data.tickets?.length) setTickets(res.data.tickets);
          if (res.data.enquiries?.length) setEnquiries(res.data.enquiries);
          if (res.data.auditLogs?.length) setAuditLogs(res.data.auditLogs);
        });
      }

      setSession({
        mode: 'firebase',
        activeInvestorUid: fbUser.uid,
        adminRole: 'Super Administrator',
        firebaseUser: fbUser,
        isAdminVerified: isBootstrapAdmin,
      });
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const appendAudit = (
    action: string,
    targetType: string,
    targetId: string,
    detail: string,
    actorOverride?: { name: string; role: string }
  ) => {
    const actorName =
      actorOverride?.name ??
      (session.mode === 'firebase'
        ? session.firebaseUser?.email ?? 'Firebase User'
        : session.mode === 'demo-admin'
          ? `Demo Staff (${session.adminRole})`
          : activeInvestor?.displayName ?? 'Public Visitor');
    const actorRole =
      actorOverride?.role ??
      (session.mode === 'demo-admin' || session.isAdminVerified
        ? session.adminRole
        : 'Investor');

    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorName,
      actorRole,
      action,
      targetType,
      targetId,
      detail,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
    void apiSync('/api/data/audit', 'POST', { entry });
  };

  const activeInvestor = useMemo(() => {
    if (!session.activeInvestorUid) return null;
    return investors.find((i) => i.uid === session.activeInvestorUid) ?? null;
  }, [investors, session.activeInvestorUid]);

  const activeKyc = useMemo(() => {
    if (!session.activeInvestorUid) return null;
    return kycSubmissions.find((k) => k.userId === session.activeInvestorUid) ?? null;
  }, [kycSubmissions, session.activeInvestorUid]);

  const loginAsDemoInvestor = (uid: string) => {
    setSession({
      mode: 'demo-investor',
      activeInvestorUid: uid,
      adminRole: 'Super Administrator',
      firebaseUser: null,
      isAdminVerified: false,
    });
    setEnvironment('investor');
    void apiSync(`/api/data/investor?demoUid=${encodeURIComponent(uid)}`, 'GET').then((res) => {
      if (!res?.data) return;
      if (res.data.investor) {
        setInvestors((prev) => [
          res.data.investor,
          ...prev.filter((i) => i.uid !== res.data.investor.uid),
        ]);
      }
      if (res.data.kycSubmissions?.length) {
        setKycSubmissions((prev) => [
          ...res.data.kycSubmissions,
          ...prev.filter((k) => k.userId !== uid),
        ]);
      }
      if (res.data.applications?.length) setApplications(res.data.applications);
      if (res.data.holdings?.length) setHoldings(res.data.holdings);
      if (res.data.ledgerEntries?.length) setLedgerEntries(res.data.ledgerEntries);
      if (res.data.tickets?.length) setTickets(res.data.tickets);
      if (res.data.notifications?.length) setNotifications(res.data.notifications);
    });
    appendAudit('DEMO_SESSION_LOGIN', 'InvestorProfile', uid, 'Entered Investor Portal in DEMO Sandbox mode.');
  };

  const loginAsDemoAdmin = (role: AdminRole = 'Super Administrator') => {
    setSession({
      mode: 'demo-admin',
      activeInvestorUid: DEMO_INVESTORS[0].uid,
      adminRole: role,
      firebaseUser: null,
      isAdminVerified: true,
    });
    setEnvironment('admin');
    void apiSync('/api/data/admin?demoAdmin=1', 'GET').then((res) => {
      if (!res?.data) return;
      if (res.data.investors?.length) setInvestors(res.data.investors);
      if (res.data.kycSubmissions?.length) setKycSubmissions(res.data.kycSubmissions);
      if (res.data.applications?.length) setApplications(res.data.applications);
      if (res.data.holdings?.length) setHoldings(res.data.holdings);
      if (res.data.ledgerEntries?.length) setLedgerEntries(res.data.ledgerEntries);
      if (res.data.tickets?.length) setTickets(res.data.tickets);
      if (res.data.enquiries?.length) setEnquiries(res.data.enquiries);
      if (res.data.auditLogs?.length) setAuditLogs(res.data.auditLogs);
    });
    appendAudit('DEMO_ADMIN_LOGIN', 'AdminSession', role, `Entered Administration Portal as ${role} (DEMO).`, {
      name: `Demo Staff (${role})`,
      role,
    });
  };

  const setDemoAdminRole = (role: AdminRole) => {
    setSession((prev) => ({ ...prev, adminRole: role }));
    appendAudit('SWITCH_DEMO_ROLE', 'AdminSession', role, `Switched active RBAC persona to ${role}.`);
  };

  const loginWithGoogle = async () => {
    const fbUser = await signInWithGooglePopup();
    const isBootstrapAdmin = fbUser.email === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified;
    setSession({
      mode: 'firebase',
      activeInvestorUid: fbUser.uid,
      adminRole: 'Super Administrator',
      firebaseUser: fbUser,
      isAdminVerified: isBootstrapAdmin,
    });
    setEnvironment('investor');
  };

  const logout = async () => {
    if (session.firebaseUser) {
      await signOutFirebase();
    }
    setSession({
      mode: 'guest',
      activeInvestorUid: null,
      adminRole: 'Super Administrator',
      firebaseUser: null,
      isAdminVerified: false,
    });
    setEnvironment('public');
  };

  const registerDemoInvestor: PlatformContextValue['registerDemoInvestor'] = (input) => {
    const uid = `demo-usr-${Date.now().toString(36)}`;
    const prefix = input.investorType === 'corporate' || input.investorType === 'institutional' ? 'CORP' : 'IND';
    const newInvestor: InvestorProfile = {
      uid,
      investorId: `RTA-${prefix}-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      displayName: input.displayName.trim(),
      email: input.email.trim(),
      mobile: input.mobile.trim(),
      investorType: input.investorType,
      kycStatus: 'Not Started',
      accountStatus: 'Active',
      profileCompletion: 40,
      lastLogin: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' NPT',
      relationshipManager: 'Assigned Upon KYC Submission',
      cashBalanceNpr: 0,
      cashVerified: false,
      isDemo: true,
      nationality: input.nationality.trim(),
      panNumber: input.panNumber.trim(),
      residentialAddress: input.residentialAddress.trim(),
      permanentAddress: input.residentialAddress.trim(),
    };
    setInvestors((prev) => [newInvestor, ...prev]);
    void apiSync('/api/data/investors', 'POST', newInvestor);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        userId: uid,
        category: 'KYC',
        title: 'Welcome to Ṛta Wealth — Complete Digital KYC',
        body: 'Your investor account is created. Complete your Digital KYC submission to unlock investment instructions.',
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setSession({
      mode: 'demo-investor',
      activeInvestorUid: uid,
      adminRole: 'Super Administrator',
      firebaseUser: null,
      isAdminVerified: false,
    });
    setEnvironment('investor');
    appendAudit('INVESTOR_REGISTERED', 'InvestorProfile', uid, `Registered ${input.investorType} investor (${newInvestor.investorId}).`, {
      name: newInvestor.displayName,
      role: 'Investor',
    });
    return newInvestor;
  };

  const saveOrSubmitKyc: PlatformContextValue['saveOrSubmitKyc'] = async (payload, submitNow) => {
    const targetStatus: KycStatus = submitNow ? 'Submitted' : 'Draft';
    const nowIso = new Date().toISOString();
    const existing = kycSubmissions.find((k) => k.userId === payload.userId);
    const id = existing?.id ?? `kyc-${payload.userId}`;
    const record: KycSubmission = {
      ...payload,
      id,
      status: targetStatus,
      submittedAt: submitNow ? nowIso : existing?.submittedAt,
      updatedAt: nowIso,
    };

    const completion = calculateKycCompletion(record);

    setKycSubmissions((prev) => {
      const rest = prev.filter((k) => k.id !== id);
      return [record, ...rest];
    });
    const matchedInv = investors.find((inv) => inv.uid === payload.userId);
    const updatedInv = matchedInv
      ? { ...matchedInv, kycStatus: targetStatus, profileCompletion: completion }
      : undefined;
    setInvestors((prev) =>
      prev.map((inv) =>
        inv.uid === payload.userId
          ? { ...inv, kycStatus: targetStatus, profileCompletion: completion }
          : inv
      )
    );

    void apiSync('/api/data/kyc', 'POST', { kyc: record, investor: updatedInv });

    if (submitNow) {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          userId: payload.userId,
          category: 'KYC',
          title: 'Digital KYC Submitted for Review',
          body: 'Your KYC documents are queued for verification by a Ṛta Wealth KYC Officer.',
          read: false,
          createdAt: nowIso,
        },
        ...prev,
      ]);
    }

    if (session.mode === 'firebase' && session.firebaseUser) {
      try {
        await setDoc(doc(db, 'kycSubmissions', id), {
          id,
          userId: payload.userId,
          investorType: payload.investorType,
          legalName: payload.legalName,
          taxId: payload.taxId,
          sourceOfFunds: payload.sourceOfFunds,
          riskAppetite: payload.riskAppetite,
          status: targetStatus,
          documentLabels: payload.documents.map((d) => d.label),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Firestore KYC write fallback:', err);
      }
    }

    appendAudit(
      submitNow ? 'KYC_SUBMITTED' : 'KYC_DRAFT_SAVED',
      'KycSubmission',
      id,
      `KYC ${targetStatus} for ${payload.legalName} (${completion}% complete).`
    );
  };

  const reviewKyc: PlatformContextValue['reviewKyc'] = async (
    kycId,
    status,
    comment,
    nextReviewDate,
    amlState
  ) => {
    const nowIso = new Date().toISOString();
    const target = kycSubmissions.find((k) => k.id === kycId);
    if (!target) return;

    const updatedKyc: KycSubmission = {
      ...target,
      status,
      reviewComment: comment,
      nextReviewDate: nextReviewDate || target.nextReviewDate,
      amlScreeningState: amlState || target.amlScreeningState,
      documents:
        status === 'Approved'
          ? target.documents.map((d) => ({ ...d, status: 'Verified' }))
          : target.documents,
      updatedAt: nowIso,
    };

    setKycSubmissions((prev) => prev.map((k) => (k.id === kycId ? updatedKyc : k)));

    const matchedInv = investors.find((inv) => inv.uid === target.userId);
    const updatedInv = matchedInv
      ? {
          ...matchedInv,
          kycStatus: status,
          profileCompletion: status === 'Approved' ? 100 : matchedInv.profileCompletion,
        }
      : undefined;

    setInvestors((prev) =>
      prev.map((inv) =>
        inv.uid === target.userId
          ? {
              ...inv,
              kycStatus: status,
              profileCompletion: status === 'Approved' ? 100 : inv.profileCompletion,
            }
          : inv
      )
    );

    void apiSync('/api/data/kyc/review', 'POST', {
      kyc: updatedKyc,
      investor: updatedInv,
      isDemoAdmin: session.mode === 'demo-admin',
    });

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        userId: target.userId,
        category: 'KYC',
        title: `KYC Status Updated: ${status}`,
        body: comment || `Your digital KYC status has been updated to ${status}.`,
        read: false,
        createdAt: nowIso,
      },
      ...prev,
    ]);

    if (session.mode === 'firebase' && session.isAdminVerified) {
      try {
        await updateDoc(doc(db, 'kycSubmissions', kycId), {
          status,
          reviewComment: comment,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Firestore KYC review sync skipped:', err);
      }
    }

    appendAudit('KYC_REVIEW_DECISION', 'KycSubmission', kycId, `Set status to ${status}: ${comment}`);
  };

  const submitInvestmentApplication: PlatformContextValue['submitInvestmentApplication'] = async ({
    product,
    quantity,
    paymentChannel,
    paymentReference,
    ndaAccepted,
    paidViaSandbox,
  }) => {
    if (!activeInvestor) {
      throw new Error('Please sign in to submit an investment instruction.');
    }
    const nowIso = new Date().toISOString();
    const amountNpr = Math.round(quantity * product.offerPriceNpr * 100) / 100;
    const status: ApplicationStatus = paidViaSandbox
      ? 'Payment Confirmed'
      : product.category === 'Pre-IPO'
        ? 'Submitted'
        : 'Awaiting Payment';

    const appRecord: InvestmentApplication = {
      id: `app-${Date.now().toString(36)}`,
      userId: activeInvestor.uid,
      investorName: activeInvestor.displayName,
      productId: product.id,
      productTitle: product.title,
      category: product.category,
      quantity,
      amountNpr,
      status,
      paymentChannel,
      paymentReference,
      ndaAccepted,
      remarks:
        product.category === 'Pre-IPO'
          ? 'Indication of Interest recorded; subject to Relationship Manager due diligence.'
          : paidViaSandbox
            ? `Sandbox payment verified (${paymentReference}).`
            : 'Instruction saved awaiting payment confirmation.',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setApplications((prev) => [appRecord, ...prev]);

    let ledgerEntry: LedgerEntry | null = null;
    if (paidViaSandbox && paymentReference) {
      ledgerEntry = {
        id: `led-${Date.now().toString(36)}`,
        userId: activeInvestor.uid,
        referenceId: paymentReference,
        debitAccount: `Investor Escrow Cash — ${paymentChannel ?? 'Sandbox'} (DEMO)`,
        creditAccount: `${product.category} Subscription Liability (DEMO)`,
        amountNpr,
        narration: `DEMO application ${appRecord.id} for ${quantity} units of ${product.symbol}`,
        channel: `${paymentChannel ?? 'Sandbox'} (DEMO)`,
        reconciled: true,
        createdAt: nowIso,
      };
      setLedgerEntries((prev) => [ledgerEntry!, ...prev]);
    }

    const notifItem: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: activeInvestor.uid,
      category: paidViaSandbox ? 'Payment' : 'Application',
      title: `${status}: ${product.symbol}`,
      body: `Instruction for ${quantity} units (${product.title}) recorded for NPR ${amountNpr.toLocaleString()}.`,
      read: false,
      createdAt: nowIso,
    };
    setNotifications((prev) => [notifItem, ...prev]);

    void apiSync('/api/data/applications', 'POST', {
      application: appRecord,
      ledger: ledgerEntry,
      notification: notifItem,
      isDemo: activeInvestor.isDemo,
    });

    appendAudit(
      'APPLICATION_CREATED',
      'InvestmentApplication',
      appRecord.id,
      `${activeInvestor.investorId} applied for ${quantity} units of ${product.symbol} (${status}).`
    );

    return appRecord;
  };

  const updateApplicationStatus: PlatformContextValue['updateApplicationStatus'] = async (
    appId,
    status,
    allottedUnits,
    remarks
  ) => {
    const nowIso = new Date().toISOString();
    const target = applications.find((a) => a.id === appId);
    if (!target) return;

    const updatedApp: InvestmentApplication = {
      ...target,
      status,
      allottedUnits: allottedUnits ?? target.allottedUnits,
      remarks: remarks ?? target.remarks,
      updatedAt: nowIso,
    };
    setApplications((prev) => prev.map((a) => (a.id === appId ? updatedApp : a)));

    // If Allotted or Partially Allotted, reflect holding in portfolio
    let newHolding: InvestorHolding | null = null;
    if ((status === 'Allotted' || status === 'Partially Allotted') && (allottedUnits ?? target.quantity) > 0) {
      const product = products.find((p) => p.id === target.productId);
      const units = allottedUnits ?? target.quantity;
      newHolding = {
        id: `hold-${appId}`,
        userId: target.userId,
        symbol: product?.symbol ?? target.productId,
        name: target.productTitle,
        assetClass:
          target.category === 'Government Security'
            ? 'Government Security'
            : target.category === 'Debenture & Bond' || target.category === 'Fixed Income'
              ? 'Fixed Income'
              : target.category === 'Mutual Fund'
                ? 'Mutual Fund'
                : target.category === 'Pre-IPO'
                  ? 'Pre-IPO'
                  : 'Equity',
        sector: product?.sector ?? 'Diversified',
        quantity: units,
        avgCostNpr: product?.offerPriceNpr ?? Math.round(target.amountNpr / target.quantity),
        currentPriceNpr: product?.offerPriceNpr ?? Math.round(target.amountNpr / target.quantity),
        acquisitionDate: nowIso.slice(0, 10),
        realizedGainNpr: 0,
        incomeReceivedNpr: 0,
        riskCategory: product?.riskCategory ?? 'Moderate',
      };
      setHoldings((prev) => {
        const rest = prev.filter((h) => h.id !== newHolding!.id);
        return [newHolding!, ...rest];
      });
    }

    const notifItem: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: target.userId,
      category: 'Application',
      title: `Application ${status}: ${target.productTitle}`,
      body: remarks || `Application ${appId} moved to ${status}.`,
      read: false,
      createdAt: nowIso,
    };
    setNotifications((prev) => [notifItem, ...prev]);

    void apiSync(`/api/data/applications/${encodeURIComponent(appId)}`, 'PATCH', {
      application: updatedApp,
      holding: newHolding,
      notification: notifItem,
      isDemoAdmin: session.mode === 'demo-admin',
    });

    appendAudit(
      'APPLICATION_STATUS_UPDATED',
      'InvestmentApplication',
      appId,
      `Status changed to ${status}${allottedUnits !== undefined ? ` (${allottedUnits} units allotted)` : ''}.`
    );
  };

  const createOrUpdateProduct: PlatformContextValue['createOrUpdateProduct'] = async (product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p));
      }
      return [product, ...prev];
    });
    void apiSync('/api/data/products', 'POST', {
      product,
      isDemoAdmin: session.mode === 'demo-admin',
    });
    appendAudit('PRODUCT_SAVED', 'InvestmentProduct', product.id, `Saved product ${product.title} (${product.status}).`);
  };

  const updateCmsContent: PlatformContextValue['updateCmsContent'] = async (next) => {
    setCmsContent(next);
    void apiSync('/api/data/cms', 'PUT', {
      cms: next,
      isDemoAdmin: session.mode === 'demo-admin',
    });
    appendAudit('CMS_UPDATED', 'WebsiteContent', 'homepage', 'Updated public website CMS announcement/hero content.');
  };

  const publishResearchArticle: PlatformContextValue['publishResearchArticle'] = async (article) => {
    const created: ResearchArticle = {
      ...article,
      id: `res-${Date.now().toString(36)}`,
    };
    setResearchArticles((prev) => [created, ...prev]);
    void apiSync('/api/data/research', 'POST', {
      article: created,
      isDemoAdmin: session.mode === 'demo-admin',
    });
    appendAudit('RESEARCH_PUBLISHED', 'ResearchArticle', created.id, `Published "${created.title}".`);
  };

  const submitPublicEnquiry: PlatformContextValue['submitPublicEnquiry'] = async (enquiry) => {
    const created: PublicEnquiry = {
      ...enquiry,
      id: `enq-${Date.now().toString(36)}`,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    setEnquiries((prev) => [created, ...prev]);

    void apiSync('/api/data/enquiries', 'POST', created);

    try {
      await setDoc(doc(db, 'enquiries', created.id), {
        id: created.id,
        fullName: created.fullName,
        email: created.email,
        phone: created.phone || '',
        topic: created.topic,
        message: created.message,
        status: 'New',
        createdAt: serverTimestamp(),
      });
    } catch {
      // Safe fallback when Firestore isn't reachable offline
    }

    appendAudit('PUBLIC_ENQUIRY_SUBMITTED', 'PublicEnquiry', created.id, `New enquiry from ${created.fullName} (${created.topic}).`, {
      name: created.fullName,
      role: 'Public Visitor',
    });
    return created;
  };

  const updateEnquiryStatus = (id: string, status: PublicEnquiry['status']) => {
    setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    void apiSync(`/api/data/enquiries/${encodeURIComponent(id)}`, 'PATCH', {
      status,
      isDemoAdmin: session.mode === 'demo-admin',
    });
    appendAudit('ENQUIRY_STATUS_UPDATED', 'PublicEnquiry', id, `Updated enquiry status to ${status}.`);
  };

  const createSupportTicket: PlatformContextValue['createSupportTicket'] = async ({
    category,
    subject,
    message,
  }) => {
    if (!activeInvestor) return;
    const nowIso = new Date().toISOString();
    const ticket: SupportTicket = {
      id: `tkt-${Date.now().toString(36)}`,
      userId: activeInvestor.uid,
      investorName: activeInvestor.displayName,
      category,
      subject,
      message,
      status: 'Open',
      assignedRm: activeInvestor.relationshipManager,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setTickets((prev) => [ticket, ...prev]);
    void apiSync('/api/data/tickets', 'POST', {
      ticket,
      isDemo: activeInvestor.isDemo,
    });
    appendAudit('SUPPORT_TICKET_OPENED', 'SupportTicket', ticket.id, `Ticket opened: ${subject}`);
  };

  const replySupportTicket = (id: string, reply: string, status: SupportTicket['status']) => {
    const nowIso = new Date().toISOString();
    const target = tickets.find((t) => t.id === id);
    const updatedTicket = target ? { ...target, adminReply: reply, status, updatedAt: nowIso } : null;
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, adminReply: reply, status, updatedAt: nowIso } : t))
    );
    if (updatedTicket) {
      void apiSync(`/api/data/tickets/${encodeURIComponent(id)}`, 'PATCH', {
        ticket: updatedTicket,
        isDemoAdmin: session.mode === 'demo-admin',
      });
    }
    appendAudit('SUPPORT_TICKET_REPLIED', 'SupportTicket', id, `Updated ticket status to ${status}.`);
  };

  const markNotificationRead = (id: string) => {
    const target = notifications.find((n) => n.id === id);
    const ownerUid = target?.userId ?? activeInvestor?.uid;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (ownerUid) {
      void apiSync(`/api/data/notifications/${encodeURIComponent(id)}`, 'PATCH', {
        userId: ownerUid,
        isDemo: activeInvestor?.isDemo ?? ownerUid.startsWith('demo-'),
      });
    }
  };

  const updateRegulatoryGate = (id: string, mode: RegulatoryLicenseGate['mode']) => {
    const target = regulatoryGates.find((g) => g.id === id);
    setRegulatoryGates((prev) => prev.map((g) => (g.id === id ? { ...g, mode } : g)));
    if (target) {
      void apiSync('/api/data/regulatory-gates', 'PUT', {
        gate: { ...target, mode },
        isDemoAdmin: session.mode === 'demo-admin',
      });
    }
    appendAudit('REGULATORY_GATE_UPDATED', 'RegulatoryLicenseGate', id, `Changed regulatory mode to "${mode}".`);
  };

  const toggleWatchlist = (symbol: string) => {
    setWatchlistSymbols((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]
    );
  };

  return (
    <PlatformContext.Provider
      value={{
        environment,
        setEnvironment,
        session,
        firestoreConnected,
        cmsContent,
        products,
        investors,
        kycSubmissions,
        applications,
        holdings,
        ledgerEntries,
        researchArticles,
        tickets,
        notifications,
        enquiries,
        auditLogs,
        regulatoryGates,
        nepseTickers: DEMO_NEPSE_TICKERS,
        watchlistSymbols,
        activeInvestor,
        activeKyc,
        toggleWatchlist,
        loginAsDemoInvestor,
        loginAsDemoAdmin,
        setDemoAdminRole,
        loginWithGoogle,
        logout,
        registerDemoInvestor,
        saveOrSubmitKyc,
        reviewKyc,
        submitInvestmentApplication,
        updateApplicationStatus,
        createOrUpdateProduct,
        updateCmsContent,
        publishResearchArticle,
        submitPublicEnquiry,
        updateEnquiryStatus,
        createSupportTicket,
        replySupportTicket,
        markNotificationRead,
        updateRegulatoryGate,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
