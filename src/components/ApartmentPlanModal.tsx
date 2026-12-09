import { Calendar, Compass, Eye, X } from 'lucide-react';
import { useState } from 'react';
import { ApartmentUnit, RoomSpec } from '../data/residences';

interface ApartmentPlanModalProps {
  apartment: ApartmentUnit;
  onClose: () => void;
  onBookViewing: (apartment: ApartmentUnit) => void;
  onOpenTour: () => void;
}

function getRoomFill(kind: RoomSpec['kind'], isHighlighted: boolean): string {
  if (isHighlighted) return '#E8D5B5';
  switch (kind) {
    case 'terrace':
      return '#E5E7E2';
    case 'bath':
      return '#E4E8EC';
    case 'kitchen':
      return '#EFEAE0';
    case 'living':
      return '#F7F4EC';
    case 'bedroom':
      return '#F3EFE6';
    case 'foyer':
      return '#EAE6DC';
  }
}

export function ApartmentPlanModal({
  apartment,
  onClose,
  onBookViewing,
  onOpenTour,
}: ApartmentPlanModalProps) {
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090B0E]/88 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#12161C] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-medium text-[#C8A26B]">
              {apartment.towerName} · Level {apartment.level} · Residence {apartment.unitCode}
            </p>
            <h2 id="plan-modal-title" className="font-display text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
              {apartment.type} — Architectural Floor Plan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-[#1A2028] text-[#D7D1C6] transition-colors hover:bg-[#252D38] hover:text-white"
            aria-label="Close floor plan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body: CAD Blueprint + Specification Panel */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Precision Architectural CAD Floor Plan */}
          <div className="flex flex-col justify-between bg-[#F4F1E8] p-5 text-[#181B20] sm:p-7 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#181B20]/15 pb-3 text-xs">
              <span className="font-mono-tabular font-medium tracking-wider uppercase text-[#181B20]/75">
                Scale 1:100 · {apartment.unitCode}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#181B20]/80">
                <Compass className="h-3.5 w-3.5" />
                {apartment.aspect}
              </span>
            </div>

            {/* Interactive SVG CAD Drawing */}
            <div className="my-4 flex items-center justify-center">
              <svg
                viewBox="0 0 100 76"
                className="w-full max-w-[540px] select-none"
                role="img"
                aria-label={`Detailed floor plan for ${apartment.unitLabel}`}
              >
                <defs>
                  <pattern id="terraceDeck" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="2.2" stroke="#9AA196" strokeWidth="0.22" />
                  </pattern>
                  <pattern id="bathTile" width="2.5" height="2.5" patternUnits="userSpaceOnUse">
                    <path d="M 2.5 0 L 0 0 0 2.5" fill="none" stroke="#B6C0CA" strokeWidth="0.18" />
                  </pattern>
                </defs>

                {/* Subtle Drafting Grid Background */}
                <rect x="1" y="1" width="98" height="74" fill="#FAF8F2" stroke="#181B20" strokeWidth="0.2" strokeOpacity="0.18" />

                {/* Rooms */}
                {apartment.rooms.map((room) => {
                  const isHighlighted = hoveredRoomId === room.id;
                  return (
                    <g
                      key={room.id}
                      onMouseEnter={() => setHoveredRoomId(room.id)}
                      onMouseLeave={() => setHoveredRoomId(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={room.x}
                        y={room.y}
                        width={room.w}
                        height={room.h}
                        fill={getRoomFill(room.kind, isHighlighted)}
                        stroke="#1A1D22"
                        strokeWidth={room.kind === 'terrace' ? '0.45' : '0.85'}
                        strokeDasharray={room.kind === 'terrace' ? '1.4 0.8' : undefined}
                      />

                      {room.kind === 'terrace' && (
                        <rect
                          x={room.x}
                          y={room.y}
                          width={room.w}
                          height={room.h}
                          fill="url(#terraceDeck)"
                          opacity="0.55"
                          pointerEvents="none"
                        />
                      )}

                      {room.kind === 'bath' && (
                        <rect
                          x={room.x}
                          y={room.y}
                          width={room.w}
                          height={room.h}
                          fill="url(#bathTile)"
                          opacity="0.65"
                          pointerEvents="none"
                        />
                      )}

                      {/* Schematic Architectural Furniture Outlines */}
                      {room.kind === 'living' && (
                        <g opacity="0.35" stroke="#1A1D22" strokeWidth="0.3" fill="none" pointerEvents="none">
                          <rect x={room.x + room.w * 0.2} y={room.y + room.h * 0.35} width={room.w * 0.56} height={room.h * 0.28} rx="0.8" />
                          <circle cx={room.x + room.w * 0.48} cy={room.y + room.h * 0.74} r={Math.min(room.w, room.h) * 0.11} />
                        </g>
                      )}
                      {room.kind === 'kitchen' && (
                        <g opacity="0.4" stroke="#1A1D22" strokeWidth="0.3" fill="none" pointerEvents="none">
                          <rect x={room.x + room.w * 0.18} y={room.y + room.h * 0.48} width={room.w * 0.64} height={room.h * 0.24} rx="0.4" />
                        </g>
                      )}
                      {room.kind === 'bedroom' && (
                        <g opacity="0.35" stroke="#1A1D22" strokeWidth="0.3" fill="none" pointerEvents="none">
                          <rect x={room.x + room.w * 0.24} y={room.y + room.h * 0.18} width={room.w * 0.52} height={room.h * 0.46} rx="0.5" />
                        </g>
                      )}

                      {/* Room Label & Area */}
                      <text
                        x={room.x + room.w / 2}
                        y={room.y + room.h / 2 - 0.8}
                        textAnchor="middle"
                        fontSize="2.35"
                        fontWeight="600"
                        fill="#181B20"
                        pointerEvents="none"
                      >
                        {room.label}
                      </text>
                      <text
                        x={room.x + room.w / 2}
                        y={room.y + room.h / 2 + 2.4}
                        textAnchor="middle"
                        fontSize="1.9"
                        fill="#5A5E66"
                        pointerEvents="none"
                      >
                        {room.dimensions} · {room.areaSqm} m²
                      </text>
                    </g>
                  );
                })}

                {/* Outer Glazing Perimeter Accent Line */}
                <rect
                  x="4"
                  y="4"
                  width="92"
                  height="68"
                  fill="none"
                  stroke="#9C7B48"
                  strokeWidth="0.3"
                  strokeOpacity="0.5"
                  pointerEvents="none"
                />
              </svg>
            </div>

            {/* Graphic Scale Bar & Drawing Note */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#181B20]/15 pt-3 text-[11px] text-[#181B20]/70">
              <div className="flex items-center gap-2">
                <div className="flex h-2 w-24 overflow-hidden border border-[#181B20]/60">
                  <div className="w-1/3 bg-[#181B20]" />
                  <div className="w-1/3 bg-transparent" />
                  <div className="w-1/3 bg-[#181B20]" />
                </div>
                <span className="font-mono-tabular">0 — 2m — 5m</span>
              </div>
              <span>Dimensions approximate · Ceiling height 3.20m</span>
            </div>
          </div>

          {/* Right: Key Numbers, Room Schedule & Actions */}
          <div className="flex flex-col justify-between bg-[#12161C] p-5 sm:p-7 lg:col-span-5">
            <div>
              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 border-b border-white/10 pb-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#9E988E]">Internal + Terrace</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-semibold text-[#F4F1EA]">
                    {apartment.areaSqm} m²
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#7D786E]">
                    {apartment.areaSqft.toLocaleString()} sq ft
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#9E988E]">Configuration</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-semibold text-[#F4F1EA]">
                    {apartment.bedrooms} Bed / {apartment.bathrooms} Bath
                  </p>
                  <p className="text-[11px] text-[#7D786E]">
                    {apartment.balconies} {apartment.balconies === 1 ? 'Balcony' : 'Balconies'}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#9E988E]">Guide Price</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-semibold text-[#C8A26B]">
                    {apartment.priceFormatted}
                  </p>
                  <p className="text-[11px] text-[#7D786E]">{apartment.status}</p>
                </div>
              </div>

              {/* Room Dimensions Schedule */}
              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9E988E]">
                  Room Schedule
                </h3>
                <div className="mt-2.5 divide-y divide-white/8">
                  {apartment.rooms.map((room) => (
                    <div
                      key={room.id}
                      onMouseEnter={() => setHoveredRoomId(room.id)}
                      onMouseLeave={() => setHoveredRoomId(null)}
                      className={`flex items-center justify-between py-2 text-xs transition-colors ${
                        hoveredRoomId === room.id ? 'text-[#C8A26B]' : 'text-[#D8D2C7]'
                      }`}
                    >
                      <span className="font-medium">{room.label}</span>
                      <span className="font-mono-tabular text-[#9E988E]">
                        {room.dimensions} · {room.areaSqm} m²
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Material Highlights */}
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9E988E]">
                  Residence Highlights
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#C8C2B8]">
                  {apartment.highlights.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col gap-2.5 border-t border-white/10 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={() => onBookViewing(apartment)}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#C8A26B] px-4 py-2.5 text-sm font-semibold text-[#0D1015] transition-colors hover:bg-[#D7B685]"
              >
                <Calendar className="h-4 w-4" />
                <span>Book a Viewing</span>
              </button>
              <button
                type="button"
                onClick={onOpenTour}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#191F27] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors hover:bg-[#232B36]"
              >
                <Eye className="h-4 w-4" />
                <span>360° Room Tour</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
