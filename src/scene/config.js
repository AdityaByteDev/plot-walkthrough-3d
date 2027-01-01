// Master-planned commercial mixed-use plot: 38' × 115' (11.58 m × 35.05 m)
// Redesigned with real-world car turning radii:
//   - Wide 12.5 ft (3.81 m) unobstructed right-side driveway straight from highway to rear parking court
//   - 3 spacious 8 ft EV bays + Electrical Room + Ground-Floor Customer Washroom (EV & Car Wash)
//   - Glazed Staircase Lobby opening straight off the driveway
//   - Wide Covered Car Wash Bay + Detailing / Water-Recycling Room
//   - Dedicated Customer Parking & Turning Court (61'-86') with 3 full-size bays
//   - Lush Open Garden & Lounge (86'-115')
//   - Full First-Floor Restaurant (52+ seats, Restrooms, Commercial Kitchen) & Rear Pergola Terrace (72'-115')

export const FT = 0.3048;

export const PLOT_W_FT = 38;
export const PLOT_D_FT = 115;
export const PLOT_W = PLOT_W_FT * FT; // 11.5824 m
export const PLOT_D = PLOT_D_FT * FT; // 35.052 m

export const FLOOR_H = 12.5 * FT; // 3.81 m floor-to-floor
export const SLAB_T = 0.24;
export const GROUND_CEIL_Y = FLOOR_H - SLAB_T; // 3.57 m (~11.7 ft clear)
export const UPPER_CEIL_H = 3.45; // ~11.3 ft clear inside restaurant
export const ROOF_Y = FLOOR_H + UPPER_CEIL_H; // 7.26 m

export const WALL_T = 0.2;
export const INT_WALL_T = 0.13;
export const EYE_HEIGHT = 1.7;

export const toX = (uFt) => (uFt - PLOT_W_FT * 0.5) * FT;
export const toZ = (vFt) => -vFt * FT;
export const fromX = (x) => x / FT + PLOT_W_FT * 0.5;
export const fromZ = (z) => -z / FT;

// Single source of truth for all zones & rooms (in feet)
export const LAYOUT = {
  // Unobstructed 12.5 ft wide driveway lane (25.5' to 38')
  drivewayU0: 25.5,
  drivewayU1: 38.0,

  // Ground floor Z sections (v = 0' highway front → 115' rear)
  evEndV: 33.5,
  washStartV: 33.5,
  washEndV: 61.0,
  parkingStartV: 61.0,
  parkingEndV: 86.0,
  gardenStartV: 86.0,
  gardenEndV: 115.0,

  // Ground floor service block behind EV bays (v = 22.0'–33.2')
  elecRoom: { u0: 0.5, u1: 8.4, v0: 22.2, v1: 33.2 },
  custWashroom: { u0: 8.6, u1: 16.7, v0: 22.2, v1: 33.2 },
  // Staircase Lobby (aligned with First Floor slab cutout!)
  stair: {
    u0: 16.9,
    u1: 25.2,
    v0: 22.0,
    v1: 33.2,
    flight1U0: 21.25,
    flight1U1: 25.0,
    flight2U0: 17.1,
    flight2U1: 20.85,
    runStartV: 22.6,
    runEndV: 30.2,
    midY: FLOOR_H * 0.5,
    stepsPerFlight: 11,
  },

  // Car wash detailing / water-recycling room (back of 33.5'-61')
  detailRoom: { u0: 0.5, u1: 25.2, v0: 53.0, v1: 60.8 },

  // First floor layout
  balconyEndV: 8.0,
  receptionEndV: 18.0,
  diningEndV: 72.0,
  terraceStartV: 72.0,
  restroom: { u0: 0.5, u1: 11.4, v0: 36.0, v1: 47.5 },
  kitchen: { u0: 0.5, u1: 12.6, v0: 47.5, v1: 71.6 },
};

