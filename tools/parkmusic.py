"""Makes the music of Flockland Resort: python3 tools/parkmusic.py [name ...]   Writes data/park/*.mp3 and data/park/list.json. All of it is composed here, note by note; nothing is sampled or copied. Needs numpy and ffmpeg."""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from parkstudio import SR, Desk, chord, drum, melody, note, prog, theme
from parkbands import B, S
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'data', 'park')
SECS = {'land': 62, 'ride': 42, 'act': 47}
def tunes():
    js = "import {RIDE_TUNES as R} from './src/resort/music.js'; console.log(JSON.stringify(R))"; return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
# what an accompaniment plays in a bar of 8 (or 6): (start, length, which: a = the whole chord, or the number of a chord note, loud)
def pattern(p, six, b):
    A = 'a'
    if p == 'stride' or p == 'off': return [(2, 1, A, .8), (6, 1, A, .75)] if six == 8 else [(2, 1, A, .7), (4, 1, A, .7)]
    if p == 'waltz': return [(2, 1.4, A, .8), (4, 1.2, A, .7)]
    if p == 'quarter': return [(i, .9 if i % 4 else 1.2, A, .6 if i % 4 == 0 else .85) for i in range(0, six, 2)]
    if p == 'charles': return [(0, 2, A, .7), (3, 1, A, .8)] if b % 2 == 0 else [(1, 1, A, .7), (5, 2, A, .75)]
    if p == 'chop': return [(2, .5, A, .85), (6, .5, A, .85)]
    if p == 'chop16': return [(q, .3, A, v) for q, v in ((1, .6), (1.5, .8), (3, .7), (4.5, .8), (5.5, .6), (7, .8))]
    if p == 'clop': return [(0, 1, 0, .8), (2, 1, A, .6), (3, .7, A, .45), (4, 1, 2, .8), (6, 1, A, .6), (7, .7, A, .45)]
    if p == 'gallop': return [(q, .5, A, v) for k in range(0, six, 2) for q, v in ((k, .8), (k + 1, .5), (k + 1.5, .55))]
    if p == 'pulse16': return [(k / 2, .45, (0, 2, 1, 2)[k % 4], .8 if k % 4 == 0 else .55) for k in range(six * 2)]
    if p == 'eight': return [(k, .85, A, .85 if k % 4 == 0 else .7) for k in range(six)]
    if p == 'roll': return [(k, 1, (0, 1, 2, 3, 1, 2, 3, 2)[k % 8], .8 if k in (0, 3, 6) else .6) for k in range(six)] + [(k + .5, .5, (2, 3, 0, 1)[k % 4], .45) for k in range(1, six, 2)]
    if p == 'arp': return [(k, 1.6, (0, 1, 2, 3, 4, 3, 2, 1)[k % 8] if six == 8 else (0, 1, 2, 3, 2, 1)[k], .75 if k == 0 else .6) for k in range(six)]
    if p == 'arp16': return [(k / 2, .5, (0, 2, 3, 1, 4, 2, 3, 2)[(k + b) % 8], .7 if k % 4 == 0 else .5) for k in range(six * 2)]
    if p == 'pick': return [(0, 3, 0, .8), (1, 2, 3, .55), (2, 3, 2, .7), (3, 2, 4, .6), (4, 3, 1, .75), (5, 2, 3, .55), (6, 2, 2, .7), (7, 1, 4, .55)][:six]
    if p == 'strum': return [(0, 1.8, A, .85), (2, 1, A, .65), (3, .8, A, .5), (5, .8, A, .55), (6, 1, A, .75), (7, .8, A, .5)]
    if p == 'bossa': return [(0, 1.5, A, .7), (3, 1, A, .75), (4, 1, A, .55), (6, 1.4, A, .7)] if b % 2 == 0 else [(1, 1.4, A, .7), (4, 1, A, .6), (5, 1, A, .7), (7, 1, A, .6)]
    if p == 'tresillo': return [(0, 1.2, A, .85), (3, 1, A, .75), (6, 1, A, .75)]
    if p == 'lilt': return [(0, 1, 0, .8), (1, 1, 2, .5), (2, 1, 3, .6), (3, 1, 1, .7), (5, 1, 2, .6), (6, 1, 3, .7), (7, 1, 2, .5)]
    if p == 'shuffle': return [(k, .8, A if k % 2 else 0, .8 if k % 4 == 2 else .6) for k in range(six)]
    if p == 'stab': return [(3, .6, A, .9), (6, 1.2, A, .85)] if b % 2 else [(7, .7, A, .9)]
    raise KeyError(p)
