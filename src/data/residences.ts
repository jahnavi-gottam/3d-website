export type LightingMode = 'day' | 'sunset' | 'night';

export type ViewMode = 'exterior' | 'floor' | 'tour';

export type TowerId = 'east' | 'west';

export type AvailabilityStatus = 'Available' | 'Reserved' | 'Sold';

export interface RoomSpec {
  id: string;
  label: string;
  dimensions: string;
  areaSqm: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'living' | 'kitchen' | 'bedroom' | 'bath' | 'terrace' | 'foyer';
}

export interface ApartmentUnit {
  id: string;
  tower: TowerId;
  towerName: string;
  level: number;
  unitCode: string;
  unitLabel: string;
  type: string;
  areaSqm: number;
  areaSqft: number;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  aspect: string;
  priceFormatted: string;
  status: AvailabilityStatus;
  /** Normalized coordinates on the floorplate (-1..1 in X and Z for 3D floor view) */
  plateBounds: {
    x: number;
    z: number;
    w: number;
    d: number;
    terraceSide: 'south' | 'north' | 'east' | 'west';
  };
  /** Architectural CAD rooms within 100x76 svg viewBox */
  rooms: RoomSpec[];
  highlights: string[];
}

export interface FloorLevel {
  id: string;
  tower: TowerId;
  towerName: string;
  level: number;
  label: string;
  shortLabel: string;
  elevationMeters: number;
  slabWidth: number;
  slabDepth: number;
  apartments: ApartmentUnit[];
}

export interface TourRoom {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  initialYaw: number;
  initialPitch: number;
  hotspots: Array<{
    id: string;
    label: string;
    yaw: number;
    pitch: number;
    detail: string;
  }>;
}

export const TOUR_ROOMS: TourRoom[] = [
  {
    id: 'living-kitchen',
    title: 'Living + Kitchen',
    subtitle: 'Double-aspect harbor salon with honed Calacatta island',
    imageUrl: '/src/assets/images/pano_living_kitchen_1796804411748.jpg',
    initialYaw: 0,
    initialPitch: -2,
    hotspots: [
      {
        id: 'island',
        label: 'Monolithic Marble Island',
        yaw: 48,
        pitch: -12,
        detail: 'Book-matched Calacatta marble waterfall counter with integrated Gaggenau induction.',
      },
      {
        id: 'glazing',
        label: 'Acoustic Curtain Wall',
        yaw: -8,
        pitch: 2,
        detail: '3.2m floor-to-ceiling low-iron triple glazing with motorized solar shades.',
      },
      {
        id: 'flooring',
        label: 'Honed Roman Travertine',
        yaw: -36,
        pitch: -22,
        detail: 'Large-format vein-cut travertine slabs with hydronic underfloor heating.',
      },
    ],
  },
  {
    id: 'master-suite',
    title: 'Master Bedroom',
    subtitle: 'Corner coastal sanctuary with fluted oak joinery',
    imageUrl: '/src/assets/images/pano_master_suite_1796804414387.jpg',
    initialYaw: 12,
    initialPitch: -3,
    hotspots: [
      {
        id: 'oak-wall',
        label: 'Fluted White Oak Headboard',
        yaw: -14,
        pitch: 4,
        detail: 'Custom architectural millwork with concealed perimeter cove illumination.',
      },
      {
        id: 'corner-view',
        label: '270° Coastal Outlook',
        yaw: 42,
        pitch: 0,
        detail: 'Frameless corner glazing opening directly onto private wrap-around loggia.',
      },
    ],
  },
  {
    id: 'sky-terrace',
    title: 'Sky Terrace',
    subtitle: 'Private waterfront loggia with limestone deck',
    imageUrl: '/src/assets/images/pano_sky_terrace_1796804412812.jpg',
    initialYaw: -5,
    initialPitch: -4,
    hotspots: [
      {
        id: 'lounge',
        label: 'Teak Outdoor Lounge',
        yaw: 0,
        pitch: -18,
        detail: 'All-weather marine-grade teak seating framed by honed limestone pavers.',
      },
      {
        id: 'harbor',
        label: 'Marina Panorama',
        yaw: 55,
        pitch: 2,
        detail: 'Unobstructed twilight views across the yacht harbor and city skyline.',
      },
    ],
  },
];

