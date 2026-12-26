"""Makes the soundtrack and the sound effects of Murder Most Fowl: python3 tools/fowlmusic.py [name ...]
Writes data/music/*.mp3 (six songs) and data/fx/fowl*.mp3. Everything is composed and calculated here, nothing is sampled or copied. Needs numpy and ffmpeg. The instruments are those of the resort's music (parkstudio.py)."""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import parkmusic as P
from parkbands import B, CB, COOL, MB, MIN, SIDE
from parkstudio import EASE, INST, SR, TAU, Desk, band, bell, drum, hz, noise, note, t_, wire
ROOT = P.ROOT; P.SECS['manor'] = 122
harpsi = lambda f, d, v: (lambda a, b: a + .45 * np.pad(b, (0, max(0, len(a) - len(b))))[:len(a)])(wire(f, d, v, .97, .9955, (140, 9000), min(d + .5, 1.5)), wire(f * 2.003, d, v, .97, .993, (300, 10000), min(d + .4, 1.2)))
INST['harpsi'] = harpsi; EASE['harpsi'] = .85
HAR = (0, 2, 3, 5, 7, 8, 11); N = None
# the waltz of the house, written down by hand: steps of the harmonic minor scale, six eighths to a bar
WALTZ = {'scale': HAR, 'wide': 3, 'chords': [0, 0, 3, 0, 4, 4, 0, 4, 0, 0, 3, 3, 4, 4, 0, 0],
  'lead': [4, N, N, N, 3, 4, 7, N, 4, N, 2, N, 5, N, N, N, 4, 5, 4, N, N, N, N, N, 3, N, N, N, 2, 3, 6, N, 3, N, 1, N, 2, N, 4, N, 3, 2, 1, N, N, N, N, N,
           4, N, N, N, 3, 4, 7, N, 9, N, 7, N, 8, N, N, N, 7, 5, 3, N, N, N, 5, N, 4, N, 6, N, 8, 7, 6, N, 4, N, 6, N, 7, N, N, N, N, N, 7, N, N, N, N, N]}
OWN = {'waltz': WALTZ}
def side(id, band, key, bpm, seed, **k): return {'id': id, 'band': band, 'key': key, 'bpm': bpm, 'seed': seed, 'place': 'manor', **k}
B.update({
  'manor': SIDE(six=6, feel='waltz', scale='har', swing=0, A=MIN, B=MB, lead=['harpsi', 'strings'], comp=[['waltz', 'pizz', .7, .3], ['waltz', 'harpsi', .3, -.4]], bass=['one', 'cello', 1], drums={'i': 'o...........', 'n': '....o...o...'}, room=2.4, pad='pipes', bass_oct=-24, noodle='celesta', harm=.35, counter='bassoon'),
  'cellar': SIDE(six=8, feel='rag', scale='har', swing=.14, A=MIN, B=MB, lead=['bassoon', 'clarinet'], comp=[['off', 'pizz', .85, .3], ['off', 'harpsi', .3, -.4]], bass=['two', 'pizz', 1.3], drums={'w': '......x.......x.', 'x': 'o...o...o...o...', 'T': 'o...............', 'q': '..............o.'}, room=1.5, bass_oct=-12, noodle='xylo'),
  'seance': SIDE(six=6, feel='slow', scale='har', swing=0, A=['im|bVI|ivm|V7|im|bVI|iih V7|im', 'im|im|bII|bII|ivm|im|V7|im'], B=['bVI|bVI|im|im|ivm|bII|V7|V7'], lead=['theremin', 'celesta'], comp=[['arp', 'celesta', .5, -.35], ['waltz', 'harp', .35, .4]], bass=['long', 'cello', .9], drums={'i': 'o...........'}, room=3.2, pad='oohs', noodle='glock'),
  'butler': SIDE(six=8, feel='latin', scale='har', swing=0, A=['im|im|V7|V7|V7|V7|im|im', 'im|ivm|im|V7|im|ivm|im V7|im'], B=['bIII|bVII|bIII|V7|bVI|ivm|V7|V7', 'ivm|im|V7|im|ivm|im|II7|V7'], lead=['fiddle', 'accordion'], comp=[['quarter', 'piano', .6, -.3], ['tresillo', 'accordion', .35, .35]], bass=['tresillo', 'upright', 1.2], drums={'q': 'o.....o.....o...', 'm': '............o.oo'}, room=1.3, harm=.35, counter='cello'),
  'gallery': SIDE(six=8, feel='swing', scale='dor', swing=.3, A=COOL, B=CB, lead=['vibes', 'mute'], comp=[['charles', 'piano', .5, -.3], ['off', 'pizz', .3, .4]], bass=['walk', 'upright', 1.2], drums={'b': 'x...x...x...x...', 'r': 'x...x..xx...x..x', 'h': '....o.......o...'}, room=1.6, noodle='clarinet'),
  'dawnrun': SIDE(six=8, feel='reel', scale='har', swing=0, A=['im|im|ivm|im|im|bVI|V7|im', 'im|bVII|bVI|V7|im|bVII|bVI V7|im'], B=['bIII|bVII|bIII|bVII|bVI|bVII|V7|V7', 'I|IV|I|V7|I|IV|V7|I'], lead=['fiddle', 'xylo'], comp=[['pulse16', 'strings', .5, -.35], ['off', 'pipes', .5, .3]], bass=['two', 'tuba', 1.2], drums={'k': 'x...x...x...x...', 's': '..o...o...o...oo', 'C': 'o...............', 't': '............x.xx'}, room=1.6, harm=.5, counter='horn', noodle='bassoon'),
})
SONGS = [side('manor', 'manor', 57, 138, 7, tune='waltz'), side('cellar', 'cellar', 55, 104, 12), side('seance', 'seance', 57, 84, 5), side('butler', 'butler', 57, 118, 21), side('gallery', 'gallery', 60, 112, 9), side('dawnrun', 'dawnrun', 57, 152, 4)]

