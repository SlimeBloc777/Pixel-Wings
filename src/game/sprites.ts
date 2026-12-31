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

function drawMonarchDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Deep emerald hooded cowl & iron mask visor
  ctx.fillStyle = '#052e16';
  ctx.fillRect(ox + 3 * p, oy - 2 * p, 9 * p, 2 * p);
  ctx.fillRect(ox + 2 * p, oy + 0 * p, 3 * p, 3 * p);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(ox + 4 * p, oy - 1 * p, 7 * p, 2 * p);
  // Steel faceplate + dark slit
  ctx.fillStyle = '#64748b';
  ctx.fillRect(ox + 9 * p, oy + 2 * p, 4 * p, 4 * p);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(ox + 10 * p, oy + 2 * p, 2 * p, 1 * p);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 10 * p, oy + 3 * p, 3 * p, p);
  // Glowing emerald rune eyes & gold cloak clasp
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(ox + 10 * p, oy + 3 * p, p, p);
  ctx.fillRect(ox + 12 * p, oy + 3 * p, p, p);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(ox + 5 * p, oy + 8 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(ox + 1 * p, oy + 5 * p, p, p);
}

function drawReactorDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Gold faceplate helmet trim
  ctx.fillStyle = '#facc15';
  ctx.fillRect(ox + 8 * p, oy + 1 * p, 5 * p, 2 * p);
  ctx.fillRect(ox + 10 * p, oy + 3 * p, 3 * p, 3 * p);
  // Glowing cyan slit eye
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(ox + 10 * p, oy + 3 * p, 2 * p, p);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(ox + 12 * p, oy + 3 * p, p, p);
  // Chest arc reactor glow
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(ox + 6 * p, oy + 7 * p, 3 * p, 2 * p);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(ox + 7 * p, oy + 7 * p, p, p);
  // Thruster tail spark
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ox - 1 * p, oy + 6 * p, 2 * p, p);
}

function drawArachnidDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Subtle dark web lines across head
  ctx.fillStyle = '#4c0519';
  ctx.fillRect(ox + 5 * p, oy + 1 * p, p, 3 * p);
  ctx.fillRect(ox + 8 * p, oy + 1 * p, p, 2 * p);
  ctx.fillRect(ox + 4 * p, oy + 2 * p, 5 * p, p);
  // Sharp angled white visor lens
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 9 * p, oy + 2 * p, 5 * p, 4 * p);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + 10 * p, oy + 3 * p, 3 * p, 2 * p);
  ctx.fillRect(ox + 9 * p, oy + 2 * p, 2 * p, p);
  // Blue web chest stripe
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(ox + 4 * p, oy + 8 * p, 5 * p, 2 * p);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(ox + 6 * p, oy + 8 * p, p, p);
}

function drawStormerDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Silver winged helm
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(ox + 4 * p, oy - 1 * p, 8 * p, 2 * p);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ox + 3 * p, oy - 3 * p, 2 * p, 3 * p);
  ctx.fillRect(ox + 2 * p, oy - 2 * p, p, 2 * p);
  ctx.fillRect(ox + 11 * p, oy - 3 * p, 2 * p, 2 * p);
  // Crimson cape collar
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 0 * p, oy + 6 * p, 5 * p, 2 * p);
  ctx.fillRect(ox + 1 * p, oy + 8 * p, 3 * p, 2 * p);
  // Lightning spark eyes & aura
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(ox + 11 * p, oy + 3 * p, 2 * p, p);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(ox + 12 * p, oy + 3 * p, p, p);
  ctx.fillRect(ox - 1 * p, oy + 3 * p, p, p);
}

function drawBonesDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Pale skull crown & white fluffy hoodie rim
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(ox + 5 * p, oy + 0 * p, 6 * p, 2 * p);
  ctx.fillRect(ox + 8 * p, oy + 1 * p, 4 * p, 5 * p);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(ox + 3 * p, oy + 7 * p, 6 * p, 2 * p);
  // Hollow dark eye socket with blazing cyan eye flame!
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 10 * p, oy + 2 * p, 3 * p, 3 * p);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(ox + 10 * p, oy + 1 * p, p, 3 * p);
  ctx.fillRect(ox + 9 * p, oy + 2 * p, p, p);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(ox + 11 * p, oy + 3 * p, p, p);
  // Crisp skull grin
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 10 * p, oy + 6 * p, 3 * p, p);
}

function drawDealerDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Slick dark hair crest
  ctx.fillStyle = '#090d16';
  ctx.fillRect(ox + 4 * p, oy - 2 * p, 7 * p, 2 * p);
  ctx.fillRect(ox + 9 * p, oy - 1 * p, 3 * p, p);
  // Iconic asymmetric pink & yellow glasses
  ctx.fillStyle = '#090d16';
  ctx.fillRect(ox + 7 * p, oy + 2 * p, 7 * p, 4 * p);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(ox + 8 * p, oy + 3 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(ox + 11 * p, oy + 3 * p, 2 * p, 2 * p);
  // Sharp pink/red tie on suit belly
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 5 * p, oy + 8 * p, 6 * p, 2 * p);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(ox + 8 * p, oy + 8 * p, p, 2 * p);
}

function drawJesterDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Two-prong chaos jester hat (purple & gold) with bells
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(ox + 3 * p, oy - 3 * p, 3 * p, 3 * p);
  ctx.fillRect(ox + 2 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#7c3aed';
  ctx.fillRect(ox + 4 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(ox + 1 * p, oy - 1 * p, p, p); // left bell
  ctx.fillRect(ox + 8 * p, oy - 3 * p, 3 * p, 3 * p);
  ctx.fillRect(ox + 11 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ox + 13 * p, oy - 1 * p, p, p); // right bell
  // Golden ruffled neck collar
  ctx.fillStyle = '#facc15';
  ctx.fillRect(ox + 4 * p, oy + 8 * p, 2 * p, 2 * p);
  ctx.fillRect(ox + 7 * p, oy + 8 * p, 2 * p, 2 * p);
  ctx.fillRect(ox + 10 * p, oy + 8 * p, p, 2 * p);
  // Mischievous glowing yellow eye
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ox + 11 * p, oy + 3 * p, 2 * p, p);
}

function drawAngryRedDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Bold top head tuft feathers
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(ox + 6 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillRect(ox + 8 * p, oy - 3 * p, 2 * p, 3 * p);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(ox + 7 * p, oy - 1 * p, 2 * p, p);
  // Iconic thick angry black eyebrow
  ctx.fillStyle = '#111827';
  ctx.fillRect(ox + 9 * p, oy + 1 * p, 2 * p, p);
  ctx.fillRect(ox + 10 * p, oy + 2 * p, 3 * p, p);
}

function drawAngryYellowDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Spiky black crest
  ctx.fillStyle = '#111827';
  ctx.fillRect(ox + 5 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillRect(ox + 7 * p, oy - 3 * p, 2 * p, 3 * p);
  ctx.fillRect(ox + 9 * p, oy - 2 * p, p, 2 * p);
  // Sleek orange-brown determined brow
  ctx.fillStyle = '#78350f';
  ctx.fillRect(ox + 9 * p, oy + 1 * p, 2 * p, p);
  ctx.fillRect(ox + 11 * p, oy + 2 * p, 2 * p, p);
}

function drawAngryBlackDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Fuse stem with glowing orange spark on top
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(ox + 7 * p, oy - 3 * p, 2 * p, 3 * p);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(ox + 8 * p, oy - 4 * p, 2 * p, 2 * p);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(ox + 9 * p, oy - 4 * p, p, p);
  // Pale forehead mark & thick stern brow
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(ox + 6 * p, oy + 1 * p, 2 * p, p);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ox + 9 * p, oy + 1 * p, 4 * p, p);
}

