import React, { useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { AuthAndOnboardingModal } from './components/AuthAndOnboardingModal';
import { RtaErrorBoundary } from './components/BrandLogo';
import { InvestorPortal } from './components/InvestorPortal';
import { PublicWebsite } from './components/PublicWebsite';
import { TopNav } from './components/TopNav';
import { PlatformProvider, usePlatform } from './context/PlatformContext';

function PlatformShell() {
  const { environment } = usePlatform();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');

  const openAuthModal = (tab: 'login' | 'register') => {
    setAuthInitialTab(tab);
    setAuthModalOpen(true);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F5]">
      <TopNav onOpenAuthModal={openAuthModal} onNavigateSection={scrollToSection} />

      <div className="flex-1">
        {environment === 'public' && <PublicWebsite onOpenAuthModal={openAuthModal} />}
        {environment === 'investor' && <InvestorPortal />}
        {environment === 'admin' && <AdminPortal />}
      </div>

      <AuthAndOnboardingModal
        open={authModalOpen}
        initialTab={authInitialTab}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <RtaErrorBoundary>
      <PlatformProvider>
        <PlatformShell />
      </PlatformProvider>
    </RtaErrorBoundary>
  );
}
