import { ArrowRight, ChevronDown, ChevronUp, Moon, Sun, Sunset } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  LightingMode,
  TOWER_LEVELS,
  TowerId,
  ViewMode,
  getFloorLevel,
} from '../data/residences';

interface BottomDockProps {
  lightingMode: LightingMode;
  viewMode: ViewMode;
  selectedTower: TowerId;
  selectedLevel: number;
  hoveredLevelKey: string | null;
  onChangeLighting: (mode: LightingMode) => void;
  onSelectFloor: (tower: TowerId, level: number) => void;
  onViewFloorPlan: () => void;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function BottomDock({
  lightingMode,
  viewMode,
  selectedTower,
  selectedLevel,
  hoveredLevelKey,
  onChangeLighting,
  onSelectFloor,
  onViewFloorPlan,
  onChangeViewMode,
}: BottomDockProps) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        setCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Determine active level readout (hovered floor takes visual preview priority in exterior mode)
  let activeTower = selectedTower;
  let activeLevel = selectedLevel;
  if (viewMode === 'exterior' && hoveredLevelKey) {
    const [t, l] = hoveredLevelKey.split('-');
    if (t === 'east' || t === 'west') {
      activeTower = t;
      activeLevel = Number(l);
    }
  }

  const floorObj = getFloorLevel(activeTower, activeLevel);
  const levelsForSelectedTower = TOWER_LEVELS[selectedTower];
  const availableCount = floorObj.apartments.filter((a) => a.status === 'Available').length;

  return (
    <div
      className={`pointer-events-none fixed bottom-4 left-1/2 z-20 w-[min(960px,94vw)] -translate-x-1/2 transition-transform duration-200 ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Tab */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="pointer-events-auto flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#0F1318]/94 px-3.5 py-1.5 text-xs font-medium text-[#C8C2B8] transition-colors hover:text-[#F4F1EA]"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">Hide Controls</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Panel (no backdrop-blur over WebGL) */}
      <div className="pointer-events-auto rounded-xl border border-white/12 bg-[#0F1318]/94 p-3 shadow-2xl sm:p-4">
        {/* Top Row: Selected / Hovered Floor Summary + Primary Floor Plan CTA + Lighting Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="font-display text-lg font-medium leading-tight text-[#F4F1EA] sm:text-xl">
                {floorObj.label}
              </p>
              <p className="text-xs text-[#9E988E]">
                <span>{floorObj.towerName}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono-tabular">{floorObj.apartments.length} Residences</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="text-[#C8A26B]">{availableCount} Available</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onViewFloorPlan}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#C8A26B] px-3.5 py-1.5 text-xs font-semibold text-[#0D1015] transition-colors hover:bg-[#D7B685]"
            >
              <span>{viewMode === 'floor' ? 'Inspect Residences' : 'View Floor Plan'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Lighting & View Segmented Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Day / Sunset / Night Switch */}
            <div className="flex items-center rounded-lg border border-white/10 bg-[#171C23] p-0.5" role="group" aria-label="Lighting mode">
              {(
                [
                  { id: 'day', label: 'Day', icon: Sun },
                  { id: 'sunset', label: 'Sunset', icon: Sunset },
                  { id: 'night', label: 'Night', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = lightingMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeLighting(id)}
                    className={`flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#28303B] text-[#F4F1EA]'
                        : 'text-[#9E988E] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* 3D Exterior / Floor View Switch */}
            <div className="flex items-center rounded-lg border border-white/10 bg-[#171C23] p-0.5" role="group" aria-label="3D view mode">
              <button
                type="button"
                onClick={() => onChangeViewMode('exterior')}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'exterior'
                    ? 'bg-[#28303B] text-[#F4F1EA]'
                    : 'text-[#9E988E] hover:text-[#F4F1EA]'
                }`}
              >
                Exterior
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('floor')}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'floor'
                    ? 'bg-[#28303B] text-[#F4F1EA]'
                    : 'text-[#9E988E] hover:text-[#F4F1EA]'
                }`}
              >
                Floor View
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Row: Tower Selector + Interactive Floor Picker Strip */}
        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          {/* Tower Switcher */}
          <div className="flex shrink-0 items-center rounded-lg border border-white/10 bg-[#171C23] p-0.5">
            {(['east', 'west'] as TowerId[]).map((tId) => {
              const isEast = tId === 'east';
              const active = selectedTower === tId;
              return (
                <button
                  key={tId}
                  type="button"
                  onClick={() => {
                    const maxLvl = TOWER_LEVELS[tId][TOWER_LEVELS[tId].length - 1].level;
                    onSelectFloor(tId, Math.min(selectedLevel, maxLvl));
                  }}
                  className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#C8A26B]/20 text-[#E8C897]'
                      : 'text-[#9E988E] hover:text-[#F4F1EA]'
                  }`}
                >
                  {isEast ? 'East Tower' : 'West Tower'}
                </button>
              );
            })}
          </div>

          {/* Horizontal Scrollable Floor Picker */}
          <div
            className="flex flex-1 items-center gap-1 overflow-x-auto pb-0.5"
            role="listbox"
            aria-label="Select floor level"
          >
            {levelsForSelectedTower.map((lvl) => {
              const isSelected = selectedLevel === lvl.level;
              const isHovered = hoveredLevelKey === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelectFloor(selectedTower, lvl.level)}
                  className={`font-mono-tabular min-h-[34px] min-w-[44px] shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-[#C8A26B] bg-[#C8A26B] text-[#0D1015]'
                      : isHovered
                        ? 'border-[#C8A26B]/60 bg-[#1E242C] text-[#F4F1EA]'
                        : 'border-white/8 bg-[#161B22] text-[#B8B2A6] hover:border-white/25 hover:text-[#F4F1EA]'
                  }`}
                >
                  {lvl.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