// 6 instant teleport viewpoints (hotkeys 1–6)
export const ZONES = [
  {
    id: 'ev',
    key: '1',
    name: 'Highway / EV Plaza',
    color: '#38d9a9',
    pos: { x: toX(18.0), y: 0.0, z: 6.2 },
    yaw: 0.05,
    pitch: -0.04,
  },
  {
    id: 'wash',
    key: '2',
    name: 'Car Wash Bay',
    color: '#4dabf7',
    pos: { x: toX(24.0), y: 0.0, z: toZ(47.2) },
    yaw: Math.PI * 0.36, // clear wide-angle view past gantry pillar across spray arch, grates & recycling room
    pitch: -0.05,
  },
  {
    id: 'parking',
    key: '3',
    name: 'Customer Parking',
    color: '#ffd43b',
    pos: { x: toX(31.5), y: 0.0, z: toZ(66.5) },
    yaw: 0.72, // looking straight across the 3 parking bays & turning court
    pitch: -0.07,
  },
  {
    id: 'garden',
    key: '4',
    name: 'Open Garden Area',
    color: '#69db7c',
    pos: { x: toX(28.0), y: 0.0, z: toZ(91.0) },
    yaw: 0.42,
    pitch: -0.06,
  },
  {
    id: 'restaurant',
    key: '5',
    name: 'First Floor Restaurant',
    color: '#f5b962',
    pos: { x: toX(22.2), y: FLOOR_H, z: toZ(14.0) },
    yaw: 0.02,
    pitch: -0.05,
  },
  {
    id: 'terrace',
    key: '6',
    name: 'Rear Pergola Terrace',
    color: '#ff922b',
    pos: { x: toX(20.0), y: FLOOR_H, z: toZ(77.0) },
    yaw: 0.14,
    pitch: -0.09,
  },
];

export function detectZoneName(x, y, z) {
  const u = fromX(x);
  const v = fromZ(z);
  const onUpper = y > FLOOR_H - 0.9;

  if (onUpper) {
    if (v < LAYOUT.balconyEndV) return { name: 'Front Balcony', color: '#ffd43b', floor: 'First Floor' };
    if (v < LAYOUT.receptionEndV) return { name: 'Reception & Lounge', color: '#f5b962', floor: 'First Floor' };
    if (v < LAYOUT.diningEndV) {
      if (u < 12.6 && v >= 47.5) return { name: 'Commercial Kitchen', color: '#ff8787', floor: 'First Floor' };
      if (u < 11.4 && v >= 36.0 && v < 47.5) return { name: 'Restaurant Restrooms', color: '#a5d8ff', floor: 'First Floor' };
      return { name: 'Indoor Dining Hall', color: '#f5b962', floor: 'First Floor' };
    }
    if (v <= PLOT_D_FT + 1) return { name: 'Rear Pergola Terrace', color: '#ff922b', floor: 'First Floor' };
    return { name: 'Overlook', color: '#ced4da', floor: 'First Floor' };
  }

  if (v < 0) return { name: 'National Highway Frontage', color: '#38d9a9', floor: 'Ground Floor' };
  if (u >= LAYOUT.drivewayU0 && u <= PLOT_W_FT + 0.5 && v < LAYOUT.parkingStartV) {
    return { name: '12.5 ft Driveway Lane', color: '#74c0fc', floor: 'Ground Floor' };
  }
  if (v < LAYOUT.evEndV) {
    if (u >= 0.5 && u <= 8.4 && v >= 22.2) return { name: 'Electrical Room', color: '#fcc419', floor: 'Ground Floor' };
    if (u >= 8.6 && u <= 16.7 && v >= 22.2) return { name: 'Customer Washroom', color: '#74c0fc', floor: 'Ground Floor' };
    if (u >= 16.9 && u <= 25.2 && v >= 22.0) return { name: 'Staircase Lobby', color: '#f5b962', floor: 'Ground Floor' };
    return { name: 'EV Charging Plaza', color: '#38d9a9', floor: 'Ground Floor' };
  }
  if (v < LAYOUT.washEndV) {
    if (v >= 53.0 && u < 25.2) return { name: 'Detailing / Recycling Room', color: '#66d9e8', floor: 'Ground Floor' };
    return { name: 'Car Wash Bay', color: '#4dabf7', floor: 'Ground Floor' };
  }
  if (v < LAYOUT.parkingEndV) return { name: 'Customer Parking Court', color: '#ffd43b', floor: 'Ground Floor' };
  if (v <= PLOT_D_FT + 1) return { name: 'Open Garden Area', color: '#69db7c', floor: 'Ground Floor' };
  return { name: 'Surrounding Grounds', color: '#adb5bd', floor: 'Ground Floor' };
}
