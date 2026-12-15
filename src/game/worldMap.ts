import { Interactable, LightSource, ZoneId } from './types';
import { TILE } from './pixelSprites';

export const MAP_W = 34;
export const MAP_H = 22;

export type FloorType =
  | 'carpet'
  | 'hall'
  | 'breakroom'
  | 'bathroom'
  | 'warehouse'
  | 'hazard'
  | 'serverFloor'
  | 'exitMat';

export type PropType =
  | 'none'
  | 'wallTop'
  | 'wallFront'
  | 'glassWall'
  | 'cubicleWall'
  | 'deskPc'
  | 'deskEmpty'
  | 'deskBroken'
  | 'coffeeStation'
  | 'vending'
  | 'toiletStall'
  | 'printer'
  | 'serverRack'
  | 'pallet'
  | 'plant'
  | 'chair';

export interface RoomLabel {
  text: string;
  tx: number;
  ty: number;
  color: string;
}

export interface WorldMapData {
  floors: FloorType[][];
  props: PropType[][];
  solid: boolean[][];
  interactables: Interactable[];
  lights: LightSource[];
  roomLabels: RoomLabel[];
}

export function getZoneAt(tx: number, ty: number): ZoneId {
  if (ty <= 7 && tx <= 9) return 'breakroom';
  if (ty <= 7 && tx >= 10 && tx <= 13) return 'bathroom';
  if (ty <= 7 && tx >= 14 && tx <= 22) return 'hr';
  if (ty <= 7 && tx >= 23) return 'server';
  if (tx >= 20 && ty >= 8) return 'warehouse';
  if (ty >= 18 && tx >= 15 && tx <= 19) return 'lobby';
  return 'cubicles';
}

export function getZoneLabel(zone: ZoneId): string {
  switch (zone) {
    case 'breakroom':
      return 'BREAKROOM';
    case 'bathroom':
      return 'RESTROOM STALL';
    case 'hr':
      return 'HR FISHBOWL';
    case 'server':
      return 'SERVER CLOSET';
    case 'warehouse':
      return 'WAREHOUSE FLOOR';
    case 'lobby':
      return 'SOUTH EXIT LOBBY';
    default:
      return 'CUBICLE PIT';
  }
}

