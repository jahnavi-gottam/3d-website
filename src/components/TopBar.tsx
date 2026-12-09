import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ViewMode } from '../data/residences';

interface TopBarProps {
  viewMode: ViewMode;
  onNavigateView: (mode: ViewMode) => void;
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onBookViewing: () => void;
}

export function TopBar({
  viewMode,
  onNavigateView,
  onOpenAbout,
  onOpenContact,
  onBookViewing,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="pointer-events-auto relative z-30 border-b border-white/10 bg-[#0D1015]/94">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-8 sm:py-3.5">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigateView('exterior')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-medium tracking-wide text-[#F4F1EA] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A26B] sm:text-2xl"
        >
          Vespera Residences
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#B8B2A6] md:flex" aria-label="Primary">
          <button
            type="button"
            onClick={() => onNavigateView('exterior')}
            className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A26B] ${
              viewMode === 'exterior'
                ? 'border-[#C8A26B] text-[#F4F1EA]'
                : 'border-transparent hover:border-white/30 hover:text-[#F4F1EA]'
            }`}
          >
            3D Towers
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('floor')}
            className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A26B] ${
              viewMode === 'floor'
                ? 'border-[#C8A26B] text-[#F4F1EA]'
                : 'border-transparent hover:border-white/30 hover:text-[#F4F1EA]'
            }`}
          >
            Floor View
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('tour')}
            className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A26B] ${
              viewMode === 'tour'
                ? 'border-[#C8A26B] text-[#F4F1EA]'
                : 'border-transparent hover:border-white/30 hover:text-[#F4F1EA]'
            }`}
          >
            360° Tour
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="shrink-0 whitespace-nowrap border-b border-transparent pb-0.5 transition-colors hover:border-white/30 hover:text-[#F4F1EA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A26B]"
          >
            About
          </button>
          <button
            type="button"
            onClick={onOpenContact}
            className="shrink-0 whitespace-nowrap border-b border-transparent pb-0.5 transition-colors hover:border-white/30 hover:text-[#F4F1EA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A26B]"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={onBookViewing}
            className="shrink-0 whitespace-nowrap rounded-lg bg-[#C8A26B] px-4 py-2 text-xs font-semibold tracking-wide text-[#0D1015] transition-colors hover:bg-[#D7B685] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4F1EA] sm:px-5 sm:py-2.5 sm:text-sm"
          >
            Book a Viewing
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-[#F4F1EA] md:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#0D1015] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {[
              { label: '3D Towers', action: () => onNavigateView('exterior') },
              { label: 'Floor View', action: () => onNavigateView('floor') },
              { label: '360° Tour', action: () => onNavigateView('tour') },
              { label: 'About', action: onOpenAbout },
              { label: 'Contact', action: onOpenContact },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.action();
                  setMobileMenuOpen(false);
                }}
                className="flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium text-[#E8E2D6] hover:bg-white/5"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