function drawAngryBlueDetails(ctx: CanvasRenderingContext2D, ox: number, oy: number, p: number) {
  // Tiny cheeky head feathers
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(ox + 6 * p, oy - 2 * p, 2 * p, 2 * p);
  ctx.fillRect(ox + 8 * p, oy - 1 * p, 2 * p, p);
  // Red-orange eye ring accent & lively brow
  ctx.fillStyle = '#f97316';
  ctx.fillRect(ox + 10 * p, oy + 4 * p, p, p);
  ctx.fillStyle = '#082f49';
  ctx.fillRect(ox + 10 * p, oy + 1 * p, 3 * p, p);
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
  } else if (skin.id === 'monarch') {
    drawMonarchDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'reactor') {
    drawReactorDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'arachnid') {
    drawArachnidDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'stormer') {
    drawStormerDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'bones') {
    drawBonesDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'dealer') {
    drawDealerDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'jester') {
    drawJesterDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'angry_red') {
    drawAngryRedDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'angry_yellow') {
    drawAngryYellowDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'angry_black') {
    drawAngryBlackDetails(ctx, ox, oy, pixelSize);
  } else if (skin.id === 'angry_blue') {
    drawAngryBlueDetails(ctx, ox, oy, pixelSize);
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

// 10 detailed zone-themed 22x18 pixel-art boss sprites
// Legend: . transparent, O dark outline, D dark shade, B primary body, L light highlight,
//         A accent, E eye glow, W white gleam, R enraged/core red
const BOSS_SILHOUETTES: string[][] = [
  // 1: Meadow Scarecrow Crow-King
  [
    '........OOAAOO........',
    '.......OALLLAAO.......',
    '......OAALLLAAAO......',
    '....OOOAAAAAAAAOOO....',
    '...OODDBBBBBBBBDDOO...',
    '..OBBLLBBBBBBBBLLBBO..',
    '..OBBEEWWBBBBWWEEBBO..',
    '..OBBBEOOBBBBOOEBBBO..',
    '..ODBBBDDAAAADDBBBDO..',
    '.OOBBBBLDDDDDDLBBBBOO.',
    'OOBBBBDDARRRRADDDBBBBO',
    'ODDBBBBBDDDDDDBBBBBDO.',
    '..OBBBBDDBBBBDDBBBBO..',
    '...OOBBDDDDDDDDBBOO...',
    '....OOBO.OOOO.OBOO....',
    '....OAOO.OOOO.OOAO....',
    '.....OO..O..O..OO.....',
    '......................',
  ],
  // 2: City Cyber Armored Sentinel
  [
    '...OOO...AAAA...OOO...',
    '..OAOO..OALLLAO..OOAO.',
    '.OOBBBOOOLLLLOOOBBBOO.',
    'OOBBDDDDAAAAAAADDDDBBO',
    'OBBLLLBBBBBBBBBBLLLBBO',
    'OBBDOOEEWWWWWWEEOODBBO',
    'OBBDLLBBERRRREBBLLDBBO',
    'OBBDDDDAAAAAAAAADDDDBO',
    'OOBBBBDDLLLLLLDDBBBBOO',
    '.OOBBBDDDAAAADDDBBBOO.',
    '..OOBBDDDDDDDDDDBBOO..',
    '...OOOBBOOOOOOBBOOO...',
    '...OAAOO.OAAO.OOAAO...',
    '...OAARO.OOOO.ORAAO...',
    '....OOO...OO...OOO....',
    '......................',
    '......................',
    '......................',
  ],
  // 3: Forest Ancient Oak Spirit
  [
    '.AA...OO.OOOO.OO...AA.',
    'OAAO.OLLOLLLLOOLLO.OAO',
    '.OOAOOLLLLBBBBLLOOAOO.',
    '.OBBBOOBBLLLLBBOOBBBO.',
    'OOBBBBDDDDDDDDDDBBBBOO',
    'OBBLLBBEERRRREEBBLLBBO',
    'OBBBDDWWRBBBBBRWWDBBBO',
    'OBBBDDDDAAAAAAADDDDBBO',
    'OOBBBBDDLLDDLLDDBBBBOO',
    '.OBBBBDDDDDDDDDDBBBBO.',
    '..OOBBBDDBBBBDDBBBOO..',
    '..OOBBOODDOODDOOBBOO..',
    '..OODAO.OODDOO.OADOO..',
    '..OAAOO..OAAO..OOAAO..',
    '...OOO...OOOO...OOO...',
    '......................',
    '......................',
    '......................',
  ],
  // 4: Desert Pharaoh Dune Golem
  [
    '.....OOOOOOOOOOOO.....',
    '....OAALLLLLLLLAAO....',
    '...OABBBBAAAABBBBAO...',
    '..OABBDDAAAAAAADDBAO..',
    '..OBBDDDDDDDDDDDDBBO..',
    '.OOBBLBEEWWWWEEBLBBOO.',
    'OOBBBBBDDERRREDDBBBBBO',
    'OBBLLBDDDDAAAADDDDLLBO',
    'OBBBDDDDLLLLLLDDDDBBBO',
    'OOBBBDDDDDDDDDDDDBBBOO',
    '.OOBBBBBDDAAAADBBBBOO.',
    '..OOBBBBDDDDDDBBBBOO..',
    '...OOBOOBBOOBBOOBOO...',
    '...OAAOO.OAAO.OOAAO...',
    '...OOOOO.OOOO.OOOOO...',
    '......................',
    '......................',
    '......................',
  ],
  // 5: Snow Glacial Frost Yeti
  [
    '...OOOO........OOOO...',
    '..OAALLO.OOOO.OLLAOO..',
    '.OOBBBBBOLLLLOBBBBBOO.',
    'OOBBLLLLLLBBLLLLLLBBBO',
    'OBBWWBBOOOOOOOOBBWWBBO',
    'OBBBLBEEWWBBWWEEBLBBBO',
    'OBBBDDWWWWWWWWWWDDDBBO',
    'OOBBBDDRRRWWWRRRDDBBOO',
    '.OBBLLWWDDDDDDWWLLBBO.',
    '.OOBBBBBBWWWWBBBBBBBO.',
    '..OOBBDDDDDDDDDDBBBOO.',
    '...OOBBBO.OO.OBBBOO...',
    '...OAAOO..OO..OOAAO...',
    '...OOOOO..OO..OOOOO...',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  // 6: Volcano Magma Dragon Lord
  [
    'AA....OOAAAAAAOO....AA',
    'OAAO.OABLLRRLLBAO.OAAO',
    '.OAO.OBBLLLLLLBBO.OAO.',
    '..OOOBBBDDDDDDBBBOOO..',
    '..OBBLBBEEEEEEBBLBBO..',
    '.OOBBBDDWRRRRWDDDBBBOO',
    'OABBBDDDDAAAADDDDBBBAO',
    'OOBBBDDRRLLLLRRDDBBBBO',
    '.OOBBDDDDAAAADDDDBBOO.',
    '..OOBBBBDDDDDDBBBBOO..',
    '...OBAARRRDDDRRAABO...',
    '...OOBBDDDDDDDDBBOO...',
    '...OAAOO.OOOO.OOAAO...',
    '....OOO..OOOO..OOO....',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  // 7: Ocean Abyssal Coral Kraken
  [
    '......OOOOOOOOOO......',
    '....OOBBLLLLLLBBOO....',
    '...OABBLBWWWWBBLBAO...',
    '..OOBBBBBBBBBBBBBBOO..',
    '.OOBBDDDDDDDDDDDDBBBO.',
    '.OBBLBEEWWRRWWEEBLBBO.',
    '.OBBBBDDDDDDDDDDBBBBO.',
    '..OOBBLLAAAAAALLBBOO..',
    '..OOBOBOBOOOBOBOBBOO..',
    '.OAOBOBOBOOOBOBOBOBAO.',
    '.OAO.OBOB.OO.BOBO.OAO.',
    '.OO..OAAO.OO.OAAO..OO.',
    '.....OAO..OO..OAO.....',
    '.....OO...OO...OO.....',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  // 8: Factory Steam Automaton
  [
    '..OOO...AAAAAA...OOO..',
    '.ODAAO.OALLLLAO.OAADO.',
    '.OODDOOOBBBBBBOOOODDO.',
    'OOBBBDDDDLLLLDDDDBBBBO',
    'OBBLLAAAAAAAAAAAALLBBO',
    'OBBDOOEEWWXXWWEEOODBBO',
    'OBBDDDDDDERRRDDDDDDBBO',
    'OOBBLAAAAAAAAAAAALBBOO',
    'OBBDDDDDDLLLLDDDDDDBBO',
    '.OOBBDDDAAAAAAADDBBOO.',
    '..OOBBBBDDDDDDBBBBOO..',
    '...OOBOOBBOOBBOOBOO...',
    '...OAAOO.ORRO.OOAAO...',
    '...OOOOO.OOOO.OOOOO...',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  // 9: Sky Storm Titan
  [
    '.......AAOOOOAA.......',
    '.....OOAAWWWWAAOO.....',
    '...OOWWWLLLLLLWWWOO...',
    '..OBBLLBBBBBBBBLLBBO..',
    '.OOWBBLBAAAAAAABLBBWOO',
    'OOWWBBEEWWAAWWEEBBWWOO',
    '.OOBBBDDLLRRLLDDBBBBO.',
    '..OOBBDDDAAAADDDBBOO..',
    '...OOBBWWLLLLWWBBOO...',
    '....OOBBAA..AABBOO....',
    '.....OOAA....AAOO.....',
    '....OAAO......OAAO....',
    '...OAWO........OWAO...',
    '....OO..........OO....',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  // 10: Castle Shadow Crown King
  [
    'AA..AA..AA..AA..AA..AA',
    'OAO.OAO.OAAOAO.OAO.OAO',
    'OOAAAAALLLLLLLLAAAAAOO',
    '.OOBBAAAAAAAAAABBBBOO.',
    '.OBBDDDDLLLLLLDDDDBBO.',
    'OOBBLBEEWWRRWWEEBLBBBO',
    'OBBBBDDDRRRRRRDDDBBBBO',
    'OBBLLDDAAAAAAAAADLLBBO',
    'OOBBDDDDLLLLLLDDDDBBOO',
    '.OOBBDDDAAAAAAADDBBOO.',
    '..OOBBBDDDDDDDDBBBOO..',
    '...OOBOORROORROOBOO...',
    '...OAAOO.OAAO.OOAAO...',
    '...OOOOO.OOOO.OOOOO...',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
];

function drawBossAnimatedExtras(
  ctx: CanvasRenderingContext2D,
  world: number,
  x: number,
  y: number,
  w: number,
  h: number,
  elapsed: number,
  enraged: boolean,
  colors: { bodyColor: string; darkColor: string; accentColor: string; eyeColor: string; glowColor: string; lightColor?: string },
  p: number,
) {
  const wingFlap = Math.sin(elapsed * (enraged ? 11 : 6.5)) * (p * 3.5);
  const accent = enraged ? '#fb7185' : colors.accentColor;

  if (world === 1 || world === 6 || world === 9) {
    // Articulated flapping side wings
    ctx.save();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#090d16';
      const wx = x + side * (w * 0.48);
      const wy = y - p * 2 + wingFlap * 0.6;
      ctx.fillRect(Math.round(wx - (side < 0 ? p * 6 : 0)), Math.round(wy - p * 3), p * 6, p * 5);
      ctx.fillStyle = world === 9 ? '#f0f9ff' : colors.darkColor;
      ctx.fillRect(Math.round(wx - (side < 0 ? p * 5 : -p)), Math.round(wy - p * 2), p * 4, p * 3);
      ctx.fillStyle = accent;
      ctx.fillRect(Math.round(wx - (side < 0 ? p * 5 : -p * 3)), Math.round(wy - p * 2), p * 2, p);
    }
    ctx.restore();
  } else if (world === 2 || world === 8) {
    // Spinning turbine gears behind shoulders
    ctx.save();
    ctx.translate(Math.round(x - w * 0.5), Math.round(y));
    ctx.rotate(elapsed * (enraged ? 5 : 2.5));
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-p * 3, -p * 3, p * 6, p * 6);
    ctx.fillStyle = accent;
    ctx.fillRect(-p * 2, -p * 2, p * 4, p * 4);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-p, -p, p * 2, p * 2);
    ctx.restore();
  } else if (world === 3 || world === 7) {
    // Swaying vines / tentacles along bottom
    ctx.save();
    for (let t = -2; t <= 2; t++) {
      const sway = Math.round(Math.sin(elapsed * 4.5 + t * 1.1) * p * 1.5);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(Math.round(x + t * p * 3.5 + sway - p), Math.round(y + h * 0.34), p * 2, p * 4);
      ctx.fillStyle = world === 7 ? accent : colors.bodyColor;
      ctx.fillRect(Math.round(x + t * p * 3.5 + sway - p * 0.5), Math.round(y + h * 0.35), p, p * 3);
    }
    ctx.restore();
  } else if (world === 4 || world === 5) {
    // Orbiting sandstone relics / ice shards
    ctx.save();
    for (let s = 0; s < 3; s++) {
      const ang = elapsed * (enraged ? 3.2 : 1.9) + (s * Math.PI * 2) / 3;
      const sx = Math.round(x + Math.cos(ang) * (w * 0.62));
      const sy = Math.round(y + Math.sin(ang) * (h * 0.42));
      ctx.fillStyle = '#090d16';
      ctx.fillRect(sx - p, sy - p, p * 2.5, p * 2.5);
      ctx.fillStyle = world === 5 ? '#e0f2fe' : accent;
      ctx.fillRect(sx - p * 0.5, sy - p * 0.5, p * 1.5, p * 1.5);
    }
    ctx.restore();
  } else if (world === 10) {
    // Floating shadow crown runes & royal mantle pulses
    ctx.save();
    const bob = Math.sin(elapsed * 4.2) * p;
    for (let k = -1; k <= 1; k++) {
      ctx.fillStyle = enraged ? '#f43f5e' : '#c084fc';
      ctx.fillRect(Math.round(x + k * p * 7), Math.round(y - h * 0.56 + bob), p * 2, p * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(x + k * p * 7 + p * 0.5), Math.round(y - h * 0.55 + bob), p, p);
    }
    ctx.restore();
  }
}

export function drawBossSprite(
  ctx: CanvasRenderingContext2D,
  world: number,
  x: number,
  y: number,
  elapsed: number,
  hurtFlash: boolean,
  colors: { bodyColor: string; darkColor: string; accentColor: string; eyeColor: string; glowColor: string; lightColor?: string },
  pixelSize = 4,
  enraged = false,
) {
  const idx = Math.max(0, Math.min(BOSS_SILHOUETTES.length - 1, Math.floor(world) - 1));
  const frame = BOSS_SILHOUETTES[idx];
  const p = Math.max(3, Math.round(pixelSize * 0.8)); // crisp balanced 22x18 scale
  const w = frame[0].length * p;
  const h = frame.length * p;
  const ox = Math.round(x - w / 2);
  const oy = Math.round(y - h / 2);

  // Biome aura (flares brighter & crimson-tinted during Phase 2!)
  const pulse = (enraged ? 0.34 : 0.2) + Math.sin(elapsed * (enraged ? 9.5 : 5.2)) * 0.08;
  ctx.save();
  ctx.globalAlpha = hurtFlash ? 0.62 : pulse;
  ctx.fillStyle = hurtFlash ? '#ffffff' : enraged ? '#f43f5e' : colors.glowColor;
  ctx.beginPath();
  ctx.arc(x, y, w * (enraged ? 0.64 : 0.55), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Animated wings/gears/vines/shards drawn behind body
  drawBossAnimatedExtras(ctx, world, x, y, w, h, elapsed, enraged, colors, p);

  const pal: Record<string, string> = hurtFlash
    ? {
        O: '#ffffff',
        B: '#fef08a',
        D: '#fca5a5',
        L: '#ffffff',
        A: '#ffffff',
        E: '#ffffff',
        R: '#ffffff',
        X: '#ffffff',
        W: '#ffffff',
      }
    : {
        O: '#090d16',
        B: colors.bodyColor,
        D: colors.darkColor,
        L: colors.lightColor ?? colors.accentColor,
        A: colors.accentColor,
        E: enraged ? '#ff3b6b' : colors.eyeColor,
        R: enraged ? '#fef08a' : '#f43f5e',
        X: '#0f172a',
        W: '#ffffff',
      };

  for (let r = 0; r < frame.length; r++) {
    const row = frame[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = pal[ch] ?? colors.bodyColor;
      ctx.fillRect(ox + c * p, oy + r * p, p, p);
    }
  }

  // Enraged Phase 2 crackling sparks around boss hull
  if (enraged && !hurtFlash) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const ang = elapsed * 6.5 + i * (Math.PI / 2);
      const sx = Math.round(x + Math.cos(ang) * (w * 0.52));
      const sy = Math.round(y + Math.sin(ang * 1.4) * (h * 0.44));
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#fb7185';
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.restore();
  }
}
