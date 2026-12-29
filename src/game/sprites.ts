import type { BirdSkin, PowerUpType } from './types';

// 17x12 crisp pixel art bird frames
// Legend: . transparent, O outline, B body, D bodyDark, L bodyLight, E belly, W wing, K beak, k beakDark, F eye white, P pupil
const BIRD_FRAMES: string[][] = [
  // Frame 0: wing up
  [
    '......OOOOOO.....',
    '....OOBBBBBBOO...',
    '...OBBLLLBBFFO...',
    '..OOBBLBBBFPPFO..',
    '.OWWWOBBBBFPFO...',
    'OWWWWOOBBBBFFO...',
    'OOWWOOBBBBOKKKKO.',
    '.OOOBBBBBOKkkkkO.',
    '..OBBBDDDBOKKKO..',
    '...OBDEEEBDOOO...',
    '....OODDDDO......',
    '......OOOO.......',
  ],
  // Frame 1: wing mid
  [
    '......OOOOOO.....',
    '....OOBBBBBBOO...',
    '...OBBLLLBBFFO...',
    '..OBBBLBBBFPPFO..',
    '.OBBBBBBBBFPFO...',
    '.OOWWWOBBBBFFO...',
    'OWWWWWOOBBOKKKKO.',
    'OOWWWOOBBBOKKKKO.',
    '.OOBBBDDDBOKkkkO.',
    '...OBDEEEBDOOOO..',
    '....OODDDDO......',
    '......OOOO.......',
  ],
  // Frame 2: wing down
  [
    '......OOOOOO.....',
    '....OOBBBBBBOO...',
    '...OBBLLLBBFFO...',
    '..OBBBLBBBFPPFO..',
    '.OBBBBBBBBFPFO...',
    '.OBBBBBBBBBFFO...',
    '.OBBBBBBDBOKKKKO.',
    '.OOWWWOBBBOKkkkkO',
    'OWWWWOOBBBOKKKKO.',
    '.OOWWOEEEBDOOOO..',
    '..OOODDDDDO......',
    '....OOOOOO.......',
  ],
];

// 10x10 spinning coin frames
const COIN_FRAMES: string[][] = [
  [
    '...OOOO...',
    '..OYYYYO..',
    '.OYLLLLYO.',
    'OYLYDDYLYO',
    'OYLYDDYLYO',
    'OYLYDDYLYO',
    'OYLYDDYLYO',
    '.OYDDDDYO.',
    '..OYYYYO..',
    '...OOOO...',
  ],
  [
    '....OO....',
    '...OYYO...',
    '..OYLLYO..',
    '.OYLDDLYO.',
    '.OYLDDLYO.',
    '.OYLDDLYO.',
    '.OYLDDLYO.',
    '..OYDDYO..',
    '...OYYO...',
    '....OO....',
  ],
  [
    '....OO....',
    '...OYYO...',
    '...OLYO...',
    '...OLDO...',
    '...OLDO...',
    '...OLDO...',
    '...OLDO...',
    '...ODYO...',
    '...OYYO...',
    '....OO....',
  ],
  [
    '....OO....',
    '...OYYO...',
    '..OYLLYO..',
    '.OYLDDLYO.',
    '.OYLDDLYO.',
    '.OYLDDLYO.',
    '.OYLDDLYO.',
    '..OYDDYO..',
    '...OYYO...',
    '....OO....',
  ],
];

