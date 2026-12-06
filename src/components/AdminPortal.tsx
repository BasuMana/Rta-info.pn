import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  Layers,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { formatNpr, verifyLedgerIntegrity } from '../lib/financial';
import { ADMIN_ROLES, getRolePermissions, hasAdminPermission } from '../lib/rbac';
import type {
  AdminRole,
  ApplicationStatus,
  InvestmentProduct,
  KycStatus,
  ProductCategory,
  ProductStatus,
  RegulatoryLicenseGate,
  ResearchArticle,
  RiskCategory,
} from '../lib/types';

type AdminTab =
  | 'overview'
  | 'kyc'
  | 'products'
  | 'applications'
  | 'ledger'
  | 'compliance'
  | 'cms';

export function AdminPortal() {
  const {
    session,
    setDemoAdminRole,
    investors,
    kycSubmissions,
    products,
    applications,
    ledgerEntries,
    enquiries,
    tickets,
    auditLogs,
    regulatoryGates,
    cmsContent,
    reviewKyc,
    createOrUpdateProduct,
    updateApplicationStatus,
    updateCmsContent,
    publishResearchArticle,
    updateEnquiryStatus,
    replySupportTicket,
    updateRegulatoryGate,
    setEnvironment,
  } = usePlatform();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [investorSearch, setInvestorSearch] = useState('');
  const [kycComments, setKycComments] = useState<Record<string, string>>({});
  const [kycAmlStates, setKycAmlStates] = useState<Record<string, 'Pending External Provider' | 'Manual Cleared (DEMO)' | 'Escalated'>>({});
  const [adminToast, setAdminToast] = useState<string | null>(null);

  // New Product Form
  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdSymbol, setNewProdSymbol] = useState('');
  const [newProdIssuer, setNewProdIssuer] = useState('');
  const [newProdCat, setNewProdCat] = useState<ProductCategory>('Open IPO');
  const [newProdPrice, setNewProdPrice] = useState(100);
  const [newProdMin, setNewProdMin] = useState(1000);
  const [newProdRisk, setNewProdRisk] = useState<RiskCategory>('Moderate');

  // CMS Form
  const [cmsAnnouncement, setCmsAnnouncement] = useState(cmsContent.announcementText);
  const [cmsHeadline, setCmsHeadline] = useState(cmsContent.heroHeadline);
  const [cmsSubheadline, setCmsSubheadline] = useState(cmsContent.heroSubheadline);

  // Research Form
  const [resTitle, setResTitle] = useState('');
  const [resCat, setResCat] = useState<ResearchArticle['category']>('NEPSE Market Commentary');
  const [resSummary, setResSummary] = useState('');
  const [resAuthor, setResAuthor] = useState('Ṛta Wealth Research Desk');

  // Support reply drafts
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  const role = session.adminRole;
  const permissions = getRolePermissions(role);

  const ledgerCheck = useMemo(() => verifyLedgerIntegrity(ledgerEntries), [ledgerEntries]);

  const notify = (msg: string) => {
    setAdminToast(msg);
    setTimeout(() => setAdminToast(null), 4000);
  };

  if (!session.isAdminVerified && session.mode !== 'demo-admin') {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white border border-[#E2E6ED] rounded-lg p-8 text-center">
        <Lock className="w-8 h-8 text-[#C74646] mx-auto mb-3" />
        <h2 className="font-display text-2xl text-[#071F45] mb-2">
          Restricted Administration Portal
        </h2>
        <p className="text-sm text-[#39465A] mb-5">
          This area requires authorized internal staff privileges or DEMO Administration Sandbox
          access.
        </p>
        <button
          type="button"
          onClick={() => setEnvironment('public')}
          className="px-4 py-2 bg-[#071F45] text-white text-sm rounded"
        >
          Return to Public Website
        </button>
      </div>
    );
  }

  const kycPendingCount = kycSubmissions.filter((k) =>
    ['Submitted', 'Under Review', 'Additional Information Required'].includes(k.status)
  ).length;
  const kycApprovedCount = kycSubmissions.filter((k) => k.status === 'Approved').length;
  const pendingAppsCount = applications.filter((a) =>
    ['Draft', 'Submitted', 'Awaiting Payment', 'Payment Pending', 'Payment Confirmed', 'Under Processing'].includes(a.status)
  ).length;

  const filteredKyc = kycSubmissions.filter((k) => {
    if (!investorSearch.trim()) return true;
    const q = investorSearch.toLowerCase();
    return (
      k.legalName.toLowerCase().includes(q) ||
      k.taxId.toLowerCase().includes(q) ||
      k.status.toLowerCase().includes(q)
    );
  });

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAdminPermission(role, 'manage_products')) {
      notify('Current RBAC role lacks manage_products permission.');
      return;
    }
    if (newProdTitle.trim().length < 3 || newProdIssuer.trim().length < 2) return;

    const prod: InvestmentProduct = {
      id: `prod-${Date.now().toString(36)}`,
      title: `${newProdTitle.trim()} (DEMO)`,
      symbol: newProdSymbol.trim().toUpperCase() || 'NEW-DEMO',
      issuer: newProdIssuer.trim(),
      sector: 'Multi-Sector',
      category: newProdCat,
      status: 'Open',
      offerPriceNpr: newProdPrice,
      minInvestmentNpr: newProdMin,
      minUnits: Math.max(1, Math.round(newProdMin / Math.max(1, newProdPrice))),
      issueSizeNpr: newProdMin * 500,
      openingDate: '2026-12-06',
      closingDate: '2026-12-28',
      tenure: 'Configurable',
      returnTypeNote: 'Admin-created DEMO offering.',
      riskCategory: newProdRisk,
      eligibility: 'KYC Approved Investors',
      summary: `${newProdTitle.trim()} created via Administration Product Manager.`,
      thesis: 'Configured in Administration Portal.',
      riskFactors: ['Market & liquidity risk applies per SEBON disclosures.'],
      disclosures: 'DEMO ADMIN PRODUCT — Not a live public offering.',
      applicationProcess: 'Submit via Investor Portal Marketplace.',
      documentTitles: ['Admin Summary Sheet (DEMO)'],
      requiresKycApproved: true,
      isDemo: true,
    };

    await createOrUpdateProduct(prod);
    setNewProdTitle('');
    setNewProdSymbol('');
    setNewProdIssuer('');
    notify(`Created and published "${prod.title}".`);
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAdminPermission(role, 'manage_cms')) {
      notify('Current RBAC role lacks manage_cms permission.');
      return;
    }
    await updateCmsContent({
      ...cmsContent,
      announcementText: cmsAnnouncement.trim(),
      heroHeadline: cmsHeadline.trim(),
      heroSubheadline: cmsSubheadline.trim(),
    });
    notify('Public website CMS content updated immediately.');
  };

  const handlePublishResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAdminPermission(role, 'publish_research')) {
      notify('Current RBAC role lacks publish_research permission.');
      return;
    }
    if (resTitle.trim().length < 4 || resSummary.trim().length < 10) return;
    await publishResearchArticle({
      title: resTitle.trim(),
      category: resCat,
      summary: resSummary.trim(),
      body: resSummary.trim(),
      author: resAuthor.trim(),
      publishedDate: new Date().toISOString().slice(0, 10),
      readTime: '4 min read',
      hasPdfReport: false,
    });
    setResTitle('');
    setResSummary('');
    notify('Published new Research & Market Insights briefing.');
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F8F8F5] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-[#071F45] text-white shrink-0 border-r border-[#123A68]">
        <div className="p-5 border-b border-[#123A68] space-y-2">
          <p className="text-[11px] font-mono-num text-[#E4C77C]">
            ADMINISTRATION &amp; COMPLIANCE
          </p>
          <p className="font-display text-lg font-semibold">Ṛta Operations Desk</p>
          <div>
            <label htmlFor="rbac-role-select" className="block text-[11px] text-white/70 mb-1">
              Active RBAC Role ({permissions.length} permissions)
            </label>
            <select
              id="rbac-role-select"
              value={role}
              onChange={(e) => setDemoAdminRole(e.target.value as AdminRole)}
              className="w-full px-2.5 py-1.5 bg-[#0A2852] border border-[#123A68] rounded text-xs text-white"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav aria-label="Administration Portal Navigation" className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {[
            { id: 'overview' as const, label: 'Overview & KPIs', icon: Layers, perm: 'view_overview' as const },
            { id: 'kyc' as const, label: `KYC & Investors (${kycPendingCount})`, icon: Users, perm: 'review_kyc' as const },
            { id: 'products' as const, label: 'Product Catalog', icon: Plus, perm: 'manage_products' as const },
            { id: 'applications' as const, label: `Applications (${pendingAppsCount})`, icon: ClipboardCheck, perm: 'manage_applications' as const },
            { id: 'ledger' as const, label: 'Financial Ledger', icon: FileSpreadsheet, perm: 'manage_ledger' as const },
            { id: 'compliance' as const, label: 'Compliance & Audit', icon: Shield, perm: 'manage_compliance' as const },
            { id: 'cms' as const, label: 'CMS, Research & Desk', icon: Globe, perm: 'manage_cms' as const },
          ].map((item) => {
            const Icon = item.icon;
            const allowed = hasAdminPermission(role, item.perm);
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#C6A04A] text-[#071F45] font-semibold'
                    : allowed
                      ? 'text-white/85 hover:bg-[#123A68]'
                      : 'text-white/40 hover:bg-[#0A2852]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {!allowed && <Lock className="w-3 h-3 shrink-0" />}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
        {adminToast && (
          <div className="p-3.5 bg-[#24865B]/10 border border-[#24865B]/40 rounded text-xs text-[#24865B] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {adminToast}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#071F45]">
                Operations &amp; Compliance Control Center
              </h1>
              <p className="text-xs text-[#788394] mt-1">
                Active Persona: <strong>{role}</strong> · Least-privilege RBAC enforced across all
                modules
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Registered Investors', val: investors.length, sub: 'Individual & Corporate' },
                { label: 'KYC Pending Review', val: kycPendingCount, sub: `${kycApprovedCount} Approved` },
                { label: 'Investment Applications', val: applications.length, sub: `${pendingAppsCount} Active` },
                { label: 'Catalog Products', val: products.length, sub: `${products.filter((p) => p.status === 'Open' || p.status === 'Published').length} Active` },
                { label: 'Ledger Volume (DEMO)', val: formatNpr(ledgerCheck.totalVolumeNpr), sub: ledgerCheck.balanced ? 'Balanced Double-Entry' : 'Check Variance' },
                { label: 'Public Enquiries', val: enquiries.length, sub: `${enquiries.filter((e) => e.status === 'New').length} New` },
                { label: 'Support Tickets', val: tickets.length, sub: `${tickets.filter((t) => t.status === 'Open').length} Open` },
                { label: 'Immutable Audit Events', val: auditLogs.length, sub: 'Append-only log' },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E2E6ED] rounded-lg p-4">
                  <div className="text-[11px] text-[#788394]">{kpi.label}</div>
                  <div className="font-mono-num text-xl font-semibold text-[#071F45] mt-1">
                    {kpi.val}
                  </div>
                  <div className="text-[11px] text-[#788394] mt-1">{kpi.sub}</div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
              <h2 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                Recent Audit Activity
              </h2>
              <div className="divide-y divide-[#E2E6ED] text-xs">
                {auditLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-num font-semibold text-[#071F45]">
                        {log.action}
                      </span>{' '}
                      <span className="text-[#39465A]">— {log.detail}</span>
                    </div>
                    <div className="font-mono-num text-[11px] text-[#788394] whitespace-nowrap">
                      {log.actorRole} · {log.createdAt.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KYC & INVESTOR MANAGEMENT */}
        {tab === 'kyc' && (
          <div className="space-y-6">
            {!hasAdminPermission(role, 'review_kyc') ? (
              <div className="p-6 bg-white border border-[#E2E6ED] rounded-lg text-sm text-[#C74646]">
                Your active role ({role}) does not have `review_kyc` permission. Switch to KYC
                Officer, Compliance Officer, or Super Administrator to review KYC queues.
              </div>
            ) : (
              <>
                <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#071F45]">
                        Digital KYC &amp; AML Review Queue
                      </h2>
                      <p className="text-xs text-[#788394]">
                        Manual verification workflow with mandatory audit commentary
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[#788394] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={investorSearch}
                        onChange={(e) => setInvestorSearch(e.target.value)}
                        placeholder="Search investor, PAN, status..."
                        aria-label="Search KYC submissions"
                        className="w-full pl-9 pr-3 py-1.5 border border-[#E2E6ED] rounded text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    {filteredKyc.map((kyc) => (
                      <div
                        key={kyc.id}
                        className="p-4 border border-[#E2E6ED] rounded-lg bg-[#F8F8F5] space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold text-[#071F45]">
                              {kyc.legalName} ·{' '}
                              <span className="font-mono-num text-xs text-[#788394]">
                                {kyc.investorType.toUpperCase()}
                              </span>
                            </div>
                            <div className="text-xs text-[#39465A] mt-0.5 font-mono-num">
                              Tax/PAN: {kyc.taxId} · Reg/Cit: {kyc.citizenshipOrRegNo} · Risk:{' '}
                              {kyc.riskAppetite}
                            </div>
                            <div className="text-xs text-[#788394] mt-0.5">
                              Source of Funds: {kyc.sourceOfFunds} · Docs: {kyc.documents.length} attached
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            <div className="font-semibold text-[#071F45]">{kyc.status}</div>
                            <div className="text-[11px] text-[#788394]">
                              AML: {kyc.amlScreeningState}
                            </div>
                          </div>
                        </div>

                        {kyc.documents.length > 0 && (
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            {kyc.documents.map((doc) => (
                              <span
                                key={doc.id}
                                className="px-2.5 py-1 bg-white border border-[#E2E6ED] rounded font-mono-num text-[#39465A]"
                              >
                                {doc.label}: {doc.fileName} ({doc.status})
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-2 border-t border-[#E2E6ED]">
                          <input
                            type="text"
                            value={kycComments[kyc.id] ?? kyc.reviewComment ?? ''}
                            onChange={(e) =>
                              setKycComments((p) => ({ ...p, [kyc.id]: e.target.value }))
                            }
                            placeholder="Internal compliance review comment..."
                            aria-label={`Review comment for ${kyc.legalName}`}
                            className="md:col-span-5 px-3 py-1.5 bg-white border border-[#E2E6ED] rounded text-xs"
                          />
                          <select
                            aria-label={`AML Screening status for ${kyc.legalName}`}
                            value={kycAmlStates[kyc.id] ?? kyc.amlScreeningState}
                            onChange={(e) =>
                              setKycAmlStates((p) => ({
                                ...p,
                                [kyc.id]: e.target.value as
                                  | 'Pending External Provider'
                                  | 'Manual Cleared (DEMO)'
                                  | 'Escalated',
                              }))
                            }
                            className="md:col-span-3 px-2.5 py-1.5 bg-white border border-[#E2E6ED] rounded text-xs"
                          >
                            <option value="Pending External Provider">Pending External Provider</option>
                            <option value="Manual Cleared (DEMO)">Manual Cleared (DEMO)</option>
                            <option value="Escalated">Escalated</option>
                          </select>
                          <div className="md:col-span-4 flex flex-wrap gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                void reviewKyc(
                                  kyc.id,
                                  'Approved',
                                  kycComments[kyc.id] || 'Approved by Compliance/KYC Officer.',
                                  '2027-12-06',
                                  kycAmlStates[kyc.id] || 'Manual Cleared (DEMO)'
                                );
                                notify(`KYC Approved for ${kyc.legalName}.`);
                              }}
                              className="px-3 py-1.5 bg-[#24865B] text-white text-xs font-semibold rounded"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void reviewKyc(
                                  kyc.id,
                                  'Additional Information Required',
                                  kycComments[kyc.id] || 'Please upload clearer supporting proof.',
                                  undefined,
                                  kycAmlStates[kyc.id]
                                );
                                notify(`Requested additional info from ${kyc.legalName}.`);
                              }}
                              className="px-3 py-1.5 bg-[#D99A32] text-white text-xs font-semibold rounded"
                            >
                              Request Info
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void reviewKyc(
                                  kyc.id,
                                  'Rejected',
                                  kycComments[kyc.id] || 'Rejected due to incomplete verification.',
                                  undefined,
                                  kycAmlStates[kyc.id]
                                );
                                notify(`KYC Rejected for ${kyc.legalName}.`);
                              }}
                              className="px-3 py-1.5 bg-[#C74646] text-white text-xs font-semibold rounded"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Investor Directory */}
                <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
                  <h3 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                    Registered Investor Directory
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E6ED] text-[#788394]">
                          <th className="py-2 pr-4">Investor ID</th>
                          <th className="py-2 pr-4">Name</th>
                          <th className="py-2 pr-4">Type</th>
                          <th className="py-2 pr-4">KYC Status</th>
                          <th className="py-2">Relationship Manager</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6ED]">
                        {investors.map((inv) => (
                          <tr key={inv.uid}>
                            <td className="py-2.5 pr-4 font-mono-num text-[#071F45]">
                              {inv.investorId}
                            </td>
                            <td className="py-2.5 pr-4 font-medium text-[#071F45]">
                              {inv.displayName}
                            </td>
                            <td className="py-2.5 pr-4">{inv.investorType}</td>
                            <td className="py-2.5 pr-4 font-semibold">{inv.kycStatus}</td>
                            <td className="py-2.5 text-[#788394]">{inv.relationshipManager}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCT MANAGEMENT */}
        {tab === 'products' && (
          <div className="space-y-6">
            {!hasAdminPermission(role, 'manage_products') ? (
              <div className="p-6 bg-white border border-[#E2E6ED] rounded-lg text-sm text-[#C74646]">
                Role ({role}) does not include `manage_products`.
              </div>
            ) : (
              <>
                <form
                  onSubmit={handleCreateProduct}
                  className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4"
                >
                  <h2 className="font-display text-xl font-semibold text-[#071F45]">
                    Create Investment Product (DEMO Catalog)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Title *</label>
                      <input
                        type="text"
                        required
                        value={newProdTitle}
                        onChange={(e) => setNewProdTitle(e.target.value)}
                        placeholder="e.g., Kali Gandaki Hydro IPO"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Symbol *</label>
                      <input
                        type="text"
                        required
                        value={newProdSymbol}
                        onChange={(e) => setNewProdSymbol(e.target.value)}
                        placeholder="e.g., KGHL-DEMO"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Issuer *</label>
                      <input
                        type="text"
                        required
                        value={newProdIssuer}
                        onChange={(e) => setNewProdIssuer(e.target.value)}
                        placeholder="Issuer Company Ltd."
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Category</label>
                      <select
                        value={newProdCat}
                        onChange={(e) => setNewProdCat(e.target.value as ProductCategory)}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded bg-white"
                      >
                        <option value="Open IPO">Open IPO</option>
                        <option value="Upcoming IPO">Upcoming IPO</option>
                        <option value="Pre-IPO">Pre-IPO</option>
                        <option value="Debenture & Bond">Debenture &amp; Bond</option>
                        <option value="Government Security">Government Security</option>
                        <option value="Mutual Fund">Mutual Fund</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">
                        Offer Price (NPR)
                      </label>
                      <input
                        type="number"
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">
                        Min. Investment (NPR)
                      </label>
                      <input
                        type="number"
                        value={newProdMin}
                        onChange={(e) => setNewProdMin(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#071F45] mb-1">Risk</label>
                      <select
                        value={newProdRisk}
                        onChange={(e) => setNewProdRisk(e.target.value as RiskCategory)}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded bg-white"
                      >
                        <option value="Low">Low</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Moderate-High">Moderate-High</option>
                        <option value="High">High</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#071F45] text-white text-xs font-semibold rounded"
                  >
                    Publish Product to Marketplace
                  </button>
                </form>

                <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
                  <h3 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                    Manage Existing Products
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E6ED] text-[#788394]">
                          <th className="py-2 pr-4">Symbol</th>
                          <th className="py-2 pr-4">Product Title</th>
                          <th className="py-2 pr-4">Category</th>
                          <th className="py-2 pr-4 text-right">Offer Price</th>
                          <th className="py-2">Status Control</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6ED]">
                        {products.map((p) => (
                          <tr key={p.id}>
                            <td className="py-2.5 pr-4 font-mono-num font-semibold text-[#071F45]">
                              {p.symbol}
                            </td>
                            <td className="py-2.5 pr-4">{p.title}</td>
                            <td className="py-2.5 pr-4">{p.category}</td>
                            <td className="py-2.5 pr-4 text-right font-mono-num">
                              {formatNpr(p.offerPriceNpr)}
                            </td>
                            <td className="py-2.5">
                              <select
                                aria-label={`Status for ${p.symbol}`}
                                value={p.status}
                                onChange={(e) =>
                                  void createOrUpdateProduct({
                                    ...p,
                                    status: e.target.value as ProductStatus,
                                  })
                                }
                                className="px-2 py-1 border border-[#E2E6ED] rounded bg-white text-xs"
                              >
                                <option value="Open">Open</option>
                                <option value="Upcoming">Upcoming</option>
                                <option value="Published">Published</option>
                                <option value="Closed">Closed</option>
                                <option value="Unpublished">Unpublished</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: APPLICATIONS & ALLOTMENT */}
        {tab === 'applications' && (
          <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#071F45]">
              Investment Application &amp; Allotment Processing
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6ED] text-[#788394]">
                    <th className="py-2 pr-4">ID</th>
                    <th className="py-2 pr-4">Investor</th>
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4 text-right">Units / Amt</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6ED]">
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-4 font-mono-num">{a.id}</td>
                      <td className="py-3 pr-4">{a.investorName}</td>
                      <td className="py-3 pr-4">{a.productTitle}</td>
                      <td className="py-3 pr-4 text-right font-mono-num">
                        {a.quantity} · {formatNpr(a.amountNpr)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-[#071F45]">{a.status}</td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void updateApplicationStatus(
                                a.id,
                                'Allotted',
                                a.quantity,
                                'Full allotment recorded by Operations.'
                              );
                              notify(`Allotted ${a.quantity} units for ${a.id}.`);
                            }}
                            className="px-2.5 py-1 bg-[#24865B] text-white rounded text-[11px] font-semibold"
                          >
                            Mark Allotted
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void updateApplicationStatus(
                                a.id,
                                'Refunded',
                                0,
                                'Application refunded to investor escrow ledger.'
                              );
                              notify(`Marked ${a.id} as Refunded.`);
                            }}
                            className="px-2.5 py-1 border border-[#C74646] text-[#C74646] rounded text-[11px] font-semibold"
                          >
                            Refund
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: FINANCIAL LEDGER */}
        {tab === 'ledger' && (
          <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#071F45]">
                  Immutable Double-Entry Financial Ledger (DEMO)
                </h2>
                <p className="text-xs text-[#788394]">
                  Append-only accounting entries; historical postings are never silently overwritten.
                </p>
              </div>
              <div className="text-xs font-mono-num font-semibold text-[#24865B]">
                Integrity: {ledgerCheck.balanced ? 'BALANCED' : 'VARIANCE'} ·{' '}
                {formatNpr(ledgerCheck.totalVolumeNpr)}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6ED] text-[#788394]">
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">Debit Account</th>
                    <th className="py-2 pr-4">Credit Account</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Channel</th>
                    <th className="py-2">Reconciled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6ED]">
                  {ledgerEntries.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-4 font-mono-num text-[#071F45]">{l.referenceId}</td>
                      <td className="py-2.5 pr-4">{l.debitAccount}</td>
                      <td className="py-2.5 pr-4">{l.creditAccount}</td>
                      <td className="py-2.5 pr-4 text-right font-mono-num font-semibold">
                        {formatNpr(l.amountNpr)}
                      </td>
                      <td className="py-2.5 pr-4">{l.channel}</td>
                      <td className="py-2.5 text-[#24865B] font-semibold">
                        {l.reconciled ? 'Verified' : 'Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: COMPLIANCE & NEPAL REGULATORY MATRIX */}
        {tab === 'compliance' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#071F45]">
                  Nepal Regulatory &amp; Licensing Readiness Matrix
                </h2>
                <p className="text-xs text-[#788394] mt-1">
                  Enforces statutory condition on Certificate of Incorporation (395186/82/83):
                  regulated activities remain gated until competent authority licenses are verified.
                </p>
              </div>
              <div className="space-y-3">
                {regulatoryGates.map((gate) => (
                  <div
                    key={gate.id}
                    className="p-4 border border-[#E2E6ED] rounded-lg bg-[#F8F8F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-mono-num text-[#C6A04A] font-semibold">
                        Regulator: {gate.regulator}
                      </div>
                      <div className="text-sm font-semibold text-[#071F45]">{gate.activity}</div>
                      <div className="text-xs text-[#39465A] mt-0.5">{gate.notes}</div>
                    </div>
                    <select
                      aria-label={`License mode for ${gate.activity}`}
                      value={gate.mode}
                      onChange={(e) => {
                        updateRegulatoryGate(
                          gate.id,
                          e.target.value as RegulatoryLicenseGate['mode']
                        );
                        notify(`Updated regulatory gate for ${gate.regulator}.`);
                      }}
                      className="px-3 py-2 border border-[#E2E6ED] rounded bg-white text-xs font-medium shrink-0"
                    >
                      <option value="Information Only">Information Only</option>
                      <option value="Expression of Interest">Expression of Interest</option>
                      <option value="Authorized Execution Enabled">
                        Authorized Execution Enabled
                      </option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E2E6ED] rounded-lg p-5">
              <h3 className="font-display text-lg font-semibold text-[#071F45] mb-3">
                Complete Immutable Audit Trail
              </h3>
              <div className="divide-y divide-[#E2E6ED] text-xs max-h-80 overflow-y-auto">
                {auditLogs.map((a) => (
                  <div key={a.id} className="py-2.5 flex justify-between gap-4">
                    <div>
                      <span className="font-mono-num font-semibold text-[#071F45]">{a.action}</span>{' '}
                      <span className="text-[#39465A]">({a.targetType}) — {a.detail}</span>
                    </div>
                    <div className="font-mono-num text-[11px] text-[#788394] whitespace-nowrap">
                      {a.actorName}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: CMS, RESEARCH, ENQUIRIES & SUPPORT */}
        {tab === 'cms' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveCms}
              className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-4"
            >
              <h2 className="font-display text-xl font-semibold text-[#071F45]">
                Website Content Management (CMS)
              </h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label htmlFor="cms-ann" className="block font-semibold text-[#071F45] mb-1">
                    Top Announcement Bar
                  </label>
                  <input
                    id="cms-ann"
                    type="text"
                    value={cmsAnnouncement}
                    onChange={(e) => setCmsAnnouncement(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cms-hero" className="block font-semibold text-[#071F45] mb-1">
                    Homepage Hero Headline
                  </label>
                  <input
                    id="cms-hero"
                    type="text"
                    value={cmsHeadline}
                    onChange={(e) => setCmsHeadline(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cms-sub" className="block font-semibold text-[#071F45] mb-1">
                    Homepage Hero Subheadline
                  </label>
                  <textarea
                    id="cms-sub"
                    rows={2}
                    value={cmsSubheadline}
                    onChange={(e) => setCmsSubheadline(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#071F45] text-white text-xs font-semibold rounded"
              >
                Update Live Public Website
              </button>
            </form>

            <form
              onSubmit={handlePublishResearch}
              className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-3 text-xs"
            >
              <h3 className="font-display text-lg font-semibold text-[#071F45]">
                Publish Research &amp; Market Insights
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Article Title"
                  className="px-3 py-2 border border-[#E2E6ED] rounded"
                />
                <select
                  value={resCat}
                  onChange={(e) => setResCat(e.target.value as ResearchArticle['category'])}
                  className="px-3 py-2 border border-[#E2E6ED] rounded bg-white"
                >
                  <option>NEPSE Market Commentary</option>
                  <option>IPO Analysis</option>
                  <option>Sector Analysis</option>
                  <option>Economic Outlook</option>
                  <option>Financial Planning</option>
                  <option>Quarterly Report</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={resSummary}
                onChange={(e) => setResSummary(e.target.value)}
                placeholder="Executive summary and market commentary..."
                className="w-full px-3 py-2 border border-[#E2E6ED] rounded"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#C6A04A] text-[#071F45] font-semibold rounded"
              >
                Publish Research Article
              </button>
            </form>

            {/* Enquiries & Support Tickets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#071F45]">
                  Public Contact Enquiries ({enquiries.length})
                </h3>
                <div className="space-y-3 text-xs">
                  {enquiries.map((e) => (
                    <div key={e.id} className="p-3 border border-[#E2E6ED] rounded bg-[#F8F8F5] space-y-1">
                      <div className="flex justify-between font-semibold text-[#071F45]">
                        <span>{e.fullName}</span>
                        <select
                          aria-label={`Enquiry status for ${e.fullName}`}
                          value={e.status}
                          onChange={(ev) =>
                            updateEnquiryStatus(e.id, ev.target.value as typeof e.status)
                          }
                          className="border border-[#E2E6ED] rounded px-1.5 py-0.5 bg-white text-[11px]"
                        >
                          <option value="New">New</option>
                          <option value="Reviewed">Reviewed</option>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </div>
                      <div className="text-[#788394] font-mono-num">
                        {e.email} · {e.topic}
                      </div>
                      <p className="text-[#39465A]">{e.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E2E6ED] rounded-lg p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#071F45]">
                  Investor Support Tickets ({tickets.length})
                </h3>
                <div className="space-y-3 text-xs">
                  {tickets.map((t) => (
                    <div key={t.id} className="p-3 border border-[#E2E6ED] rounded bg-[#F8F8F5] space-y-2">
                      <div className="flex justify-between font-semibold text-[#071F45]">
                        <span>{t.subject}</span>
                        <span>{t.status}</span>
                      </div>
                      <p className="text-[#39465A]">{t.message}</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={ticketReplies[t.id] ?? t.adminReply ?? ''}
                          onChange={(e) =>
                            setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))
                          }
                          placeholder="Write official RM reply..."
                          className="flex-1 px-2.5 py-1.5 border border-[#E2E6ED] rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            replySupportTicket(
                              t.id,
                              ticketReplies[t.id] || 'Addressed by Relationship Manager.',
                              'Resolved'
                            );
                            notify(`Replied to ticket ${t.id}.`);
                          }}
                          className="px-3 py-1.5 bg-[#071F45] text-white font-semibold rounded"
                        >
                          Resolve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
