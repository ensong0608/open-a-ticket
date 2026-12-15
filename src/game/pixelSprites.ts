import { PAL } from './palette';
import { CharacterId, Direction } from './types';

export const TILE = 16;

interface CharStyle {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accent?: string;
  vest?: boolean;
  cap?: boolean;
  longHair?: boolean;
}

const CHAR_STYLES: Record<CharacterId, CharStyle> = {
  player: {
    skin: '#e8b896',
    hair: '#22202b',
    shirt: '#2a588a',
    pants: '#222836',
    accent: '#e03e52', // lanyard
  },
  jermaine: {
    skin: '#7c4c34',
    hair: '#141217',
    shirt: '#2a2e38',
    pants: '#252a33',
    accent: '#d8f038',
    vest: true,
  },
  wendy: {
    skin: '#f0c4a8',
    hair: '#8f3926',
    shirt: '#c99736',
    pants: '#2a2630',
    longHair: true,
  },
  kevin: {
    skin: '#f2ccb8',
    hair: '#b89448',
    shirt: '#4d6b5a',
    pants: '#343c4a',
    accent: '#e85d68', // red nose
  },
  brenda: {
    skin: '#e3b090',
    hair: '#1e1924',
    shirt: '#7a223b',
    pants: '#1a1621',
    accent: '#f2eadc',
  },
  maya: {
    skin: '#d99e77',
    hair: '#291c1a',
    shirt: '#5b8a6b',
    pants: '#26303d',
    longHair: true,
  },
  paul: {
    skin: '#eba988',
    hair: '#3b2b23',
    shirt: '#213352',
    pants: '#141a26',
    accent: '#f5c74c',
    cap: true,
  },
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}