def save(path, y, lufs=None, rate='96k', peak=.8):
    """Songs are brought to the loudness of the others; effects keep their shape and get the same peak."""
    if lufs is None: y = y / (np.abs(y).max() + 1e-9) * peak
    raw = (np.clip(y, -1, 1) * 32767).astype('<i2').T.tobytes(); inp = ['-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']; f = []
    if lufs is not None:
        m = subprocess.run(['ffmpeg', '-hide_banner', *inp, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'], input=raw, capture_output=True).stderr.decode(); q = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
        f = ['-af', f"loudnorm=I={lufs}:TP=-1.5:LRA=20:linear=true:measured_I={q['input_i']}:measured_TP={q['input_tp']}:measured_LRA={q['input_lra']}:measured_thresh={q['input_thresh']}:offset={q['target_offset']}"]
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *inp, *f, '-ar', '44100', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', rate, path], input=raw, check=True)

# ---------- effects: each returns two channels
def hall(L, secs, room=1.8, seed=1):
    """L: (sound, start, level, place, share of the hall)."""
    D = Desk(secs, seed)
    for y, t, g, pan, wet in L: D.put(np.asarray(y, float), t, g, pan, wet)
    y = D.mix(room); return y
fade = lambda y, a=.005, r=.05: y * np.minimum(1, np.arange(len(y)) / (a * SR)) * np.minimum(1, np.arange(len(y))[::-1] / (r * SR))
def sweep(d, f0, f1, q=.7, seed=1, shape=None):
    """Air: noise whose colour moves from f0 to f1."""
    n = int(d * SR); x = noise(n, seed); out = np.zeros(n); k = 512; w = np.hanning(k)
    for i in range(0, n - k, k // 2): u = i / n; f = f0 * (f1 / f0) ** u; X = np.fft.rfft(x[i:i + k] * w); fr = np.fft.rfftfreq(k, 1 / SR); out[i:i + k] += np.fft.irfft(X * np.exp(-((np.log2(np.maximum(fr, 1) / f)) / q) ** 2), k)
    u = np.linspace(0, 1, n); return out * (np.sin(np.pi * u) ** 1.4 if shape is None else shape(u))
def tone(d, f, amp=None, wob=0, rate=6):
    t = t_(d); u = t / d; fr = np.array([f(q) for q in u]) * (1 + wob * np.sin(TAU * rate * t)); ph = TAU * np.cumsum(fr) / SR; return (np.sin(ph) + .22 * np.sin(2 * ph) + .08 * np.sin(3 * ph)) * (np.sin(np.pi * u) if amp is None else np.array([amp(q) for q in u]))
def thunder(d=5, seed=3):
    t = t_(d); y = band(noise(len(t), seed), 24, 260) * (np.exp(-t / 1.5) * (1 - np.exp(-t / .05))); R = np.random.default_rng(seed)
    for _ in range(9): a = R.uniform(0, 2.4); y += band(noise(len(t), int(R.integers(1e6))), 40, 700 * np.exp(-a * .8) + 90) * np.where(t > a, np.exp(-(t - a) / R.uniform(.12, .5)), 0) * R.uniform(.5, 1.2) * np.exp(-a * .5)
    return fade(y, .01, .8)
def creak(d, f0, f1, seed=2):
    """Wood that sticks and slips."""
    n = int(d * SR); y = np.zeros(n + 3000); R = np.random.default_rng(seed); t = 0
    while t < d - .02: u = t / d; f = f0 + (f1 - f0) * u; k = int(t * SR); m = 700; q = np.arange(m) / SR; y[k:k + m] += np.exp(-q / .004) * (np.sin(TAU * 620 * q) + .7 * np.sin(TAU * 1130 * q) + .4 * np.sin(TAU * 2350 * q)) * R.uniform(.5, 1) * np.sin(np.pi * min(1, u * 1.05)) ** .5; t += 1 / f * R.uniform(.8, 1.25)
    return y[:n]
thud = lambda f=70, q=.22, seed=4: (lambda t: np.sin(TAU * np.cumsum(f * (1 + 1.2 * np.exp(-t / .02))) / SR) * np.exp(-t / q) + .5 * band(noise(len(t), seed), 60, 900) * np.exp(-t / .05))(t_(.9))
bong = lambda f, d=4: bell(f, d, 1, [(.5, .5, 2.6), (1, 1, 2.2), (1.19, .5, 1.5), (1.5, .35, 1.1), (2, .5, 1), (2.62, .25, .6), (3.4, .15, .35)], .15)
def blob(f, d=.09): t = t_(d); return np.sin(TAU * np.cumsum(f * (1 + 1.3 * t / d)) / SR) * np.sin(np.pi * t / d)
def FXS():
    R = np.random.default_rng(8); chordal = lambda L, inst, d, v=.9: [(note(inst, m, d, v), 0, .8, p, .5) for m, p in L]; org = [(33, 0), (45, -.3), (52, .3), (57, -.2), (60, .2), (64, 0)]
    yield 'fowlCandle', hall([(sweep(.5, 5200, 900, .9, 5, lambda u: np.minimum(1, u / .05) * np.exp(-u * 5)), 0, .5, 0, .25), (sweep(.9, 1500, 500, .7, 6, lambda u: np.sin(np.pi * u) ** 2), .12, .16, .1, .4)], 1.1, 1.2)
    yield 'fowlDoor', hall([(creak(1.9, 26, 58), 0, .5, -.1, .35), (thud(62, .3), 1.98, 1.5, 0, .7), (thud(118, .1, 9), 2.0, .6, .1, .5)], 3.4, 2.4)
    yield 'fowlGhost', hall([(tone(1.7, lambda u: 300 + 520 * u ** .8, lambda u: np.sin(np.pi * u) ** .7, .035, 6.5), 0, .45, 0, .6), (sweep(1.6, 400, 2400, .8, 11), 0, .35, 0, .5), (blob(300, .16), .02, .3, 0, .3)], 2.0, 2)
    yield 'fowlClue', hall([(sweep(.24, 2400, 5200, 1, 12), 0, .5, -.2, .1), (sweep(.18, 5200, 3000, 1, 13), .2, .35, .1, .1), *[(note('glass', m, .9, .9), .38 + i * .085, 1.4, p, .5) for i, (m, p) in enumerate(((76, -.2), (83, .2), (88, 0)))]], 1.6, 1.8)
    yield 'fowlClock', hall([(bong(174), 0, .7, 0, .5), (creak(.12, 40, 70, 3), 0, .3, 0, .2)], 3.2, 2.6)
    yield 'fowlPoison', hall([*[(blob(R.uniform(260, 900), R.uniform(.05, .12)), R.uniform(0, 1.0), .3, R.uniform(-.4, .4), .2) for _ in range(22)], (blob(190, .2), 1.15, .8, 0, .2), (blob(150, .22), 1.4, .8, 0, .2), (sweep(.6, 6000, 7500, .8, 14, lambda u: np.exp(-u * 4)), 1.55, .2, 0, .2)], 2, .8)
    yield 'fowlBlade', hall([(sweep(1.1, 260, 1500, .7, 15, lambda u: np.exp(-((u - .5) / .16) ** 2)), 0, .9, 0, .4), (bell(1240, 1, 1, [(1, 1, .5), (1.52, .7, .4), (2.31, .5, .25)], 0) * np.minimum(1, np.arange(int(len(bell(1240, 1, 1, [(1, 1, .5)], 0)))) / 6000), .3, .1, .2, .5)], 1.3, 1.4)
    yield 'fowlBats', hall([*[(sweep(.055, 700, 1600, .8, 20 + i), .05 + i * .055 + R.uniform(0, .02), .6 * np.sin(np.pi * i / 36), np.sin(i * .5) * .8, .2) for i in range(36)], *[(tone(.07, lambda u, f=f: f * (1 - .25 * u)), R.uniform(.1, 1.8), .1, R.uniform(-.8, .8), .3) for f in R.uniform(3200, 4800, 12)]], 2.3, 1.4)
    yield 'fowlCoffin', hall([(creak(1.05, 20, 44, 7), 0, .5, .1, .3), (thud(92, .18, 5), 1.12, 1.2, 0, .5), (thud(80, .1, 6), 1.3, .4, 0, .5)], 2, 1.4)
    yield 'fowlFloor', hall([(creak(.5, 60, 30, 9), 0, .5, -.2, .2), (thud(150, .06, 7), .5, .9, -.3, .4), (thud(135, .06, 8), .72, .8, .3, .4), (tone(.8, lambda u: 900 - 640 * u, lambda u: np.sin(np.pi * u) ** .6), .8, .25, 0, .4)], 1.9, 1.4)
    yield 'fowlKeys', hall([(bell(f, .3, 1, [(1, 1, .16), (1.7, .7, .1), (2.9, .5, .07)], .1), .04 + i * .075 + R.uniform(0, .03), .3, R.uniform(-.3, .3), .2) for i, f in enumerate(R.uniform(2300, 4300, 12))] + [(thud(240, .04, 5), 1.05, .6, 0, .3)], 1.5, 1)
    yield 'fowlMirror', hall([(note('glass', m, 1.6, .9), i * .14, 1.2, p, .7) for i, (m, p) in enumerate(((69, -.6), (75, .6), (81, -.3), (87, .3)))] + [(sweep(1.6, 900, 5200, .5, 31), 0, .12, 0, .6)], 2.2, 2.6)
    yield 'fowlBell', hall([(bong(294, 3), 0, .5, 0, .5)], 2.4, 2)
    yield 'fowlThunder', hall([(thunder(5, 3), 0, .9, -.2, .4), (thunder(5, 14), .25, .6, .5, .4)], 5, 2.2)
    yield 'fowlReveal', hall([(thunder(4, 21), 0, .9, 0, .3), *[(note('pipes', m, 2.4, .9), .22, 1.0, p, .6) for m, p in ((33, 0), (45, -.3), (51, .3), (57, -.2), (60, .2), (66, 0))]], 4, 2.6)
    yield 'fowlDawn', hall([*[(note('harp', m, 1.2, .8), i * .07, .8, -.6 + i * .1, .5) for i, m in enumerate((57, 61, 64, 69, 73, 76, 81, 85, 88, 93))], *[(note('warm', m, 2.4, .7), .55, .6, p, .6) for m, p in ((57, -.3), (64, .3), (69, 0), (73, .2))], *[(tone(.09, lambda u, f=f: f * (1 + .3 * np.sin(TAU * u))), 1.4 + i * .16, .05, .6, .6) for i, f in enumerate((3100, 3700, 3300, 4100, 3500))]], 3.4, 2.4)
    # the opening: thunder, a big chord, a run down the harpsichord, the head of the waltz, and one last chord
    b = .23; run = [81, 80, 77, 76, 74, 72, 71, 69, 68, 65, 64, 62, 60, 59, 57]; head = [(0, 3, 64), (3.2, .8, 62), (4, .8, 64), (6, 2, 69), (8, 2, 64), (10, 2, 60), (12, 4, 65), (16, 1, 64), (17, 1, 65), (18, 5, 64)]; s0 = 4.1
    yield 'cueFowl', hall([(thunder(5, 33), 0, .8, 0, .3), *[(note('pipes', m, 2, .9), .5, .9, p, .6) for m, p in org], (drum('B'), .5, 1, 0, .4), *[(note('harpsi', m, .3, .9), 2.5 + i * .095, .9, .5 - i * .06, .4) for i, m in enumerate(run)],
        *[(note(k, p + o, l * b, .9), s0 + t * b, g, q, .4) for t, l, p in head for k, o, g, q in (('strings', 0, .9, -.2), ('harpsi', 12, .55, .3))], *[(note('pizz', m, .3, .8), s0 + (i * 6 + e) * b, .7, .2, .3) for i, c in enumerate(((57, 60, 64), (57, 60, 64), (62, 65, 69), (57, 60, 64))) for e in (2, 4) for m in c], *[(note('cello', m, 1.1, .9), s0 + i * 6 * b, .9, 0, .3) for i, m in enumerate((45, 40, 50, 45))],
        *[(note('pipes', m, 1.9, .9), s0 + 24 * b, .9, p, .6) for m, p in ((33, 0), (45, -.3), (56, .3), (59, -.2), (64, .2), (68, 0))], (drum('B'), s0 + 24 * b, 1, 0, .4), (drum('C'), s0 + 24 * b, .5, .2, .4)], 12, 2.6)
def song(s): y = P.render(s, OWN); save(os.path.join(ROOT, 'data', 'music', s['id'] + '.mp3'), y, -16); return s['id'], round(y.shape[1] / SR, 1)
if __name__ == '__main__':
    want = sys.argv[1:]
    for n, y in FXS():
        if not want or n in want or 'fx' in want: save(os.path.join(ROOT, 'data', 'fx', n + '.mp3'), y, None, '128k'); print(n, round(y.shape[1] / SR, 1))
    L = [s for s in SONGS if not want or s['id'] in want]
    with ProcessPoolExecutor(2) as ex: print(dict(ex.map(song, L)))