export function createWorldMap(): WorldMapData {
  const floors: FloorType[][] = [];
  const props: PropType[][] = [];
  const solid: boolean[][] = [];

  for (let y = 0; y < MAP_H; y++) {
    floors[y] = [];
    props[y] = [];
    solid[y] = [];
    for (let x = 0; x < MAP_W; x++) {
      let f: FloorType = 'carpet';
      if (y <= 7 && x <= 9) f = 'breakroom';
      else if (y <= 7 && x >= 10 && x <= 13) f = 'bathroom';
      else if (y <= 7 && x >= 14 && x <= 22) f = 'hall';
      else if (y <= 7 && x >= 23) f = 'serverFloor';
      else if (y >= 8 && y <= 9 && x <= 19) f = 'hall';
      else if (x === 20 && y >= 8) f = 'hazard';
      else if (x >= 21 && y >= 8) f = 'warehouse';
      else if (x >= 16 && x <= 19 && y >= 10) f = 'hall';

      floors[y][x] = f;
      props[y][x] = 'none';
      solid[y][x] = false;
    }
  }

  const setProp = (x: number, y: number, p: PropType, isSolid = true) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
    props[y][x] = p;
    solid[y][x] = isSolid;
  };

  // Outer perimeter walls (top 2 rows for 3/4 depth)
  for (let x = 0; x < MAP_W; x++) {
    setProp(x, 0, 'wallTop', true);
    setProp(x, 1, 'wallFront', true);
    setProp(x, MAP_H - 1, 'wallFront', true);
  }
  for (let y = 0; y < MAP_H; y++) {
    setProp(0, y, 'wallTop', true);
    setProp(MAP_W - 1, y, 'wallTop', true);
  }

  // South Exit Doors (open tiles in south wall with glowing exit mat)
  floors[MAP_H - 2][17] = 'exitMat';
  floors[MAP_H - 2][18] = 'exitMat';
  setProp(17, MAP_H - 1, 'glassWall', true);
  setProp(18, MAP_H - 1, 'glassWall', true);

  // Room Divider Walls along top wing (y = 2..7)
  // Breakroom | Bathroom divider (x = 9)
  for (let y = 2; y <= 7; y++) setProp(9, y, 'wallFront', true);
  // Bathroom | HR divider (x = 14)
  for (let y = 2; y <= 7; y++) setProp(14, y, 'wallFront', true);
  // HR | Server Closet divider (x = 23)
  for (let y = 2; y <= 7; y++) setProp(23, y, 'wallFront', true);

  // Horizontal bottom walls for top wing (y = 7) with doorways!
  for (let x = 1; x <= 8; x++) {
    if (x !== 5 && x !== 6) setProp(x, 7, 'wallFront', true);
  }
  for (let x = 10; x <= 13; x++) {
    if (x !== 11 && x !== 12) setProp(x, 7, 'wallFront', true);
  }
  // HR Fishbowl Glass Front Wall (y = 7, x = 15..22, doorway at 18..19)
  for (let x = 15; x <= 22; x++) {
    if (x !== 18 && x !== 19) setProp(x, 7, 'glassWall', true);
  }
  // Server Closet Wall (y = 7, x = 24..32, doorway at 26..27)
  for (let x = 24; x <= 32; x++) {
    if (x !== 26 && x !== 27) setProp(x, 7, 'wallFront', true);
  }

  // Warehouse Divider Wall (x = 19, y = 10..17 with wide open aisle at y = 8..9 and y = 14..15)
  for (let y = 10; y <= 13; y++) setProp(19, y, 'wallFront', true);
  for (let y = 17; y <= 20; y++) setProp(19, y, 'wallFront', true);

  // --- ROOM PROPS ---

  // 1. BREAKROOM (x: 1..8, y: 2..6)
  setProp(2, 2, 'coffeeStation', true);
  setProp(3, 2, 'coffeeStation', true);
  setProp(6, 2, 'vending', true);
  setProp(7, 2, 'vending', true);
  setProp(1, 6, 'plant', true);
  setProp(4, 4, 'deskEmpty', true); // lunch table
  setProp(3, 4, 'chair', false);
  setProp(5, 4, 'chair', false);

  // 2. BATHROOM STALL (x: 10..13, y: 2..6)
  setProp(11, 2, 'toiletStall', false); // walkable stall so player can step in and hide!
  setProp(12, 2, 'toiletStall', false);
  setProp(10, 4, 'cubicleWall', true);
  setProp(13, 4, 'cubicleWall', true);

  // 3. HR FISHBOWL (x: 15..22, y: 2..6)
  setProp(15, 2, 'plant', true);
  setProp(22, 2, 'plant', true);
  setProp(18, 3, 'deskPc', true);
  setProp(19, 3, 'deskEmpty', true);
  setProp(18, 2, 'chair', false);

  // 4. SERVER CLOSET (x: 24..32, y: 2..6)
  setProp(25, 2, 'serverRack', true);
  setProp(27, 2, 'serverRack', true);
  setProp(29, 2, 'serverRack', true);
  setProp(31, 2, 'serverRack', true);
  setProp(31, 5, 'serverRack', true);

  // 5. CUBICLE PIT (x: 1..15, y: 10..20)
  // Row 1: Your IT Desk + Kevin's Cubicle right across the divider!
  setProp(2, 11, 'cubicleWall', true);
  setProp(3, 11, 'cubicleWall', true);
  setProp(4, 11, 'cubicleWall', true);
  setProp(5, 11, 'cubicleWall', true);
  setProp(6, 11, 'cubicleWall', true);
  setProp(7, 11, 'cubicleWall', true);
  setProp(5, 12, 'cubicleWall', true);
  setProp(5, 13, 'cubicleWall', true);

  setProp(3, 12, 'deskPc', true); // PLAYER'S IT DESK
  setProp(3, 13, 'chair', false);

  setProp(6, 12, 'deskEmpty', true); // KEVIN'S DESK
  setProp(6, 13, 'chair', false);

  // Row 2: Wendy's Pod + Broken PC Pod
  setProp(2, 16, 'cubicleWall', true);
  setProp(3, 16, 'cubicleWall', true);
  setProp(4, 16, 'cubicleWall', true);
  setProp(3, 17, 'deskEmpty', true);
  setProp(3, 18, 'chair', false);

  setProp(9, 11, 'cubicleWall', true);
  setProp(10, 11, 'cubicleWall', true);
  setProp(11, 11, 'cubicleWall', true);
  setProp(10, 12, 'deskEmpty', true);
  setProp(10, 13, 'chair', false);

  setProp(10, 16, 'cubicleWall', true);
  setProp(11, 16, 'cubicleWall', true);
  setProp(12, 16, 'cubicleWall', true);
  setProp(11, 17, 'deskBroken', true); // BROKEN PC TICKET!
  setProp(11, 18, 'chair', false);

  // Decorative plants in hallways
  setProp(1, 19, 'plant', true);
  setProp(15, 19, 'plant', true);
  setProp(16, 10, 'plant', true);

  // 6. WAREHOUSE FLOOR (x: 21..32, y: 10..20)
  setProp(22, 10, 'pallet', true);
  setProp(23, 10, 'pallet', true);
  setProp(28, 10, 'pallet', true);
  setProp(29, 10, 'pallet', true);
  setProp(31, 11, 'pallet', true);
  setProp(31, 12, 'pallet', true);

  setProp(26, 11, 'printer', true); // CURSED WAREHOUSE PRINTER!

  setProp(22, 17, 'pallet', true);
  setProp(23, 17, 'pallet', true);
  setProp(22, 18, 'pallet', true);

  setProp(29, 17, 'pallet', true);
  setProp(30, 17, 'pallet', true);
  setProp(30, 18, 'pallet', true);

  // Interactable hotspots
  const interactables: Interactable[] = [
    { id: 'desk_pc', label: 'IT Desk PC (Tickets / Slack)', tx: 3, ty: 12, w: 1, h: 1, type: 'desk_pc' },
    { id: 'coffee', label: 'Burnt Breakroom Coffee (+Sanity / Speed)', tx: 2.5, ty: 2, w: 2, h: 1, type: 'coffee' },
    { id: 'vending', label: 'Energy Drink Vending ($12, +30 Sanity)', tx: 6.5, ty: 2, w: 2, h: 1, type: 'vending' },
    { id: 'bathroom_stall', label: 'Hide in Stall & Scroll Phone (+Sanity)', tx: 11.5, ty: 2.5, w: 2, h: 1, type: 'bathroom_stall' },
    { id: 'broken_pc', label: 'Ticket #102 — "Dead" Monitor PC', tx: 11, ty: 17, w: 1, h: 1, type: 'broken_pc' },
    { id: 'printer', label: 'Ticket #104 — Jammed Warehouse Printer', tx: 26, ty: 11, w: 1, h: 1, type: 'printer' },
    { id: 'server_rack', label: 'Server Rack #3 (Admin Terminal)', tx: 27, ty: 2, w: 2, h: 1, type: 'server_rack' },
    { id: 'exit_door', label: 'Front Exit Doors', tx: 17.5, ty: 20, w: 2, h: 1, type: 'exit_door' },
  ];

  // Atmospheric HD-2D Light Sources!
  const lights: LightSource[] = [
    // Warm amber breakroom glow
    { x: 4.5 * TILE, y: 4.5 * TILE, radius: 115, color: '#ffb95c', intensity: 0.72 },
    { x: 6.5 * TILE, y: 3 * TILE, radius: 55, color: '#ff647c', intensity: 0.45 }, // vending neon
    // Bathroom sterile aqua glow
    { x: 11.5 * TILE, y: 4.5 * TILE, radius: 75, color: '#78e6eb', intensity: 0.52 },
    // HR Fishbowl crisp spotlight
    { x: 18.5 * TILE, y: 4.5 * TILE, radius: 105, color: '#ffe6f0', intensity: 0.65 },
    // Server closet moody cyan + blinking red alert LEDs
    { x: 27 * TILE, y: 4 * TILE, radius: 95, color: '#3ae3f0', intensity: 0.6, blinkSpeed: 2.2, blinkOffset: 0 },
    { x: 30 * TILE, y: 4.5 * TILE, radius: 65, color: '#ff3b5c', intensity: 0.45, blinkSpeed: 4.5, blinkOffset: 1.1 },
    // Cubicle pit fluorescent tubes (one flickers slightly!)
    { x: 5 * TILE, y: 12.5 * TILE, radius: 110, color: '#9ed8ff', intensity: 0.58 },
    { x: 3.5 * TILE, y: 12.5 * TILE, radius: 48, color: '#4cf0e8', intensity: 0.55 }, // your dual monitors glow!
    { x: 11 * TILE, y: 14 * TILE, radius: 105, color: '#9ed8ff', intensity: 0.52, flicker: true },
    { x: 11.5 * TILE, y: 17.5 * TILE, radius: 45, color: '#ff425c', intensity: 0.48, blinkSpeed: 3.5 }, // broken PC error glow
    // Hallway sunbeam near Maya
    { x: 14.5 * TILE, y: 9 * TILE, radius: 95, color: '#ffd996', intensity: 0.62 },
    // South Lobby green EXIT glow
    { x: 18 * TILE, y: 19.5 * TILE, radius: 85, color: '#5ee8a0', intensity: 0.58 },
    // Warehouse warm industrial sodium lamps + sparking printer
    { x: 25 * TILE, y: 14 * TILE, radius: 125, color: '#f2b866', intensity: 0.56 },
    { x: 29 * TILE, y: 15.5 * TILE, radius: 100, color: '#e8a254', intensity: 0.46, flicker: true },
    { x: 26.5 * TILE, y: 11.5 * TILE, radius: 52, color: '#ff5242', intensity: 0.52, blinkSpeed: 6.0 },
  ];

  const roomLabels: RoomLabel[] = [
    { text: 'BREAKROOM', tx: 4.5, ty: 1.6, color: '#ffd085' },
    { text: 'RESTROOM', tx: 11.8, ty: 1.6, color: '#8ef0f5' },
    { text: 'HR OFFICE', tx: 18.5, ty: 1.6, color: '#ff9eb5' },
    { text: 'SERVER CLOSET', tx: 28, ty: 1.6, color: '#5ef2e8' },
    { text: 'WAREHOUSE', tx: 26.5, ty: 9.2, color: '#f5c74c' },
    { text: 'EXIT', tx: 18, ty: 20.6, color: '#5ee8a0' },
  ];

  return { floors, props, solid, interactables, lights, roomLabels };
}