// 14x14 power-up icons
const POWERUP_SPRITES: Record<PowerUpType, string[]> = {
  shield: [
    '.....OOOO.....',
    '...OOWWWWOO...',
    '..OWCCCCCCWO..',
    '.OWCCBBBBCCWO.',
    '.OWCBWWWWBCWO.',
    '.OWCBWWCCBCWO.',
    '.OWCBBBBBBCWO.',
    '..OWCBBBBCWO..',
    '..OWCCBBCCWO..',
    '...OWCCCCWO...',
    '....OWCCWO....',
    '.....OWWO.....',
    '......OO......',
    '..............',
  ],
  magnet: [
    '..............',
    '..OOOO..OOOO..',
    '.OWWWWOOWWWWO.',
    '.OCCCCOOCCCCO.',
    '.OPPPPOOPPPPO.',
    '.OPPPPOOPPPPO.',
    '.OPPPPOOPPPPO.',
    '.OPPPPOOPPPPO.',
    '..OPPPPPPPO...',
    '..OPPPPPPPPO..',
    '...OPPPPPPO...',
    '....OOOOOO....',
    '..............',
    '..............',
  ],
  slowmo: [
    '..OOOOOOOOOO..',
    '.OWWWWWWWWWWO.',
    '..OGGGGGGGGO..',
    '...OGWWWWGO...',
    '....OGWWGO....',
    '.....OGGO.....',
    '......OO......',
    '.....OGGO.....',
    '....OGWWGO....',
    '...OGWWWWGO...',
    '..OGGGGGGGGO..',
    '.OWWWWWWWWWWO.',
    '..OOOOOOOOOO..',
    '..............',
  ],
  snowball: [
    '..............',
    '....OOOOOO....',
    '..OOWWWWWWOO..',
    '.OWWWLLLLWWWO.',
    '.OWWLLWWLLWWO.',
    'OWWWLWWWWLWCCO',
    'OWWWWWWWWWWCCO',
    'OWWWWWWCCCCBCO',
    '.OWWWCCCCBBWO.',
    '.OWCCCCBBBBWO.',
    '..OOCCBBBBOO..',
    '....OOOOOO....',
    '..............',
    '..............',
  ],
  laser: [
    '......OOOOO...',
    '.....OYYYYO...',
    '....OYLLLYO...',
    '...OYLWWYO....',
    '..OYYYYYOOO...',
    '.OYYWWYYYYYO..',
    '..OOOOOYYLYO..',
    '......OYYYO...',
    '.....OYLYO....',
    '....OYYYO.....',
    '...OYLYO......',
    '..OYYYO.......',
    '..OOOO........',
    '..............',
  ],
  turbo: [
    '..............',
    '..OOO...OOO...',
    '.OAAAO.OAAAO..',
    '.OAYAAOAYAAO..',
    '..OAYAAOAYAAO.',
    '...OAWWAOAWWAO',
    '...OAWWAOAWWAO',
    '..OAYAAOAYAAO.',
    '.OAYAAOAYAAO..',
    '.OAAAO.OAAAO..',
    '..OOO...OOO...',
    '..............',
    '..............',
    '..............',
  ],
};

function drawChristmasHat(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Santa hat sitting neatly on top of the bird head
  const rows: string[] = [
    '..OO...',
    '.ORRO..',
    'ORRRRO.',
    'OOWWOO.',
    'WWWWWW.',
  ];
  const pal: Record<string, string> = {
    O: '#1e1b18',
    R: '#dc2626',
    W: '#ffffff',
  };
  const baseX = ox + 4 * p;
  const baseY = oy - 3 * p;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(baseX + c * p, baseY + r * p, p, p);
    }
  }
  // Cute white pom-pom hanging to the left
  ctx.fillStyle = '#1e1b18';
  ctx.fillRect(baseX - 2 * p, baseY + 1 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(baseX - 1 * p, baseY + 1 * p, p, p);
}

function drawReindeerDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Crisp pixel antlers
  ctx.fillStyle = '#3b1d08';
  // Left antler
  ctx.fillRect(ox + 5 * p, oy - 2 * p, p, 3 * p);
  ctx.fillRect(ox + 4 * p, oy - 3 * p, p, 2 * p);
  ctx.fillRect(ox + 6 * p, oy - 3 * p, p, p);
  // Right antler
  ctx.fillRect(ox + 10 * p, oy - 2 * p, p, 3 * p);
  ctx.fillRect(ox + 9 * p, oy - 3 * p, p, p);
  ctx.fillRect(ox + 11 * p, oy - 3 * p, p, 2 * p);
  // Glowing red nose tip on beak
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(ox + 13 * p, oy + 6 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#fecaca';
  ctx.fillRect(ox + 13 * p, oy + 6 * p, p, p);
}

function drawSnowmanDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Top hat
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 5 * p, oy - 3 * p, 5 * p, 3 * p);
  ctx.fillRect(ox + 4 * p, oy + 0 * p, 7 * p, p);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 5 * p, oy - 1 * p, 5 * p, p);
  // Festive red scarf across lower belly
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 4 * p, oy + 9 * p, 6 * p, p);
  ctx.fillRect(ox + 5 * p, oy + 10 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(ox + 5 * p, oy + 9 * p, 2 * p, p);
}

function drawPhoenixDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Flame crest feathers on top of the head
  ctx.fillStyle = '#be123c';
  ctx.fillRect(ox + 4 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillRect(ox + 7 * p, oy - 3 * p, 2 * p, 3 * p);
  ctx.fillRect(ox + 10 * p, oy - 2 * p, p, 2 * p);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(ox + 5 * p, oy - 2 * p, p, 2 * p);
  ctx.fillRect(ox + 7 * p, oy - 2 * p, p, 2 * p);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ox + 8 * p, oy - 3 * p, p, p);
  ctx.fillRect(ox + 10 * p, oy - 2 * p, p, p);
  // Ember tail tip
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ox + 0 * p, oy + 6 * p, p, p);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(ox - 1 * p, oy + 7 * p, p, p);
}

function drawCelestialDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Floating pixel halo & tiny star crown
  ctx.fillStyle = '#0c1028';
  ctx.fillRect(ox + 4 * p, oy - 3 * p, 7 * p, p);
  ctx.fillStyle = '#67e8f9';
  ctx.fillRect(ox + 4 * p, oy - 3 * p, 7 * p, p);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ox + 7 * p, oy - 4 * p, p, 2 * p);
  ctx.fillRect(ox + 6 * p, oy - 3 * p, 3 * p, p);
  // Starlight sparkles near wing & crown
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 2 * p, oy + 1 * p, p, p);
  ctx.fillRect(ox + 12 * p, oy - 2 * p, p, p);
}

function drawVintagePieEye(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Classic 1930s pie-cut eye notch
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 11 * p, oy + 3 * p, 2 * p, p);
  ctx.fillStyle = '#18141c';
  ctx.fillRect(ox + 10 * p, oy + 3 * p, p, 2 * p);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 11 * p, oy + 4 * p, p, p);
}

function drawCupDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Red & white striped vintage bendy straw
  ctx.fillStyle = '#18141c';
  ctx.fillRect(ox + 5 * p, oy - 4 * p, 3 * p, 4 * p);
  ctx.fillRect(ox + 3 * p, oy - 4 * p, 3 * p, 2 * p);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 6 * p, oy - 3 * p, p, 3 * p);
  ctx.fillRect(ox + 4 * p, oy - 3 * p, p, p);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 6 * p, oy - 2 * p, p, p);
  ctx.fillRect(ox + 3 * p, oy - 3 * p, p, p);
  // Rim highlight & milk top
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 5 * p, oy + 0 * p, 7 * p, p);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 5 * p, oy + 9 * p, 5 * p, p);
  // Round red nose tip
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 13 * p, oy + 6 * p, 2 * p, 2 * p);
  drawVintagePieEye(ctx, ox, oy, p);
}

function drawMugDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Royal blue & white vintage straw
  ctx.fillStyle = '#141724';
  ctx.fillRect(ox + 6 * p, oy - 4 * p, 3 * p, 4 * p);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 7 * p, oy - 3 * p, p, 3 * p);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(ox + 7 * p, oy - 3 * p, p, p);
  ctx.fillRect(ox + 7 * p, oy - 1 * p, p, p);
  // Blue shorts/trim & round blue nose
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 5 * p, oy + 0 * p, 7 * p, p);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(ox + 5 * p, oy + 9 * p, 5 * p, p);
  ctx.fillRect(ox + 13 * p, oy + 6 * p, 2 * p, 2 * p);
  drawVintagePieEye(ctx, ox, oy, p);
}

function drawChaliceDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Golden goblet rim + turquoise straw & gem
  ctx.fillStyle = '#1e160d';
  ctx.fillRect(ox + 4 * p, oy - 3 * p, 8 * p, 3 * p);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ox + 5 * p, oy - 2 * p, 6 * p, 2 * p);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(ox + 7 * p, oy - 4 * p, 2 * p, 3 * p);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 8 * p, oy - 4 * p, p, p);
  // Teal scarf/skirt trim
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(ox + 4 * p, oy + 8 * p, 6 * p, 2 * p);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ox + 2 * p, oy + 0 * p, p, p);
  ctx.fillRect(ox + 13 * p, oy - 1 * p, p, p);
  drawVintagePieEye(ctx, ox, oy, p);
}

function drawDiceDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Crisp ivory die crown with dark pips
  ctx.fillStyle = '#140f1f';
  ctx.fillRect(ox + 5 * p, oy - 4 * p, 6 * p, 4 * p);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ox + 6 * p, oy - 3 * p, 4 * p, 2 * p);
  ctx.fillStyle = '#140f1f';
  ctx.fillRect(ox + 6 * p, oy - 3 * p, p, p);
  ctx.fillRect(ox + 9 * p, oy - 2 * p, p, p);
  // Royal purple bow tie & emerald cuff
  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(ox + 7 * p, oy + 8 * p, 4 * p, 2 * p);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(ox + 8 * p, oy + 8 * p, 2 * p, p);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ox + 12 * p, oy + 7 * p, 2 * p, p);
  drawVintagePieEye(ctx, ox, oy, p);
}

export function drawBirdSprite(
  ctx: CanvasRenderingContext2D,
  frameIndex: number,
  skin: BirdSkin,
  pixelSize = 2,
) {
  const frame = BIRD_FRAMES[frameIndex % BIRD_FRAMES.length];
  const palette: Record<string, string> = {
    O: skin.outline,
    B: skin.body,
    D: skin.bodyDark,
    L: skin.bodyLight,
    E: skin.belly,
    W: skin.wing,
    K: skin.beak,
    k: skin.beakDark,
    F: '#ffffff',
    P: '#111827',
  };

  const w = frame[0].length * pixelSize;
  const h = frame.length * pixelSize;
  const ox = -Math.floor(w / 2);
  const oy = -Math.floor(h / 2);

  for (let r = 0; r < frame.length; r++) {
    const row = frame[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, pixelSize);
    }
  }

  // Seasonal Christmas & Daily Quest exclusive overlays (never alter classic 5 skins)
  if (skin.id === 'santa') {
    drawChristmasHat(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'reindeer') {
    drawReindeerDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'snowman') {
    drawSnowmanDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'phoenix') {
    drawPhoenixDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'celestial') {
    drawCelestialDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'cup') {
    drawCupDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'mug') {
    drawMugDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'chalice') {
    drawChaliceDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'dice') {
    drawDiceDetails(ctx, ox, oy, pixelSize);
  }
}

export function drawCoinSprite(
  ctx: CanvasRenderingContext2D,
  frameIndex: number,
  x: number,
  y: number,
  pixelSize = 2,
) {
  const frame = COIN_FRAMES[frameIndex % COIN_FRAMES.length];
  const palette: Record<string, string> = {
    O: '#451a03',
    Y: '#facc15',
    L: '#fef08a',
    D: '#ca8a04',
  };

  const w = frame[0].length * pixelSize;
  const h = frame.length * pixelSize;
  const ox = Math.round(x - w / 2);
  const oy = Math.round(y - h / 2);

  for (let r = 0; r < frame.length; r++) {
    const row = frame[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, pixelSize);
    }
  }
}

export function drawPowerUpSprite(
  ctx: CanvasRenderingContext2D,
  type: PowerUpType,
  x: number,
  y: number,
  pixelSize = 2,
) {
  const frame = POWERUP_SPRITES[type];
  const palette: Record<string, string> =
    type === 'snowball'
      ? {
          O: '#1e3a5f',
          W: '#ffffff',
          L: '#f0f9ff',
          C: '#bae6fd',
          B: '#7dd3fc',
        }
      : type === 'laser'
        ? {
            O: '#1e1b18',
            Y: '#facc15',
            L: '#fef08a',
            W: '#e0f2fe',
          }
        : type === 'turbo'
          ? {
              O: '#271705',
              A: '#f97316',
              Y: '#facc15',
              W: '#ffffff',
            }
          : {
              O: '#0f172a',
              W: '#f8fafc',
              C: type === 'shield' ? '#7dd3fc' : '#f43f5e',
              B: '#0284c7',
              P: '#a855f7',
              G: '#10b981',
            };

  const w = frame[0].length * pixelSize;
  const h = frame.length * pixelSize;
  const ox = Math.round(x - w / 2);
  const oy = Math.round(y - h / 2);

  const haloColor =
    type === 'shield'
      ? 'rgba(56, 189, 248, 0.28)'
      : type === 'snowball'
        ? 'rgba(224, 242, 254, 0.36)'
        : type === 'magnet'
          ? 'rgba(192, 132, 252, 0.28)'
          : type === 'laser'
            ? 'rgba(250, 204, 21, 0.36)'
            : type === 'turbo'
              ? 'rgba(251, 146, 60, 0.36)'
              : 'rgba(52, 211, 153, 0.28)';
  ctx.fillStyle = haloColor;
  ctx.fillRect(ox - 2, oy + 2, w + 4, h - 4);
  ctx.fillRect(ox + 2, oy - 2, w - 4, h + 4);

  for (let r = 0; r < frame.length; r++) {
    const row = frame[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, pixelSize);
    }
  }
}

