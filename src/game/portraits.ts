import { CharacterId, PortraitMood } from './types';

interface PortraitSpec {
  bgTop: string;
  bgBottom: string;
  rimColor: string;
  skin: string;
  skinShadow: string;
  skinHighlight: string;
  hair: string;
  hairHighlight: string;
  shirt: string;
  shirtShadow: string;
  accent: string;
  hairStyle: 'messy' | 'fade' | 'bob' | 'shaggy' | 'updo' | 'wavy' | 'cap';
  glasses?: 'tortoise' | 'cateye';
  accessory?: 'lanyard' | 'vest' | 'tissue' | 'clipboard' | 'coffee' | 'badge';
  mustache?: boolean;
  blush?: boolean;
  tiredEyes?: boolean;
}

const SPECS: Record<CharacterId, PortraitSpec> = {
  player: {
    bgTop: '#162b38',
    bgBottom: '#0d1924',
    rimColor: '#4cf0e8',
    skin: '#e8b896',
    skinShadow: '#b88363',
    skinHighlight: '#f7d6be',
    hair: '#22202b',
    hairHighlight: '#47455e',
    shirt: '#2a588a',
    shirtShadow: '#193759',
    accent: '#f5c74c',
    hairStyle: 'messy',
    accessory: 'lanyard',
    tiredEyes: true,
  },
  jermaine: {
    bgTop: '#2e241b',
    bgBottom: '#17120e',
    rimColor: '#ffb44c',
    skin: '#7c4c34',
    skinShadow: '#54301e',
    skinHighlight: '#a36b4c',
    hair: '#141217',
    hairHighlight: '#363240',
    shirt: '#2a2e38',
    shirtShadow: '#181b21',
    accent: '#d8f038',
    hairStyle: 'fade',
    accessory: 'vest',
  },
  wendy: {
    bgTop: '#1d2d3d',
    bgBottom: '#111a26',
    rimColor: '#8ad8f0',
    skin: '#f0c4a8',
    skinShadow: '#c79377',
    skinHighlight: '#ffe0cc',
    hair: '#8f3926',
    hairHighlight: '#c95f3c',
    shirt: '#c99736',
    shirtShadow: '#8c641d',
    accent: '#f2eadc',
    hairStyle: 'bob',
    glasses: 'tortoise',
  },
  kevin: {
    bgTop: '#1f3038',
    bgBottom: '#131d24',
    rimColor: '#76c9b8',
    skin: '#f2ccb8',
    skinShadow: '#c99b87',
    skinHighlight: '#ffe4d6',
    hair: '#b89448',
    hairHighlight: '#e0c06c',
    shirt: '#4d6b5a',
    shirtShadow: '#2f4539',
    accent: '#e85d68',
    hairStyle: 'shaggy',
    accessory: 'tissue',
    tiredEyes: true,
  },
  brenda: {
    bgTop: '#2b1b29',
    bgBottom: '#150e17',
    rimColor: '#ff7096',
    skin: '#e3b090',
    skinShadow: '#b07b5d',
    skinHighlight: '#f5cfb5',
    hair: '#1e1924',
    hairHighlight: '#4a3d59',
    shirt: '#7a223b',
    shirtShadow: '#4a1223',
    accent: '#e0d6c3',
    hairStyle: 'updo',
    glasses: 'cateye',
    accessory: 'clipboard',
  },
  maya: {
    bgTop: '#2b332e',
    bgBottom: '#161f1c',
    rimColor: '#ffcf75',
    skin: '#d99e77',
    skinShadow: '#a66e4e',
    skinHighlight: '#f0bf9c',
    hair: '#291c1a',
    hairHighlight: '#5c3c36',
    shirt: '#5b8a6b',
    shirtShadow: '#385c45',
    accent: '#f5ead6',
    hairStyle: 'wavy',
    accessory: 'coffee',
    blush: true,
  },
  paul: {
    bgTop: '#36161d',
    bgBottom: '#170a0f',
    rimColor: '#ff4757',
    skin: '#eba988',
    skinShadow: '#ba795b',
    skinHighlight: '#fcc8ad',
    hair: '#3b2b23',
    hairHighlight: '#614a3e',
    shirt: '#213352',
    shirtShadow: '#121d33',
    accent: '#f5c74c',
    hairStyle: 'cap',
    accessory: 'badge',
    mustache: true,
  },
};

