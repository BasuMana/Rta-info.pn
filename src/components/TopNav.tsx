import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { BrandLogo } from './BrandLogo';

interface TopNavProps {
  onOpenAuthModal: (initialTab: 'login' | 'register') => void;
  onNavigateSection: (sectionId: string) => void;
}

export function TopNav({ onOpenAuthModal, onNavigateSection }: TopNavProps) {
  const { environment, setEnvironment, session, cmsContent, activeInvestor, logout } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (sectionId: string) => {
    setMobileOpen(false);
    if (environment !== 'public') {
      setEnvironment('public');
      setTimeout(() => onNavigateSection(sectionId), 40);
    } else {
      onNavigateSection(sectionId);
    }
  };

  return (
    <div className="sticky top-0 z-40 no-print">
      {cmsContent.announcementActive && (
        <div className="bg-[#071F45] text-[#E4C77C] border-b border-[#123A68] px-4 py-1.5 text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="truncate font-medium">{cmsContent.announcementText}</p>
            <button
              type="button"
              onClick={() => handleNavClick('regulatory-credentials')}
              className="text-white/90 hover:text-[#E4C77C] underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Credentials
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-[#E2E6ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean brand wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home');
            }}
            className="shrink-0"
            aria-label="Ṛta Wealth Home"
          >
            <BrandLogo variant="dark" size="md" />
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#39465A]"
          >
            <button
              type="button"
              onClick={() => handleNavClick('about')}
              className="hover:text-[#071F45] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('services')}
              className="hover:text-[#071F45] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('opportunities')}
              className="hover:text-[#071F45] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Opportunities
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('research')}
              className="hover:text-[#071F45] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Research
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="hover:text-[#071F45] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {session.mode === 'guest' ? (
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="px-4 py-2 bg-[#071F45] text-white text-sm font-medium rounded hover:bg-[#0A2852] transition-colors whitespace-nowrap shrink-0"
              >
                Investor Portal
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setEnvironment(environment === 'investor' ? 'public' : 'investor')
                  }
                  className="px-3.5 py-2 bg-[#071F45] text-white text-xs sm:text-sm font-medium rounded hover:bg-[#0A2852] transition-colors whitespace-nowrap shrink-0"
                >
                  {environment === 'investor'
                    ? 'Public Site'
                    : `Portal (${activeInvestor?.displayName.split(' ')[0] ?? 'Investor'})`}
                </button>
                {(session.mode === 'demo-admin' || session.isAdminVerified) && (
                  <button
                    type="button"
                    onClick={() =>
                      setEnvironment(environment === 'admin' ? 'investor' : 'admin')
                    }
                    className="hidden sm:inline-flex px-3 py-2 border border-[#C6A04A] text-[#071F45] text-xs font-medium rounded hover:bg-[#F8F8F5] transition-colors whitespace-nowrap shrink-0"
                  >
                    {environment === 'admin' ? 'Investor View' : 'Admin Desk'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="hidden sm:inline-flex px-2.5 py-2 text-xs text-[#788394] hover:text-[#C74646] whitespace-nowrap shrink-0"
                >
                  Sign Out
                </button>
              </div>
            )}

            <button
              type="button"
              className="lg:hidden p-2 text-[#071F45] rounded hover:bg-[#F0F2F5]"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E2E6ED] bg-white px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'About Us', id: 'about' },
                { label: 'Services', id: 'services' },
                { label: 'Opportunities', id: 'opportunities' },
                { label: 'Calculators', id: 'calculators' },
                { label: 'Research & Insights', id: 'research' },
                { label: 'Contact Us', id: 'contact' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="text-left px-3 py-2.5 text-sm font-medium text-[#39465A] hover:bg-[#F8F8F5] rounded"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E2E6ED] flex items-center gap-2">
              {session.mode === 'guest' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuthModal('register');
                    }}
                    className="flex-1 py-2.5 border border-[#071F45] text-[#071F45] text-sm font-medium rounded"
                  >
                    Become an Investor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuthModal('login');
                    }}
                    className="flex-1 py-2.5 bg-[#071F45] text-white text-sm font-medium rounded"
                  >
                    Login
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                  className="w-full py-2.5 border border-[#C74646] text-[#C74646] text-sm font-medium rounded"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
