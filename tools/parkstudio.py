"""The studio for the music of Flockland Resort: instruments made from sums of partials and plucked-string models, a composer that writes melodies over given chords, and a mixing desk.
Everything here is original and made by calculation. Used by tools/parkmusic.py. Needs numpy, and ffmpeg to save."""
import re
import numpy as np
SR = 32000
TAU = 2 * np.pi
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

# ---------- building blocks
def t_(d): return np.arange(int(round(d * SR))) / SR
def noise(n, seed=1): return np.random.default_rng(seed).uniform(-1, 1, n)
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))
def tilt(x):
    """Less boom and more edge, so that a tune carries on the small speakers of a laptop or a phone."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 - .52 / (1 + (f / 150) ** 2) + .75 / (1 + (1500 / np.maximum(f, 1)) ** 2); g *= 1 / (1 + (36 / np.maximum(f, 1)) ** 4); return np.fft.irfft(X * g, len(x))
def hold(d, a, r):
    """attack, hold for d seconds, release"""
    t = t_(d + r); return np.minimum(1, t / max(a, 1e-3)) * np.where(t < d, 1, np.maximum(0, 1 - (t - d) / r) ** 2)
def vib(t, rate=5.4, depth=0.005, late=0.25, seed=0): return depth * np.sin(TAU * rate * t + seed) * np.clip((t - late * 0.5) / max(late, 0.01), 0, 1)
def phase(f, t, bend=None, v=None):
    k = np.ones_like(t) * f
    if bend is not None: k = k * (1 + bend * np.exp(-t / 0.05))
    if v is not None: k = k * (1 + v)
    return TAU * np.cumsum(k) / SR
def parts(ph, amps, f):
    out = np.zeros_like(ph)
    for n, a in enumerate(amps, 1):
        if a and f * n < SR * 0.45: out += (a if np.isscalar(a) else a) * np.sin(n * ph)
    return out
def pluck(f, d, bright=0.5, ring=0.996, seed=3, pick=0.13):
    n = max(4, int(round(SR / f))); x = noise(n, seed + int(f)); k = max(1, int((1 - bright) * n * 0.25)); x = np.convolve(np.tile(x, 3), np.ones(k) / k, 'same')[n:2 * n]
    p = max(1, int(n * pick)); x = x - np.roll(x, p); x -= x.mean(); m = int(d * SR / n) + 2; rows = np.empty((m, n)); b = 0.5 + 0.45 * bright
    for i in range(m): rows[i] = x; x = ring * (b * x + (1 - b) * np.roll(x, 1))
    y = rows.ravel(); want = np.arange(int(d * SR)) * (f * n / SR); y = np.interp(want, np.arange(len(y)), y); y[-400:] *= np.linspace(1, 0, 400); return y
FORM = {'ah': [(730, 90, 1), (1090, 110, .6), (2440, 160, .3)], 'oo': [(320, 70, 1), (800, 90, .3), (2240, 160, .06)], 'oh': [(500, 80, 1), (880, 90, .5), (2400, 160, .12)], 'dm': [(260, 80, 1), (1000, 140, .12), (2200, 200, .04)]}
def throat(freqs, vowel): return sum(g / (1 + ((freqs - c) / w) ** 2) for c, w, g in FORM[vowel]) + 0.02

# ---------- the instruments: f in Hz, d in seconds, v 0..1 loud
def piano(f, d, v, tack=0):
    L = min(d + 0.35, 4); t = t_(L); y = np.zeros_like(t); B = 0.0004 * (f / 260) ** 1.2
    for det in ((-3, 4) if tack else (-0.6, 0.7)):
        g = f * 2 ** (det * (3 if tack else 1) / 1200)
        for n in range(1, 15):
            fn = g * n * np.sqrt(1 + B * n * n)
            if fn > SR * .45: break
            y += (np.sin(np.pi * n * 0.12) + 0.05) / n ** (0.9 if tack else 1.25 - 0.25 * v) * np.exp(-t * (0.7 + 0.5 * n * (f / 260) ** .5)) * np.sin(TAU * fn * t + n)
    y[:900] += band(noise(900, 5), 200, 2500) * np.exp(-np.arange(900) / 160) * (0.5 if tack else 0.22); y *= np.where(t < d, 1, np.exp(-(t - d) * 14)); return y
def reed(f, d, v, amps, a=0.03, r=0.07, breath=0.02, bend=-0.02, vd=0.004, det=(0,), late=0.3):
    t = t_(d + r); y = np.zeros_like(t); e = hold(d, a, r)
    for i, c in enumerate(det): y += parts(phase(f * 2 ** (c / 1200), t, bend, vib(t, 5.2 + i * .13, vd, late, i)), amps, f)
    return (y + breath * band(noise(len(t), int(f)), f * .8, 6000) * 3) * e
def brass(f, d, v, bright=1.0, r=0.09, vd=0.004, bend=-0.03):
    t = t_(d + r); e = hold(d, 0.035, r) * (0.8 + 0.2 * np.exp(-t * 6)); ph = phase(f, t, bend, vib(t, 5, vd, .35)); y = np.zeros_like(t); b = (0.62 + 0.3 * v) * bright
    for n in range(1, 15):
        if f * n > SR * .45: break
        y += np.power(np.maximum(e, 1e-4), 1 + n * 0.28) * min(1, b) ** (n * 0.9) * (1.0 if n > 1 else 0.7) * np.sin(n * ph + n * .3)
    return y
def bowed(f, d, v, det=(-7, 0, 8), a=0.09, r=0.18, vd=0.005, top=4800, late=.2):
    t = t_(d + r); y = np.zeros_like(t); N = max(1, min(28, int(top / f)))
    for i, c in enumerate(det):
        ph = phase(f * 2 ** (c / 1200), t, None, vib(t, 5.1 + .37 * i, vd, late, i * 2)) + i
        for n in range(1, N + 1): y += np.sin(n * ph) / n * (1.25 if 2 <= n <= 5 else .9)
    return y * hold(d, a, r)
def bell(f, d, v, modes, tick=0.0, trem=0):
    L = max(d, modes[0][2]) if d > .02 else modes[0][2]; t = t_(min(L * 1.6, 4)); y = sum(a * np.exp(-t / (q * .45)) * np.sin(TAU * f * m * t) for m, a, q in modes if f * m < SR * .45)
    if tick: y[:500] += tick * band(noise(500, 9), 900, 9000) * np.exp(-np.arange(500) / 70)
    if trem: y = y * (1 + .28 * np.sin(TAU * trem * t))
    y[-300:] *= np.linspace(1, 0, 300); return y
def sung(f, d, v, vowel='ah', det=(-9, -3, 5, 11), a=.06, r=.2, vd=.007, bend=-.02):
    t = t_(d + r); y = np.zeros_like(t); N = int(min(30, 4200 / f)); fr = f * np.arange(1, N + 1); g = throat(fr, vowel) / np.arange(1, N + 1) ** .55
    for i, c in enumerate(det):
        ph = phase(f * 2 ** (c / 1200), t, bend * (.6 + .2 * i), vib(t, 5 + .31 * i, vd, .3, i * 1.7))
        for n in range(1, N + 1): y += g[n - 1] * np.sin(n * ph + i * n)
    return (y + .02 * band(noise(len(t), 4), 1500, 6000)) * hold(d, a, r)
def synth(f, d, v, wave='saw', det=(-6, 6), a=.01, r=.15, cut=8, sweep=0, vd=.003):
    t = t_(d + r); y = np.zeros_like(t); N = int(min(40, SR * .42 / f)); c = cut * (1 + sweep * np.exp(-t * 7))
    for i, q in enumerate(det):
        ph = phase(f * 2 ** (q / 1200), t, None, vib(t, 5, vd, .3, i)) + i * 1.3
        for n in range(1, N + 1):
            if wave == 'square' and n % 2 == 0: continue
            y += np.sin(n * ph) / n / (1 + (n / c) ** 4)
    return y * hold(d, a, r)
def fm(f, d, v, ratio=3.5, depth=2.2, fall=.5, r=.5):
    t = t_(d + r); return np.sin(TAU * f * t + depth * np.exp(-t / fall) * np.sin(TAU * f * ratio * t)) * np.exp(-t / (fall * 2.4)) * hold(d + r * .5, .003, r * .5)
def wire(f, d, v, bright, ring, body=(90, 5200), L=None):
    y = pluck(f, max(.12, min(L or d + .5, 4)), bright, ring); return band(y, *body)
SAX = [1, .72, .75, .5, .42, .3, .26, .18, .12, .08, .05]; CLAR = [1, .05, .62, .06, .36, .07, .2, .06, .1, .04, .05]; BOX = [(1, 1, 1.5), (3.01, .28, .5), (5.4, .22, .22), (8.1, .1, .1)]
ACC = [1, .7, .55, .42, .32, .25, .2, .15, .1, .07]; PIPE = [1, .55, .12, .3, .05, .08, 0, .12]
INST = {
  'piano': lambda f, d, v: piano(f, d, v), 'tack': lambda f, d, v: piano(f, d, v, 1),
  'banjo': lambda f, d, v: wire(f, d, v, .92, .985, (260, 7800), min(d + .25, .9)) + 0, 'guitar': lambda f, d, v: wire(f, d, v, .72, .9965, (80, 6000)), 'nylon': lambda f, d, v: wire(f, d, v, .38, .995, (70, 3600)), 'uke': lambda f, d, v: wire(f, d, v, .5, .988, (180, 5000), .7), 'mandolin': lambda f, d, v: wire(f, d, v, .85, .99, (200, 8000), .6),
  'steel': lambda f, d, v: wire(f, d, v, .82, .9975, (120, 7000)), 'twang': lambda f, d, v: (lambda y: np.tanh(y * 1.4) * (1 + .3 * np.sin(TAU * 6 * np.arange(len(y)) / SR)))(wire(f, d, v, .8, .9975, (130, 5200))), 'koto': lambda f, d, v: wire(f, d, v, .88, .993, (150, 8000), 1.1), 'harp': lambda f, d, v: wire(f, d, v, .3, .9965, (60, 5000), d + .9), 'kalimba': lambda f, d, v: bell(f, d, v, [(1, 1, .7), (5.9, .2, .12), (2.02, .08, .4)], .25),
  'crunch': lambda f, d, v: band(np.tanh(6 * synth(f, d, v, 'saw', (-5, 5), .004, .06, 14)), 90, 4200), 'slide': lambda f, d, v: reed(f, d, v, [1, .5, .33, .2, .12, .07], .012, .25, 0, -.09, .008, (-3, 3), .15),
  'clarinet': lambda f, d, v: reed(f, d, v, CLAR, .025, .06, .012, -.025, .004), 'sax': lambda f, d, v: reed(f, d, v, SAX, .03, .08, .03, -.045, .007), 'oboe': lambda f, d, v: reed(f, d, v, [.5, .8, 1, .7, .4, .25, .12, .08], .03, .07, .01, -.01, .005), 'bassoon': lambda f, d, v: reed(f, d, v, [.6, 1, .8, .5, .35, .2, .1, .06], .025, .06, .01, -.02, .003),
  'accordion': lambda f, d, v: reed(f, d, v, ACC, .03, .06, .004, 0, .001, (-11, 0, 10)), 'harmonica': lambda f, d, v: reed(f, d, v, [1, .8, .6, .7, .4, .3, .22, .14, .1], .04, .08, .02, -.035, .007, (-3, 3)), 'melodica': lambda f, d, v: reed(f, d, v, ACC, .03, .06, .02, 0, .004, (-3, 3)),
  'organ': lambda f, d, v: reed(f, d, v, [1, .6, .25, .4, .08, .2, .05, .15], .015, .05, .004, 0, .004, (-5, 5), .01), 'pipes': lambda f, d, v: reed(f, d, v, PIPE, .05, .3, .012, 0, 0, (-3, 0, 4)), 'calliope': lambda f, d, v: reed(f, d, v, [1, .22, .1, .05], .02, .05, .07, .015, .002, (-6, 7)), 'hammond': lambda f, d, v: reed(f, d, v, [.8, 1, .7, .35, 0, .25, 0, .3], .006, .04, .002, 0, .006, (0, 3), .01),
  'flute': lambda f, d, v: reed(f, d, v, [1, .22, .08, .02], .05, .09, .035, -.01, .006), 'whistle': lambda f, d, v: reed(f, d, v, [1, .1, .05], .025, .06, .03, -.03, .007), 'pan': lambda f, d, v: reed(f, d, v, [1, .05, .16, .02, .05], .035, .1, .12, -.02, .004), 'theremin': lambda f, d, v: reed(f, d, v, [1, .16, .05], .09, .14, 0, -.06, .018, (0,), .08), 'recorder': lambda f, d, v: reed(f, d, v, [1, .06, .18, .03, .05], .025, .05, .04, 0, .004),
  'trumpet': lambda f, d, v: brass(f, d, v, 1.02), 'mute': lambda f, d, v: band(brass(f, d, v, 1.04), 900, 4200), 'trombone': lambda f, d, v: brass(f, d, v, .92, .1, .004, -.06), 'horn': lambda f, d, v: brass(f, d, v, .74, .2, .002, -.01), 'tuba': lambda f, d, v: brass(f, d, v, .66, .07, 0, -.02),
  'strings': lambda f, d, v: bowed(f, d, v), 'warm': lambda f, d, v: bowed(f, d, v, (-9, -2, 6), .25, .5, .004, 2200), 'fiddle': lambda f, d, v: bowed(f, d, v, (0, 3), .03, .06, .006, 6500, .12), 'cello': lambda f, d, v: bowed(f, d, v, (-3, 3), .06, .15, .006, 3000), 'pizz': lambda f, d, v: wire(f, .3, v, .3, .97, (80, 3500), .4),
  'marimba': lambda f, d, v: bell(f, d, v, [(1, 1, .45), (3.93, .22, .12), (9.2, .06, .05)], .12), 'xylo': lambda f, d, v: bell(f, .1, v, [(1, 1, .2), (3, .4, .1), (6.1, .2, .05)], .35), 'vibes': lambda f, d, v: bell(f, d, v, [(1, 1, 1.9), (4, .22, .6), (10, .05, .12)], .05, 5.2), 'glock': lambda f, d, v: bell(f, d, v, [(1, 1, 1.1), (2.76, .3, .4), (5.4, .14, .18)], .1), 'celesta': lambda f, d, v: bell(f, d, v, [(1, 1, .9), (4, .16, .3), (6.8, .05, .1)], .08), 'box': lambda f, d, v: bell(f, d, v, BOX, .16), 'chimes': lambda f, d, v: bell(f, d, v, [(1, .8, 2.2), (2, 1, 2), (3, .55, 1.6), (4.2, .3, .9), (5.4, .2, .6)], .04), 'pan8': lambda f, d, v: bell(f, d, v, [(1, 1, .7), (2, .75, .5), (3, .3, .3), (4.1, .16, .15)], .08),
  'choir': lambda f, d, v: sung(f, d, v), 'oohs': lambda f, d, v: sung(f, d, v, 'oo', a=.15, r=.35), 'man': lambda f, d, v: sung(f, d, v, 'oh', (-2, 2), .035, .09, .005), 'manah': lambda f, d, v: sung(f, d, v, 'ah', (-2, 2), .035, .1, .006), 'doo': lambda f, d, v: sung(f, min(d, .25), v, 'dm', (-3, 3), .015, .1, 0),
  'pad': lambda f, d, v: synth(f, d, v, 'saw', (-9, 0, 8), .5, .9, 4), 'glass': lambda f, d, v: fm(f, d, v, 3.5, 1.2, .8, 1.2), 'epiano': lambda f, d, v: fm(f, d, v, 1, 1.5, .5, .3), 'lead': lambda f, d, v: synth(f, d, v, 'square', (-4, 5), .012, .12, 7, 1), 'saw': lambda f, d, v: synth(f, d, v, 'saw', (-8, 8), .008, .12, 9, 1.5), 'blip': lambda f, d, v: synth(f, min(d, .09), v, 'square', (0,), .003, .07, 5, 2), 'sine': lambda f, d, v: reed(f, d, v, [1, .1], .02, .15, 0, 0, .004),
  'upright': lambda f, d, v: wire(f, min(d + .15, .8), v, .25, .992, (30, 1500), min(d + .25, 1)) , 'ebass': lambda f, d, v: wire(f, d, v, .45, .996, (30, 2200), d + .08), 'sbass': lambda f, d, v: synth(f, d * .9, v, 'saw', (0, 4), .005, .05, 3, 2.5, 0), 'sub': lambda f, d, v: reed(f, d, v, [1, .25, .08], .03, .1, 0, 0, 0),
}
# How far each should stand out for the same number on the desk: some timbres cut through more than others.
EASE = {'trumpet': .8, 'mute': .7, 'xylo': .8, 'glock': .6, 'box': .8, 'fiddle': .75, 'calliope': .8, 'whistle': .7, 'crunch': .6, 'accordion': .75, 'chimes': .8, 'celesta': .9, 'oboe': .75, 'banjo': 1.1, 'saw': .8, 'lead': .8, 'upright': 1.35, 'sub': 1.2, 'tuba': 1.1}
_kept = {}
def note(inst, m, d, v=.8):
    d = max(.05, round(d * 24) / 24); k = (inst, round(m, 2), d, v > .7)
    if k not in _kept:
        y = INST[inst](hz(m), d, .9 if v > .7 else .55); n = min(len(y), int(.35 * SR)); rms = np.sqrt((y[:n] ** 2).mean()) + 1e-9; low = 1 + .35 * max(0, (52 - m) / 24); _kept[k] = (y / rms * .1 * EASE.get(inst, 1) * low).astype(np.float32)
    return _kept[k]
def drum_(k):
    n = lambda d, lo, hi, q, s=1: (lambda t: band(noise(len(t), s), lo, hi) * np.exp(-t / q))(t_(d)); th = lambda f0, f1, d, q: (lambda t: np.sin(TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .03)) / SR) * np.exp(-t / q))(t_(d)); s = lambda *a: (lambda L: sum(np.pad(x, (0, L - len(x))) for x in a))(max(map(len, a)))
    return {
      'k': lambda: s(1.0 * th(130, 48, .4, .12), .12 * n(.02, 800, 4000, .005)), 'K': lambda: s(1.1 * th(95, 38, .8, .28), .1 * n(.05, 100, 900, .02)), 's': lambda: s(.55 * n(.25, 900, 8000, .07), .4 * th(230, 175, .15, .05)), 'm': lambda: s(.5 * n(.16, 1600, 9000, .045), .3 * th(260, 220, .1, .035)), 'h': lambda: .26 * n(.07, 7000, 0, .018), 'o': lambda: .24 * n(.35, 6500, 0, .11), 'r': lambda: s(.13 * n(.9, 5200, 0, .3), .05 * bell(3150, 1, 1, [(1, 1, .5), (1.48, .6, .4)])[:int(.9 * SR)]), 'C': lambda: .34 * n(2, 3000, 0, .6),
      'b': lambda: (lambda t: .2 * band(noise(len(t), 7), 1800, 9000) * np.sin(np.pi * t / t[-1]) ** 1.5)(t_(.24)), 't': lambda: .8 * th(165, 105, .4, .14), 'T': lambda: .9 * th(110, 72, .6, .2), 'c': lambda: s(.5 * th(330, 300, .2, .07), .08 * n(.02, 1000, 5000, .006)), 'g': lambda: s(.6 * th(205, 180, .3, .11), .06 * n(.02, 600, 3000, .008)), 'p': lambda: s(.35 * n(.08, 900, 4500, .022), .25 * th(420, 380, .06, .02)), 'j': lambda: s(.9 * th(92, 74, .5, .17), .08 * n(.04, 200, 1500, .015)),
      'x': lambda: (lambda t: .15 * band(noise(len(t), 3), 5000, 0) * np.minimum(1, t / .02) * np.exp(-t / .035))(t_(.12)), 'n': lambda: s(.2 * n(.2, 6000, 0, .05), .07 * bell(5200, .2, 1, [(1, 1, .16), (1.31, .8, .12)])[:int(.2 * SR)]), 'w': lambda: .4 * bell(1050, .05, 1, [(1, 1, .09), (2.6, .4, .04)])[:3000], 'W': lambda: .4 * bell(760, .05, 1, [(1, 1, .1), (2.6, .4, .04)])[:3000], 'q': lambda: .3 * s(n(.03, 1800, 6000, .008), np.concatenate([np.zeros(500), n(.03, 1800, 6000, .008, 2)])), 'l': lambda: .3 * bell(560, .1, 1, [(1, 1, .16), (1.51, .8, .12), (2.2, .3, .06)]), 'a': lambda: s(*[np.concatenate([np.zeros(int(q * SR)), .3 * n(.14, 900, 6000, .035, i + 1)]) for i, q in enumerate((0, .011, .023))]), 'i': lambda: .1 * bell(4700, 1, 1, [(1, 1, 1.2), (1.51, .5, .8)]),
      'B': lambda: s(1.1 * th(70, 41, 1.1, .4), .16 * n(.12, 60, 500, .05)), 'y': lambda: s(1.0 * th(84, 62, 1, .3), .2 * n(.05, 200, 2400, .012)), 'd': lambda: s(.35 * bell(310, .2, 1, [(1, 1, .3), (1.71, .8, .2), (2.9, .6, .14), (4.3, .4, .1)]), .2 * n(.06, 500, 5000, .015)), 'D': lambda: s(.5 * bell(170, .3, 1, [(1, 1, .4), (1.6, .8, .3), (2.7, .5, .2)]), .5 * th(120, 90, .2, .07)), 'z': lambda: .22 * bell(880, .3, 1, [(1, 1, .6), (2.8, .8, .4), (5.3, .5, .2)], .3), 'R': lambda: (lambda t: .32 * band(noise(len(t), 11), 1200, 9000) * (.55 + .45 * np.sin(TAU * 26 * t)) * np.linspace(.5, 1, len(t)))(t_(.45)),
    }[k]().astype(np.float32)
_drums = {}
def drum(k):
    if k not in _drums: _drums[k] = drum_(k)
    return _drums[k]

# ---------- harmony
ROM = {'i': 0, 'ii': 2, 'iii': 4, 'iv': 5, 'v': 7, 'vi': 9, 'vii': 11}
KIND = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'M7': (0, 4, 7, 11), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), 'o': (0, 3, 6, 9), '+': (0, 4, 8), '9': (0, 4, 7, 10, 14), 'M9': (0, 4, 7, 11, 14), 'm9': (0, 3, 7, 10, 14), 's': (0, 5, 7), '5': (0, 7, 12), 'h': (0, 3, 6, 10)}
def chord(s):
    a, r, q = re.match(r'([#b]?)([ivIV]+)(.*)$', s).groups(); root = ROM[r.lower()] + {'#': 1, 'b': -1, '': 0}[a]
    if r.islower() and not q.startswith(('m', 'o', 'h')): q = 'm' + q
    return root % 12, KIND[q]
def prog(s): return [[chord(c) for c in b.split()] for b in s.split('|')]   # bars, each with one or more chords
SCALE = {'maj': (0, 2, 4, 5, 7, 9, 11), 'min': (0, 2, 3, 5, 7, 8, 10), 'har': (0, 2, 3, 5, 7, 8, 11), 'dor': (0, 2, 3, 5, 7, 9, 10), 'mix': (0, 2, 4, 5, 7, 9, 10), 'lyd': (0, 2, 4, 6, 7, 9, 11), 'pen': (0, 2, 4, 7, 9), 'mpen': (0, 3, 5, 7, 10), 'blu': (0, 3, 5, 6, 7, 10), 'phr': (0, 1, 4, 5, 7, 8, 10), 'hir': (0, 2, 3, 7, 8), 'who': (0, 2, 4, 6, 8, 10)}

# ---------- the composer: a small idea, repeated over the changing chords, answered, and brought home
RHY = {   # bars in eighths, by feel: (idea, answer, running bar)
  'song': [([3, 1, 2, 2], [4, 2, 2], [2, 2, 2, 2]), ([2, 1, 1, 4], [2, 2, 4], [1, 1, 2, 1, 1, 2]), ([4, 3, 1], [2, 2, 3, 1], [3, 1, 3, 1])], 'rag': [([1, 2, 1, 2, 2], [1, 1, 2, 1, 2, 1], [1, 1, 1, 1, 1, 1, 1, 1]), ([1, 2, 1, 1, 2, 1], [1, 2, 2, 3], [2, 1, 1, 2, 1, 1])],
  'swing': [([-1, 1, 1, 1, 3, 1], [3, 1, 2, -2], [1, 1, 1, 1, 2, 2]), ([2, 1, 3, 2], [-2, 1, 1, 2, 2], [1, 1, 1, 1, 1, 1, 2]), ([3, 3, -2], [1, 2, 1, 4], [2, 2, 1, 1, 2])], 'reel': [([1, 1, 1, 1, 1, 1, 1, 1], [2, 1, 1, 1, 1, 2], [1, 1, 1, 1, 1, 1, 1, 1]), ([2, 1, 1, 2, 1, 1], [1, 1, 1, 1, 2, 2], [1, 1, 1, 1, 1, 1, 1, 1])],
  'slow': [([4, 4], [6, 2], [3, 1, 4]), ([6, 2], [4, 2, 2], [4, 4]), ([-2, 2, 4], [8], [2, 2, 4])], 'march': [([2, 1, 1, 2, 2], [4, 2, 2], [1, 1, 1, 1, 2, 2]), ([3, 1, 2, 2], [2, 2, 4], [3, 1, 3, 1])], 'rock': [([2, 1, 1, 1, 1, 2], [3, 3, 2], [1, 1, 1, 1, 1, 1, 1, 1]), ([1, 1, 2, 1, 1, 2], [2, 2, -2, 2], [2, 1, 1, 2, 1, 1])],
  'latin': [([3, 3, 2], [2, 1, 2, 3], [1, 1, 1, 1, 1, 1, 2]), ([-1, 2, 2, 1, 2], [3, 3, -2], [2, 1, 1, 2, 1, 1])], 'waltz': [([4, 2], [2, 2, 2], [1, 1, 2, 2]), ([2, 2, 2], [4, 2], [1, 1, 1, 1, 2]), ([3, 1, 2], [6], [2, 1, 1, 2])], 'space': [([-2, 3, 3], [8], [4, 4]), ([8], [-4, 2, 2], [6, 2])],
}
def melody(ch, R, scale, key, feel, lo, span, six, drift=0):
    """ch: bars of chords. Returns [(start in eighths, length, pitch)]. six: eighths in a bar."""
    S = SCALE[scale]; steps = [key + 12 * o + s for o in range(-3, 6) for s in S]; bank = RHY[feel]; ideas = bank[R.integers(len(bank))]; moves = [int(q) for q in R.choice([-2, -1, -1, 1, 1, 2, 0, 3, -3], 8)]; moves2 = [int(q) for q in R.choice([-1, -1, 1, 1, 2, -2, 0], 8)]; out = []; hi = lo + span; at = lo + span * (.4 + .2 * R.random()); n = len(ch)
    near = lambda p, L: min(L, key=lambda q: abs(q - p))
    for b, bar in enumerate(ch):
        q = b % 8; last = b == n - 1; half = q == 3; end = q == 7 or last; r = ideas[0] if q in (0, 2, 4) else ideas[1] if q in (1, 5) else ideas[2] if q == 6 else ([six - 2, -2] if six > 4 else [six]); mv = moves if q in (0, 2, 4) else moves2; t = 0; arc = lo + span * [.45, .55, .6, .5, .6, .78, .6, .4][q]
        for i, L in enumerate(r):
            c = bar[min(len(bar) - 1, int((t + (abs(L) * .4 if L > 2 else 0)) / six * len(bar)))]; tones = [key % 12 + 12 * o + c[0] + k for o in range(1, 9) for k in c[1][:4]]
            if L > 0:
                if i == 0 or t % 4 == 0 or L >= 3: aim = at + (0 if i == 0 else mv[i % 8] * 1.7); aim += (arc - aim) * .35; p = near(aim, [x for x in tones if lo <= x <= hi] or tones)
                else:
                    k = steps.index(near(at, steps)); p = steps[max(0, min(len(steps) - 1, k + mv[i % 8]))]
                    if p > hi: p -= 2 * (p - near(hi - 3, steps)); p = near(p, steps)
                    if p < lo: p = near(lo + 2, steps)
                if end and (i == 0): p = near(at, [x for x in [key % 12 + 12 * o + c[0] + k for o in range(1, 9) for k in ((0, c[1][1]) if last else (0, c[1][1], 7))] if lo - 2 <= x <= hi]) if any(lo - 2 <= key % 12 + 12 * o + c[0] <= hi for o in range(1, 9)) else p
                out.append((b * six + t, L, float(p))); at = p
            t += abs(L)
    return out
def theme(T, key, six):
    """A tune written down by hand: steps of its scale in eighths, None is a hold."""
    S = T['scale']; out = []; L = T['lead']
    for i, n in enumerate(L):
        if n is None: continue
        j = i + 1
        while j < len(L) and L[j] is None and j - i < 4: j += 1
        out.append((i, j - i, float(key + S[n % len(S)] + 12 * (n // len(S)))))
    return out

# ---------- the desk
class Desk:
    def __init__(self, seconds, seed): self.n = int(seconds * SR); self.L = np.zeros(self.n + 4 * SR); self.R = np.zeros_like(self.L); self.wl = np.zeros_like(self.L); self.wr = np.zeros_like(self.L); self.rng = np.random.default_rng(seed)
    def put(self, y, t, g=1., pan=0., wet=.2):
        i = int(max(0, t + self.rng.normal(0, .004)) * SR); m = min(len(y), len(self.L) - i)
        if m <= 0: return
        a = (pan + 1) * np.pi / 4; l, r = np.cos(a) * g, np.sin(a) * g; y = y[:m]; self.L[i:i + m] += y * l; self.R[i:i + m] += y * r; self.wl[i:i + m] += y * l * wet; self.wr[i:i + m] += y * r * wet
    def mix(self, room=1.2, fx=None):
        n = int(room * SR); t = np.arange(n) / SR; out = []
        for ch, (d, w) in enumerate(((self.L, self.wl), (self.R, self.wr))):
            ir = band(np.random.default_rng(50 + ch).normal(0, 1, n), 180, 5200) * np.exp(-t * 5.5 / room) * np.minimum(1, t / .008); ir /= np.sqrt((ir ** 2).sum()); N = 1 << int(np.ceil(np.log2(len(w) + n))); out.append(d + np.fft.irfft(np.fft.rfft(w, N) * np.fft.rfft(ir, N), N)[:len(d)] * .9)
        y = np.stack([tilt(c) for c in out])
        if fx in ('radio', 'old'): y = np.stack([band(c, 320 if fx == 'radio' else 140, 3400 if fx == 'radio' else 5600) for c in y]); m = y.mean(0); y = np.stack([m, m]) if fx == 'radio' else y; crackle = noise(y.shape[1], 77); y = y + np.where(np.abs(crackle) > .9996, crackle, 0) * y.std() * (2 if fx == 'radio' else 1.2) + band(noise(y.shape[1], 78), 800, 5000) * y.std() * .03
        y = np.tanh(y / (np.sqrt((y ** 2).mean()) * 5.5 + 1e-9)); k = np.nonzero(np.abs(y).max(0) > .008)[0]; y = y[:, max(0, k[0] - 400):min(y.shape[1], k[-1] + 800)]; y[:, -12000:] *= np.linspace(1, 0, 12000); return y * .7