const portraitCache = new Map<string, string>();

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function getPortraitDataUrl(
  id: CharacterId,
  mood: PortraitMood = 'normal',
  talking = false
): string {
  const key = `${id}_${mood}_${talking ? 't' : 'i'}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const s = SPECS[id];

  // 1. Stylized office pixel backdrop with vertical dither bands
  px(ctx, 0, 0, 64, 64, s.bgBottom);
  px(ctx, 0, 0, 64, 28, s.bgTop);
  for (let y = 20; y < 38; y += 2) {
    for (let x = (y % 4 === 0 ? 0 : 2); x < 64; x += 4) {
      px(ctx, x, y, 2, 1, s.bgTop);
    }
  }

  // Subtle background room silhouette details
  if (id === 'jermaine') {
    // Warehouse shelving beams
    px(ctx, 4, 8, 2, 48, '#211913');
    px(ctx, 56, 8, 2, 48, '#211913');
    px(ctx, 4, 18, 54, 2, '#211913');
    px(ctx, 8, 12, 10, 6, '#3d2d20');
    px(ctx, 44, 10, 10, 8, '#3d2d20');
  } else if (id === 'brenda') {
    // HR glass slats
    px(ctx, 6, 4, 2, 56, 'rgba(255,255,255,0.08)');
    px(ctx, 54, 4, 2, 56, 'rgba(255,255,255,0.08)');
    px(ctx, 10, 6, 40, 2, 'rgba(255,150,180,0.16)');
  } else if (id === 'paul') {
    // Flashing alarm stripes
    px(ctx, 0, 8, 64, 4, 'rgba(255,71,87,0.22)');
    px(ctx, 0, 24, 64, 3, 'rgba(255,71,87,0.15)');
  } else {
    // Cubicle monitor / fluorescent bar glow
    px(ctx, 14, 5, 36, 2, 'rgba(120,235,245,0.25)');
    px(ctx, 6, 28, 12, 10, 'rgba(76,240,232,0.12)');
    px(ctx, 48, 26, 10, 12, 'rgba(255,180,76,0.1)');
  }

  // Soft rim aura behind silhouette
  px(ctx, 16, 12, 32, 34, s.rimColor + '22');

  // 2. Back hair layer for long styles
  if (s.hairStyle === 'wavy') {
    px(ctx, 15, 16, 34, 34, s.hair);
    px(ctx, 13, 22, 6, 26, s.hair);
    px(ctx, 45, 22, 6, 26, s.hair);
    px(ctx, 15, 24, 2, 16, s.hairHighlight);
    px(ctx, 47, 24, 2, 16, s.hairHighlight);
  } else if (s.hairStyle === 'bob') {
    px(ctx, 16, 14, 32, 26, s.hair);
    px(ctx, 14, 20, 5, 19, s.hair);
    px(ctx, 45, 20, 5, 19, s.hair);
  } else if (s.hairStyle === 'updo') {
    px(ctx, 22, 6, 20, 10, s.hair);
    px(ctx, 25, 7, 12, 3, s.hairHighlight);
  }

  // 3. Shoulders & Torso
  px(ctx, 11, 45, 42, 19, '#0d1018'); // dark outline
  px(ctx, 13, 46, 38, 18, s.shirt);
  px(ctx, 13, 52, 12, 12, s.shirtShadow);
  px(ctx, 42, 50, 9, 14, s.shirtShadow);
  // Rim highlight on shoulder
  px(ctx, 13, 46, 8, 2, s.rimColor);
  px(ctx, 44, 46, 7, 2, s.rimColor);

  // Shirt collar & outfit specifics
  if (s.accessory === 'vest') {
    // High-vis warehouse safety vest with reflective silver strips
    px(ctx, 15, 46, 12, 18, '#d4e835');
    px(ctx, 37, 46, 12, 18, '#d4e835');
    px(ctx, 15, 53, 12, 3, '#d9e8f5');
    px(ctx, 37, 53, 12, 3, '#d9e8f5');
    px(ctx, 27, 46, 10, 18, '#232630'); // hoodie center
    // Raised fist bump in bottom-right!
    px(ctx, 44, 42, 14, 13, '#0d1018');
    px(ctx, 45, 43, 12, 11, s.skin);
    px(ctx, 45, 43, 12, 3, s.skinHighlight);
    px(ctx, 48, 46, 1, 5, s.skinShadow);
    px(ctx, 51, 46, 1, 5, s.skinShadow);
    px(ctx, 54, 46, 1, 5, s.skinShadow);
  } else if (s.accessory === 'lanyard') {
    // IT polo collar + headset around neck + yellow lanyard
    px(ctx, 24, 45, 16, 4, '#3d74b0');
    px(ctx, 28, 47, 2, 17, '#e03e52');
    px(ctx, 34, 47, 2, 17, '#e03e52');
    px(ctx, 27, 56, 10, 7, '#f2eadc'); // badge
    px(ctx, 29, 58, 6, 2, '#2f82e6');
    // Headset earcups around neck
    px(ctx, 20, 44, 5, 7, '#222833');
    px(ctx, 39, 44, 5, 7, '#222833');
    px(ctx, 21, 45, 3, 5, '#485466');
    px(ctx, 40, 45, 3, 5, '#485466');
  } else if (s.accessory === 'clipboard') {
    // White blouse V-neck + clipboard corner
    px(ctx, 26, 46, 12, 10, '#f2eadc');
    px(ctx, 45, 47, 13, 17, '#6e4731');
    px(ctx, 47, 49, 9, 13, '#f2eadc');
    px(ctx, 49, 46, 5, 3, '#8d9cb0');
  } else if (s.accessory === 'badge') {
    // Security shirt tie + shiny gold badge
    px(ctx, 29, 47, 6, 17, '#111827');
    px(ctx, 39, 51, 6, 6, '#f5c74c');
    px(ctx, 41, 52, 2, 2, '#fff5cc');
    // Flashlight handle
    px(ctx, 10, 48, 6, 15, '#1e2430');
    px(ctx, 9, 46, 8, 4, '#6d7b91');
    px(ctx, 10, 45, 6, 2, '#ffeb99');
  } else if (s.accessory === 'coffee') {
    // Cozy cardigan + iced coffee cup
    px(ctx, 26, 46, 12, 18, '#f5ead6');
    px(ctx, 47, 48, 10, 14, '#d9e8ec');
    px(ctx, 48, 52, 8, 9, '#8c5a3c');
    px(ctx, 51, 43, 2, 7, '#5ee8a0'); // straw
  } else if (id === 'wendy') {
    // Crisp blouse + necklace
    px(ctx, 26, 46, 12, 12, '#f2eadc');
    px(ctx, 27, 48, 10, 2, '#f5c74c');
  } else if (id === 'kevin') {
    // Rumpled plaid grid
    for (let y = 48; y < 64; y += 4) px(ctx, 14, y, 36, 1, '#26382f');
    for (let x = 18; x < 50; x += 6) px(ctx, x, 46, 1, 18, '#26382f');
  }

  // 4. Neck & Head Silhouette
  px(ctx, 26, 40, 12, 8, s.skinShadow);
  px(ctx, 28, 40, 8, 6, s.skin);

  // Ears
  px(ctx, 16, 27, 4, 7, s.skinShadow);
  px(ctx, 44, 27, 4, 7, s.skinShadow);
  px(ctx, 17, 28, 2, 5, s.skin);
  px(ctx, 45, 28, 2, 5, s.skin);

  // Head base (crisp rounded pixel block)
  px(ctx, 18, 15, 28, 28, '#0d1018');
  px(ctx, 19, 16, 26, 26, s.skin);
  px(ctx, 20, 40, 24, 3, s.skinShadow); // jaw shadow
  px(ctx, 19, 16, 4, 24, s.skinHighlight); // left rim light
  px(ctx, 41, 20, 4, 20, s.skinShadow); // right shade

  // Blush or runny nose!
  if (s.blush) {
    px(ctx, 21, 31, 4, 2, '#e87a8c');
    px(ctx, 39, 31, 4, 2, '#e87a8c');
  }
  if (id === 'kevin') {
    // Bright red sniffling nose!
    px(ctx, 29, 29, 6, 4, '#e05363');
    px(ctx, 31, 30, 2, 2, '#ff8f9c');
  } else {
    px(ctx, 31, 29, 2, 3, s.skinShadow);
  }

  // Bruise & band-aid if punched!
  if (mood === 'bruised') {
    px(ctx, 35, 24, 7, 5, '#6d3c7a');
    px(ctx, 36, 25, 5, 3, '#482454');
    // X band-aid on cheek
    px(ctx, 21, 32, 6, 3, '#f2eadc');
    px(ctx, 23, 31, 2, 5, '#e0cfb6');
    // Spinning dizzy star overhead
    px(ctx, 48, 8, 5, 1, '#f5c74c');
    px(ctx, 50, 6, 1, 5, '#f5c74c');
    px(ctx, 11, 10, 3, 1, '#f5c74c');
    px(ctx, 12, 9, 1, 3, '#f5c74c');
  }

  // 5. Eyes & Eyebrows (expressive by mood!)
  const eyeY = 26;
  if (mood === 'shocked') {
    // Wide shocked eyes
    px(ctx, 22, eyeY - 1, 6, 6, '#ffffff');
    px(ctx, 36, eyeY - 1, 6, 6, '#ffffff');
    px(ctx, 24, eyeY + 1, 2, 2, '#0d1018');
    px(ctx, 38, eyeY + 1, 2, 2, '#0d1018');
    // High brows
    px(ctx, 22, eyeY - 4, 6, 1, s.hair);
    px(ctx, 36, eyeY - 4, 6, 1, s.hair);
  } else if (mood === 'bruised') {
    // X_X / wincing eyes
    px(ctx, 23, eyeY, 4, 2, '#0d1018');
    px(ctx, 24, eyeY + 1, 2, 2, '#0d1018');
    px(ctx, 37, eyeY + 1, 5, 1, '#0d1018');
    px(ctx, 22, eyeY - 2, 6, 1, s.hair);
    px(ctx, 36, eyeY - 2, 6, 1, s.hair);
  } else {
    // Normal / annoyed / smug detailed 32-bit eyes
    px(ctx, 23, eyeY, 5, 4, '#ffffff');
    px(ctx, 36, eyeY, 5, 4, '#ffffff');
    px(ctx, 25, eyeY + 1, 3, 3, '#171c29');
    px(ctx, 38, eyeY + 1, 3, 3, '#171c29');
    px(ctx, 25, eyeY + 1, 1, 1, '#ffffff'); // specular glint
    px(ctx, 38, eyeY + 1, 1, 1, '#ffffff');

    if (s.tiredEyes) {
      px(ctx, 23, eyeY + 4, 5, 1, '#8c6978');
      px(ctx, 36, eyeY + 4, 5, 1, '#8c6978');
    }

    if (mood === 'annoyed') {
      // Furrowed brows + half-lids
      px(ctx, 23, eyeY, 5, 1, s.skinShadow);
      px(ctx, 36, eyeY, 5, 1, s.skinShadow);
      px(ctx, 22, eyeY - 2, 6, 2, s.hair);
      px(ctx, 26, eyeY - 1, 3, 1, s.hair);
      px(ctx, 36, eyeY - 2, 6, 2, s.hair);
      px(ctx, 35, eyeY - 1, 3, 1, s.hair);
    } else if (mood === 'smug') {
      px(ctx, 22, eyeY - 2, 6, 1, s.hair);
      px(ctx, 36, eyeY - 3, 6, 1, s.hair);
      px(ctx, 23, eyeY, 5, 1, s.skinShadow);
    } else {
      px(ctx, 22, eyeY - 2, 6, 1, s.hair);
      px(ctx, 36, eyeY - 2, 6, 1, s.hair);
    }
  }

  // Glasses
  if (s.glasses === 'tortoise') {
    ctx.strokeStyle = '#4a2b1d';
    ctx.lineWidth = 1;
    px(ctx, 21, 24, 8, 1, '#4a2b1d');
    px(ctx, 21, 30, 8, 1, '#4a2b1d');
    px(ctx, 21, 24, 1, 7, '#4a2b1d');
    px(ctx, 28, 24, 1, 7, '#4a2b1d');
    px(ctx, 35, 24, 8, 1, '#4a2b1d');
    px(ctx, 35, 30, 8, 1, '#4a2b1d');
    px(ctx, 35, 24, 1, 7, '#4a2b1d');
    px(ctx, 42, 24, 1, 7, '#4a2b1d');
    px(ctx, 29, 26, 6, 1, '#4a2b1d');
    px(ctx, 22, 25, 2, 1, 'rgba(255,255,255,0.55)');
    px(ctx, 36, 25, 2, 1, 'rgba(255,255,255,0.55)');
  } else if (s.glasses === 'cateye') {
    px(ctx, 20, 24, 9, 2, '#14111a');
    px(ctx, 35, 24, 9, 2, '#14111a');
    px(ctx, 21, 29, 8, 1, '#14111a');
    px(ctx, 35, 29, 8, 1, '#14111a');
    px(ctx, 29, 26, 6, 1, '#14111a');
    px(ctx, 22, 26, 3, 1, 'rgba(255,190,215,0.55)');
    px(ctx, 37, 26, 3, 1, 'rgba(255,190,215,0.55)');
  }

  // Mustache for Officer Paul
  if (s.mustache) {
    px(ctx, 25, 33, 14, 3, s.hair);
    px(ctx, 24, 34, 16, 2, s.hair);
    px(ctx, 27, 33, 4, 1, s.hairHighlight);
  }

  // 6. Mouth
  const mouthY = 36;
  if (talking) {
    px(ctx, 28, mouthY, 8, 3, '#3b151e');
    px(ctx, 29, mouthY, 6, 1, '#ffffff');
    px(ctx, 30, mouthY + 2, 4, 1, '#d95b6e');
  } else if (mood === 'shocked') {
    px(ctx, 29, mouthY - 1, 6, 5, '#2b0f17');
    px(ctx, 30, mouthY + 2, 4, 1, '#d95b6e');
  } else if (mood === 'annoyed') {
    px(ctx, 27, mouthY + 1, 10, 1, '#5e2c2c');
    px(ctx, 27, mouthY + 2, 2, 1, '#5e2c2c');
  } else if (mood === 'smug' || id === 'jermaine' || id === 'maya') {
    px(ctx, 27, mouthY, 10, 2, '#ffffff');
    px(ctx, 26, mouthY - 1, 1, 2, '#5e2c2c');
    px(ctx, 37, mouthY - 1, 1, 2, '#5e2c2c');
  } else if (mood === 'bruised') {
    px(ctx, 28, mouthY + 1, 8, 1, '#5e2c2c');
    px(ctx, 30, mouthY, 3, 1, '#5e2c2c');
  } else {
    px(ctx, 28, mouthY, 8, 1, '#6b3838');
  }

  // Kevin's crumpled tissue near his nose!
  if (s.accessory === 'tissue') {
    px(ctx, 13, 35, 11, 10, '#cfd8e0');
    px(ctx, 14, 36, 9, 8, '#ffffff');
    px(ctx, 16, 39, 4, 2, '#dce5ed');
  }

  // 7. Front Hair / Hat Layer
  if (s.hairStyle === 'messy') {
    px(ctx, 17, 11, 30, 9, s.hair);
    px(ctx, 16, 15, 5, 10, s.hair);
    px(ctx, 43, 15, 5, 10, s.hair);
    px(ctx, 20, 18, 5, 4, s.hair);
    px(ctx, 29, 17, 7, 4, s.hair);
    px(ctx, 38, 18, 5, 3, s.hair);
    px(ctx, 22, 13, 14, 2, s.hairHighlight);
  } else if (s.hairStyle === 'fade') {
    px(ctx, 18, 11, 28, 8, s.hair);
    px(ctx, 19, 10, 26, 3, s.hair);
    px(ctx, 18, 18, 2, 7, s.hair);
    px(ctx, 44, 18, 2, 7, s.hair);
    px(ctx, 22, 12, 16, 2, s.hairHighlight);
  } else if (s.hairStyle === 'bob') {
    px(ctx, 16, 11, 32, 8, s.hair);
    px(ctx, 17, 17, 12, 4, s.hair);
    px(ctx, 37, 17, 10, 4, s.hair);
    px(ctx, 21, 13, 18, 2, s.hairHighlight);
  } else if (s.hairStyle === 'shaggy') {
    px(ctx, 16, 11, 32, 9, s.hair);
    px(ctx, 15, 17, 6, 11, s.hair);
    px(ctx, 43, 17, 6, 11, s.hair);
    px(ctx, 21, 18, 9, 4, s.hair);
    px(ctx, 33, 18, 8, 3, s.hair);
    px(ctx, 22, 13, 16, 2, s.hairHighlight);
    // Cheap chunky headset band
    px(ctx, 15, 10, 34, 3, '#252b38');
    px(ctx, 13, 22, 4, 10, '#252b38');
    px(ctx, 47, 22, 4, 10, '#252b38');
  } else if (s.hairStyle === 'updo') {
    px(ctx, 17, 12, 30, 8, s.hair);
    px(ctx, 17, 18, 5, 7, s.hair);
    px(ctx, 42, 18, 5, 7, s.hair);
    px(ctx, 22, 14, 14, 2, s.hairHighlight);
  } else if (s.hairStyle === 'wavy') {
    px(ctx, 16, 11, 32, 8, s.hair);
    px(ctx, 16, 18, 9, 5, s.hair);
    px(ctx, 38, 17, 10, 5, s.hair);
    px(ctx, 22, 13, 16, 2, s.hairHighlight);
  } else if (s.hairStyle === 'cap') {
    // Mall-cop security cap
    px(ctx, 15, 9, 34, 10, '#182640');
    px(ctx, 18, 7, 28, 5, '#25395e');
    px(ctx, 29, 10, 6, 5, '#f5c74c'); // cap emblem
    px(ctx, 13, 17, 38, 3, '#0d1018'); // visor
    px(ctx, 16, 18, 32, 1, '#3b4a66');
  }

  // Subtle pixel frame inner shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, 64, 2);
  ctx.fillRect(0, 62, 64, 2);
  ctx.fillRect(0, 0, 2, 64);
  ctx.fillRect(62, 0, 2, 64);

  const url = canvas.toDataURL('image/png');
  portraitCache.set(key, url);
  return url;
}