// 10 zone-themed 16x16 pixel-art boss silhouettes
// Legend: . transparent, O dark outline, B primary body, D dark shade, A accent, E eye, W highlight
const BOSS_SILHOUETTES: string[][] = [
  // 1: Meadow Scarecrow Titan
  [
    '.....AAAAAA.....',
    '....AAOOOOAA....',
    '..OOBBBBBBBBOO..',
    '.OBBBBBBBBBBBBO.',
    '.OBBEEBBBBBBEBO.',
    '.OBBBBBBBBBBBBO.',
    '.OOBBDDAAADDBOO.',
    'OOBBBBBBBBBBBBOO',
    'ODOBBBBBBBBBBOOO',
    '..OBBBDDDDDBBO..',
    '...OBBDDDDDBO...',
    '...OBBO..OBBO...',
    '...OOOO..OOOO...',
    '................',
  ],
  // 2: City Armored Drone
  [
    '..OO..AAAA..OO..',
    '.OAAOOOOOOOOAAO.',
    'OOBBBBBBBBBBBBOO',
    'OBBDAAAAAAAAADBO',
    'OBBEEBBWWBBEEBBO',
    'OBBDAAAAAAAAADBO',
    'OOBBBBBBBBBBBBOO',
    '.OODDDDDDDDDDOO.',
    '..OOAOO..OOAOO..',
    '..OAAOO..OOAAO..',
    '...OOO....OOO...',
    '................',
    '................',
    '................',
  ],
  // 3: Forest Ancient Oak Spirit
  [
    '..AA..OOOO..AA..',
    '.OAAOOBBBBOOAAO.',
    'OOBBBBBBBBBBBBOO',
    'OBBDDDDDDDDDDBBO',
    'OBBEEBBBBBBEEBBO',
    'OBBDWWBBBBWWDBBO',
    'OBBDDDAAAAADDBBO',
    '.OBBDDDDDDDDDBO.',
    '.OOBBBBBBBBBBOO.',
    '..OBBOOBBOOBBO..',
    '..OODO.OO.ODOO..',
    '..OOO..OO..OOO..',
    '................',
    '................',
  ],
  // 4: Desert Dune Golem
  [
    '....OOOOOOOO....',
    '...OABBBBBBAO...',
    '..OABBBBBBBBAO..',
    '.OBBDDDDDDDDDBO.',
    '.OBBEEBBBBBEEBO.',
    'OOBBDDDAAADDBBOO',
    'OBBBBBDDDDDDBBBO',
    'OBBDDDDDDDDDDBBO',
    'OOBBBDDDDDDDBBOO',
    '.OOBBBBBBBBBBOO.',
    '..OOAAO..OAAOO..',
    '..OOOOO..OOOOO..',
    '................',
    '................',
  ],
  // 5: Snow Frost Yeti
  [
    '...OOO....OOO...',
    '..OAAOOOOOOAAO..',
    '.OBBBBBBBBBBBBO.',
    'OBBWBBBBBBBBWWBO',
    'OBBEOOOBBBOOEBBO',
    'OBBBWWWWWWWWBBBO',
    'OBBDDDDDDDDDDBBO',
    'OOBBWWDDDDWWBBOO',
    '.OBBBBBBBBBBBBO.',
    '..OBBDDDDDDBBO..',
    '..OOBOO..OOBOO..',
    '..OOOOO..OOOOO..',
    '................',
    '................',
  ],
  // 6: Volcano Magma Dragon
  [
    'AA...OOOOOO...AA',
    'OAO.OABBBBAO.OAO',
    '.OOBBBBBBBBBBOO.',
    '.OBBDDDDDDDDDBO.',
    'OOBBEEBBBBEEBBOO',
    'OBBBBDDAAADDBBBO',
    'OABBBDDDDDDBBBAO',
    '.OOBBBBBBBBBBOO.',
    '..OBAADDDDAAOO..',
    '...OODDDDDDOO...',
    '..OAAO.OO.OAAO..',
    '..OOO..OO..OOO..',
    '................',
    '................',
  ],
  // 7: Ocean Coral Kraken
  [
    '....OOOOOOOO....',
    '..OOBBBBBBBBOO..',
    '.OABBBWWWWBBBAO.',
    'OBBBBBBBBBBBBBBO',
    'OBBEEBBBBBBEEBBO',
    'OBBDDDDDDDDDDBBO',
    '.OOBBAAAAAAABOO.',
    '.OBOBOBOOBOBOBO.',
    'OAOOBOBOOBOBOOAO',
    'OO.OO.OO..OO.OO.',
    '...OO.OO..OO.OO.',
    '................',
    '................',
    '................',
  ],
  // 8: Factory Steam Automaton
  [
    '..OO..AAAA..OO..',
    '.ODDOOBBBBOODDO.',
    'OOBBBBBBBBBBBBOO',
    'OBBAAAAAAAAAABBO',
    'OBBEEOOWWOOEEBBO',
    'OBBDDDDDDDDDDBBO',
    'OOBBAAAAAAAAABOO',
    'OBBDDDDDDDDDDBBO',
    '.OOBBBBBBBBBBOO.',
    '..OAAO.OO.OAAO..',
    '..OOOO.OO.OOOO..',
    '................',
    '................',
    '................',
  ],
  // 9: Sky Storm Titan
  [
    '.....AAOOAA.....',
    '...OOWWWWWWWOO..',
    '.OOBBBBBBBBBBBOO',
    'OWWBBBAAAABBBWWO',
    'OBBBEEBBBBEEBBBO',
    'OOWBDDDDDDDDBWOO',
    '.OOBBAAAAAAABOO.',
    '..OOBBWWWWBBOO..',
    '...OOAA..AAOO...',
    '....OA....AO....',
    '...OA......AO...',
    '................',
    '................',
    '................',
  ],
  // 10: Castle Shadow Crown King
  [
    'AA..AA.AA.AA..AA',
    'OAO.OAOAAOAO.OAO',
    'OOAAAAAAAAAAAAOO',
    '.OOBBBBBBBBBBOO.',
    'OBBDDDDDDDDDDBBO',
    'OBBEEOOWWOOEEBBO',
    'OBBDDDAAAAADDBBO',
    'OOBBDDDDDDDDDBOO',
    '.OOBBAAAAAAABOO.',
    '..OOBBDDDDDBOO..',
    '..OAAO.OO.OAAO..',
    '..OOOO.OO.OOOO..',
    '................',
    '................',
  ],
];

