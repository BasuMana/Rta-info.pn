import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { DEMO_INVESTORS } from '../lib/demoData';
import type { InvestorType } from '../lib/types';
import { BrandLogo } from './BrandLogo';

interface AuthAndOnboardingModalProps {
  open: boolean;
  initialTab: 'login' | 'register';
  onClose: () => void;
}

export function AuthAndOnboardingModal({
  open,
  initialTab,
  onClose,
}: AuthAndOnboardingModalProps) {
  const { loginAsDemoInvestor, loginAsDemoAdmin, loginWithGoogle, registerDemoInvestor } =
    usePlatform();
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  // Registration Wizard State (3 steps)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [investorType, setInvestorType] = useState<InvestorType>('individual');
  const [displayName, setDisplayName] = useState('');
  const [dobOrInc, setDobOrInc] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [nationality, setNationality] = useState('Nepali');
  const [panNumber, setPanNumber] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [password, setPassword] = useState('');
  const [mfaEnabled, setMfaEnabled] = useState(true);

  // Server-side DEMO OTP state
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpStatus, setOtpStatus] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setLoadingGoogle(true);
    try {
      await loginWithGoogle();
      onClose();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in could not complete in this preview window. You can use the DEMO Sandbox sessions below.'
      );
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleRequestDemoOtp = async () => {
    setAuthError(null);
    if (!email.includes('@')) {
      setAuthError('Enter a valid email address before requesting a DEMO OTP.');
      return;
    }
    try {
      const res = await fetch('/api/otp/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: email, channel: 'email' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate DEMO OTP');
      setDemoOtpHint(data.demoOtpCode);
      setOtpStatus('DEMO verification code issued by server. Enter it below to verify.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to request DEMO OTP');
    }
  };

  const handleVerifyDemoOtp = async () => {
    setAuthError(null);
    try {
      const res = await fetch('/api/otp/demo-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: email, channel: 'email', code: otpInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        throw new Error(data.error || 'Invalid DEMO verification code');
      }
      setOtpVerified(true);
      setOtpStatus('Email verified via server DEMO OTP adapter.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verification failed');
    }
  };

  const handleCompleteRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (displayName.trim().length < 2 || !email.includes('@') || mobile.trim().length < 7) {
      setAuthError('Please complete all required legal name, email, and mobile fields.');
      return;
    }
    if (password.length < 8) {
      setAuthError('Please set an account password of at least 8 characters.');
      return;
    }
    if (!otpVerified) {
      setAuthError('Please complete the DEMO OTP verification step first.');
      return;
    }
    registerDemoInvestor({
      displayName,
      email,
      mobile,
      investorType,
      nationality,
      panNumber: panNumber || 'PENDING-PAN',
      residentialAddress: residentialAddress || 'Kathmandu, Nepal',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#071F45]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-[#E2E6ED] rounded-lg max-w-2xl w-full my-8 overflow-hidden shadow-xl">
        <div className="bg-[#071F45] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo variant="light" size="sm" showWordmark={false} />
            <div>
              <h2 id="auth-modal-title" className="font-display text-lg font-semibold">
                {tab === 'login' ? 'Ṛta Wealth Portal Access' : 'Investor Digital Onboarding'}
              </h2>
              <p className="text-xs text-[#E4C77C]">
                Secure Identity & Regulatory Compliance Gateway
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal access modal"
            className="p-1.5 text-white/80 hover:text-white rounded hover:bg-[#123A68]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-4 border-b border-[#E2E6ED] flex gap-4 bg-[#F8F8F5]">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setAuthError(null);
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'login'
                ? 'border-[#C6A04A] text-[#071F45]'
                : 'border-transparent text-[#788394] hover:text-[#071F45]'
            }`}
          >
            Login & Demo Sandbox
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setAuthError(null);
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'register'
                ? 'border-[#C6A04A] text-[#071F45]'
                : 'border-transparent text-[#788394] hover:text-[#071F45]'
            }`}
          >
            Become an Investor (Guided Registration)
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {authError && (
            <div className="mb-4 p-3 bg-[#C74646]/10 border border-[#C74646]/30 rounded text-xs text-[#C74646] font-medium">
              {authError}
            </div>
          )}

          {tab === 'login' ? (
            <div className="space-y-6">
              {/* Primary Firebase Auth */}
              <div className="p-4 border border-[#E2E6ED] rounded-lg bg-[#F8F8F5]">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h3 className="font-sans text-sm font-semibold text-[#071F45]">
                      Sign In with Google (Live Firebase Authentication)
                    </h3>
                    <p className="text-xs text-[#788394] mt-1">
                      Authenticates directly against Cloud Firestore with verified session rules.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingGoogle}
                    onClick={handleGoogleSignIn}
                    className="px-4 py-2.5 bg-[#071F45] text-white text-sm font-medium rounded hover:bg-[#0A2852] transition-colors whitespace-nowrap disabled:opacity-60"
                  >
                    {loadingGoogle ? 'Connecting...' : 'Continue with Google'}
                  </button>
                </div>
              </div>

              {/* Clearly Labeled DEMO Sandbox Accounts */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-sans text-sm font-semibold text-[#071F45]">
                    Interactive Demonstration Environment (DEMO)
                  </h3>
                  <span className="text-xs font-mono-num text-[#788394]">
                    Fictional Records Only
                  </span>
                </div>
                <p className="text-xs text-[#39465A] mb-4 leading-relaxed">
                  Explore the complete investor onboarding, KYC verification, IPO/Pre-IPO application,
                  portfolio analytics, double-entry ledger, and compliance operations workflows using
                  clearly labeled DEMO personas.
                </p>

                <div className="grid grid-cols-1 gap-3">
                  {DEMO_INVESTORS.map((inv) => (
                    <div
                      key={inv.uid}
                      className="p-4 border border-[#E2E6ED] rounded-lg hover:border-[#C6A04A] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#071F45]">{inv.displayName}</p>
                        <p className="text-xs text-[#788394] mt-0.5 font-mono-num">
                          {inv.investorId} · {inv.investorType.toUpperCase()} · KYC: {inv.kycStatus}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          loginAsDemoInvestor(inv.uid);
                          onClose();
                        }}
                        className="px-3.5 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded hover:bg-[#071F45] hover:text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        Enter Investor Portal
                      </button>
                    </div>
                  ))}

                  <div className="p-4 border border-[#C6A04A]/60 bg-[#F8F8F5] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#071F45]">
                        Administration & Compliance Operations Desk (DEMO)
                      </p>
                      <p className="text-xs text-[#788394] mt-0.5">
                        Test all 11 RBAC roles: KYC review, product publishing, ledger & CMS.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        loginAsDemoAdmin('Super Administrator');
                        onClose();
                      }}
                      className="px-3.5 py-2 bg-[#C6A04A] text-[#071F45] text-xs font-semibold rounded hover:bg-[#E4C77C] transition-colors whitespace-nowrap shrink-0"
                    >
                      Enter Admin Portal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCompleteRegistration} className="space-y-5">
              {/* Step progress indicator */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { num: 1, label: '01. Investor Category' },
                  { num: 2, label: '02. Legal & Tax Details' },
                  { num: 3, label: '03. Security & OTP' },
                ].map((s) => (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setStep(s.num as 1 | 2 | 3)}
                    className={`py-2 px-3 rounded border text-left font-medium transition-colors ${
                      step === s.num
                        ? 'bg-[#071F45] text-white border-[#071F45]'
                        : step > s.num
                          ? 'bg-[#24865B]/10 text-[#24865B] border-[#24865B]/30'
                          : 'bg-[#F8F8F5] text-[#788394] border-[#E2E6ED]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {step === 1 && (
                <div className="space-y-4">
                  <p className="text-sm text-[#39465A]">
                    Select the legal capacity under which you are establishing your Ṛta Wealth
                    investment profile:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        value: 'individual' as const,
                        title: 'Individual Investor',
                        desc: 'Resident Nepali citizen investing in personal capacity.',
                      },
                      {
                        value: 'joint' as const,
                        title: 'Joint Investor',
                        desc: 'Co-held account where supported by CDSC & bank mandates.',
                      },
                      {
                        value: 'corporate' as const,
                        title: 'Corporate Investor',
                        desc: 'Private or public limited company registered in Nepal.',
                      },
                      {
                        value: 'institutional' as const,
                        title: 'Institutional Investor',
                        desc: 'Retirement funds, trusts, insurance, or licensed institutions.',
                      },
                      {
                        value: 'non_resident' as const,
                        title: 'Non-Resident Investor (NRN)',
                        desc: 'Eligible non-resident Nepali subject to NRB/SEBON rules.',
                      },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setInvestorType(opt.value)}
                        className={`p-3.5 rounded border text-left transition-colors ${
                          investorType === opt.value
                            ? 'border-[#071F45] bg-[#071F45]/5'
                            : 'border-[#E2E6ED] hover:border-[#C6A04A]'
                        }`}
                      >
                        <div className="text-sm font-semibold text-[#071F45]">{opt.title}</div>
                        <div className="text-xs text-[#788394] mt-1">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#071F45] text-white text-sm font-medium rounded hover:bg-[#0A2852]"
                    >
                      Continue to Legal Details <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Full Legal Name / Entity Name *
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g., Sita Gurung"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-dob" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Date of Birth / Incorporation *
                      </label>
                      <input
                        id="reg-dob"
                        type="date"
                        value={dobOrInc}
                        onChange={(e) => setDobOrInc(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Email Address *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="investor@example.com"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-mobile" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Mobile Number *
                      </label>
                      <input
                        id="reg-mobile"
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+977-98XXXXXXXX"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-pan" className="block text-xs font-semibold text-[#071F45] mb-1">
                        PAN / Tax Identification Number
                      </label>
                      <input
                        id="reg-pan"
                        type="text"
                        value={panNumber}
                        onChange={(e) => setPanNumber(e.target.value)}
                        placeholder="9-digit IRD PAN"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-nat" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Nationality / Jurisdiction
                      </label>
                      <input
                        id="reg-nat"
                        type="text"
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-res" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Residential / Registered Address
                      </label>
                      <input
                        id="reg-res"
                        type="text"
                        value={residentialAddress}
                        onChange={(e) => setResidentialAddress(e.target.value)}
                        placeholder="Ward, Municipality, District"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-perm" className="block text-xs font-semibold text-[#071F45] mb-1">
                        Permanent Address
                      </label>
                      <input
                        id="reg-perm"
                        type="text"
                        value={permanentAddress}
                        onChange={(e) => setPermanentAddress(e.target.value)}
                        placeholder="Same as residential or permanent"
                        className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2 border border-[#E2E6ED] text-sm rounded text-[#39465A]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#071F45] text-white text-sm font-medium rounded hover:bg-[#0A2852]"
                    >
                      Continue to Security & OTP <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="p-4 bg-[#F8F8F5] border border-[#E2E6ED] rounded space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#071F45]">
                        <ShieldCheck className="w-4 h-4 text-[#C6A04A]" />
                        <span>Server-Side Email OTP Verification (DEMO Adapter)</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestDemoOtp}
                        className="px-3 py-1.5 bg-[#071F45] text-white text-xs font-medium rounded hover:bg-[#0A2852]"
                      >
                        Request DEMO OTP
                      </button>
                    </div>
                    {demoOtpHint && (
                      <p className="text-xs font-mono-num text-[#071F45] bg-white p-2 border border-[#E2E6ED] rounded">
                        DEMO Server Code: <strong>{demoOtpHint}</strong> (Shown only in DEMO mode)
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="Enter 6-digit DEMO OTP"
                        aria-label="Enter 6-digit DEMO OTP"
                        className="flex-1 px-3 py-2 border border-[#E2E6ED] rounded text-sm font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyDemoOtp}
                        className="px-4 py-2 border border-[#071F45] text-[#071F45] text-xs font-semibold rounded hover:bg-[#071F45] hover:text-white"
                      >
                        Verify OTP
                      </button>
                    </div>
                    {otpStatus && (
                      <p className="text-xs text-[#24865B] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {otpStatus}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-pwd" className="block text-xs font-semibold text-[#071F45] mb-1">
                      Create Strong Password (min 8 characters) *
                    </label>
                    <input
                      id="reg-pwd"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-3 py-2 border border-[#E2E6ED] rounded text-sm"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#39465A]">
                    <input
                      type="checkbox"
                      checked={mfaEnabled}
                      onChange={(e) => setMfaEnabled(e.target.checked)}
                    />
                    <Lock className="w-3.5 h-3.5 text-[#C6A04A]" />
                    Enable Multi-Factor Authentication (MFA) on portal sign-in
                  </label>

                  <div className="flex justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2 border border-[#E2E6ED] text-sm rounded text-[#39465A]"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C6A04A] text-[#071F45] text-sm font-semibold rounded hover:bg-[#E4C77C]"
                    >
                      <UserCheck className="w-4 h-4" /> Complete Onboarding & Enter Portal
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