// Draw an expressive 20x26 pixel character sprite (Pokémon DS / Eastward proportions)
export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  x: number,
  y: number,
  dir: Direction,
  animTime: number,
  moving: boolean,
  stunned = false,
  spinAngle = 0,
  wearingHeadphones = false
): void {
  const s = CHAR_STYLES[id];
  const step = moving ? Math.floor(animTime * 9) % 4 : 0;
  const bob = moving && (step === 1 || step === 3) ? -1 : 0;
  const legL = moving ? (step === 1 ? -1 : step === 3 ? 1 : 0) : 0;
  const legR = -legL;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Soft grounded shadow
  ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (stunned) {
    ctx.rotate(spinAngle);
  }

  // Offset so (0,0) is character feet center
  const ox = -8;
  const oy = -23 + bob;

  // Outline silhouette base
  r(ctx, ox + 4, oy + 18 + legL, 3, 5, PAL.ink);
  r(ctx, ox + 9, oy + 18 + legR, 3, 5, PAL.ink);

  // Legs / Shoes
  r(ctx, ox + 5, oy + 18 + legL, 2, 4, s.pants);
  r(ctx, ox + 9, oy + 18 + legR, 2, 4, s.pants);
  r(ctx, ox + 4, oy + 21 + legL, 3, 2, '#141720');
  r(ctx, ox + 9, oy + 21 + legR, 3, 2, '#141720');

  // Torso outline + fill
  r(ctx, ox + 3, oy + 10, 10, 9, PAL.ink);
  r(ctx, ox + 4, oy + 11, 8, 7, s.shirt);

  // Arms swinging
  const armL = moving ? -legL : 0;
  const armR = moving ? -legR : 0;
  r(ctx, ox + 2, oy + 11 + armL, 2, 6, PAL.ink);
  r(ctx, ox + 12, oy + 11 + armR, 2, 6, PAL.ink);
  r(ctx, ox + 2, oy + 12 + armL, 2, 4, s.shirt);
  r(ctx, ox + 12, oy + 12 + armR, 2, 4, s.shirt);
  r(ctx, ox + 2, oy + 16 + armL, 2, 1, s.skin);
  r(ctx, ox + 12, oy + 16 + armR, 2, 1, s.skin);

  // Outfit accents
  if (s.vest) {
    r(ctx, ox + 4, oy + 11, 3, 7, '#d4e835');
    r(ctx, ox + 9, oy + 11, 3, 7, '#d4e835');
    r(ctx, ox + 4, oy + 14, 8, 1, '#dcebf7');
  } else if (id === 'player') {
    r(ctx, ox + 7, oy + 11, 2, 5, '#e03e52');
    r(ctx, ox + 7, oy + 15, 2, 2, '#f2eadc');
  } else if (id === 'paul') {
    r(ctx, ox + 9, oy + 12, 2, 2, '#f5c74c');
  } else if (id === 'brenda') {
    r(ctx, ox + 7, oy + 11, 2, 4, '#f2eadc');
  }

  // Head
  r(ctx, ox + 3, oy + 1, 10, 10, PAL.ink);
  r(ctx, ox + 4, oy + 2, 8, 8, s.skin);

  // Hair / Cap
  if (s.cap) {
    r(ctx, ox + 3, oy + 0, 10, 4, '#182640');
    r(ctx, ox + 7, oy + 1, 2, 2, '#f5c74c');
    r(ctx, ox + 2, oy + 3, 12, 1, '#0d1018');
  } else {
    r(ctx, ox + 3, oy + 1, 10, 4, s.hair);
    if (s.longHair) {
      r(ctx, ox + 3, oy + 4, 2, 6, s.hair);
      r(ctx, ox + 11, oy + 4, 2, 6, s.hair);
    }
    if (dir === 'up') {
      r(ctx, ox + 4, oy + 3, 8, 7, s.hair);
    }
  }

  // Face direction details
  if (dir !== 'up') {
    const eyeShift = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    r(ctx, ox + 5 + eyeShift, oy + 6, 2, 2, '#141720');
    r(ctx, ox + 9 + eyeShift, oy + 6, 2, 2, '#141720');
    // Tiny white glint
    r(ctx, ox + 5 + eyeShift, oy + 6, 1, 1, '#ffffff');
    r(ctx, ox + 9 + eyeShift, oy + 6, 1, 1, '#ffffff');

    if (id === 'kevin') {
      r(ctx, ox + 7 + eyeShift, oy + 8, 2, 1, '#e85d68');
    } else if (id === 'paul') {
      r(ctx, ox + 5 + eyeShift, oy + 8, 6, 1, '#3b2b23');
    }
  }

  // Noise-canceling headphones on player!
  if (wearingHeadphones) {
    r(ctx, ox + 3, oy + 0, 10, 1, '#4cf0e8');
    r(ctx, ox + 2, oy + 5, 2, 4, '#4cf0e8');
    r(ctx, ox + 12, oy + 5, 2, 4, '#4cf0e8');
  }

  // Dizzy stars when punched!
  if (stunned) {
    const t = animTime * 7;
    const sx = Math.cos(t) * 6;
    const sy = Math.sin(t) * 2.5 - 26;
    r(ctx, Math.round(sx) - 1, Math.round(sy), 3, 1, '#f5c74c');
    r(ctx, Math.round(sx), Math.round(sy) - 1, 1, 3, '#f5c74c');
  }

  ctx.restore();
}

// Pre-rendered crisp pixel tile sprites
export interface TileAtlas {
  carpet: HTMLCanvasElement;
  carpetAlt: HTMLCanvasElement;
  hall: HTMLCanvasElement;
  breakroom: HTMLCanvasElement;
  bathroom: HTMLCanvasElement;
  warehouse: HTMLCanvasElement;
  hazard: HTMLCanvasElement;
  serverFloor: HTMLCanvasElement;
  wallTop: HTMLCanvasElement;
  wallFront: HTMLCanvasElement;
  glassWall: HTMLCanvasElement;
  cubicleWall: HTMLCanvasElement;
  deskPc: HTMLCanvasElement;
  deskEmpty: HTMLCanvasElement;
  deskBroken: HTMLCanvasElement;
  coffeeStation: HTMLCanvasElement;
  vending: HTMLCanvasElement;
  toiletStall: HTMLCanvasElement;
  printer: HTMLCanvasElement;
  serverRack: HTMLCanvasElement;
  pallet: HTMLCanvasElement;
  plant: HTMLCanvasElement;
  chair: HTMLCanvasElement;
  exitMat: HTMLCanvasElement;
}