def bassline(p, c, nxt, six, b, R):
    r, q = c; n = nxt[0]; five = 7 if 7 in q else 6 if 6 in q else 8; th = q[1] if len(q) > 2 else 7; h = six // 2
    if p == 'none': return []
    if p == 'two': return [(0, 2, r, 1), (4, 2, r + five - 12, .85)]
    if p == 'one': return [(0, six * .7, r if b % 2 == 0 else r + five - 12, 1)]
    if p == 'long': return [(0, six * .95, r, 1)]
    if p == 'walk': up = (n - r) % 12; last = r + up + (1 if R.random() < .5 else -1) if up < 7 else r + up - 12 + (1 if R.random() < .5 else -1); return [(0, 1.8, r, 1), (2, 1.8, r + th, .85), (4, 1.8, r + five, .95), (6, 1.8, last, .85)]
    if p == 'tresillo': return [(0, 2.6, r, 1), (3, 2.6, r + five - 12 if five else r, .85), (6, 1.8, r, .9)]
    if p == 'bossa': return [(0, 2.6, r, 1), (3, 1, r + five - 12, .75), (4, 2.6, r + five - 12, .9), (7, 1, r, .75)]
    if p == 'eight': return [(k, .85, r + (12 if k == 7 and b % 4 == 3 else 0), 1 if k % 4 == 0 else .75) for k in range(six)]
    if p == 'boogie': return [(k, .9, r + (0, 0, th, th, five, five, 9, five)[k], 1 if k % 2 == 0 else .7) for k in range(six)]
    if p == 'funk': return [(0, .8, r, 1), (1.5, .4, r, .7), (3, .5, r + 10, .8), (3.5, .5, r + 12, .8), (5, .8, r, .9), (6.5, .4, r + five, .7), (7, .7, r + 10, .8)]
    raise KeyError(p)
def voiced(c, key, mid, last=None):
    """The notes of a chord close to the middle of the hand, moving as little as it can."""
    r, q = c; pcs = [(key + r + k) % 12 for k in q][-4:] if len(q) > 4 else [(key + r + k) % 12 for k in q]; base = last if last else [mid] * 4; out = []
    for i, pc in enumerate(pcs): t = base[min(i, len(base) - 1)] if last else mid - 5 + i * 4; out.append(min((pc + 12 * o for o in range(1, 9)), key=lambda x: abs(x - t) + (.6 * abs(x - mid) if last else 0) + (99 if x in out else 0)))
    return sorted(out)