export function drawBossSprite(
  ctx: CanvasRenderingContext2D,
  world: number,
  x: number,
  y: number,
  elapsed: number,
  hurtFlash: boolean,
  colors: { bodyColor: string; darkColor: string; accentColor: string; eyeColor: string; glowColor: string },
  pixelSize = 4,
) {
  const idx = Math.max(0, Math.min(BOSS_SILHOUETTES.length - 1, Math.floor(world) - 1));
  const frame = BOSS_SILHOUETTES[idx];
  const w = frame[0].length * pixelSize;
  const h = frame.length * pixelSize;
  const ox = Math.round(x - w / 2);
  const oy = Math.round(y - h / 2);

  // Subtle biome aura behind the boss
  const pulse = 0.2 + Math.sin(elapsed * 5.2) * 0.08;
  ctx.save();
  ctx.globalAlpha = hurtFlash ? 0.55 : pulse;
  ctx.fillStyle = hurtFlash ? '#ffffff' : colors.glowColor;
  ctx.beginPath();
  ctx.arc(x, y, w * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const pal: Record<string, string> = hurtFlash
    ? {
        O: '#ffffff',
        B: '#fef08a',
        D: '#fca5a5',
        A: '#ffffff',
        E: '#ffffff',
        W: '#ffffff',
      }
    : {
        O: '#0f172a',
        B: colors.bodyColor,
        D: colors.darkColor,
        A: colors.accentColor,
        E: colors.eyeColor,
        W: '#ffffff',
      };

  for (let r = 0; r < frame.length; r++) {
    const row = frame[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = pal[ch] ?? colors.bodyColor;
      ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, pixelSize);
    }
  }
}
