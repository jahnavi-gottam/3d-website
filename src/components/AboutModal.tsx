import { Building2, Calendar, X } from 'lucide-react';
import { useState } from 'react';
import { EXTERIOR_IMAGE_URL } from '../data/residences';

interface AboutModalProps {
  onClose: () => void;
  onBookViewing: () => void;
}

export function AboutModal({ onClose, onBookViewing }: AboutModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090B0E]/88 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#12161C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#C8A26B]">Architectural Monolith & Masterplan</p>
            <h2 id="about-modal-title" className="font-display text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
              About Vespera Residences
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#1A2028] text-[#D7D1C6] hover:bg-[#252D38] hover:text-white"
            aria-label="Close about dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Architectural Exterior Photography with fallback */}
          <div className="relative min-h-[260px] bg-[#181D24] md:col-span-6">
            {imgFailed ? (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1C222B] to-[#0E1217] p-8 text-center">
                <Building2 className="h-10 w-10 text-[#C8A26B]" />
                <p className="font-display mt-3 text-xl text-[#F4F1EA]">Vespera Waterfront Towers</p>
              </div>
            ) : (
              <img
                src={EXTERIOR_IMAGE_URL}
                alt="Vespera Residences twin stepped travertine towers at twilight"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            )}
          </div>

          {/* Architectural Narrative */}
          <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
            <div>
              <p className="text-sm leading-relaxed text-[#D6D0C4]">
                Positioned along the private marina peninsula, Vespera Residences pairs two
                stepped limestone-and-glass towers with landscaped reflection courts and a
                220-meter timber waterfront promenade.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#B8B2A6]">
                Every level steps inward to carve deep-set travertine terraces, framing
                unobstructed harbor vistas while sheltering interiors beneath brushed bronze
                solar fins and triple-pane acoustic curtain walls.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 border-y border-white/10 py-4">
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-[#F4F1EA]">2 Towers</p>
                  <p className="text-xs text-[#9E988E]">14 & 12 Levels</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-[#F4F1EA]">92 Homes</p>
                  <p className="text-xs text-[#9E988E]">1 to 4 Bedroom Suites</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-[#F4F1EA]">3.20 m</p>
                  <p className="text-xs text-[#9E988E]">Clear Ceiling Height</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xl font-semibold text-[#F4F1EA]">Q4 2027</p>
                  <p className="text-xs text-[#9E988E]">Target Completion</p>
                </div>
              </div>

              <div className="mt-5 text-xs text-[#B8B2A6]">
                <p className="font-semibold uppercase tracking-wider text-[#9E988E]">
                  Resident Amenities
                </p>
                <p className="mt-2 leading-relaxed">
                  25m thermal infinity lap pool · Thermal cedar sauna & hammam · Private marina
                  berth concierge · Resident wine vault · 24/7 valet gallery.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onBookViewing}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#C8A26B] px-4 py-2.5 text-sm font-semibold text-[#0D1015] transition-colors hover:bg-[#D7B685]"
              >
                <Calendar className="h-4 w-4" />
                <span>Schedule Private Tour</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