def render(s, T):
    b = {**B[s['band']], **s}; six = b['six']; own = T.get(b.get('tune')) if b.get('tune') else None
    if own: six = own['wide'] * 2
    if b['place'] == 'act': b['bpm'] = T[b['id'].removesuffix('-2') if hasattr(str, 'removesuffix') else b['id'].replace('-2', '')]['bpm']   # the players on the street move to this beat
    R = np.random.default_rng(b['seed']); beat = 30 / b['bpm']; key = b['key']; bars = lambda x: [q for q in prog(x)]; secs = SECS[b['place']]
    pick = lambda L, k: L[(b['seed'] + k) % len(L)]; A = bars(pick(b['A'], 0)); Bp = bars(pick(b['B'], 1)); scale = b['scale']
    if own:   # the tune brings its own chords: triads on the steps of its scale
        sc = own['scale']; scale = {(0, 2, 4, 5, 7, 9, 11): 'maj', (0, 2, 3, 5, 7, 8, 10): 'min', (0, 2, 4, 7, 9): 'pen'}.get(tuple(sc), scale); full = (0, 2, 4, 5, 7, 9, 11) if len(sc) == 5 else tuple(sc); st = lambda n: full[n % 7] + 12 * (n // 7)
        deg = [(0, 1, 2, 4, 5)[n % 5] if len(sc) == 5 else n for n in own['chords']]; A = [[(st(n) % 12, tuple(st(n + k) - st(n) for k in (0, 2, 4)))] for n in deg]
        if scale == 'min' and b['B'] and not b['B'][0][0] in 'bi': Bp = prog('bIII|bVII|bIII|V7|bVI|ivm|V7|V7')
        if scale != 'min' and any(q[1][1] == 3 and q[0] == 0 for bar in Bp for q in bar): Bp = prog('IV|I|IV|I|ii|I|II7|V7')
        A = (A * 4)[:max(8, len(own['lead']) // six)]
    if six == 6: b['comp'] = [[('waltz' if c[0] not in ('arp', 'arp16', 'waltz', 'gallop', 'quarter') else c[0]), *c[1:]] for c in b['comp']]; b['bass'] = [b['bass'][0] if b['bass'][0] in ('one', 'long', 'none') else 'one', *b['bass'][1:]]
    want = round(secs / (six * beat)); form = ['A', 'B', 'A'] if want < 30 else ['A', 'A2', 'B', 'A']; intro = 2 if b['place'] != 'land' else 4
    if len(A) >= 16: form = ['A'] if want < 26 else ['A', 'B', 'A']
    while sum(len(Bp if f == 'B' else A) for f in form) + intro > want * 1.25 and len(form) > 2: form.pop(0)
    while sum(len(Bp if f == 'B' else A) for f in form) + intro < want * .8: form = form[:-1] + (['B', 'A'] if form[-2:-1] != ['B'] else ['A2', 'A'])
    plan = [('intro', A[-intro:] if intro <= len(A) else A)] + [(f, Bp if f == 'B' else A) for f in form]; total = sum(len(p) for _, p in plan) + 1; D = Desk(total * six * beat + 1, b['seed'])
    leads = b['lead']; sw = b.get('swing', 0); at = lambda bar, e: (bar * six + e + (sw if abs(e % 1) < .01 and int(e) % 2 == 1 else 0)) * beat; lo = 60 if (leads[0] not in ('horn', 'bassoon', 'cello', 'trombone', 'man', 'manah', 'sax', 'tuba')) else 52
    mels = {}
    if leads[0]:
        if own: m = theme(own, key, six); mean = np.mean([q[2] for q in m]); m = [(x, l, p + 12 * round((lo + 9 - mean) / 12)) for x, l, p in m]; mels['A'] = mels['A2'] = m * 1
        else: mels['A'] = mels['A2'] = melody(A, R, scale, key, b['feel'], lo, 15, six)
        mels['B'] = melody(Bp, R, 'maj' if scale == 'pen' else scale, key, b['feel'], lo + 3, 15, six)
    bar = 0; hand = {}; n4 = None; cnt = None
    for k, (sec, ch) in enumerate(plan):
        final = k == len(plan) - 1; quiet = sec == 'intro' and bool(b['comp']); who = leads[1] if sec in ('B', 'A2') else leads[0]
        if sec != 'intro' and leads[0]:
            for x, l, p in mels[sec]:
                i, e = divmod(x, six); up = 12 if sec == 'A2' and who in ('flute', 'whistle', 'celesta', 'glock', 'box', 'recorder', 'mandolin') and p < 74 else 0; g = .86 + .14 * ((e % 4) == 0); legato = .97 if who in ('strings', 'horn', 'choir', 'flute', 'theremin', 'fiddle', 'warm', 'oboe') else .88; y = note(who, p + up, l * beat * legato, g); D.put(y, at(bar + i, e), .95 * g, -.04, .26)
                c = ch[i % len(ch)]; c = c[min(len(c) - 1, int(e / six * len(c)))]; tones = sorted((key + c[0] + z) % 12 for z in c[1])
                if b.get('four'):   # a quartet sings in chords: the tune, one voice above, two below
                    low = [q for q in range(int(p) - 1, int(p) - 13, -1) if q % 12 in tones][:2]; high = [q for q in range(int(p) + 3, int(p) + 13) if q % 12 in tones][:1]
                    for j, q in enumerate(low + high): D.put(note(who, q, l * beat * .95, .6), at(bar + i, e), .55, (-.4, .4, .2)[j], .28)
                elif b.get('harm') and (final or sec != 'A') and (l >= 2 or e % 2 == 0):
                    h = [q for q in range(int(p) - 3, int(p) - 10, -1) if q % 12 in tones]
                    if h: D.put(note(leads[0] if sec == 'B' else leads[1], h[0], l * beat * .9, .6), at(bar + i, e), b['harm'], .3, .28)
        for i, cs in enumerate(ch):
            here = bar + i; nxt = (ch[i + 1] if i + 1 < len(ch) else plan[min(k + 1, len(plan) - 1)][1][0])[0]; w = six / len(cs)
            for j, c in enumerate(cs):
                inside = lambda e: j * w <= e < (j + 1) * w
                for z, (pt, inst, g, pan) in enumerate(b['comp']):
                    if quiet and z > 0 and i < intro // 2: continue
                    mid = 60 if inst in ('piano', 'tack', 'guitar', 'epiano', 'organ', 'saw', 'accordion') else 64 if inst not in ('trombone', 'horn', 'cello', 'crunch') else 53; mid += 12 if inst in ('box', 'glock', 'celesta', 'blip', 'uke', 'mandolin', 'glass') else 0; v = hand[(z, j)] = voiced(c, key, mid, hand.get((z, j))); lad = v + [q + 12 for q in v]
                    for e, l, what, loud in pattern(pt, six, here):
                        if not inside(e): continue
                        if what == 'a':
                            for m_, q in enumerate(v): D.put(note(inst, q, l * beat, loud), at(here, e) + (m_ * .011 if inst in ('guitar', 'uke', 'steel', 'nylon', 'mandolin') else 0), g * loud * .42, pan, .2)
                        else: D.put(note(inst, lad[what % len(lad)], l * beat, loud), at(here, e), g * loud * .62, pan, .3)
                if not (quiet and i < intro // 2 and b['comp']):
                    pt, inst, g = b['bass']; o = 48 + b.get('bass_oct', -12 if inst not in ('upright', 'ebass', 'sbass', 'sub', 'tuba', 'cello', 'nylon') else -12); nx = cs[j + 1] if j + 1 < len(cs) else nxt
                    line = bassline(pt, c, nx, six, here, R)
                    if len(cs) > 1: line = [(j * w, w * .85, c[0], .95)] if pt != 'none' else []
                    for e, l, q, loud in line:
                        p = o + (key % 12) + q; p = p - 12 if p > o + 14 else p; p = p + 12 if p < 28 else p; D.put(note(inst, p, l * beat, loud), at(here, e), g * loud * .72, 0, .08)
            c = cs[0]
            if b.get('pad') and not (quiet and i < 1): D_ = voiced(c, key, 64, hand.get('pad')); hand['pad'] = D_; [D.put(note(b['pad'], q, six * beat * .98, .5), at(here, 0), .2 if b['pad'] != 'choir' else .16, (-.45, 0, .45, .2)[m_ % 4], .5) for m_, q in enumerate(D_)]
            if b.get('counter') and sec in ('A2', 'B') or (b.get('counter') and final): cnt = min([q for q in range(48, 66) if (q - key - c[0]) % 12 in c[1]], key=lambda q: abs(q - (cnt or 55)) + (3 if q == cnt else 0)); D.put(note(b['counter'], cnt, six * beat * .8, .6), at(here, 0 if i % 2 == 0 else 1), .4, .4, .3)
            if b.get('noodle') and not quiet and i % 4 == 3:
                v = voiced(c, key, 76 if b['noodle'] in ('glock', 'whistle', 'clarinet', 'celesta') else 55)
                for m_, e in enumerate((six - 3, six - 2.5, six - 2, six - 1)): D.put(note(b['noodle'], v[(m_ * 2) % len(v)] + (12 if m_ == 3 else 0), beat * .8, .6), at(here, e), .36, -.45, .3)
            if b.get('answer') and i % 4 == 3 and not quiet: [D.put(note(b['answer'], q, beat * 1.6, .6), at(here, e), .3, x, .4) for e in (six - 4, six - 2) for q, x in zip(voiced(c, key, 60), (-.4, 0, .4))]
            for d, line in b['drums'].items():
                if quiet and d in 'CskKB' and i < intro - 1: continue
                if d == 'C' and i % 8: continue
                n = len(line)
                for z in range(six * 2 if n in (12, 16) else n):
                    hit = line[z % n]
                    if hit != '.': D.put(drum(d), at(here, z / 2), (.62 if hit == 'x' else .32) * (.9 + .2 * R.random()) * (.7 if b.get('fill') is None else 1), {'h': .3, 'r': .35, 'x': -.4, 'p': .35, 'g': -.3, 'c': .25, 'q': -.35, 'l': .5, 'n': .4, 'w': -.3, 'd': .5}.get(d, 0), .14)
            if i % 8 == 7 and b['drums'] and any(q in b['drums'] for q in 'skt') or (b.get('fill') and i % 4 == 3):
                for z in range(six * 2 - 4, six * 2): D.put(drum('s' if 's' in b['drums'] else 'd' if 'd' in b['drums'] else 't'), at(here, z / 2), .16 + .06 * (z - six * 2 + 4), .1, .15)
        bar += len(ch)
    tonic = voiced((0, plan[-1][1][-1][0][1] if plan[-1][1][-1][0][0] == 0 else plan[-1][1][0][0][1]), key, 62)   # the last chord, left to ring
    if b['comp']:
        for q in tonic: D.put(note(b['comp'][0][1], q, beat * six * .8, .8), at(bar, 0), .42, 0, .4)
    if leads[0]: D.put(note(leads[0], min((key + 12 * o for o in range(-1, 4)), key=lambda q: abs(q - lo - 9)), beat * six * .75, .8), at(bar, 0), .7, 0, .4)
    if b['bass'][0] != 'none': D.put(note(b['bass'][1], 36 + key % 12 if key % 12 < 9 else 24 + key % 12, beat * six * .7, .9), at(bar, 0), .7, 0, .1)
    for d in 'KkBDi':
        if d in b['drums']: D.put(drum(d), at(bar, 0), .6); break
    if b.get('birds'):
        for _ in range(int(total * six * beat / 9)): t = R.random() * total * six * beat; f = R.integers(84, 98); [D.put(note('whistle', f + int(R.integers(-3, 4)), .06, .5), t + z * .11, .09, R.uniform(-.8, .8), .8) for z in range(int(R.integers(2, 6)))]
    return D.mix(b['room'], b.get('fx'))
def save(name, y, stereo, rate, lufs=-17):
    os.makedirs(OUT, exist_ok=True); raw = (np.clip(y if stereo else y.mean(0, keepdims=True), -1, 1) * 32767).astype('<i2').T.tobytes(); ch = 2 if stereo else 1
    base = ['ffmpeg', '-hide_banner', '-nostdin'][:2] + ['-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-']; m = subprocess.run(base + ['-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'], input=raw, capture_output=True).stderr.decode(); q = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
    f = f"loudnorm=I={lufs}:TP=-1.5:LRA=20:linear=true:measured_I={q['input_i']}:measured_TP={q['input_tp']}:measured_LRA={q['input_lra']}:measured_thresh={q['input_thresh']}:offset={q['target_offset']}"
    subprocess.run(base[:2] + ['-loglevel', 'error', '-y'] + base[2:] + ['-af', f, '-ar', str(SR), '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', rate, os.path.join(OUT, f'{name}.mp3')], input=raw, check=True)
def job(a):
    s, T = a; y = render(s, T); land = s['place'] == 'land'; save(s['id'].replace(' ', '_'), y, land, '48k' if land else '32k'); return s['id'], round(y.shape[1] / SR, 1)
if __name__ == '__main__':
    T = tunes(); want = sys.argv[1:]; L = [s for s in S if not want or s['id'] in want]; assert len({s['id'] for s in S}) == len(S), 'twice the same name'
    with ProcessPoolExecutor(min(5, os.cpu_count() or 2)) as ex: done = dict(ex.map(job, [(s, T) for s in L]))
    p = os.path.join(OUT, 'list.json'); old = json.load(open(p)) if want and os.path.exists(p) else {}
    for s in L: old[s['id'].replace(' ', '_')] = [done[s['id']], s['title'], s['place']]
    json.dump(old, open(p, 'w'), indent=0, ensure_ascii=False); print(len(done), 'songs,', round(sum(done.values()) / 60, 1), 'minutes; shortest', min(done.items(), key=lambda q: q[1]), 'longest', max(done.items(), key=lambda q: q[1]))
