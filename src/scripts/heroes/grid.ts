// grid.ts — the homepage hero: a halftone-ASCII photograph of the power grid at
// dusk (transmission towers receding along the horizon), the world Ballast lives
// in: "where compute meets the grid". The image is a fixed intensity field; the
// renderer re-shades it each frame so a soft pulse of current can travel through
// it and the cursor can light it up. Calm, atmospheric, decoration. Shared by the
// SSR initial frame and the client animation.

export const COLS = 140;
export const ROWS = 28;

// per-cell luminance of the photo, 0-15 (bright sky/horizon dense, dark towers sparse)
const GRID = [
  '99999998889999999999999999999988456379999999999999999999999999999999999999999999998898888888888888888888888888888888877777777777777777776666',
  '8899999aa99999999aaaaaaaaaaaa99845648aaaaaaaaa9999999999999999999999999999999999999999999999999988888888888888888888888888888877777777777777',
  'aaa999999aaaaaaaaaaaaaaaa9987676356356677788aaaaaaaaaaaaaaaaaa999999999999999999999999999999999999999999988898888888888888888888888777777777',
  'aaaaaaaaaaaaaaaaabbbbbba699999973563699999978bbbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa9aaaa999999999999999999999999999999888988888888888888888777',
  'abbbbbbbbbbbbbbbbbbabbba7cccccc957848ccbbbb98bbbbbbbabbbaabbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa9999999999999999999999999998888888888888887',
  'aaaabbbccccccccccccccccbabccccc957857ccccccbbbbbbbbbbbbbbbbbbbbbbbbbbbbabbbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa9999999999999999999999999888888888',
  'ccccbbbbbbccccddcccccdddddcbbbb646745aabbccccccbbccccccbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaa999999999999999999988888',
  'dddddddddcccbccccdddddcba99999964784598888999aabcbbccccccccccccccccbbccbbbbbbbbbbbbbbbbbbbbbbbbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaaaa9999999999998',
  'cdddddddddddddddccccc7aaaabbbbb546854abbbbbbbba7ddccccdddccccccccccccccccccccccccccbbbbbbbbbbbbbbbbbbbbbbbaaaaaaaaaaaaaaaaaaaaaaaaaa99999999',
  'ddddddddddddddeeeeeec7ddddddded659965beeeeeeddc7dddddcccdddddddcdddccccccccccccccccccccccccccbbbbbbbbbbbbbbbbbbbbbaaaaaaaaaaaaaaaaaaaaa99999',
  'eeeeeeeeedddddddddddc9deeeeeeeb66ab958ddeeeeeedbcdddddddccdddddddddddddddddddccccccccccccccccccccbbbbbbbbbbbbbbbbbbbbbbbbbaaaaaaaaaaaaaa9999',
  'eeeeeeeeeeeeeeeeeeeeeeeedeeeff978cba67eeddeeeeeeeddddeeeeddddddddddddddddddddddddddddcccccccccccccccccccbbbbbbbbbbbbbbbbbbbbbaaaaaaaaaaaaa99',
  'fffffffffffffffffffffffffeeded779dcc66bfffeeeeeeeeeedddeeeeedddddddddddddddddddddccccccddddccccccccccccccccccccccbbbbbbbbbbbbbbbbbaaaaaaaaaa',
  'fffffffffffffffffffffffffffff986bbbb878eeffffeeeeefffeeedeeeeeedddddeeeeddddddddcc98bccdddddddddddccccccccccccccccccbbbbbbbbbbbbbbbaaaaaaaaa',
  'ffffffffffffffffffffffffffffe7c7deed988cffeeffffeeeeeeffeeeeeeeeeeedddddeeeedddccb87abccddddddddddddddccccccccccccccccccccbbbbbbbbbbbbbaaaaa',
  'ffffffffffffffffffffffffffffb889babbc779feffeeeeefffeeeeeeeeeeeeeeeeeeeddddddddcdea9bddcddddddddddddddcccccccccccccccccccccbbbbbbbbbbbbbaaaa',
  'fffffffffffffffffffffffffffe8a6bcddbc698dfeeeeeeeeeeeeeeeeeeeeeeedddeeeeeeeeeddccc889ccccddddddddddcdcccccccccccccccccccccbbbbbbbbbbbbaaaaaa',
  'fffffffffffffffffffffffffffaae7cefffe8baafeeeeeeeeeeeeeeeeeeeeeddddddddddddddbcccc889cccbcdddddddccbabcccccccccccccccccccbbbbbbbbbbbbaaaaaaa',
  'eeeeeeeeeeeeeeeeeeeeeeeeeee7a87ccdecda7b7eeeeeeeeeeeeedddddddddddddddddddddddcdddc8b9ddddcccccccccbb8abbcccccccccbbbbbbbbbbbbbbbbbaaaaaaaaaa',
  'dddddddddddddddddddddddddea8878aaaaaba687bedddddddddddddddddddddccccccccccccccccca9b8bcccccccccccbba7abbbbbbaaabbbbbbbbbbbbaaaaaaaaaaaaaaa99',
  'cccccccccccccccccccccccccc78769988988a6777ccccccccccccccccccccccccccccccccccccbcc89a89bbbbbbbbbbaaa978aaaaaaa89aaaaaaaaaaaaaaaaaaa9999999999',
  'aaaaaaaaaaaabaaaaabbbbbbb9587589999a9865859bbbbbaaaaaaaaaaaaabaaaaaaaaaaaaaaaaaaa69a87aaaaaaaaaaaaa988aaa99997899979999999999999999888888888',
  '999999999999999999999999956855989aa98973866aaaa999999999999999999999999999999999768875899999999999978789999987888878877878888888888877777777',
  '88888888777777777777788864674577888876736647888888888887777777777777777777777777457765577777777777767668777776677767777776677777777777666666',
  '66666666666666666666666634663566666676535644666666666666666666666666666666666665456665456665555556545545555555556555555555555555555555555555',
  '22222222222222222222222212221222222222212321222222222222222222222222222222222222122222112222222222112211111111111111111111111111111111111111',
  '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'
];
const BASE: number[][] = GRID.map((r) => r.split('').map((c) => parseInt(c, 16) / 15));

const RAMP = " .'^:-=+*#%@";
const LR = RAMP.length;
const GAMMA = 1.45; // lift mid-tones off the page so the image reads airy, not heavy

// a soft pulse of current sweeping left->right through the scene, looping
const PERIOD = 7.5;

export function frame(t: number, mx = -1, my = -1): string {
  const tp = ((t % PERIOD) + PERIOD) % PERIOD;
  const sweep = (tp / PERIOD) * (COLS + 40) - 20; // band position in columns
  const out: string[] = [];
  for (let y = 0; y < ROWS; y++) {
    let line = '';
    for (let x = 0; x < COLS; x++) {
      let v = BASE[y][x];
      if (v > 0.02) {
        v = Math.pow(v, GAMMA);
        const d = x - sweep;
        v *= 1 + 0.22 * Math.exp(-(d * d) / 60); // current pulse brightens as it passes
        if (mx >= 0) {
          const du = x - mx;
          const dv = (y - my) * 2;
          v *= 1 + 0.5 * Math.exp(-(du * du + dv * dv) / 36); // cursor spotlight
        }
        if (v > 1) v = 1;
      }
      line += RAMP[Math.min(LR - 1, (v * LR) | 0)];
    }
    out.push(line.replace(/\s+$/, ''));
  }
  return out.join('\n');
}

export function staticFrame(): string {
  return frame(-100); // sweep off-screen: clean, un-pulsed image for SSR / reduced-motion
}
