import { useCallback, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { ApartmentPlanModal } from './components/ApartmentPlanModal';
import { BottomDock } from './components/BottomDock';
import { ContactBookingModal } from './components/ContactBookingModal';
import { FloorViewOverlay } from './components/FloorViewOverlay';
import { PanoramaViewer } from './components/PanoramaViewer';
import { TopBar } from './components/TopBar';
import {
  ApartmentUnit,
  LightingMode,
  TowerId,
  ViewMode,
  getFloorLevel,
} from './data/residences';
import { BuildingScene } from './three/BuildingScene';

export default function App() {
  const [sceneReady, setSceneReady] = useState(false);
  const [lightingMode, setLightingMode] = useState<LightingMode>('sunset');
  const [viewMode, setViewMode] = useState<ViewMode>('exterior');
  const [selectedTower, setSelectedTower] = useState<TowerId>('east');
  const [selectedLevel, setSelectedLevel] = useState<number>(10);
  const [hoveredLevelKey, setHoveredLevelKey] = useState<string | null>(null);
  const [selectedApartment, setSelectedApartment] = useState<ApartmentUnit | null>(null);
  const [hoveredApartmentId, setHoveredApartmentId] = useState<string | null>(null);

  const [planApartment, setPlanApartment] = useState<ApartmentUnit | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingApartment, setBookingApartment] = useState<ApartmentUnit | null>(null);

  const activeFloor = getFloorLevel(selectedTower, selectedLevel);

  const handleSelectFloor = useCallback((tower: TowerId, level: number) => {
    setSelectedTower(tower);
    setSelectedLevel(level);
    const floor = getFloorLevel(tower, level);
    setSelectedApartment(floor.apartments[0] ?? null);
  }, []);

  const handleViewFloorPlan = useCallback(() => {
    if (viewMode === 'exterior') {
      const floor = getFloorLevel(selectedTower, selectedLevel);
      setSelectedApartment(floor.apartments[0] ?? null);
      setViewMode('floor');
    } else if (viewMode === 'floor') {
      const apt = selectedApartment || activeFloor.apartments[0];
      if (apt) setPlanApartment(apt);
    }
  }, [viewMode, selectedTower, selectedLevel, selectedApartment, activeFloor]);

  const handleOpenBooking = useCallback((apt: ApartmentUnit | null = null) => {
    setBookingApartment(apt);
    setPlanApartment(null);
    setAboutOpen(false);
    setBookingOpen(true);
  }, []);

  const handleNavigateView = useCallback(
    (mode: ViewMode) => {
      if (mode === 'floor' && !selectedApartment) {
        setSelectedApartment(activeFloor.apartments[0] ?? null);
      }
      setViewMode(mode);
    },
    [selectedApartment, activeFloor]
  );

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0B0E12] text-[#F4F1EA]">
      {/* Fixed 3-Zone Header */}
      <TopBar
        viewMode={viewMode}
        onNavigateView={handleNavigateView}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenContact={() => handleOpenBooking(null)}
        onBookViewing={() => handleOpenBooking(selectedApartment)}
      />

      {/* Full-Viewport 3D / 360 Workspace */}
      <main className="relative flex-1 overflow-hidden">
        {viewMode === 'tour' ? (
          <PanoramaViewer
            onExitTour={() => setViewMode('exterior')}
            onBookViewing={() => handleOpenBooking(selectedApartment)}
          />
        ) : (
          <>
            <BuildingScene
              lightingMode={lightingMode}
              viewMode={viewMode}
              selectedTower={selectedTower}
              selectedLevel={selectedLevel}
              hoveredLevelKey={hoveredLevelKey}
              selectedApartmentId={selectedApartment?.id ?? null}
              hoveredApartmentId={hoveredApartmentId}
              onSelectFloor={handleSelectFloor}
              onHoverFloor={setHoveredLevelKey}
              onSelectApartment={(apt) => setSelectedApartment(apt)}
              onHoverApartment={setHoveredApartmentId}
              onSceneReady={() => setSceneReady(true)}
            />

            {/* Hero Editorial Title & Tagline (Top-Left, unobtrusive in Exterior View) */}
            {viewMode === 'exterior' && (
              <div className="pointer-events-none fixed left-4 top-20 z-10 max-w-md sm:left-8 sm:top-24">
                <div className="rounded-xl border border-white/10 bg-[#0D1015]/78 px-4 py-3.5 shadow-xl sm:px-5 sm:py-4">
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#C8A26B]">
                    Marina Waterfront · Pre-Completion Release
                  </p>
                  <h1 className="font-display mt-1 text-3xl font-medium leading-[1.08] tracking-tight text-[#F4F1EA] [text-wrap:balance] sm:text-4xl">
                    Vespera Residences
                  </h1>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#CFC9BE] sm:text-sm">
                    Sculpted glass &amp; travertine living above the harbor. Orbit the towers or
                    select any floor to explore.
                  </p>
                </div>
              </div>
            )}

            {/* Floor View Apartment Inspector Overlay */}
            {viewMode === 'floor' && (
              <FloorViewOverlay
                floor={activeFloor}
                selectedApartment={selectedApartment}
                hoveredApartmentId={hoveredApartmentId}
                onSelectApartment={(apt) => setSelectedApartment(apt)}
                onHoverApartment={setHoveredApartmentId}
                onOpenApartmentPlan={(apt) => setPlanApartment(apt)}
                onOpenTour={() => setViewMode('tour')}
                onBackToExterior={() => setViewMode('exterior')}
              />
            )}

            {/* Collapsible Bottom Control Dock */}
            <BottomDock
              lightingMode={lightingMode}
              viewMode={viewMode}
              selectedTower={selectedTower}
              selectedLevel={selectedLevel}
              hoveredLevelKey={hoveredLevelKey}
              onChangeLighting={setLightingMode}
              onSelectFloor={handleSelectFloor}
              onViewFloorPlan={handleViewFloorPlan}
              onChangeViewMode={handleNavigateView}
            />

            {/* Loading Veil until Three.js scene finishes first frame */}
            {!sceneReady && (
              <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0E12]">
                <p className="font-display text-3xl font-medium tracking-wide text-[#F4F1EA]">
                  Vespera Residences
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#C8A26B]">
                  Loading 3D Waterfront Architecture
                </p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {planApartment && (
        <ApartmentPlanModal
          apartment={planApartment}
          onClose={() => setPlanApartment(null)}
          onBookViewing={(apt) => handleOpenBooking(apt)}
          onOpenTour={() => {
            setPlanApartment(null);
            setViewMode('tour');
          }}
        />
      )}

      {aboutOpen && (
        <AboutModal
          onClose={() => setAboutOpen(false)}
          onBookViewing={() => handleOpenBooking(selectedApartment)}
        />
      )}

      {bookingOpen && (
        <ContactBookingModal
          preselectedApartment={bookingApartment}
          selectedTowerName={activeFloor.towerName}
          selectedLevel={activeFloor.level}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </div>
  );
}
