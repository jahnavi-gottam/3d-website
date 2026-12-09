import { ArrowLeft, Compass, Eye, Maximize2 } from 'lucide-react';
import { ApartmentUnit, FloorLevel } from '../data/residences';

interface FloorViewOverlayProps {
  floor: FloorLevel;
  selectedApartment: ApartmentUnit | null;
  hoveredApartmentId: string | null;
  onSelectApartment: (apt: ApartmentUnit) => void;
  onHoverApartment: (aptId: string | null) => void;
  onOpenApartmentPlan: (apt: ApartmentUnit) => void;
  onOpenTour: () => void;
  onBackToExterior: () => void;
}

export function FloorViewOverlay({
  floor,
  selectedApartment,
  hoveredApartmentId,
  onSelectApartment,
  onHoverApartment,
  onOpenApartmentPlan,
  onOpenTour,
  onBackToExterior,
}: FloorViewOverlayProps) {
  const activeApartment =
    floor.apartments.find((a) => a.id === hoveredApartmentId) ||
    selectedApartment ||
    floor.apartments[0];

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-10 mx-auto flex max-w-[1440px] flex-col justify-between gap-3 px-4 pt-3 sm:px-8">
      {/* Top Bar inside Floor View: Back + Unit Quick Tabs */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-white/12 bg-[#0F1318]/92 p-2 shadow-xl">
          <button
            type="button"
            onClick={onBackToExterior}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#171C23] px-3 py-1.5 text-xs font-medium text-[#E8E2D6] transition-colors hover:bg-[#222933]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Towers</span>
          </button>

          <div className="h-5 w-px bg-white/10" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Floor apartments">
            {floor.apartments.map((apt) => {
              const isSelected = activeApartment?.id === apt.id;
              return (
                <button
                  key={apt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectApartment(apt)}
                  onMouseEnter={() => onHoverApartment(apt.id)}
                  onMouseLeave={() => onHoverApartment(null)}
                  className={`font-mono-tabular min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#C8A26B] text-[#0D1015]'
                      : 'bg-[#171C23] text-[#C8C2B8] hover:bg-[#232A34] hover:text-[#F4F1EA]'
                  }`}
                >
                  {apt.unitCode}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Apartment Card (Compact, high-contrast, never blocking center 3D floorplate) */}
        {activeApartment && (
          <div className="pointer-events-auto w-full max-w-sm rounded-xl border border-white/12 bg-[#0F1318]/94 p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#C8A26B]">
                  {activeApartment.towerName} · Level {activeApartment.level} · Unit {activeApartment.unitCode}
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-medium text-[#F4F1EA]">
                  {activeApartment.type}
                </h2>
              </div>
              <span
                className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium ${
                  activeApartment.status === 'Available'
                    ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                    : activeApartment.status === 'Reserved'
                      ? 'border-amber-500/40 bg-amber-950/60 text-amber-300'
                      : 'border-slate-500/40 bg-slate-800/70 text-slate-300'
                }`}
              >
                {activeApartment.status}
              </span>
            </div>

            {/* Key Architectural Metrics */}
            <div className="mt-3 grid grid-cols-4 gap-2 border-y border-white/10 py-2.5 text-center">
              <div>
                <p className="font-mono-tabular text-sm font-semibold text-[#F4F1EA]">
                  {activeApartment.areaSqm} m²
                </p>
                <p className="text-[11px] text-[#9E988E]">Area</p>
              </div>
              <div>
                <p className="font-mono-tabular text-sm font-semibold text-[#F4F1EA]">
                  {activeApartment.bedrooms}
                </p>
                <p className="text-[11px] text-[#9E988E]">Beds</p>
              </div>
              <div>
                <p className="font-mono-tabular text-sm font-semibold text-[#F4F1EA]">
                  {activeApartment.bathrooms}
                </p>
                <p className="text-[11px] text-[#9E988E]">Baths</p>
              </div>
              <div>
                <p className="font-mono-tabular text-sm font-semibold text-[#F4F1EA]">
                  {activeApartment.balconies}
                </p>
                <p className="text-[11px] text-[#9E988E]">Balconies</p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-[#B8B2A6]">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[#C8A26B]" />
                {activeApartment.aspect}
              </span>
              <span className="font-mono-tabular font-medium text-[#F4F1EA]">
                {activeApartment.priceFormatted}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenApartmentPlan(activeApartment)}
                className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#C8A26B] px-3 py-2 text-xs font-semibold text-[#0D1015] transition-colors hover:bg-[#D7B685]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Open Floor Plan</span>
              </button>
              <button
                type="button"
                onClick={onOpenTour}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#171C23] px-3 py-2 text-xs font-medium text-[#F4F1EA] transition-colors hover:bg-[#232A34]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>360°</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
