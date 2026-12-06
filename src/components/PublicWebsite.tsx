import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  FileText,
  Globe,
  Landmark,
  Layers,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import {
  OFFICIAL_CREDENTIALS,
  SERVICES_CATALOG,
  type ServiceDefinition,
} from '../lib/demoData';
import { formatNpr, projectSipWealth } from '../lib/financial';
import type { InvestmentProduct, ResearchArticle } from '../lib/types';
import { BrandLogo } from './BrandLogo';

interface PublicWebsiteProps {
  onOpenAuthModal: (tab: 'login' | 'register') => void;
}

type LegalDocKey = 'privacy' | 'terms' | 'risk' | 'regulatory' | 'grievance';

export function PublicWebsite({ onOpenAuthModal }: PublicWebsiteProps) {
  const {
    cmsContent,
    products,
    researchArticles,
    submitPublicEnquiry,
    session,
    setEnvironment,
  } = usePlatform();

  // Market pulse fetched from backend Express API
  const [nepseSummary, setNepseSummary] = useState<{
    indexValue: number;
    indexChange: number;
    indexChangePct: number;
    turnoverNprCr: number;
    subIndices: Array<{ name: string; value: number; changePct: number }>;
    disclaimer: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/market/nepse-summary')
      .then((r) => r.json())
      .then((d) => setNepseSummary(d))
      .catch(() => {});
  }, []);

  // Interactive Filters & Modals
  const [opportunityFilter, setOpportunityFilter] = useState<string>('All');
  const [opportunityQuery, setOpportunityQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<InvestmentProduct | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceDefinition | null>(null);
  const [researchCategory, setResearchCategory] = useState<string>('All');
  const [researchQuery, setResearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<ResearchArticle | null>(null);
  const [credentialViewer, setCredentialViewer] = useState<'cert' | 'pan' | null>(null);
  const [legalModal, setLegalModal] = useState<LegalDocKey | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Public SIP / Wealth Planning Calculator state
  const [monthlySip, setMonthlySip] = useState(15000);
  const [initialLump, setInitialLump] = useState(250000);
  const [expectedReturn, setExpectedReturn] = useState(11);
  const [inflationRate, setInflationRate] = useState(5.5);
  const [horizonYears, setHorizonYears] = useState(12);

  const projection = useMemo(
    () =>
      projectSipWealth({
        monthlySipNpr: monthlySip,
        initialLumpSumNpr: initialLump,
        annualReturnPct: expectedReturn,
        annualInflationPct: inflationRate,
        years: horizonYears,
      }),
    [monthlySip, initialLump, expectedReturn, inflationRate, horizonYears]
  );

  // Contact & Enquiry form state
  const [enqName, setEnqName] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqTopic, setEnqTopic] = useState('Wealth Management & Advisory');
  const [enqAppointment, setEnqAppointment] = useState(false);
  const [enqDate, setEnqDate] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqSubmitted, setEnqSubmitted] = useState<string | null>(null);
  const [enqError, setEnqError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => p.status !== 'Unpublished')
      .filter((p) => {
        if (opportunityFilter === 'All') return true;
        return p.category === opportunityFilter;
      })
      .filter((p) => {
        if (!opportunityQuery.trim()) return true;
        const q = opportunityQuery.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.issuer.toLowerCase().includes(q) ||
          p.sector.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      });
  }, [products, opportunityFilter, opportunityQuery]);

  const filteredResearch = useMemo(() => {
    return researchArticles
      .filter((a) => researchCategory === 'All' || a.category === researchCategory)
      .filter((a) => {
        if (!researchQuery.trim()) return true;
        const q = researchQuery.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      });
  }, [researchArticles, researchCategory, researchQuery]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnqError(null);
    if (enqName.trim().length < 2 || !enqEmail.includes('@') || enqMessage.trim().length < 5) {
      setEnqError('Please enter your name, a valid email address, and your enquiry message.');
      return;
    }
    const created = await submitPublicEnquiry({
      fullName: enqName.trim(),
      email: enqEmail.trim(),
      phone: enqPhone.trim(),
      topic: enqTopic,
      appointmentRequested: enqAppointment,
      preferredDate: enqAppointment ? enqDate : undefined,
      message: enqMessage.trim(),
    });
    setEnqSubmitted(created.id);
    setEnqName('');
    setEnqEmail('');
    setEnqPhone('');
    setEnqMessage('');
    setEnqAppointment(false);
    setEnqDate('');
  };

  return (
    <div className="bg-[#F8F8F5] text-[#39465A]">
      {/* 1. HERO SECTION */}
      <section id="home" className="bg-[#071F45] text-white border-b border-[#123A68]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#E4C77C] mb-4">
                Ṛta Wealth Pvt. Ltd. · Kathmandu, Nepal · Reg. No. {OFFICIAL_CREDENTIALS.registrationNo}
              </p>
              <h1
                className="font-display text-white font-semibold leading-tight tracking-tight mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
              >
                {cmsContent.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl mb-8">
                {cmsContent.heroSubheadline}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#opportunities"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#C6A04A] text-[#071F45] text-sm font-semibold rounded hover:bg-[#E4C77C] transition-colors whitespace-nowrap"
                >
                  Explore Investment Opportunities <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    session.mode === 'guest' ? onOpenAuthModal('register') : setEnvironment('investor')
                  }
                  className="px-5 py-3 border border-[#E4C77C]/60 text-white text-sm font-medium rounded hover:bg-[#123A68] transition-colors whitespace-nowrap"
                >
                  {session.mode === 'guest' ? 'Become an Investor' : 'Open Investor Portal'}
                </button>
                {session.mode === 'guest' && (
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('login')}
                    className="px-4 py-3 text-sm text-[#E4C77C] hover:text-white underline underline-offset-4 whitespace-nowrap"
                  >
                    Login to Investor Portal
                  </button>
                )}
              </div>
            </div>

            {/* Visual Focal Carrier: Himalayan Real Assets + Live Market Pulse */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="relative rounded-lg overflow-hidden border border-[#123A68] h-64 lg:h-72 bg-[#0A2852]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/infrastructure_real_assets_1796550254188.jpg"
                    alt="Himalayan clean energy infrastructure representing long-term Nepalese capital stewardship"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0A2852] via-[#123A68] to-[#071F45] flex items-center justify-center">
                    <Landmark className="w-12 h-12 text-[#C6A04A]/60" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#071F45]/90 via-[#071F45]/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-xs text-[#E4C77C] font-medium">
                    Institutional Stewardship · Real Economy Focus
                  </p>
                  <p className="font-display text-lg text-white mt-0.5">
                    Purposeful Capital Allocation for Nepal
                  </p>
                </div>
              </div>

              {/* NEPSE DEMO Pulse Card */}
              <div className="bg-[#0A2852] border border-[#123A68] rounded-lg p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <p className="text-xs text-[#E4C77C] font-medium">
                      NEPSE Benchmark Snapshot (DEMO)
                    </p>
                    <p className="font-mono-num text-xl font-semibold text-white mt-0.5">
                      {nepseSummary ? nepseSummary.indexValue.toFixed(2) : '2,684.42'}
                      <span className="text-xs font-mono-num text-[#4ade80] ml-2">
                        +{nepseSummary ? nepseSummary.indexChange.toFixed(2) : '18.65'} (+
                        {nepseSummary ? nepseSummary.indexChangePct.toFixed(2) : '0.70'}%)
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-white/65">Est. Turnover</p>
                    <p className="font-mono-num text-sm text-white">
                      NPR {nepseSummary ? nepseSummary.turnoverNprCr.toFixed(2) : '642.85'} Cr
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#123A68] text-xs">
                  {(nepseSummary?.subIndices ?? [
                    { name: 'Banking', value: 1492.18, changePct: 0.92 },
                    { name: 'Hydropower', value: 3118.4, changePct: -0.34 },
                    { name: 'Life Ins.', value: 11840.25, changePct: 1.45 },
                  ])
                    .slice(0, 3)
                    .map((idx) => (
                      <div key={idx.name}>
                        <div className="text-white/65 truncate">{idx.name}</div>
                        <div className="font-mono-num text-white">
                          {idx.value.toFixed(1)}{' '}
                          <span className={idx.changePct >= 0 ? 'text-[#4ade80]' : 'text-[#f87171]'}>
                            {idx.changePct >= 0 ? '+' : ''}
                            {idx.changePct}%
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Institutional Highlights Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-[#123A68]">
            <div>
              <p className="text-xs text-[#E4C77C]">Investors Served</p>
              <p className="font-display text-lg text-white mt-1">
                {cmsContent.stats.investorsServed}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#E4C77C]">Assets Under Advisory</p>
              <p className="font-display text-lg text-white mt-1">
                {cmsContent.stats.aumPlaceholder}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#E4C77C]">Product Architecture</p>
              <p className="font-display text-lg text-white mt-1">
                {cmsContent.stats.curatedProducts}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#E4C77C]">Governance Baseline</p>
              <p className="font-display text-lg text-white mt-1">
                {cmsContent.stats.complianceStandard}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-white/60 mt-3">{cmsContent.stats.isPlaceholderNotice}</p>
        </div>
      </section>

      {/* 2. COMPANY INTRODUCTION & OFFICIAL CREDENTIALS */}
      <section id="about" className="py-16 lg:py-20 bg-white border-b border-[#E2E6ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-3">
                <BrandLogo variant="dark" size="lg" showWordmark={false} />
                <span className="text-xs font-semibold tracking-wide text-[#C6A04A]">
                  Philosophy & Institutional Governance
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#071F45] leading-tight">
                Your Wealth. Your Vision. Our Commitment.
              </h2>
              <p className="text-base text-[#39465A] leading-relaxed">
                Rooted in the classical concept of <strong>Ṛta</strong>—cosmic order, balance, and
                moral integrity—Ṛta Wealth Pvt. Ltd. brings disciplined, transparent wealth
                stewardship to individuals, multi-generational families, corporations, and
                institutional investors across Nepal.
              </p>
              <p className="text-sm text-[#39465A] leading-relaxed">
                Every workflow in our platform separates public education, suitability assessment,
                digital KYC compliance, and regulated transaction execution—ensuring full alignment
                with the Companies Act 2006, Securities Board of Nepal (SEBON), Nepal Rastra Bank
                (NRB), and AML/CFT standards.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                  <p className="text-xs font-semibold text-[#071F45]">Why Clients Trust Ṛta Wealth</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#39465A]">
                    <li>· Client-centric & suitability-first advisory</li>
                    <li>· Institutional transparency & auditability</li>
                    <li>· Long-term compounding over speculation</li>
                    <li>· Dedicated Relationship Manager workflows</li>
                  </ul>
                </div>
                <div className="p-4 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                  <p className="text-xs font-semibold text-[#071F45]">Core Pillars</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#39465A]">
                    <li>· Independent NEPSE & fixed-income research</li>
                    <li>· Secure digital KYC & AML verification</li>
                    <li>· Double-entry ledger reconciliation</li>
                    <li>· Configurable regulatory license gating</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Official Corporate Registration & PAN Panel */}
            <div
              id="regulatory-credentials"
              className="lg:col-span-6 bg-[#F8F8F5] border border-[#E2E6ED] rounded-lg p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#071F45]">
                    Official Corporate Incorporation & Tax Credentials
                  </h3>
                  <p className="text-xs text-[#788394] mt-1">
                    Verified Statutory Filings — Government of Nepal
                  </p>
                </div>
                <ShieldCheck className="w-6 h-6 text-[#C6A04A] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-3.5 border border-[#E2E6ED] rounded">
                  <div className="text-[#788394]">Company Registration No.</div>
                  <div className="font-mono-num text-sm font-semibold text-[#071F45] mt-1">
                    {OFFICIAL_CREDENTIALS.registrationNo}
                  </div>
                  <div className="text-[#788394] mt-1">
                    Incorporated {OFFICIAL_CREDENTIALS.incorporationDateAd} ({OFFICIAL_CREDENTIALS.incorporationDateBs})
                  </div>
                </div>
                <div className="bg-white p-3.5 border border-[#E2E6ED] rounded">
                  <div className="text-[#788394]">Inland Revenue Dept. PAN</div>
                  <div className="font-mono-num text-sm font-semibold text-[#071F45] mt-1">
                    {OFFICIAL_CREDENTIALS.panNumber}
                  </div>
                  <div className="text-[#788394] mt-1">
                    Ref: {OFFICIAL_CREDENTIALS.irdLetterRef}
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-white border border-[#E2E6ED] rounded text-xs leading-relaxed">
                <span className="font-semibold text-[#071F45]">Statutory License Condition: </span>
                <span className="text-[#39465A]">{OFFICIAL_CREDENTIALS.certificateCondition}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setCredentialViewer('cert')}
                  className="group bg-white border border-[#E2E6ED] hover:border-[#C6A04A] rounded p-3 text-left transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded bg-[#F0F2F5] mb-2">
                    <img
                      src={OFFICIAL_CREDENTIALS.certImageUrl}
                      alt="Certificate of Incorporation of M/s Rta Wealth Private Limited"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#071F45] group-hover:text-[#C6A04A]">
                    View OCR Incorporation Certificate
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCredentialViewer('pan')}
                  className="group bg-white border border-[#E2E6ED] hover:border-[#C6A04A] rounded p-3 text-left transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded bg-[#F0F2F5] mb-2">
                    <img
                      src={OFFICIAL_CREDENTIALS.panImageUrl}
                      alt="Inland Revenue Department PAN Reservation Letter for Rta Wealth"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <p className="text-xs font-semibold text-[#071F45] group-hover:text-[#C6A04A]">
                    View IRD PAN Reservation Letter
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INVESTMENT & WEALTH MANAGEMENT SERVICES (12 SERVICES) */}
      <section id="services" className="py-16 lg:py-20 bg-[#F8F8F5] border-b border-[#E2E6ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#C6A04A] mb-2">
              Comprehensive Institutional Capabilities
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#071F45]">
              Our Investment & Wealth Management Services
            </h2>
            <p className="text-sm text-[#39465A] mt-3 leading-relaxed">
              Each capability below adheres strictly to applicable SEBON, NRB, and CDSC licensing
              permissions before live execution is enabled.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICES_CATALOG.map((srv) => (
              <div
                key={srv.id}
                className="bg-white border border-[#E2E6ED] rounded-lg p-6 flex flex-col justify-between hover:border-[#C6A04A] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#788394] mb-3">
                    <span className="font-mono-num font-semibold text-[#C6A04A]">
                      {srv.number}.
                    </span>
                    <span>{srv.targetClients}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#071F45] mb-2">
                    {srv.title}
                  </h3>
                  <p className="text-sm text-[#39465A] leading-relaxed mb-4">
                    {srv.shortDescription}
                  </p>
                </div>
                <div className="pt-4 border-t border-[#E2E6ED] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#788394] truncate">
                    {srv.authorizationStatus.split('·')[0]}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedService(srv)}
                    className="text-xs font-semibold text-[#071F45] hover:text-[#C6A04A] whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                  >
                    Learn More <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. DYNAMIC INVESTMENT OPPORTUNITIES (MARKETPLACE PREVIEW) */}
      <section id="opportunities" className="py-16 lg:py-20 bg-white border-b border-[#E2E6ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#C6A04A] mb-2">
                Curated Investment Marketplace (DEMO Catalog)
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#071F45]">
                Investment Opportunities
              </h2>
              <p className="text-sm text-[#39465A] mt-2">
                Explore primary IPOs, Pre-IPO private placements, sovereign development bonds,
                corporate debentures, and balanced mutual funds. All items below are clearly
                labeled DEMO for platform evaluation.
              </p>
            </div>
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#788394] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={opportunityQuery}
                onChange={(e) => setOpportunityQuery(e.target.value)}
                placeholder="Search issuer, symbol, sector..."
                aria-label="Search investment opportunities"
                className="w-full pl-9 pr-3 py-2 border border-[#E2E6ED] rounded text-sm bg-[#F8F8F5]"
              />
            </div>
          </div>

          {/* Segmented Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 mb-8 p-1.5 bg-[#F8F8F5] border border-[#E2E6ED] rounded-lg">
            {[
              'All',
              'Open IPO',
              'Upcoming IPO',
              'Pre-IPO',
              'Government Security',
              'Debenture & Bond',
              'Mutual Fund',
              'Rights Share',
              'FPO',
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setOpportunityFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  opportunityFilter === cat
                    ? 'bg-[#071F45] text-white'
                    : 'text-[#39465A] hover:bg-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="p-10 text-center border border-[#E2E6ED] rounded-lg bg-[#F8F8F5]">
              <p className="text-sm font-medium text-[#071F45]">
                No investment opportunities match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpportunityFilter('All');
                  setOpportunityQuery('');
                }}
                className="mt-3 px-4 py-2 text-xs font-semibold bg-[#071F45] text-white rounded"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-[#F8F8F5] border border-[#E2E6ED] rounded-lg p-6 flex flex-col justify-between hover:border-[#071F45] transition-colors"
                >
                  <div>
                    {/* Zero-pill clean inline metadata */}
                    <div className="flex items-center justify-between text-xs text-[#788394] mb-2">
                      <span>
                        {prod.category} · {prod.status}
                      </span>
                      <span className="font-mono-num font-semibold text-[#071F45]">
                        {prod.symbol}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#071F45] mb-1">
                      {prod.title}
                    </h3>
                    <p className="text-xs text-[#788394] mb-3">{prod.issuer}</p>
                    <p className="text-sm text-[#39465A] leading-relaxed mb-4 line-clamp-3">
                      {prod.summary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-[#E2E6ED]">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[#788394] block">Offer / Unit Price</span>
                        <span className="font-mono-num font-semibold text-[#071F45]">
                          {formatNpr(prod.offerPriceNpr)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#788394] block">Min. Investment</span>
                        <span className="font-mono-num font-semibold text-[#071F45]">
                          {formatNpr(prod.minInvestmentNpr)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#788394] block">Window</span>
                        <span className="font-mono-num text-[#39465A]">
                          {prod.openingDate} to {prod.closingDate}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#788394] block">Risk Profile</span>
                        <span className="font-medium text-[#071F45]">{prod.riskCategory}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProduct(prod)}
                      className="w-full py-2.5 bg-white border border-[#071F45] text-[#071F45] text-xs font-semibold rounded hover:bg-[#071F45] hover:text-white transition-colors"
                    >
                      Inspect Prospectus & Disclosures
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. FIVE-STEP INVESTOR JOURNEY & WEALTH CALCULATOR */}
      <section id="calculators" className="py-16 lg:py-20 bg-[#071F45] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
          {/* 5-step process */}
          <div>
            <p className="text-xs font-semibold text-[#E4C77C] mb-2">
              Structured Digital Onboarding
            </p>
            <h2 className="font-display text-3xl font-semibold text-white mb-8">
              Five Steps to Purposeful Wealth Management
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { n: '01', title: 'Register Account', desc: 'Select individual, corporate, or NRN profile with OTP security.' },
                { n: '02', title: 'Complete Digital KYC', desc: 'Upload PAN, citizenship or incorporation documents for review.' },
                { n: '03', title: 'Explore Opportunities', desc: 'Evaluate IPOs, fixed income, mutual funds, and research.' },
                { n: '04', title: 'Submit Instruction', desc: 'Review disclosures and confirm payment via authorized channels.' },
                { n: '05', title: 'Monitor & Report', desc: 'Track consolidated allocation, coupons, and statements.' },
              ].map((step) => (
                <div
                  key={step.n}
                  className="bg-[#0A2852] border border-[#123A68] rounded-lg p-5"
                >
                  <div className="font-mono-num text-sm font-semibold text-[#E4C77C] mb-2">
                    {step.n}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-xs text-white/75 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Wealth Planning & Inflation Calculator */}
          <div className="bg-white text-[#39465A] rounded-lg p-6 lg:p-8 border border-[#E2E6ED]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E2E6ED]">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C6A04A]">
                  <Calculator className="w-4 h-4" />
                  <span>Interactive Financial Planning Tool</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#071F45] mt-1">
                  SIP, Lump-Sum & Inflation-Adjusted Wealth Projection
                </h3>
              </div>
              <p className="text-xs text-[#788394] max-w-sm">
                Outputs are mathematical estimates for financial planning illustration only and do
                not constitute guaranteed investment returns.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
              <div className="lg:col-span-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#071F45] mb-1">
                    <label htmlFor="calc-sip">Monthly SIP Contribution</label>
                    <span className="font-mono-num">{formatNpr(monthlySip)}</span>
                  </div>
                  <input
                    id="calc-sip"
                    type="range"
                    min={1000}
                    max={200000}
                    step={1000}
                    value={monthlySip}
                    onChange={(e) => setMonthlySip(Number(e.target.value))}
                    className="w-full accent-[#071F45]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#071F45] mb-1">
                    <label htmlFor="calc-lump">Initial Lump-Sum Capital</label>
                    <span className="font-mono-num">{formatNpr(initialLump)}</span>
                  </div>
                  <input
                    id="calc-lump"
                    type="range"
                    min={0}
                    max={5000000}
                    step={50000}
                    value={initialLump}
                    onChange={(e) => setInitialLump(Number(e.target.value))}
                    className="w-full accent-[#071F45]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="calc-ret" className="block text-[11px] font-semibold text-[#071F45] mb-1">
                      Est. Return %
                    </label>
                    <input
                      id="calc-ret"
                      type="number"
                      min={1}
                      max={25}
                      step={0.5}
                      value={expectedReturn}
                      onChange={(e) => setExpectedReturn(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-[#E2E6ED] rounded text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-inf" className="block text-[11px] font-semibold text-[#071F45] mb-1">
                      Inflation %
                    </label>
                    <input
                      id="calc-inf"
                      type="number"
                      min={0}
                      max={15}
                      step={0.5}
                      value={inflationRate}
                      onChange={(e) => setInflationRate(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-[#E2E6ED] rounded text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-yrs" className="block text-[11px] font-semibold text-[#071F45] mb-1">
                      Horizon (Yrs)
                    </label>
                    <input
                      id="calc-yrs"
                      type="number"
                      min={1}
                      max={35}
                      value={horizonYears}
                      onChange={(e) => setHorizonYears(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-[#E2E6ED] rounded text-sm font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 pt-2">
                  <div className="p-3.5 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                    <div className="text-xs text-[#788394]">Projected Nominal Corpus (Estimate)</div>
                    <div className="font-mono-num text-xl font-semibold text-[#071F45] mt-0.5">
                      {formatNpr(projection.finalNominalNpr)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                      <div className="text-[11px] text-[#788394]">Total Invested</div>
                      <div className="font-mono-num text-sm font-semibold text-[#39465A] mt-0.5">
                        {formatNpr(projection.totalInvestedNpr)}
                      </div>
                    </div>
                    <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded">
                      <div className="text-[11px] text-[#788394]">Inflation-Adjusted Real</div>
                      <div className="font-mono-num text-sm font-semibold text-[#24865B] mt-0.5">
                        {formatNpr(projection.finalRealNpr)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 h-72 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={projection.series} margin={{ top: 10, right: 16, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E6ED" />
                    <XAxis dataKey="year" tickFormatter={(v) => `Yr ${v}`} stroke="#788394" fontSize={12} />
                    <YAxis
                      tickFormatter={(v) => `${Math.round(v / 100000)}L`}
                      stroke="#788394"
                      fontSize={12}
                    />
                    <Tooltip
                      formatter={(value: unknown) => formatNpr(Number(value))}
                      labelFormatter={(label) => `Year ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="projectedValueNpr"
                      name="Projected Value"
                      stroke="#071F45"
                      fill="#071F45"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="inflationAdjustedValueNpr"
                      name="Inflation-Adjusted"
                      stroke="#C6A04A"
                      fill="#C6A04A"
                      fillOpacity={0.15}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="investedNpr"
                      name="Total Principal"
                      stroke="#788394"
                      fill="transparent"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. RESEARCH & MARKET INSIGHTS */}
      <section id="research" className="py-16 lg:py-20 bg-white border-b border-[#E2E6ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#C6A04A] mb-2">
                Nepal Capital Market Intelligence
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#071F45]">
                Research & Market Insights
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#788394] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={researchQuery}
                  onChange={(e) => setResearchQuery(e.target.value)}
                  placeholder="Search research..."
                  aria-label="Search research articles"
                  className="pl-9 pr-3 py-2 border border-[#E2E6ED] rounded text-sm bg-[#F8F8F5]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-8 p-1.5 bg-[#F8F8F5] border border-[#E2E6ED] rounded-lg">
            {[
              'All',
              'NEPSE Market Commentary',
              'IPO Analysis',
              'Financial Planning',
              'Economic Outlook',
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setResearchCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                  researchCategory === cat
                    ? 'bg-[#071F45] text-white'
                    : 'text-[#39465A] hover:bg-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredResearch.map((article) => (
              <article
                key={article.id}
                className="p-6 bg-[#F8F8F5] border border-[#E2E6ED] rounded-lg flex flex-col justify-between hover:border-[#C6A04A] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#788394] mb-2">
                    <span className="font-medium text-[#071F45]">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{article.publishedDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#071F45] mb-2">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[#39465A] leading-relaxed mb-4">{article.summary}</p>
                </div>
                <div className="pt-4 border-t border-[#E2E6ED] flex items-center justify-between">
                  <span className="text-xs text-[#788394]">{article.author}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="text-xs font-semibold text-[#071F45] hover:text-[#C6A04A] inline-flex items-center gap-1"
                  >
                    Read Briefing <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CONTACT & APPOINTMENT ENQUIRY */}
      <section id="contact" className="py-16 lg:py-20 bg-[#F8F8F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#C6A04A] mb-2">
                  Client Advisory & Institutional Desk
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#071F45]">
                  Connect with Ṛta Wealth
                </h2>
                <p className="text-sm text-[#39465A] mt-3 leading-relaxed">
                  Submit a confidential enquiry or request an introductory consultation. Every
                  submission is logged securely and routed to our Relationship Management team.
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C6A04A] mt-1 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#071F45]">Corporate Office</div>
                    <div className="text-[#39465A]">{cmsContent.officeAddress}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#C6A04A] mt-1 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#071F45]">Official Advisory Email</div>
                    <div className="font-mono-num text-xs text-[#39465A]">
                      {cmsContent.officialEmail}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#C6A04A] mt-1 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#071F45]">Telephone</div>
                    <div className="font-mono-num text-xs text-[#39465A]">
                      {cmsContent.officialPhone}
                    </div>
                  </div>
                </div>
              </div>

              {/* Kathmandu Office Interactive Map Card */}
              <div className="bg-white border border-[#E2E6ED] rounded-lg p-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#071F45]">
                    Kathmandu Financial District Coordinates
                  </span>
                  <span className="font-mono-num text-[#788394]">27.7089° N, 85.3168° E</span>
                </div>
                <div className="h-36 bg-[#071F45] rounded flex flex-col items-center justify-center text-white p-4 text-center">
                  <Landmark className="w-6 h-6 text-[#E4C77C] mb-2" />
                  <p className="text-xs font-medium">
                    Durbar Marg / Tripureshwor Corridor, Kathmandu
                  </p>
                  <p className="text-[11px] text-white/70 mt-1">
                    In-person consultations strictly by scheduled appointment
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E2E6ED] rounded-lg p-6 sm:p-8">
              <h3 className="font-display text-2xl font-semibold text-[#071F45] mb-1">
                Submit an Enquiry or Appointment Request
              </h3>
              <p className="text-xs text-[#788394] mb-6">
                Saved directly to the Ṛta Wealth Administration & Client Desk queue.
              </p>

              {enqSubmitted && (
                <div className="mb-5 p-4 bg-[#24865B]/10 border border-[#24865B]/30 rounded text-sm text-[#24865B] flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Enquiry Logged Successfully</div>
                    <div className="text-xs mt-0.5 font-mono-num">
                      Reference ID: {enqSubmitted} — Viewable in Administration Portal &gt; Enquiries.
                    </div>
                  </div>
                </div>
              )}

              {enqError && (
                <div className="mb-4 p-3 bg-[#C74646]/10 border border-[#C74646]/30 rounded text-xs text-[#C74646]">
                  {enqError}
                </div>
              )}

              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="enq-name" className="block text-xs font-semibold text-[#071F45] mb-1">
                      Full Name *
                    </label>
                    <input
                      id="enq-name"
                      type="text"
                      required
                      value={enqName}
                      onChange={(e) => setEnqName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-email" className="block text-xs font-semibold text-[#071F45] mb-1">
                      Email Address *
                    </label>
                    <input
                      id="enq-email"
                      type="email"
                      required
                      value={enqEmail}
                      onChange={(e) => setEnqEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-phone" className="block text-xs font-semibold text-[#071F45] mb-1">
                      Telephone / Mobile
                    </label>
                    <input
                      id="enq-phone"
                      type="tel"
                      value={enqPhone}
                      onChange={(e) => setEnqPhone(e.target.value)}
                      placeholder="+977-98XXXXXXXX"
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-topic" className="block text-xs font-semibold text-[#071F45] mb-1">
                      Subject Area
                    </label>
                    <select
                      id="enq-topic"
                      value={enqTopic}
                      onChange={(e) => setEnqTopic(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm bg-white"
                    >
                      <option>Wealth Management & Advisory</option>
                      <option>Corporate & Institutional Treasury</option>
                      <option>IPO & Public Issue Information</option>
                      <option>Pre-IPO Qualified Investor Desk</option>
                      <option>Compliance & Grievance</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#071F45]">
                    <input
                      type="checkbox"
                      checked={enqAppointment}
                      onChange={(e) => setEnqAppointment(e.target.checked)}
                    />
                    Request an introductory Relationship Manager appointment
                  </label>
                  {enqAppointment && (
                    <input
                      type="date"
                      aria-label="Preferred appointment date"
                      value={enqDate}
                      onChange={(e) => setEnqDate(e.target.value)}
                      className="px-3 py-1.5 border border-[#E2E6ED] rounded text-xs"
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="enq-msg" className="block text-xs font-semibold text-[#071F45] mb-1">
                    Enquiry Message *
                  </label>
                  <textarea
                    id="enq-msg"
                    rows={4}
                    required
                    value={enqMessage}
                    onChange={(e) => setEnqMessage(e.target.value)}
                    placeholder="Share your investment goals, corporate treasury enquiry, or compliance question..."
                    className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#071F45] text-white text-sm font-semibold rounded hover:bg-[#0A2852] transition-colors"
                >
                  Submit Enquiry
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 8. INSTITUTIONAL FOOTER */}
      <footer className="bg-[#071F45] text-white border-t border-[#123A68]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#123A68]">
            <div className="space-y-3">
              <BrandLogo variant="light" size="lg" showWordmark={false} />
              <p className="text-xs text-white/75 leading-relaxed">
                {OFFICIAL_CREDENTIALS.philosophy}
              </p>
              <p className="text-[11px] font-mono-num text-[#E4C77C]">
                Reg. No. {OFFICIAL_CREDENTIALS.registrationNo} · PAN {OFFICIAL_CREDENTIALS.panNumber}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#E4C77C] mb-3">Platform</h4>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <a href="#about" className="hover:text-white">
                    About Ṛta Wealth
                  </a>
                </li>
                <li>
                  <a href="#services" className="hover:text-white">
                    Investment Services
                  </a>
                </li>
                <li>
                  <a href="#opportunities" className="hover:text-white">
                    Investment Marketplace
                  </a>
                </li>
                <li>
                  <a href="#calculators" className="hover:text-white">
                    Wealth Calculators
                  </a>
                </li>
                <li>
                  <a href="#research" className="hover:text-white">
                    Research & Insights
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#E4C77C] mb-3">Portals</h4>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('register')}
                    className="hover:text-white"
                  >
                    Investor Digital Onboarding
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal('login')}
                    className="hover:text-white"
                  >
                    Investor Portal Login
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('grievance')}
                    className="hover:text-white"
                  >
                    Complaint & Grievance Mechanism
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#E4C77C] mb-3">
                Governance & Disclosures
              </h4>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-white">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-white">
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('risk')} className="hover:text-white">
                    Market & Investment Risk Disclosures
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('regulatory')} className="hover:text-white">
                    SEBON / NRB Regulatory Disclosures
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-white/65">
            <p>
              © {new Date().getFullYear()} Ṛta Wealth Pvt. Ltd. All rights reserved. Regulated
              activities are offered strictly upon receipt of competent regulatory authorization.
            </p>
            <p>Demo environment clearly labeled for evaluation.</p>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 bg-[#071F45]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono-num text-[#C6A04A] font-semibold">
                  Service {selectedService.number} · {selectedService.targetClients}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#071F45] mt-1">
                  {selectedService.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close service detail"
                onClick={() => setSelectedService(null)}
                className="p-1 text-[#788394] hover:text-[#071F45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#39465A] leading-relaxed">
              {selectedService.fullDescription}
            </p>
            <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded text-xs text-[#071F45]">
              <strong>Regulatory Gate:</strong> {selectedService.authorizationStatus}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="px-4 py-2 border border-[#E2E6ED] text-xs font-medium rounded"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedService(null);
                  onOpenAuthModal('register');
                }}
                className="px-4 py-2 bg-[#071F45] text-white text-xs font-semibold rounded"
              >
                Begin Digital Onboarding
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#071F45]/60 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-2xl w-full p-6 space-y-4 my-8 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6ED] pb-4">
              <div>
                <p className="text-xs text-[#C6A04A] font-semibold">
                  {selectedProduct.category} · {selectedProduct.symbol} · {selectedProduct.status}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#071F45] mt-1">
                  {selectedProduct.title}
                </h3>
                <p className="text-xs text-[#788394] mt-0.5">{selectedProduct.issuer}</p>
              </div>
              <button
                type="button"
                aria-label="Close product details"
                onClick={() => setSelectedProduct(null)}
                className="p-1 text-[#788394] hover:text-[#071F45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F8F8F5] rounded border border-[#E2E6ED]">
                <span className="text-[#788394] block">Offer Price</span>
                <span className="font-mono-num font-semibold text-[#071F45]">
                  {formatNpr(selectedProduct.offerPriceNpr)}
                </span>
              </div>
              <div className="p-3 bg-[#F8F8F5] rounded border border-[#E2E6ED]">
                <span className="text-[#788394] block">Minimum Investment</span>
                <span className="font-mono-num font-semibold text-[#071F45]">
                  {formatNpr(selectedProduct.minInvestmentNpr)}
                </span>
              </div>
              <div className="p-3 bg-[#F8F8F5] rounded border border-[#E2E6ED]">
                <span className="text-[#788394] block">Issue Size</span>
                <span className="font-mono-num font-semibold text-[#071F45]">
                  {formatNpr(selectedProduct.issueSizeNpr)}
                </span>
              </div>
              <div className="p-3 bg-[#F8F8F5] rounded border border-[#E2E6ED]">
                <span className="text-[#788394] block">Risk Category</span>
                <span className="font-semibold text-[#071F45]">{selectedProduct.riskCategory}</span>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <h4 className="font-semibold text-[#071F45]">Investment Overview & Thesis</h4>
              <p className="text-[#39465A]">{selectedProduct.summary}</p>
              <p className="text-xs text-[#39465A]">{selectedProduct.thesis}</p>
            </div>

            <div className="p-3 bg-[#F8F8F5] border border-[#E2E6ED] rounded text-xs space-y-1">
              <div>
                <strong>Return Nature:</strong> {selectedProduct.returnTypeNote}
              </div>
              <div>
                <strong>Eligibility:</strong> {selectedProduct.eligibility}
              </div>
              <div>
                <strong>Application Workflow:</strong> {selectedProduct.applicationProcess}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#071F45] mb-1.5">Key Risk Factors</h4>
              <ul className="list-disc pl-5 text-xs text-[#39465A] space-y-1">
                {selectedProduct.riskFactors.map((rf) => (
                  <li key={rf}>{rf}</li>
                ))}
              </ul>
            </div>

            <div className="p-3 bg-[#D99A32]/10 border border-[#D99A32]/30 rounded text-xs text-[#071F45]">
              <strong>Mandatory Disclosure:</strong> {selectedProduct.disclosures}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="px-4 py-2 border border-[#E2E6ED] text-xs font-medium rounded"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  if (session.mode === 'guest') {
                    onOpenAuthModal('login');
                  } else {
                    setEnvironment('investor');
                  }
                }}
                className="px-5 py-2 bg-[#071F45] text-white text-xs font-semibold rounded"
              >
                {session.mode === 'guest'
                  ? 'Sign In to Investor Portal'
                  : 'Open in Investor Marketplace'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-[#071F45]/60 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-2xl w-full p-6 space-y-4 my-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6ED] pb-3">
              <div>
                <p className="text-xs text-[#C6A04A] font-semibold">
                  {selectedArticle.category} · {selectedArticle.publishedDate} ·{' '}
                  {selectedArticle.readTime}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#071F45] mt-1">
                  {selectedArticle.title}
                </h3>
                <p className="text-xs text-[#788394] mt-1">By {selectedArticle.author}</p>
              </div>
              <button
                type="button"
                aria-label="Close research article"
                onClick={() => setSelectedArticle(null)}
                className="p-1 text-[#788394] hover:text-[#071F45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-[#39465A] leading-relaxed whitespace-pre-line">
              {selectedArticle.body}
            </div>
            <p className="text-[11px] text-[#788394] border-t border-[#E2E6ED] pt-3">
              Research Disclaimer: Published for informational and educational reference only. Does
              not constitute a solicitation or guaranteed return projection.
            </p>
          </div>
        </div>
      )}

      {credentialViewer && (
        <div
          className="fixed inset-0 z-50 bg-[#071F45]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-xl w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#071F45]">
                {credentialViewer === 'cert'
                  ? `Certificate of Incorporation (${OFFICIAL_CREDENTIALS.registrationNo})`
                  : `IRD PAN Reservation Letter (${OFFICIAL_CREDENTIALS.panNumber})`}
              </h3>
              <button
                type="button"
                aria-label="Close document viewer"
                onClick={() => setCredentialViewer(null)}
                className="p-1 text-[#788394] hover:text-[#071F45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto border border-[#E2E6ED] rounded bg-[#F8F8F5] p-2">
              <img
                src={
                  credentialViewer === 'cert'
                    ? OFFICIAL_CREDENTIALS.certImageUrl
                    : OFFICIAL_CREDENTIALS.panImageUrl
                }
                alt="Official Statutory Document"
                referrerPolicy="no-referrer"
                className="w-full h-auto rounded"
              />
            </div>
          </div>
        </div>
      )}

      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-[#071F45]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E6ED] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#071F45]">
                {legalModal === 'privacy' && 'Privacy & Data Protection Policy'}
                {legalModal === 'terms' && 'Platform Terms & Conditions'}
                {legalModal === 'risk' && 'Investment & Market Risk Disclosures'}
                {legalModal === 'regulatory' && 'Nepal Regulatory & Licensing Disclosures'}
                {legalModal === 'grievance' && 'Investor Complaint & Grievance Mechanism'}
              </h3>
              <button
                type="button"
                aria-label="Close legal disclosure"
                onClick={() => setLegalModal(null)}
                className="p-1 text-[#788394] hover:text-[#071F45]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-[#39465A] leading-relaxed space-y-2">
              {legalModal === 'privacy' && (
                <p>
                  Ṛta Wealth Pvt. Ltd. isolates personal identification records (citizenship, PAN,
                  bank details, and KYC uploads) with role-based access control and explicit consent
                  governance. Sensitive KYC documents are never publicly exposed.
                </p>
              )}
              {legalModal === 'terms' && (
                <p>
                  This platform serves corporate informational, digital onboarding, and demonstration
                  purposes. All DEMO records, sandbox payments, and calculator projections are clearly
                  labeled and do not initiate real financial transfers.
                </p>
              )}
              {legalModal === 'risk' && (
                <p>
                  Investments in equities, IPOs, mutual funds, Pre-IPO private placements, and debt
                  instruments carry market, liquidity, credit, and interest-rate risks. Past
                  performance is not indicative of future results.
                </p>
              )}
              {legalModal === 'regulatory' && (
                <p>
                  Ṛta Wealth Pvt. Ltd. is incorporated in Nepal (Reg. No. 395186/82/83, PAN
                  623645024). Regulated securities, brokerage, PMS, merchant banking, and fund
                  management services operate strictly upon receipt of applicable SEBON, NRB, NEPSE,
                  and CDSC authorizations.
                </p>
              )}
              {legalModal === 'grievance' && (
                <p>
                  Investors may log formal grievances via the Support Ticket module inside the
                  Investor Portal or email {cmsContent.officialEmail}. Compliance Officers review
                  escalations with an immutable audit trail.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