export function buildTileAtlas(): TileAtlas {
  // 1. Carpet
  const [carpet, c1] = makeCanvas(16, 16);
  r(c1, 0, 0, 16, 16, PAL.carpetBase);
  r(c1, 2, 3, 1, 1, PAL.carpetAlt);
  r(c1, 11, 7, 1, 1, PAL.carpetAlt);
  r(c1, 5, 13, 1, 1, PAL.carpetAccent);
  r(c1, 14, 2, 1, 1, PAL.carpetAccent);

  const [carpetAlt, c2] = makeCanvas(16, 16);
  r(c2, 0, 0, 16, 16, PAL.carpetAlt);
  r(c2, 4, 4, 1, 1, PAL.carpetBase);
  r(c2, 12, 11, 1, 1, PAL.carpetAccent);
  r(c2, 0, 15, 16, 1, 'rgba(0,0,0,0.08)');

  // 2. Hallway tile
  const [hall, ch] = makeCanvas(16, 16);
  r(ch, 0, 0, 16, 16, PAL.hallBase);
  r(ch, 0, 0, 16, 1, PAL.hallLine);
  r(ch, 0, 0, 1, 16, PAL.hallLine);
  r(ch, 2, 2, 4, 1, 'rgba(255,255,255,0.05)');

  // 3. Breakroom warm checker
  const [breakroom, cb] = makeCanvas(16, 16);
  r(cb, 0, 0, 8, 8, PAL.tileWarmA);
  r(cb, 8, 8, 8, 8, PAL.tileWarmA);
  r(cb, 8, 0, 8, 8, PAL.tileWarmB);
  r(cb, 0, 8, 8, 8, PAL.tileWarmB);
  r(cb, 1, 1, 2, 1, PAL.tileHighlight);
  r(cb, 9, 9, 2, 1, PAL.tileHighlight);

  // 4. Bathroom teal tile
  const [bathroom, cba] = makeCanvas(16, 16);
  r(cba, 0, 0, 16, 16, PAL.bathTileA);
  r(cba, 0, 0, 16, 1, PAL.bathTileB);
  r(cba, 0, 8, 16, 1, PAL.bathTileB);
  r(cba, 0, 0, 1, 16, PAL.bathTileB);
  r(cba, 8, 0, 1, 16, PAL.bathTileB);
  r(cba, 2, 2, 3, 1, 'rgba(180,255,255,0.12)');

  // 5. Warehouse concrete
  const [warehouse, cw] = makeCanvas(16, 16);
  r(cw, 0, 0, 16, 16, PAL.concreteA);
  r(cw, 0, 0, 16, 1, PAL.concreteB);
  r(cw, 3, 6, 4, 1, PAL.concreteCrack);
  r(cw, 6, 7, 2, 1, PAL.concreteCrack);
  r(cw, 11, 12, 2, 1, PAL.concreteB);

  // 6. Hazard yellow/black line
  const [hazard, chz] = makeCanvas(16, 16);
  r(chz, 0, 0, 16, 16, PAL.concreteA);
  for (let i = 0; i < 16; i++) {
    r(chz, i, 6, 1, 4, ((i >> 2) % 2 === 0) ? PAL.hazardYellow : PAL.hazardDark);
  }

  // 7. Server room dark grid
  const [serverFloor, csf] = makeCanvas(16, 16);
  r(csf, 0, 0, 16, 16, '#141a24');
  r(csf, 0, 0, 16, 1, '#1f2b3d');
  r(csf, 0, 0, 1, 16, '#1f2b3d');
  r(csf, 4, 4, 2, 2, '#1b2636');
  r(csf, 10, 10, 2, 2, '#1b2636');

  // 8. Wall Top (roof cap)
  const [wallTop, cwt] = makeCanvas(16, 16);
  r(cwt, 0, 0, 16, 16, PAL.ink);
  r(cwt, 0, 13, 16, 3, PAL.wallDark);

  // 9. Wall Front (3/4 perspective interior wall with baseboard)
  const [wallFront, cwf] = makeCanvas(16, 16);
  r(cwf, 0, 0, 16, 2, PAL.wallTrim);
  r(cwf, 0, 2, 16, 11, PAL.wallMid);
  r(cwf, 0, 11, 16, 2, PAL.wallLight);
  r(cwf, 0, 13, 16, 3, PAL.wallDark);

  // 10. HR Glass Fishbowl Wall
  const [glassWall, cgw] = makeCanvas(16, 16);
  r(cgw, 0, 0, 16, 16, '#263a47');
  r(cgw, 1, 2, 14, 11, PAL.glassTint);
  r(cgw, 0, 0, 16, 2, PAL.metalLight);
  r(cgw, 0, 13, 16, 3, PAL.metalDark);
  // Crisp glass shine streak
  r(cgw, 3, 4, 2, 6, PAL.glassEdge);
  r(cgw, 6, 3, 1, 4, '#ffffff');

  // 11. Cubicle Fabric Divider
  const [cubicleWall, ccw] = makeCanvas(16, 16);
  r(ccw, 0, 0, 16, 3, PAL.woodLight);
  r(ccw, 0, 3, 16, 1, PAL.woodDark);
  r(ccw, 0, 4, 16, 10, PAL.cubicleFab);
  r(ccw, 0, 14, 16, 2, PAL.cubicleDark);
  r(ccw, 3, 6, 3, 3, '#f5c74c'); // yellow sticky note!
  r(ccw, 10, 7, 3, 2, '#ff7096'); // pink sticky note

  // 12. IT Desk with glowing cyan dual monitors
  const [deskPc, cdp] = makeCanvas(16, 16);
  r(cdp, 0, 3, 16, 11, PAL.deskTop);
  r(cdp, 0, 13, 16, 3, PAL.deskEdge);
  r(cdp, 1, 4, 14, 1, '#7a685e');
  // Dual Monitors
  r(cdp, 2, 1, 6, 5, PAL.ink);
  r(cdp, 3, 2, 4, 3, PAL.screenCyan);
  r(cdp, 9, 1, 5, 5, PAL.ink);
  r(cdp, 10, 2, 3, 3, PAL.screenBlue);
  // Keyboard & coffee mug
  r(cdp, 4, 8, 7, 2, '#242b38');
  r(cdp, 13, 8, 2, 3, PAL.cream);
  r(cdp, 13, 8, 2, 1, PAL.coffeeDark);

  // 13. Standard Coworker Desk
  const [deskEmpty, cde] = makeCanvas(16, 16);
  r(cde, 0, 3, 16, 11, PAL.deskTop);
  r(cde, 0, 13, 16, 3, PAL.deskEdge);
  r(cde, 4, 1, 8, 5, PAL.ink);
  r(cde, 5, 2, 6, 3, '#385c75');
  r(cde, 5, 8, 6, 2, '#252c38');
  r(cde, 1, 6, 3, 4, '#f2eadc'); // paper stack

  // 14. Broken PC Desk (BSOD / unplugged warning!)
  const [deskBroken, cdb] = makeCanvas(16, 16);
  r(cdb, 0, 3, 16, 11, PAL.deskTop);
  r(cdb, 0, 13, 16, 3, PAL.deskEdge);
  r(cdb, 4, 1, 8, 5, PAL.ink);
  r(cdb, 5, 2, 6, 3, '#d9384a'); // red error screen
  r(cdb, 6, 3, 4, 1, '#ffffff');
  r(cdb, 12, 11, 3, 4, '#e0a938'); // loose yellow power cord!

  // 15. Breakroom Coffee Counter
  const [coffeeStation, cco] = makeCanvas(16, 16);
  r(cco, 0, 4, 16, 12, PAL.woodMid);
  r(cco, 0, 4, 16, 2, PAL.cream);
  // Coffee machine + dark carafe
  r(cco, 2, 0, 6, 7, '#222833');
  r(cco, 3, 3, 4, 3, PAL.coffeeDark);
  r(cco, 4, 1, 1, 1, PAL.crimsonBright); // power LED
  // Stack of paper cups
  r(cco, 11, 2, 3, 4, PAL.cream);
  r(cco, 11, 4, 3, 1, PAL.crimson);

  // 16. Glowing Soda Vending Machine
  const [vending, cv] = makeCanvas(16, 16);
  r(cv, 1, 0, 14, 16, '#9e2638');
  r(cv, 2, 1, 12, 14, '#c73448');
  r(cv, 3, 2, 7, 8, '#192433'); // lit display window
  r(cv, 4, 3, 2, 2, '#4cf0e8');
  r(cv, 7, 3, 2, 2, '#f5c74c');
  r(cv, 4, 6, 2, 2, '#5ee8a0');
  r(cv, 7, 6, 2, 2, '#ff7096');
  r(cv, 11, 4, 2, 4, '#242d3b'); // coin slot
  r(cv, 3, 11, 10, 3, '#111620'); // pickup bin

  // 17. Bathroom Stall
  const [toiletStall, cts] = makeCanvas(16, 16);
  r(cts, 0, 0, 16, 16, PAL.bathTileA);
  r(cts, 4, 2, 8, 4, '#d9e3eb'); // tank
  r(cts, 5, 6, 6, 6, '#eef4f7'); // bowl
  r(cts, 6, 7, 4, 4, '#8db4c4');
  r(cts, 0, 0, 2, 16, '#485b69');
  r(cts, 14, 0, 2, 16, '#485b69');

  // 18. Cursed Warehouse Printer
  const [printer, cpr] = makeCanvas(16, 16);
  r(cpr, 1, 3, 14, 11, '#8b95a6');
  r(cpr, 1, 12, 14, 4, '#505969');
  r(cpr, 3, 1, 10, 3, '#f2eadc'); // jammed paper sticking out!
  r(cpr, 4, 5, 8, 3, '#252c38');
  r(cpr, 11, 6, 2, 2, '#ff3b4f'); // angry blinking jam light

  // 19. Blinking Server Rack
  const [serverRack, csr] = makeCanvas(16, 16);
  r(csr, 1, 0, 14, 16, '#141923');
  r(csr, 2, 1, 12, 14, '#202938');
  for (let y = 2; y < 14; y += 3) {
    r(csr, 3, y, 10, 2, '#10151f');
    r(csr, 4, y, 1, 1, '#4cf0e8');
    r(csr, 6, y, 1, 1, '#5ee8a0');
    r(csr, 11, y, 1, 1, y === 5 ? '#ff4757' : '#2f82e6');
  }

  // 20. Warehouse Wooden Pallet + Boxes
  const [pallet, cpa] = makeCanvas(16, 16);
  r(cpa, 0, 12, 16, 4, PAL.woodDark);
  r(cpa, 1, 13, 14, 2, PAL.woodMid);
  r(cpa, 1, 3, 8, 9, '#9e7548');
  r(cpa, 2, 4, 6, 7, '#ba8e5d');
  r(cpa, 4, 4, 2, 7, '#d9b584'); // packing tape
  r(cpa, 9, 5, 6, 7, '#876038');
  r(cpa, 10, 6, 4, 5, '#a6794b');

  // 21. Potted Office Plant
  const [plant, cpl] = makeCanvas(16, 16);
  r(cpl, 5, 10, 6, 5, '#8c4e36');
  r(cpl, 4, 9, 8, 2, '#b06748');
  r(cpl, 4, 4, 8, 6, PAL.plantDark);
  r(cpl, 3, 3, 4, 4, PAL.plantMid);
  r(cpl, 9, 3, 4, 4, PAL.plantMid);
  r(cpl, 6, 1, 4, 5, PAL.plantLight);

  // 22. Rolling Chair
  const [chair, cch] = makeCanvas(16, 16);
  r(cch, 5, 4, 6, 6, '#273142');
  r(cch, 6, 5, 4, 4, '#3d4c66');
  r(cch, 7, 10, 2, 3, '#161b24');
  r(cch, 5, 12, 6, 1, '#161b24');

  // 23. South Exit Mat
  const [exitMat, cex] = makeCanvas(16, 16);
  r(cex, 0, 0, 16, 16, PAL.hallBase);
  r(cex, 1, 2, 14, 12, '#1f362e');
  r(cex, 2, 3, 12, 10, '#2e5947');
  r(cex, 4, 7, 8, 2, '#5ee8a0');

  return {
    carpet,
    carpetAlt,
    hall,
    breakroom,
    bathroom,
    warehouse,
    hazard,
    serverFloor,
    wallTop,
    wallFront,
    glassWall,
    cubicleWall,
    deskPc,
    deskEmpty,
    deskBroken,
    coffeeStation,
    vending,
    toiletStall,
    printer,
    serverRack,
    pallet,
    plant,
    chair,
    exitMat,
  };
}
