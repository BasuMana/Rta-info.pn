import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Calculator,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Lock,
  Printer,
  ShieldAlert,
  Star,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { PORTFOLIO_PERFORMANCE_SERIES } from '../lib/demoData';
import {
  calculateAssetAllocation,
  calculateFixedIncomeMaturity,
  calculatePortfolioMetrics,
  formatNpr,
  projectSipWealth,
} from '../lib/financial';
import type {
  InvestmentProduct,
  KycDocumentItem,
  KycSubmission,
  PaymentChannel,
  SupportTicket,
} from '../lib/types';

type InvestorTab =
  | 'overview'
  | 'portfolio'
  | 'marketplace'
  | 'kyc'
  | 'calculators'
  | 'statements'
  | 'support';

const PIE_COLORS = ['#071F45', '#C6A04A', '#123A68', '#24865B', '#788394'];

export function InvestorPortal() {
  const {
    activeInvestor,
    activeKyc,
    products,
    holdings,
    applications,
    ledgerEntries,
    notifications,
    tickets,
    nepseTickers,
    watchlistSymbols,
    toggleWatchlist,
    saveOrSubmitKyc,
    submitInvestmentApplication,
    createSupportTicket,
    markNotificationRead,
    setEnvironment,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<InvestorTab>('overview');
  const [perfRange, setPerfRange] = useState<'3M' | 'YTD' | '1Y'>('1Y');

  // Marketplace & Application Drawer State
  const [marketFilter, setMarketFilter] = useState<string>('All');
  const [applyProduct, setApplyProduct] = useState<InvestmentProduct | null>(null);
  const [applyUnits, setApplyUnits] = useState<number>(10);
  const [disclosureAck, setDisclosureAck] = useState(false);
  const [ndaAck, setNdaAck] = useState(false);
  const [paymentChannel, setPaymentChannel] = useState<PaymentChannel>('ConnectIPS');
  const [payWithSandbox, setPayWithSandbox] = useState(true);
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Digital KYC State
  const [kycLegalName, setKycLegalName] = useState(
    activeKyc?.legalName ?? activeInvestor?.displayName ?? ''
  );
  const [kycDob, setKycDob] = useState(activeKyc?.dobOrIncorporation ?? '1992-05-14');
  const [kycNationality, setKycNationality] = useState(
    activeKyc?.nationality ?? activeInvestor?.nationality ?? 'Nepali'
  );
  const [kycCitOrReg, setKycCitOrReg] = useState(activeKyc?.citizenshipOrRegNo ?? '');
  const [kycTaxId, setKycTaxId] = useState(activeKyc?.taxId ?? activeInvestor?.panNumber ?? '');
  const [kycOccupation, setKycOccupation] = useState(activeKyc?.occupationOrSector ?? '');
  const [kycEmployer, setKycEmployer] = useState(activeKyc?.employerOrDirectors ?? '');
  const [kycResAddr, setKycResAddr] = useState(
    activeKyc?.residentialAddress ?? activeInvestor?.residentialAddress ?? ''
  );
  const [kycPermAddr, setKycPermAddr] = useState(
    activeKyc?.permanentAddress ?? activeInvestor?.permanentAddress ?? ''
  );
  const [kycSourceFunds, setKycSourceFunds] = useState(
    activeKyc?.sourceOfFunds ?? 'Salaried Income & Savings'
  );
  const [kycSourceWealth, setKycSourceWealth] = useState(
    activeKyc?.sourceOfWealth ?? 'Employment & Long-Term Investments'
  );
  const [kycExp, setKycExp] = useState(activeKyc?.investmentExperience ?? '3–5 Years');
  const [kycObjectives, setKycObjectives] = useState(
    activeKyc?.investmentObjectives ?? 'Long-Term Wealth Preservation & Income'
  );
  const [kycRisk, setKycRisk] = useState<KycSubmission['riskAppetite']>(
    activeKyc?.riskAppetite ?? 'Balanced'
  );
  const [kycDocs, setKycDocs] = useState<KycDocumentItem[]>(activeKyc?.documents ?? []);
  const [kycDocLabel, setKycDocLabel] = useState('Citizenship Certificate');
  const [kycFeedback, setKycFeedback] = useState<string | null>(null);
  const [kycError, setKycError] = useState<string | null>(null);

  // Calculators State
  const [calcMonthly, setCalcMonthly] = useState(20000);
  const [calcLump, setCalcLump] = useState(300000);
  const [calcReturn, setCalcReturn] = useState(11.5);
  const [calcInflation, setCalcInflation] = useState(5.5);
  const [calcYears, setCalcYears] = useState(10);
  const [bondPrincipal, setBondPrincipal] = useState(200000);
  const [bondCoupon, setBondCoupon] = useState(8.5);
  const [bondYears, setBondYears] = useState(5);

  // Support & Notification Preferences
  const [ticketCat, setTicketCat] = useState<SupportTicket['category']>('General Advisory');
  const [ticketSubj, setTicketSubj] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [ticketSaved, setTicketSaved] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({
    inApp: true,
    email: true,
    smsDemo: false,
  });

  if (!activeInvestor) {
    return (
      <div className="max-w-3xl mx-auto p-8 my-12 bg-white border border-[#E2E6ED] rounded-lg text-center">
        <h2 className="font-display text-2xl text-[#071F45] mb-2">Investor Session Required</h2>
        <p className="text-sm text-[#39465A] mb-4">
          Please sign in via Google Authentication or select a DEMO investor account from the Portal
          Access menu.
        </p>
        <button
          type="button"
          onClick={() => setEnvironment('public')}
          className="px-4 py-2 bg-[#071F45] text-white text-sm rounded"
        >
          Return to Corporate Website
        </button>
      </div>
    );
  }

  const userHoldings = useMemo(
    () => holdings.filter((h) => h.userId === activeInvestor.uid),
    [holdings, activeInvestor.uid]
  );
  const userApps = useMemo(
    () => applications.filter((a) => a.userId === activeInvestor.uid),
    [applications, activeInvestor.uid]
  );
  const userLedger = useMemo(
    () => ledgerEntries.filter((l) => l.userId === activeInvestor.uid),
    [ledgerEntries, activeInvestor.uid]
  );
  const userNotifications = useMemo(
    () => notifications.filter((n) => n.userId === activeInvestor.uid),
    [notifications, activeInvestor.uid]
  );
  const userTickets = useMemo(
    () => tickets.filter((t) => t.userId === activeInvestor.uid),
    [tickets, activeInvestor.uid]
  );

  const metrics = useMemo(() => calculatePortfolioMetrics(userHoldings), [userHoldings]);
  const allocation = useMemo(() => calculateAssetAllocation(userHoldings), [userHoldings]);

  const pendingAppAmount = useMemo(
    () =>
      userApps
        .filter((a) => !['Allotted', 'Not Allotted', 'Refunded', 'Cancelled'].includes(a.status))
        .reduce((sum, a) => sum + a.amountNpr, 0),
    [userApps]
  );

  const upcomingMaturityAmount = useMemo(
    () =>
      userHoldings
        .filter((h) => Boolean(h.maturityDate))
        .reduce((sum, h) => sum + h.quantity * h.currentPriceNpr, 0),
    [userHoldings]
  );

  const perfData = useMemo(() => {
    if (perfRange === '3M') return PORTFOLIO_PERFORMANCE_SERIES.slice(-3);
    if (perfRange === 'YTD') return PORTFOLIO_PERFORMANCE_SERIES.slice(-6);
    return PORTFOLIO_PERFORMANCE_SERIES;
  }, [perfRange]);

  const sipResult = useMemo(
    () =>
      projectSipWealth({
        monthlySipNpr: calcMonthly,
        initialLumpSumNpr: calcLump,
        annualReturnPct: calcReturn,
        annualInflationPct: calcInflation,
        years: calcYears,
      }),
    [calcMonthly, calcLump, calcReturn, calcInflation, calcYears]
  );

  const bondResult = useMemo(
    () =>
      calculateFixedIncomeMaturity({
        principalNpr: bondPrincipal,
        annualCouponPct: bondCoupon,
        years: bondYears,
        paymentsPerYear: 2,
      }),
    [bondPrincipal, bondCoupon, bondYears]
  );

  const unreadCount = userNotifications.filter((n) => !n.read).length;

  const openApplicationDrawer = (prod: InvestmentProduct) => {
    setApplyProduct(prod);
    setApplyUnits(prod.minUnits);
    setDisclosureAck(false);
    setNdaAck(false);
    setPayWithSandbox(prod.category !== 'Pre-IPO');
    setApplyFeedback(null);
  };

  const handleConfirmApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyProduct) return;
    setApplyFeedback(null);

    if (applyProduct.requiresKycApproved && activeInvestor.kycStatus !== 'Approved') {
      setApplyFeedback({
        type: 'err',
        text: `KYC Approved status is required before submitting instructions for ${applyProduct.category}. Current KYC status: ${activeInvestor.kycStatus}.`,
      });
      return;
    }

    if (applyUnits < applyProduct.minUnits) {
      setApplyFeedback({
        type: 'err',
        text: `Minimum subscription is ${applyProduct.minUnits} units (${formatNpr(applyProduct.minInvestmentNpr)}).`,
      });
      return;
    }

    if (!disclosureAck) {
      setApplyFeedback({
        type: 'err',
        text: 'Please acknowledge the risk factors and offer disclosures before proceeding.',
      });
      return;
    }

    if (applyProduct.requiresNda && !ndaAck) {
      setApplyFeedback({
        type: 'err',
        text: 'Pre-IPO private placement requires confidentiality NDA confirmation.',
      });
      return;
    }

    setApplyBusy(true);
    try {
      const amountNpr = Math.round(applyUnits * applyProduct.offerPriceNpr * 100) / 100;
      let paymentReference: string | undefined;

      if (payWithSandbox && applyProduct.category !== 'Pre-IPO') {
        const initRes = await fetch('/api/payments/demo-initiate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: activeInvestor.uid,
            applicationId: `pending-${Date.now()}`,
            productTitle: applyProduct.title,
            amountNpr,
            channel: paymentChannel,
          }),
        });
        const initData = await initRes.json();
        if (!initRes.ok) throw new Error(initData.error || 'Payment initiation failed');

        const verifyRes = await fetch('/api/payments/demo-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reference: initData.intent.reference,
            expectedAmountNpr: amountNpr,
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.verified) {
          throw new Error(verifyData.error || 'Payment verification failed');
        }
        paymentReference = initData.intent.reference;
      }

      const created = await submitInvestmentApplication({
        product: applyProduct,
        quantity: applyUnits,
        paymentChannel: payWithSandbox ? paymentChannel : undefined,
        paymentReference,
        ndaAccepted: applyProduct.requiresNda ? ndaAck : undefined,
        paidViaSandbox: Boolean(paymentReference),
      });

      setApplyFeedback({
        type: 'ok',
        text: paymentReference
          ? `Application ${created.id} submitted & verified via ${paymentChannel} DEMO Sandbox (${paymentReference}). Ledger updated.`
          : `Instruction ${created.id} recorded with status "${created.status}".`,
      });
    } catch (err) {
      setApplyFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit application.',
      });
    } finally {
      setApplyBusy(false);
    }
  };

  const handleKycFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setKycError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowed.includes(file.type)) {
      setKycError('Only PDF, JPEG, or PNG documents are permitted for KYC upload.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setKycError('Document file size must not exceed 5 MB.');
      return;
    }
    const newItem: KycDocumentItem = {
      id: `doc-${Date.now().toString(36)}`,
      label: kycDocLabel,
      fileName: file.name,
      fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
      uploadedAt: new Date().toISOString().slice(0, 10),
      status: 'Uploaded (Pending Human Review)',
    };
    setKycDocs((prev) => [newItem, ...prev]);
    e.target.value = '';
  };

  const handleSaveKyc = async (submitNow: boolean) => {
    setKycError(null);
    setKycFeedback(null);
    if (submitNow && (kycLegalName.trim().length < 2 || kycCitOrReg.trim().length < 3 || kycTaxId.trim().length < 3)) {
      setKycError('Please complete Legal Name, Citizenship/Registration No., and PAN/Tax ID before submitting.');
      return;
    }
    if (submitNow && kycDocs.length === 0) {
      setKycError('Please upload at least one identification document (Citizenship, PAN, or Incorporation Certificate).');
      return;
    }

    await saveOrSubmitKyc(
      {
        userId: activeInvestor.uid,
        investorName: activeInvestor.displayName,
        investorType: activeInvestor.investorType,
        legalName: kycLegalName.trim() || activeInvestor.displayName,
        dobOrIncorporation: kycDob,
        nationality: kycNationality.trim(),
        citizenshipOrRegNo: kycCitOrReg.trim() || 'PENDING',
        taxId: kycTaxId.trim() || 'PENDING',
        occupationOrSector: kycOccupation.trim() || 'Private Sector',
        employerOrDirectors: kycEmployer.trim() || 'Self / Listed',
        residentialAddress: kycResAddr.trim() || 'Kathmandu, Nepal',
        permanentAddress: kycPermAddr.trim() || kycResAddr.trim() || 'Kathmandu, Nepal',
        sourceOfFunds: kycSourceFunds,
        sourceOfWealth: kycSourceWealth,
        investmentExperience: kycExp,
        investmentObjectives: kycObjectives,
        riskAppetite: kycRisk,
        status: submitNow ? 'Submitted' : 'Draft',
        amlScreeningState: 'Pending External Provider',
        pepFlag: false,
        documents: kycDocs,
      },
      submitNow
    );

    setKycFeedback(
      submitNow
        ? 'Digital KYC submitted successfully. A KYC Officer will verify documents manually in the Admin Desk.'
        : 'KYC draft saved.'
    );
  };

  const handleDownloadCsv = async (reportType: 'holdings' | 'ledger' | 'applications') => {
    let rows: Array<Record<string, unknown>> = [];
    let title = 'Rta_Wealth_Statement';

    if (reportType === 'holdings') {
      title = 'Consolidated_Portfolio_Holdings';
      rows = userHoldings.map((h) => ({
        Symbol: h.symbol,
        Instrument: h.name,
        AssetClass: h.assetClass,
        Quantity: h.quantity,
        AvgCostNPR: h.avgCostNpr,
        CurrentPriceNPR: h.currentPriceNpr,
        MarketValueNPR: h.quantity * h.currentPriceNpr,
        UnrealizedGainNPR: h.quantity * (h.currentPriceNpr - h.avgCostNpr),
        IncomeReceivedNPR: h.incomeReceivedNpr,
      }));
    } else if (reportType === 'ledger') {
      title = 'Transaction_And_Ledger_Statement';
      rows = userLedger.map((l) => ({
        Reference: l.referenceId,
        Date: l.createdAt,
        DebitAccount: l.debitAccount,
        CreditAccount: l.creditAccount,
        AmountNPR: l.amountNpr,
        Channel: l.channel,
        Narration: l.narration,
      }));
    } else {
      title = 'Investment_Applications_Report';
      rows = userApps.map((a) => ({
        ApplicationID: a.id,
        Product: a.productTitle,
        Category: a.category,
        Units: a.quantity,
        AmountNPR: a.amountNpr,
        Status: a.status,
        PaymentRef: a.paymentReference || 'N/A',
        SubmittedAt: a.createdAt,
      }));
    }

    if (rows.length === 0) return;

    const res = await fetch('/api/statements/csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, rows }),
    });
    const csvText = await res.text();
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}_${activeInvestor.investorId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketSubj.trim().length < 3 || ticketMsg.trim().length < 5) return;
    await createSupportTicket({
      category: ticketCat,
      subject: ticketSubj.trim(),
      message: ticketMsg.trim(),
    });
    setTicketSubj('');
    setTicketMsg('');
    setTicketSaved(true);
    setTimeout(() => setTicketSaved(false), 4000);
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F8F8F5] flex flex-col lg:flex-row">
      {/* Left Sidebar Navigation */}
      <aside className="w-full lg:w-64 bg-[#071F45] text-white shrink-0 border-r border-[#123A68] no-print">
        <div className="p-5 border-b border-[#123A68]">
          <p className="text-[11px] font-mono-num text-[#E4C77C]">
            {activeInvestor.isDemo ? 'DEMO INVESTOR SANDBOX' : 'LIVE INVESTOR PORTAL'}
          </p>
          <p className="font-display text-lg font-semibold mt-1 truncate">
            {activeInvestor.displayName}
          </p>
          <p className="font-mono-num text-xs text-white/70 mt-0.5">{activeInvestor.investorId}</p>
        </div>

        <nav aria-label="Investor Portal Navigation" className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {[
            { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
            { id: 'portfolio' as const, label: 'Portfolio & Equities', icon: Briefcase },
            { id: 'marketplace' as const, label: 'Marketplace & IPOs', icon: TrendingUp },
            { id: 'kyc' as const, label: 'Digital KYC', icon: FileCheck2 },
            { id: 'calculators' as const, label: 'Wealth Calculators', icon: Calculator },
            { id: 'statements' as const, label: 'Statements & Reports', icon: FileText },
            {
              id: 'support' as const,
              label: `Alerts & Support${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
              icon: HelpCircle,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#C6A04A] text-[#071F45] font-semibold'
                    : 'text-white/85 hover:bg-[#123A68]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 m-3 bg-[#0A2852] border border-[#123A68] rounded text-xs space-y-1.5">
          <div className="text-[#E4C77C] font-semibold">Relationship Manager</div>
          <div className="text-white/90">{activeInvestor.relationshipManager}</div>
          <div className="text-white/60">KYC: {activeInvestor.kycStatus}</div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
        {/* Welcome & Status Strip */}
        <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#788394]">
              Investor Portal · {activeInvestor.investorType.toUpperCase()} Account · Last Login:{' '}
              <span className="font-mono-num">{activeInvestor.lastLogin}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#071F45] mt-1">
              Welcome back, {activeInvestor.displayName}.
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="text-[#788394] block">KYC Status</span>
              <span
                className={`font-semibold ${
                  activeInvestor.kycStatus === 'Approved'
                    ? 'text-[#24865B]'
                    : activeInvestor.kycStatus === 'Rejected'
                      ? 'text-[#C74646]'
                      : 'text-[#D99A32]'
                }`}
              >
                {activeInvestor.kycStatus}
              </span>
            </div>
            <div className="h-8 w-px bg-[#E2E6ED]" />
            <div>
              <span className="text-[#788394] block">Profile Completion</span>
              <span className="font-mono-num font-semibold text-[#071F45]">
                {activeInvestor.profileCompletion}%
              </span>
            </div>
            <div className="h-8 w-px bg-[#E2E6ED]" />
            <div>
              <span className="text-[#788394] block">Account Status</span>
              <span className="font-semibold text-[#24865B]">{activeInvestor.accountStatus}</span>
            </div>
          </div>
        </div>

        {/* KYC Gate Alert when not approved */}
        {activeInvestor.kycStatus !== 'Approved' && (
          <div className="p-4 bg-[#D99A32]/10 border border-[#D99A32]/40 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#071F45]">
              <ShieldAlert className="w-5 h-5 text-[#D99A32] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">
                  Digital KYC Approval Required for Regulated Investment Instructions
                </div>
                <div className="text-[#39465A] mt-0.5">
                  Current status: <strong>{activeInvestor.kycStatus}</strong>. Complete and submit
                  your Digital KYC so our Compliance Desk can verify your profile.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('kyc')}
              className="px-4 py-2 bg-[#071F45] text-white text-xs font-semibold rounded whitespace-nowrap shrink-0"
            >
              Complete Digital KYC
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* 8 Financial Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Invested Capital (DEMO)',
                  val: formatNpr(metrics.totalInvestedNpr),
                  sub: 'Cost basis across holdings',
                },
                {
                  label: 'Current Portfolio Value (DEMO)',
                  val: formatNpr(metrics.currentValueNpr),
                  sub: 'Indicative mark-to-market',
                },
                {
                  label: 'Unrealized Gain / Loss (DEMO)',
                  val: `${metrics.unrealizedGainNpr >= 0 ? '+' : ''}${formatNpr(metrics.unrealizedGainNpr)}`,
                  sub: `${metrics.unrealizedGainPct >= 0 ? '+' : ''}${metrics.unrealizedGainPct}% vs cost`,
                  accent: metrics.unrealizedGainNpr >= 0 ? 'text-[#24865B]' : 'text-[#C74646]',
                },
                {
                  label: 'Realized Gain / Loss (DEMO)',
                  val: formatNpr(metrics.realizedGainNpr),
                  sub: 'Settled divestments',
                },
                {
                  label: 'Total Income Received (DEMO)',
                  val: formatNpr(metrics.totalIncomeNpr),
                  sub: 'Dividends & bond coupons',
                },
                {
                  label: activeInvestor.cashVerified
                    ? 'Ledger Cash Balance (DEMO)'
                    : 'Cash Ledger (Unlinked)',
                  val: activeInvestor.cashVerified
                    ? formatNpr(activeInvestor.cashBalanceNpr)
                    : 'Not Connected',
                  sub: activeInvestor.cashVerified
                    ? 'Verified sandbox escrow'
                    : 'Link bank/ledger account',
                },
                {
                  label: 'Pending Applications',
                  val: formatNpr(pendingAppAmount),
                  sub: `${userApps.filter((a) => !['Allotted', 'Not Allotted', 'Refunded', 'Cancelled'].includes(a.status)).length} active instructions`,
                },
                {
                  label: 'Upcoming Maturities (DEMO)',
                  val: formatNpr(upcomingMaturityAmount),
                  sub: 'Fixed-income principal due',
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-white border border-[#E2E6ED] rounded-lg p-4"
                >
                  <div className="text-[11px] font-medium text-[#788394]">{card.label}</div>
                  <div
                    className={`font-mono-num text-lg font-semibold mt-1 ${
                      card.accent ?? 'text-[#071F45]'
                    }`}
                  >
                    {card.val}
                  </div>
                  <div className="text-[11px] text-[#788394] mt-1">{card.sub}</div>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E2E6ED] rounded-lg p-5">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#071F45]">
                      Portfolio Performance vs. NEPSE Benchmark (DEMO)
                    </h2>
                    <p className="text-xs text-[#788394]">
                      Rebased to 100 · Illustrative demonstration data
                    </p>
                  </div>
                  <div className="flex gap-1 bg-[#F8F8F5] p-1 rounded border border-[#E2E6ED]">
                    {(['3M', 'YTD', '1Y'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setPerfRange(r)}
                        className={`px-2.5 py-1 text-xs font-medium rounded ${
                          perfRange === r ? 'bg-[#071F45] text-white' : 'text-[#39465A]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={perfData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E6ED" />
                      <XAxis dataKey="month" stroke="#788394" fontSize={12} />
                      <YAxis domain={['auto', 'auto']} stroke="#788394" fontSize={12} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="portfolioIndex"
                        name="Portfolio (DEMO)"
                        stroke="#071F45"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="nepseDemoIndex"
                        name="NEPSE Benchmark (DEMO)"
                        stroke="#C6A04A"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E2E6ED] rounded-lg p-5">
                <h2 className="font-display text-lg font-semibold text-[#071F45] mb-1">
                  Asset Class Allocation (DEMO)
                </h2>
                <p className="text-xs text-[#788394] mb-4">
                  Current valuation distribution across asset sleeves
                </p>
                {allocation.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-xs text-[#788394]">
                    No holdings recorded yet. Explore the Investment Marketplace to submit an instruction.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={allocation}
                            dataKey="valueNpr"
                            nameKey="assetClass"
                            innerRadius={42}
                            outerRadius={70}
                            paddingAngle={2}
                          >
                            {allocation.map((entry, idx) => (
                              <Cell key={entry.assetClass} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: unknown) => formatNpr(Number(val))} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2 text-xs">
                      {allocation.map((a, idx) => (
                        <div key={a.assetClass} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-[#39465A]">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                            />
                            {a.assetClass}
                          </span>
                          <span className="font-mono-num font-semibold text-[#071F45]">
                            {a.sharePct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions & Notifications */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white border border-[#E2E6ED] rounded-lg p-5">
                <h2 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                  Quick Actions
                </h2>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMarketFilter('Open IPO');
                      setActiveTab('marketplace');
                    }}
                    className="p-3 border border-[#E2E6ED] rounded text-left hover:border-[#C6A04A] font-medium text-[#071F45]"
                  >
                    Apply for IPO (DEMO)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMarketFilter('Pre-IPO');
                      setActiveTab('marketplace');
                    }}
                    className="p-3 border border-[#E2E6ED] rounded text-left hover:border-[#C6A04A] font-medium text-[#071F45]"
                  >
                    Explore Pre-IPO Room
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('portfolio')}
                    className="p-3 border border-[#E2E6ED] rounded text-left hover:border-[#C6A04A] font-medium text-[#071F45]"
                  >
                    Consolidated Portfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('kyc')}
                    className="p-3 border border-[#E2E6ED] rounded text-left hover:border-[#C6A04A] font-medium text-[#071F45]"
                  >
                    Update Digital KYC
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('statements')}
                    className="p-3 border border-[#E2E6ED] rounded text-left hover:border-[#C6A04A] font-medium text-[#071F45]"
                  >
                    Download Statement
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('support')}
                    className="p-3 border border-[#E2E6ED] rounded text-left hover:border-[#C6A04A] font-medium text-[#071F45]"
                  >
                    Contact RM / Support
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-[#E2E6ED] rounded-lg p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-lg font-semibold text-[#071F45]">
                    Recent Notifications
                  </h2>
                  <span className="text-xs text-[#788394]">{unreadCount} unread</span>
                </div>
                {userNotifications.length === 0 ? (
                  <p className="text-xs text-[#788394]">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-[#E2E6ED]">
                    {userNotifications.slice(0, 4).map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[#071F45]">
                            {n.category} · {n.title}
                          </div>
                          <div className="text-xs text-[#39465A] mt-0.5">{n.body}</div>
                        </div>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className="text-[11px] font-medium text-[#C6A04A] hover:underline whitespace-nowrap shrink-0"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PORTFOLIO & LISTED EQUITIES */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#071F45]">
                    Consolidated Portfolio Holdings (DEMO)
                  </h2>
                  <p className="text-xs text-[#788394]">
                    Equities, fixed-income debentures, sovereign bonds, and mutual funds
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownloadCsv('holdings')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded hover:bg-[#071F45] hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Export Holdings CSV
                </button>
              </div>

              {userHoldings.length === 0 ? (
                <div className="p-8 text-center border border-[#E2E6ED] rounded bg-[#F8F8F5]">
                  <p className="text-sm text-[#071F45] font-medium">No holdings recorded yet.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('marketplace')}
                    className="mt-3 px-4 py-2 bg-[#071F45] text-white text-xs font-semibold rounded"
                  >
                    Browse Marketplace
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E6ED] text-[#788394]">
                        <th className="py-2.5 pr-4 font-semibold">Instrument</th>
                        <th className="py-2.5 pr-4 font-semibold">Asset Class</th>
                        <th className="py-2.5 pr-4 font-semibold text-right">Units</th>
                        <th className="py-2.5 pr-4 font-semibold text-right">Avg Cost</th>
                        <th className="py-2.5 pr-4 font-semibold text-right">Current Price</th>
                        <th className="py-2.5 pr-4 font-semibold text-right">Market Value</th>
                        <th className="py-2.5 font-semibold text-right">Unrealized P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6ED]">
                      {userHoldings.map((h) => {
                        const val = h.quantity * h.currentPriceNpr;
                        const pnl = h.quantity * (h.currentPriceNpr - h.avgCostNpr);
                        return (
                          <tr key={h.id} className="hover:bg-[#F8F8F5]">
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[#071F45]">{h.symbol}</div>
                              <div className="text-[#788394]">{h.name}</div>
                            </td>
                            <td className="py-3 pr-4 text-[#39465A]">
                              {h.assetClass}
                              {h.maturityDate && (
                                <div className="text-[11px] font-mono-num text-[#788394]">
                                  Mat: {h.maturityDate}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono-num">{h.quantity}</td>
                            <td className="py-3 pr-4 text-right font-mono-num">
                              {h.avgCostNpr.toFixed(2)}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono-num">
                              {h.currentPriceNpr.toFixed(2)}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono-num font-semibold text-[#071F45]">
                              {formatNpr(val)}
                            </td>
                            <td
                              className={`py-3 text-right font-mono-num font-semibold ${
                                pnl >= 0 ? 'text-[#24865B]' : 'text-[#C74646]'
                              }`}
                            >
                              {pnl >= 0 ? '+' : ''}
                              {formatNpr(pnl)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Listed Securities & Watchlist (NEPSE DEMO) */}
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#071F45]">
                    NEPSE Listed Equities Directory & Watchlist (DEMO)
                  </h2>
                  <p className="text-xs text-[#788394]">
                    Research & watchlist tracking only. Live secondary brokerage orders require an
                    authorized NEPSE broker integration.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E6ED] text-[#788394]">
                      <th className="py-2.5 pr-4 font-semibold">Watch</th>
                      <th className="py-2.5 pr-4 font-semibold">Company</th>
                      <th className="py-2.5 pr-4 font-semibold">Sector</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">LTP (NPR)</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Change %</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">P/E Ratio</th>
                      <th className="py-2.5 font-semibold text-right">Div. Yield</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6ED]">
                    {nepseTickers.map((t) => {
                      const watched = watchlistSymbols.includes(t.symbol);
                      return (
                        <tr key={t.symbol} className="hover:bg-[#F8F8F5]">
                          <td className="py-2.5 pr-4">
                            <button
                              type="button"
                              aria-label={`Toggle watchlist for ${t.symbol}`}
                              onClick={() => toggleWatchlist(t.symbol)}
                              className={`p-1 rounded ${
                                watched ? 'text-[#C6A04A]' : 'text-[#788394]'
                              }`}
                            >
                              <Star className="w-4 h-4" fill={watched ? '#C6A04A' : 'none'} />
                            </button>
                          </td>
                          <td className="py-2.5 pr-4">
                            <div className="font-mono-num font-semibold text-[#071F45]">
                              {t.symbol}
                            </div>
                            <div className="text-[#788394]">{t.name}</div>
                          </td>
                          <td className="py-2.5 pr-4 text-[#39465A]">{t.sector}</td>
                          <td className="py-2.5 pr-4 text-right font-mono-num font-semibold text-[#071F45]">
                            {t.ltpNpr.toFixed(2)}
                          </td>
                          <td
                            className={`py-2.5 pr-4 text-right font-mono-num font-semibold ${
                              t.changePct >= 0 ? 'text-[#24865B]' : 'text-[#C74646]'
                            }`}
                          >
                            {t.changePct >= 0 ? '+' : ''}
                            {t.changePct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono-num">
                            {t.peRatio.toFixed(1)}x
                          </td>
                          <td className="py-2.5 text-right font-mono-num">
                            {t.dividendYieldPct.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MARKETPLACE, IPO, PRE-IPO, FIXED INCOME & MUTUAL FUNDS */}
        {activeTab === 'marketplace' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
              <h2 className="font-display text-xl font-semibold text-[#071F45]">
                Investment Marketplace & Primary Issues (DEMO)
              </h2>
              <p className="text-xs text-[#788394] mt-1 mb-4">
                Submit investment instructions, evaluate Pre-IPO placements under NDA, or test
                sandbox payments via ConnectIPS / Fonepay / eSewa / Khalti (DEMO).
              </p>

              <div className="flex flex-wrap gap-1.5 mb-5 p-1.5 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                {[
                  'All',
                  'Open IPO',
                  'Upcoming IPO',
                  'Pre-IPO',
                  'Government Security',
                  'Debenture & Bond',
                  'Mutual Fund',
                  'Rights Share',
                ].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setMarketFilter(c)}
                    className={`px-3 py-1.5 text-xs font-medium rounded ${
                      marketFilter === c ? 'bg-[#071F45] text-white' : 'text-[#39465A]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products
                  .filter((p) => p.status !== 'Unpublished')
                  .filter((p) => marketFilter === 'All' || p.category === marketFilter)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="border border-[#E2E6ED] rounded-lg p-4 bg-[#F8F8F5] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex justify-between text-xs text-[#788394] mb-1">
                          <span>
                            {p.category} · {p.status}
                          </span>
                          <span className="font-mono-num font-semibold text-[#071F45]">
                            {p.symbol}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-[#071F45]">
                          {p.title}
                        </h3>
                        <p className="text-xs text-[#39465A] mt-1">{p.summary}</p>
                      </div>
                      <div className="pt-3 border-t border-[#E2E6ED] flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="text-[#788394]">Min: </span>
                          <span className="font-mono-num font-semibold text-[#071F45]">
                            {formatNpr(p.minInvestmentNpr)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={p.status === 'Closed' || p.status === 'Upcoming'}
                          onClick={() => openApplicationDrawer(p)}
                          className="px-4 py-2 bg-[#071F45] text-white text-xs font-semibold rounded hover:bg-[#0A2852] disabled:opacity-45"
                        >
                          {p.status === 'Closed'
                            ? 'Issue Closed'
                            : p.status === 'Upcoming'
                              ? 'Opens ' + p.openingDate
                              : p.category === 'Pre-IPO'
                                ? 'Request Data Room / IOI'
                                : 'Apply / Instruct'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Application History & 11-Status Tracker */}
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
              <h3 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                Investment Application History
              </h3>
              {userApps.length === 0 ? (
                <p className="text-xs text-[#788394]">No applications submitted yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E6ED] text-[#788394]">
                        <th className="py-2 pr-4 font-semibold">Ref ID</th>
                        <th className="py-2 pr-4 font-semibold">Product</th>
                        <th className="py-2 pr-4 font-semibold text-right">Units</th>
                        <th className="py-2 pr-4 font-semibold text-right">Amount</th>
                        <th className="py-2 pr-4 font-semibold">Status</th>
                        <th className="py-2 font-semibold">Payment Ref (DEMO)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6ED]">
                      {userApps.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2.5 pr-4 font-mono-num text-[#071F45]">{a.id}</td>
                          <td className="py-2.5 pr-4 font-medium text-[#071F45]">
                            {a.productTitle}
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono-num">{a.quantity}</td>
                          <td className="py-2.5 pr-4 text-right font-mono-num">
                            {formatNpr(a.amountNpr)}
                          </td>
                          <td className="py-2.5 pr-4 font-semibold text-[#071F45]">{a.status}</td>
                          <td className="py-2.5 font-mono-num text-[#788394]">
                            {a.paymentReference || 'Awaiting Settlement'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: DIGITAL KYC MODULE */}
        {activeTab === 'kyc' && (
          <div className="bg-white border border-[#E2E6ED] rounded-lg p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E6ED] pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#071F45]">
                  Digital KYC & Regulatory Onboarding ({activeInvestor.investorType.toUpperCase()})
                </h2>
                <p className="text-xs text-[#788394] mt-1">
                  Uploaded documents are access-restricted and verified manually by a Compliance/KYC
                  Officer. Automated extraction is never claimed without a verified provider.
                </p>
              </div>
              <div className="text-xs font-mono-num font-semibold text-[#071F45]">
                Status: {activeInvestor.kycStatus}
              </div>
            </div>

            {kycFeedback && (
              <div className="p-3.5 bg-[#24865B]/10 border border-[#24865B]/30 rounded text-xs text-[#24865B] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> {kycFeedback}
              </div>
            )}
            {kycError && (
              <div className="p-3.5 bg-[#C74646]/10 border border-[#C74646]/30 rounded text-xs text-[#C74646] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {kycError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label htmlFor="kyc-legal" className="block font-semibold text-[#071F45] mb-1">
                  {activeInvestor.investorType === 'corporate'
                    ? 'Registered Company Name *'
                    : 'Full Legal Name *'}
                </label>
                <input
                  id="kyc-legal"
                  type="text"
                  value={kycLegalName}
                  onChange={(e) => setKycLegalName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-dob" className="block font-semibold text-[#071F45] mb-1">
                  {activeInvestor.investorType === 'corporate'
                    ? 'Incorporation Date *'
                    : 'Date of Birth *'}
                </label>
                <input
                  id="kyc-dob"
                  type="date"
                  value={kycDob}
                  onChange={(e) => setKycDob(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-nat" className="block font-semibold text-[#071F45] mb-1">
                  Nationality / Country *
                </label>
                <input
                  id="kyc-nat"
                  type="text"
                  value={kycNationality}
                  onChange={(e) => setKycNationality(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-cit" className="block font-semibold text-[#071F45] mb-1">
                  {activeInvestor.investorType === 'corporate'
                    ? 'Company Registration No. *'
                    : 'Citizenship / Passport No. *'}
                </label>
                <input
                  id="kyc-cit"
                  type="text"
                  value={kycCitOrReg}
                  onChange={(e) => setKycCitOrReg(e.target.value)}
                  placeholder="e.g., 27-01-74-09123"
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="kyc-pan" className="block font-semibold text-[#071F45] mb-1">
                  PAN / VAT Number *
                </label>
                <input
                  id="kyc-pan"
                  type="text"
                  value={kycTaxId}
                  onChange={(e) => setKycTaxId(e.target.value)}
                  placeholder="9-digit IRD PAN"
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="kyc-occ" className="block font-semibold text-[#071F45] mb-1">
                  {activeInvestor.investorType === 'corporate'
                    ? 'Business Nature / Sector'
                    : 'Occupation'}
                </label>
                <input
                  id="kyc-occ"
                  type="text"
                  value={kycOccupation}
                  onChange={(e) => setKycOccupation(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-emp" className="block font-semibold text-[#071F45] mb-1">
                  {activeInvestor.investorType === 'corporate'
                    ? 'Directors & Beneficial Owners (UBOs)'
                    : 'Employer / Business Name'}
                </label>
                <input
                  id="kyc-emp"
                  type="text"
                  value={kycEmployer}
                  onChange={(e) => setKycEmployer(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-sof" className="block font-semibold text-[#071F45] mb-1">
                  Source of Funds *
                </label>
                <input
                  id="kyc-sof"
                  type="text"
                  value={kycSourceFunds}
                  onChange={(e) => setKycSourceFunds(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-risk" className="block font-semibold text-[#071F45] mb-1">
                  Risk Appetite
                </label>
                <select
                  id="kyc-risk"
                  value={kycRisk}
                  onChange={(e) => setKycRisk(e.target.value as KycSubmission['riskAppetite'])}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm bg-white"
                >
                  <option value="Conservative">Conservative</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Growth">Growth</option>
                  <option value="Aggressive">Aggressive</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="kyc-res" className="block font-semibold text-[#071F45] mb-1">
                  Residential / Registered Address *
                </label>
                <input
                  id="kyc-res"
                  type="text"
                  value={kycResAddr}
                  onChange={(e) => setKycResAddr(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
              <div>
                <label htmlFor="kyc-perm" className="block font-semibold text-[#071F45] mb-1">
                  Permanent Address
                </label>
                <input
                  id="kyc-perm"
                  type="text"
                  value={kycPermAddr}
                  onChange={(e) => setKycPermAddr(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                />
              </div>
            </div>

            {/* Secure Document Upload Staging */}
            <div className="p-4 bg-[#F8F8F5] border border-[#E2E6ED] rounded-lg space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#071F45]">
                    Supporting KYC Document Uploads (PDF / JPEG / PNG, Max 5 MB)
                  </h3>
                  <p className="text-[11px] text-[#788394]">
                    Citizenship, PAN certificate, Bank verification, or Corporate Board Resolution
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Document Category"
                    value={kycDocLabel}
                    onChange={(e) => setKycDocLabel(e.target.value)}
                    className="px-2.5 py-1.5 border border-[#E2E6ED] rounded text-xs bg-white"
                  >
                    <option>Citizenship Certificate</option>
                    <option>PAN Certificate</option>
                    <option>Passport</option>
                    <option>Recent Photograph</option>
                    <option>Specimen Signature</option>
                    <option>Bank Account Verification</option>
                    <option>Board Resolution &amp; MoA/AoA</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#071F45] text-white text-xs font-medium rounded cursor-pointer hover:bg-[#0A2852]">
                    <Upload className="w-3.5 h-3.5" /> Attach File
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleKycFileSelect}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {kycDocs.length === 0 ? (
                <p className="text-xs text-[#788394]">No documents attached yet.</p>
              ) : (
                <div className="divide-y divide-[#E2E6ED] bg-white border border-[#E2E6ED] rounded">
                  {kycDocs.map((d) => (
                    <div key={d.id} className="px-3 py-2 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#071F45]">{d.label}</span>
                        <span className="text-[#788394] ml-2 font-mono-num">
                          {d.fileName} ({d.fileSizeKb} KB)
                        </span>
                      </div>
                      <span className="text-[#39465A]">{d.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => void handleSaveKyc(false)}
                className="px-4 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded hover:bg-[#F8F8F5]"
              >
                Save KYC Draft
              </button>
              <button
                type="button"
                onClick={() => void handleSaveKyc(true)}
                className="px-5 py-2 bg-[#C6A04A] text-[#071F45] text-xs font-semibold rounded hover:bg-[#E4C77C]"
              >
                Submit KYC for Compliance Review
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: WEALTH CALCULATORS */}
        {activeTab === 'calculators' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#071F45]">
                  SIP, Retirement & Inflation-Adjusted Wealth Planner
                </h2>
                <p className="text-xs text-[#788394]">
                  Illustrative mathematical projections only — never guaranteed outcomes.
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#071F45] mb-1">
                      Monthly SIP (NPR)
                    </label>
                    <input
                      type="number"
                      value={calcMonthly}
                      onChange={(e) => setCalcMonthly(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#071F45] mb-1">
                      Lump-Sum Initial (NPR)
                    </label>
                    <input
                      type="number"
                      value={calcLump}
                      onChange={(e) => setCalcLump(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Return %</label>
                      <input
                        type="number"
                        step="0.5"
                        value={calcReturn}
                        onChange={(e) => setCalcReturn(Number(e.target.value))}
                        className="w-full px-2 py-1.5 border border-[#E2E6ED] rounded font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Inflation %</label>
                      <input
                        type="number"
                        step="0.5"
                        value={calcInflation}
                        onChange={(e) => setCalcInflation(Number(e.target.value))}
                        className="w-full px-2 py-1.5 border border-[#E2E6ED] rounded font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Years</label>
                      <input
                        type="number"
                        value={calcYears}
                        onChange={(e) => setCalcYears(Number(e.target.value))}
                        className="w-full px-2 py-1.5 border border-[#E2E6ED] rounded font-mono-num"
                      />
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                    <div className="text-[#788394]">Estimated Future Value</div>
                    <div className="font-mono-num text-lg font-semibold text-[#071F45]">
                      {formatNpr(sipResult.finalNominalNpr)}
                    </div>
                    <div className="text-[11px] text-[#24865B] mt-1 font-mono-num">
                      Real Value (Inflation Adj.): {formatNpr(sipResult.finalRealNpr)}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sipResult.series}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E6ED" />
                      <XAxis dataKey="year" tickFormatter={(v) => `Y${v}`} fontSize={12} />
                      <YAxis tickFormatter={(v) => `${Math.round(v / 100000)}L`} fontSize={12} />
                      <Tooltip formatter={(v: unknown) => formatNpr(Number(v))} />
                      <Area
                        type="monotone"
                        dataKey="projectedValueNpr"
                        name="Nominal Corpus"
                        stroke="#071F45"
                        fill="#071F45"
                        fillOpacity={0.14}
                      />
                      <Area
                        type="monotone"
                        dataKey="inflationAdjustedValueNpr"
                        name="Real Value"
                        stroke="#C6A04A"
                        fill="#C6A04A"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Fixed Income Coupon & Maturity Calculator */}
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-6">
              <h3 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                Fixed-Income Debenture & Bond Maturity Estimator
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs mb-4">
                <div>
                  <label className="block font-semibold text-[#071F45] mb-1">Principal (NPR)</label>
                  <input
                    type="number"
                    value={bondPrincipal}
                    onChange={(e) => setBondPrincipal(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#071F45] mb-1">
                    Annual Coupon Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    value={bondCoupon}
                    onChange={(e) => setBondCoupon(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#071F45] mb-1">Tenure (Years)</label>
                  <input
                    type="number"
                    value={bondYears}
                    onChange={(e) => setBondYears(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                  <div className="text-[#788394]">Semi-Annual Coupon (Gross)</div>
                  <div className="font-mono-num text-base font-semibold text-[#071F45]">
                    {formatNpr(bondResult.periodicCouponNpr)}
                  </div>
                </div>
                <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                  <div className="text-[#788394]">Total Cumulative Coupon Income</div>
                  <div className="font-mono-num text-base font-semibold text-[#24865B]">
                    {formatNpr(bondResult.totalCouponIncomeNpr)}
                  </div>
                </div>
                <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                  <div className="text-[#788394]">Total Maturity Proceeds (Pre-Tax)</div>
                  <div className="font-mono-num text-base font-semibold text-[#071F45]">
                    {formatNpr(bondResult.totalMaturityProceedsNpr)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: STATEMENTS & REPORTING */}
        {activeTab === 'statements' && (
          <div className="bg-white border border-[#E2E6ED] rounded-lg p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E6ED] pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#071F45]">
                  Investment Statements & Ledger Reporting
                </h2>
                <p className="text-xs text-[#788394]">
                  Generated directly from authorized investor records. Export CSV or print official
                  statement layout.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#071F45] text-white text-xs font-semibold rounded no-print"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF Statement
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 no-print">
              <div className="p-4 border border-[#E2E6ED] rounded-lg bg-[#F8F8F5] flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#071F45]">
                    Consolidated Portfolio Statement
                  </h3>
                  <p className="text-xs text-[#788394] mt-1">
                    Holdings, average cost basis, market valuation, and unrealized gain/loss.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownloadCsv('holdings')}
                  className="inline-flex items-center justify-center gap-1.5 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded bg-white hover:bg-[#071F45] hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Download CSV
                </button>
              </div>

              <div className="p-4 border border-[#E2E6ED] rounded-lg bg-[#F8F8F5] flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#071F45]">
                    Double-Entry Transaction Ledger
                  </h3>
                  <p className="text-xs text-[#788394] mt-1">
                    Auditable debit/credit postings, sandbox payment references, and refunds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownloadCsv('ledger')}
                  className="inline-flex items-center justify-center gap-1.5 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded bg-white hover:bg-[#071F45] hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Download CSV
                </button>
              </div>

              <div className="p-4 border border-[#E2E6ED] rounded-lg bg-[#F8F8F5] flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#071F45]">
                    Investment Application Confirmation
                  </h3>
                  <p className="text-xs text-[#788394] mt-1">
                    Complete IPO, Debenture, Mutual Fund, and Pre-IPO instruction log.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownloadCsv('applications')}
                  className="inline-flex items-center justify-center gap-1.5 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded bg-white hover:bg-[#071F45] hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Download CSV
                </button>
              </div>
            </div>

            {/* Printable Ledger Preview */}
            <div>
              <h3 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                Verified Ledger Postings ({userLedger.length})
              </h3>
              {userLedger.length === 0 ? (
                <p className="text-xs text-[#788394]">No ledger postings recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E6ED] text-[#788394]">
                        <th className="py-2 pr-4 font-semibold">Reference</th>
                        <th className="py-2 pr-4 font-semibold">Debit Account</th>
                        <th className="py-2 pr-4 font-semibold">Credit Account</th>
                        <th className="py-2 pr-4 font-semibold text-right">Amount</th>
                        <th className="py-2 font-semibold">Channel</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6ED]">
                      {userLedger.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2.5 pr-4 font-mono-num text-[#071F45]">
                            {l.referenceId}
                          </td>
                          <td className="py-2.5 pr-4">{l.debitAccount}</td>
                          <td className="py-2.5 pr-4">{l.creditAccount}</td>
                          <td className="py-2.5 pr-4 text-right font-mono-num font-semibold text-[#071F45]">
                            {formatNpr(l.amountNpr)}
                          </td>
                          <td className="py-2.5 text-[#788394]">{l.channel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: NOTIFICATIONS & CUSTOMER SUPPORT */}
        {activeTab === 'support' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#071F45]">
                  Notification Preferences
                </h2>
                <div className="space-y-2.5 text-xs">
                  <label className="flex items-center justify-between">
                    <span>In-App Portal Alerts (KYC, Allotments, Maturities)</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs.inApp}
                      onChange={(e) => setNotifPrefs((p) => ({ ...p, inApp: e.target.checked }))}
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Email Confirmations</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs.email}
                      onChange={(e) => setNotifPrefs((p) => ({ ...p, email: e.target.checked }))}
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>SMS Alerts (Requires Live SMS Gateway)</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs.smsDemo}
                      onChange={(e) => setNotifPrefs((p) => ({ ...p, smsDemo: e.target.checked }))}
                    />
                  </label>
                </div>
              </div>

              <form
                onSubmit={handleSubmitTicket}
                className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-3"
              >
                <h2 className="font-display text-lg font-semibold text-[#071F45]">
                  Open Support Ticket
                </h2>
                {ticketSaved && (
                  <p className="text-xs text-[#24865B] font-medium">
                    Support ticket assigned to {activeInvestor.relationshipManager}.
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#071F45] mb-1">
                    Category
                  </label>
                  <select
                    value={ticketCat}
                    onChange={(e) => setTicketCat(e.target.value as SupportTicket['category'])}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-xs bg-white"
                  >
                    <option>General Advisory</option>
                    <option>KYC &amp; Onboarding</option>
                    <option>Investment Application</option>
                    <option>Payment &amp; Reconciliation</option>
                    <option>Portfolio &amp; Statements</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#071F45] mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={ticketSubj}
                    onChange={(e) => setTicketSubj(e.target.value)}
                    placeholder="Brief summary"
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#071F45] mb-1">
                    Message
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={ticketMsg}
                    onChange={(e) => setTicketMsg(e.target.value)}
                    placeholder="Describe your request..."
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-[#071F45] text-white text-xs font-semibold rounded"
                >
                  Submit Support Ticket
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#071F45]">
                Support Tickets & Relationship Manager Replies
              </h2>
              {userTickets.length === 0 ? (
                <p className="text-xs text-[#788394]">No support tickets opened yet.</p>
              ) : (
                <div className="space-y-3">
                  {userTickets.map((t) => (
                    <div key={t.id} className="p-4 border border-[#E2E6ED] rounded bg-[#F8F8F5] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-num text-[#788394]">
                          {t.id} · {t.category}
                        </span>
                        <span className="font-semibold text-[#071F45]">{t.status}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#071F45]">{t.subject}</h3>
                      <p className="text-xs text-[#39465A]">{t.message}</p>
                      {t.adminReply && (
                        <div className="p-3 bg-white border border-[#E2E6ED] rounded text-xs">
                          <span className="font-semibold text-[#24865B]">RM Reply: </span>
                          {t.adminReply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* INVESTMENT APPLICATION & SANDBOX PAYMENT DRAWER */}
      {applyProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#071F45]/60 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E6ED] pb-3">
              <div>
                <p className="text-xs font-semibold text-[#C6A04A]">
                  {applyProduct.category} · {applyProduct.symbol}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#071F45]">
                  {applyProduct.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close application modal"
                onClick={() => setApplyProduct(null)}
                className="p-1 text-[#788394] hover:text-[#071F45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {applyFeedback && (
              <div
                className={`p-3 rounded text-xs border ${
                  applyFeedback.type === 'ok'
                    ? 'bg-[#24865B]/10 border-[#24865B]/30 text-[#24865B]'
                    : 'bg-[#C74646]/10 border-[#C74646]/30 text-[#C74646]'
                }`}
              >
                {applyFeedback.text}
              </div>
            )}

            <form onSubmit={handleConfirmApplication} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                <div>
                  <span className="text-[#788394] block">Unit Offer Price</span>
                  <span className="font-mono-num font-semibold text-[#071F45]">
                    {formatNpr(applyProduct.offerPriceNpr)}
                  </span>
                </div>
                <div>
                  <span className="text-[#788394] block">Minimum Units</span>
                  <span className="font-mono-num font-semibold text-[#071F45]">
                    {applyProduct.minUnits} units
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="apply-units" className="block font-semibold text-[#071F45] mb-1">
                  Application Quantity (Units)
                </label>
                <input
                  id="apply-units"
                  type="number"
                  min={applyProduct.minUnits}
                  value={applyUnits}
                  onChange={(e) => setApplyUnits(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm font-mono-num"
                />
                <div className="mt-1.5 flex justify-between text-[#39465A]">
                  <span>Estimated Subscription Amount:</span>
                  <strong className="font-mono-num text-[#071F45]">
                    {formatNpr(applyUnits * applyProduct.offerPriceNpr)}
                  </strong>
                </div>
              </div>

              {applyProduct.category !== 'Pre-IPO' ? (
                <div className="p-3.5 bg-[#F8F8F5] border border-[#E2E6ED] rounded space-y-2.5">
                  <label className="flex items-center gap-2 font-semibold text-[#071F45]">
                    <input
                      type="checkbox"
                      checked={payWithSandbox}
                      onChange={(e) => setPayWithSandbox(e.target.checked)}
                    />
                    <CreditCard className="w-4 h-4 text-[#C6A04A]" />
                    Process Server-Verified DEMO Sandbox Payment Now
                  </label>
                  {payWithSandbox && (
                    <div>
                      <label className="block text-[11px] text-[#788394] mb-1">
                        Select Nepal Payment Adapter (DEMO Sandbox — No Real Funds Transferred)
                      </label>
                      <select
                        value={paymentChannel}
                        onChange={(e) => setPaymentChannel(e.target.value as PaymentChannel)}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-xs bg-white"
                      >
                        <option value="ConnectIPS">ConnectIPS (DEMO Sandbox)</option>
                        <option value="Fonepay">Fonepay QR (DEMO Sandbox)</option>
                        <option value="eSewa">eSewa Wallet (DEMO Sandbox)</option>
                        <option value="Khalti">Khalti Digital Wallet (DEMO Sandbox)</option>
                        <option value="Bank Transfer">Authorized Bank C-ASBA / RTGS (DEMO)</option>
                      </select>
                    </div>
                  )}
                </div>
              ) : (
                <label className="flex items-start gap-2 p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded text-[#071F45]">
                  <input
                    type="checkbox"
                    checked={ndaAck}
                    onChange={(e) => setNdaAck(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I accept the Confidentiality Agreement (NDA) and understand that Pre-IPO
                    investments are illiquid private placements with no promise of future listing or
                    guaranteed appreciation.
                  </span>
                </label>
              )}

              <div className="p-3 bg-[#D99A32]/10 border border-[#D99A32]/30 rounded text-[#071F45]">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={disclosureAck}
                    onChange={(e) => setDisclosureAck(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I have read the offer summary and disclosures ({applyProduct.disclosures}). I
                    understand this records an instruction inside the DEMO environment and does not
                    execute a live exchange order.
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyProduct(null)}
                  className="px-4 py-2 border border-[#E2E6ED] rounded text-[#39465A]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={applyBusy}
                  className="px-5 py-2 bg-[#071F45] text-white font-semibold rounded hover:bg-[#0A2852] disabled:opacity-50"
                >
                  {applyBusy ? 'Verifying...' : 'Confirm Investment Instruction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