export const EXTERIOR_IMAGE_URL = '/src/assets/images/vespera_architecture_exterior_1796804414599.jpg';

function buildRoomsForType(
  type: '3 Bed Corner' | '2 Bed Waterfront' | '1 Bed Atelier' | '2 Bed Terrace' | '4 Bed Sky Penthouse',
  areaSqm: number
): RoomSpec[] {
  if (type === '4 Bed Sky Penthouse') {
    return [
      { id: 'foyer', label: 'Private Lift Foyer', dimensions: '4.2 × 2.8m', areaSqm: 12, x: 4, y: 4, w: 22, h: 16, kind: 'foyer' },
      { id: 'living', label: 'Grand Harbor Salon', dimensions: '10.4 × 6.2m', areaSqm: 64, x: 26, y: 4, w: 46, h: 36, kind: 'living' },
      { id: 'kitchen', label: 'Chef Kitchen & Wine Bar', dimensions: '5.8 × 4.0m', areaSqm: 23, x: 72, y: 4, w: 24, h: 24, kind: 'kitchen' },
      { id: 'bed1', label: 'Primary Suite', dimensions: '6.4 × 5.2m', areaSqm: 33, x: 4, y: 20, w: 22, h: 34, kind: 'bedroom' },
      { id: 'bath1', label: 'Primary Spa Bath', dimensions: '4.2 × 3.2m', areaSqm: 14, x: 4, y: 54, w: 22, h: 16, kind: 'bath' },
      { id: 'bed2', label: 'Bedroom 2', dimensions: '4.5 × 4.0m', areaSqm: 18, x: 72, y: 28, w: 24, h: 20, kind: 'bedroom' },
      { id: 'bed3', label: 'Bedroom 3', dimensions: '4.4 × 3.8m', areaSqm: 17, x: 72, y: 48, w: 24, h: 22, kind: 'bedroom' },
      { id: 'bed4', label: 'Guest / Study Suite', dimensions: '4.2 × 3.6m', areaSqm: 15, x: 26, y: 40, w: 22, h: 18, kind: 'bedroom' },
      { id: 'bath2', label: 'Guest Bathrooms', dimensions: '3.4 × 3.0m', areaSqm: 11, x: 48, y: 40, w: 24, h: 18, kind: 'bath' },
      { id: 'terrace', label: 'Wrap Sky Terrace', dimensions: '14.5 × 3.4m', areaSqm: Math.max(42, Math.round(areaSqm * 0.22)), x: 26, y: 58, w: 46, h: 14, kind: 'terrace' },
    ];
  }

  if (type === '3 Bed Corner') {
    return [
      { id: 'foyer', label: 'Gallery Foyer', dimensions: '3.6 × 2.4m', areaSqm: 9, x: 4, y: 6, w: 20, h: 16, kind: 'foyer' },
      { id: 'living', label: 'Living + Dining', dimensions: '7.8 × 5.4m', areaSqm: 42, x: 24, y: 6, w: 44, h: 34, kind: 'living' },
      { id: 'kitchen', label: 'Marble Island Kitchen', dimensions: '4.6 × 3.4m', areaSqm: 16, x: 68, y: 6, w: 28, h: 22, kind: 'kitchen' },
      { id: 'bed1', label: 'Primary Suite', dimensions: '5.4 × 4.3m', areaSqm: 23, x: 4, y: 22, w: 20, h: 32, kind: 'bedroom' },
      { id: 'bath1', label: 'Ensuite Bath', dimensions: '3.6 × 2.8m', areaSqm: 10, x: 4, y: 54, w: 20, h: 16, kind: 'bath' },
      { id: 'bed2', label: 'Bedroom 2', dimensions: '4.1 × 3.6m', areaSqm: 15, x: 68, y: 28, w: 28, h: 21, kind: 'bedroom' },
      { id: 'bed3', label: 'Bedroom 3', dimensions: '4.0 × 3.4m', areaSqm: 14, x: 68, y: 49, w: 28, h: 21, kind: 'bedroom' },
      { id: 'bath2', label: 'Central Bath & Powder', dimensions: '3.4 × 2.6m', areaSqm: 9, x: 44, y: 40, w: 24, h: 14, kind: 'bath' },
      { id: 'terrace', label: 'Corner Harbor Balcony', dimensions: '9.2 × 2.6m', areaSqm: 24, x: 24, y: 54, w: 44, h: 16, kind: 'terrace' },
    ];
  }

  if (type === '2 Bed Waterfront' || type === '2 Bed Terrace') {
    return [
      { id: 'foyer', label: 'Entry Foyer', dimensions: '3.2 × 2.2m', areaSqm: 7, x: 6, y: 6, w: 20, h: 16, kind: 'foyer' },
      { id: 'living', label: 'Harbor Living Salon', dimensions: '6.8 × 4.8m', areaSqm: 33, x: 26, y: 6, w: 44, h: 34, kind: 'living' },
      { id: 'kitchen', label: 'Open Kitchen', dimensions: '4.0 × 3.0m', areaSqm: 12, x: 70, y: 6, w: 24, h: 22, kind: 'kitchen' },
      { id: 'bed1', label: 'Master Bedroom', dimensions: '4.8 × 4.0m', areaSqm: 19, x: 6, y: 22, w: 20, h: 32, kind: 'bedroom' },
      { id: 'bath1', label: 'Master Bath', dimensions: '3.2 × 2.5m', areaSqm: 8, x: 6, y: 54, w: 20, h: 16, kind: 'bath' },
      { id: 'bed2', label: 'Bedroom 2', dimensions: '4.0 × 3.4m', areaSqm: 14, x: 70, y: 28, w: 24, h: 26, kind: 'bedroom' },
      { id: 'bath2', label: 'Guest Bath', dimensions: '2.8 × 2.4m', areaSqm: 7, x: 70, y: 54, w: 24, h: 16, kind: 'bath' },
      { id: 'terrace', label: type === '2 Bed Terrace' ? 'Landscaped Terrace' : 'Waterfront Balcony', dimensions: '7.4 × 2.4m', areaSqm: 18, x: 26, y: 54, w: 44, h: 16, kind: 'terrace' },
    ];
  }

  return [
    { id: 'foyer', label: 'Entry Alcove', dimensions: '2.6 × 2.0m', areaSqm: 5, x: 10, y: 8, w: 20, h: 16, kind: 'foyer' },
    { id: 'living', label: 'Atelier Living', dimensions: '5.8 × 4.4m', areaSqm: 26, x: 30, y: 8, w: 38, h: 34, kind: 'living' },
    { id: 'kitchen', label: 'Linear Kitchen', dimensions: '3.6 × 2.6m', areaSqm: 10, x: 68, y: 8, w: 22, h: 24, kind: 'kitchen' },
    { id: 'bed1', label: 'Bedroom Suite', dimensions: '4.4 × 3.6m', areaSqm: 16, x: 10, y: 24, w: 20, h: 30, kind: 'bedroom' },
    { id: 'bath1', label: 'Travertine Bath', dimensions: '3.0 × 2.4m', areaSqm: 7, x: 10, y: 54, w: 20, h: 14, kind: 'bath' },
    { id: 'terrace', label: 'Loggia Balcony', dimensions: '5.2 × 2.2m', areaSqm: 12, x: 30, y: 52, w: 38, h: 16, kind: 'terrace' },
  ];
}

function getFloorDimensions(tower: TowerId, level: number): { w: number; d: number } {
  if (tower === 'east') {
    if (level <= 4) return { w: 12.6, d: 8.8 };
    if (level <= 9) return { w: 11.2, d: 8.0 };
    if (level <= 13) return { w: 9.8, d: 7.4 };
    return { w: 8.6, d: 6.8 };
  }
  if (level <= 3) return { w: 11.6, d: 8.4 };
  if (level <= 8) return { w: 10.2, d: 7.6 };
  return { w: 9.0, d: 7.0 };
}

function statusFromSeed(tower: TowerId, level: number, idx: number): AvailabilityStatus {
  if (tower === 'east' && level === 10) {
    return idx === 2 ? 'Reserved' : 'Available';
  }
  const hash = (level * 7 + idx * 3 + (tower === 'east' ? 1 : 2)) % 10;
  if (hash === 0 || hash === 9) return 'Sold';
  if (hash === 3 || hash === 6) return 'Reserved';
  return 'Available';
}

function generateTowerLevels(tower: TowerId, minLevel: number, maxLevel: number): FloorLevel[] {
  const towerName = tower === 'east' ? 'East Tower' : 'West Tower';
  const levels: FloorLevel[] = [];
  const floorHeight = 1.65;

  for (let level = minLevel; level <= maxLevel; level++) {
    const { w, d } = getFloorDimensions(tower, level);
    const isPenthouse = level === maxLevel;
    const isTerraceLevel = (tower === 'east' && (level === 5 || level === 10)) || (tower === 'west' && (level === 4 || level === 9));

    const apartments: ApartmentUnit[] = isPenthouse
      ? [
          {
            id: `${tower}-${level}-A`,
            tower,
            towerName,
            level,
            unitCode: `PH-${tower === 'east' ? 'E' : 'W'}1`,
            unitLabel: `Sky Villa ${tower === 'east' ? 'East' : 'West'}`,
            type: '4 Bed Sky Penthouse',
            areaSqm: tower === 'east' ? 342 : 298,
            areaSqft: tower === 'east' ? 3681 : 3207,
            bedrooms: 4,
            bathrooms: 4.5,
            balconies: 2,
            aspect: '360° Waterfront & Skyline',
            priceFormatted: tower === 'east' ? '$6,450,000' : '$5,280,000',
            status: 'Available',
            plateBounds: { x: -0.24, z: 0, w: 0.46, d: 0.86, terraceSide: 'south' },
            rooms: buildRoomsForType('4 Bed Sky Penthouse', tower === 'east' ? 342 : 298),
            highlights: ['Private elevator lobby', 'Wrap-around limestone sky terrace', 'Custom wine gallery'],
          },
          {
            id: `${tower}-${level}-B`,
            tower,
            towerName,
            level,
            unitCode: `PH-${tower === 'east' ? 'E' : 'W'}2`,
            unitLabel: `Horizon Residence`,
            type: '3 Bed Corner',
            areaSqm: 224,
            areaSqft: 2411,
            bedrooms: 3,
            bathrooms: 3.5,
            balconies: 2,
            aspect: 'North-West Marina',
            priceFormatted: '$4,120,000',
            status: tower === 'east' ? 'Available' : 'Reserved',
            plateBounds: { x: 0.25, z: 0, w: 0.44, d: 0.86, terraceSide: 'north' },
            rooms: buildRoomsForType('3 Bed Corner', 224),
            highlights: ['3.6m soaring ceilings', 'Corner sunset terrace', 'Direct spa access'],
          },
        ]
      : [
          {
            id: `${tower}-${level}-A`,
            tower,
            towerName,
            level,
            unitCode: `${level}A`,
            unitLabel: `Residence ${level}A`,
            type: '3 Bed Corner',
            areaSqm: 184 + (level > 8 ? 6 : 0),
            areaSqft: 1980 + (level > 8 ? 65 : 0),
            bedrooms: 3,
            bathrooms: 2.5,
            balconies: 2,
            aspect: 'South-West Harbor',
            priceFormatted: `$${(2.45 + level * 0.08).toFixed(2)}M`,
            status: statusFromSeed(tower, level, 0),
            plateBounds: { x: -0.25, z: 0.22, w: 0.46, d: 0.42, terraceSide: 'south' },
            rooms: buildRoomsForType('3 Bed Corner', 184),
            highlights: ['Corner panoramic glazing', 'Calacatta marble kitchen island', 'Dual harbor balconies'],
          },
          {
            id: `${tower}-${level}-B`,
            tower,
            towerName,
            level,
            unitCode: `${level}B`,
            unitLabel: `Residence ${level}B`,
            type: isTerraceLevel ? '2 Bed Terrace' : '2 Bed Waterfront',
            areaSqm: isTerraceLevel ? 156 : 138,
            areaSqft: isTerraceLevel ? 1679 : 1485,
            bedrooms: 2,
            bathrooms: 2,
            balconies: 1,
            aspect: 'South Promenade',
            priceFormatted: `$${(1.78 + level * 0.06).toFixed(2)}M`,
            status: statusFromSeed(tower, level, 1),
            plateBounds: { x: 0.25, z: 0.22, w: 0.46, d: 0.42, terraceSide: 'south' },
            rooms: buildRoomsForType(isTerraceLevel ? '2 Bed Terrace' : '2 Bed Waterfront', isTerraceLevel ? 156 : 138),
            highlights: ['Deep-set dining loggia', 'Fluted white oak cabinetry', 'Walk-in dressing room'],
          },
          {
            id: `${tower}-${level}-C`,
            tower,
            towerName,
            level,
            unitCode: `${level}C`,
            unitLabel: `Residence ${level}C`,
            type: '1 Bed Atelier',
            areaSqm: 86,
            areaSqft: 925,
            bedrooms: 1,
            bathrooms: 1.5,
            balconies: 1,
            aspect: 'North-East Garden',
            priceFormatted: `$${(1.08 + level * 0.04).toFixed(2)}M`,
            status: statusFromSeed(tower, level, 2),
            plateBounds: { x: -0.25, z: -0.22, w: 0.46, d: 0.42, terraceSide: 'north' },
            rooms: buildRoomsForType('1 Bed Atelier', 86),
            highlights: ['Quiet garden court outlook', 'Custom bronze-framed study niche', 'Honed travertine bath'],
          },
          {
            id: `${tower}-${level}-D`,
            tower,
            towerName,
            level,
            unitCode: `${level}D`,
            unitLabel: `Residence ${level}D`,
            type: '2 Bed Waterfront',
            areaSqm: 144,
            areaSqft: 1550,
            bedrooms: 2,
            bathrooms: 2,
            balconies: 1,
            aspect: 'East Marina',
            priceFormatted: `$${(1.86 + level * 0.06).toFixed(2)}M`,
            status: statusFromSeed(tower, level, 3),
            plateBounds: { x: 0.25, z: -0.22, w: 0.46, d: 0.42, terraceSide: 'north' },
            rooms: buildRoomsForType('2 Bed Waterfront', 144),
            highlights: ['Morning sun marina orientation', 'Private gallery entry', 'Integrated Gaggenau appliances'],
          },
        ];

    levels.push({
      id: `${tower}-${level}`,
      tower,
      towerName,
      level,
      label: isPenthouse ? `Level ${level} — Penthouse` : `Level ${level}`,
      shortLabel: isPenthouse ? `PH ${level}` : `L${level}`,
      elevationMeters: (level - 1) * floorHeight + 1.8,
      slabWidth: w,
      slabDepth: d,
      apartments,
    });
  }

  return levels;
}

export const TOWER_LEVELS: Record<TowerId, FloorLevel[]> = {
  east: generateTowerLevels('east', 2, 14),
  west: generateTowerLevels('west', 2, 12),
};

export function getFloorLevel(tower: TowerId, level: number): FloorLevel {
  const list = TOWER_LEVELS[tower];
  return list.find((f) => f.level === level) ?? list[list.length - 1];
}
