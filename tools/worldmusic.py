"""Makes the songs of the five newest worlds: python3 tools/worldmusic.py [name ...]
Writes data/music/*.mp3. Everything is composed and calculated here, nothing is sampled or copied. Needs numpy and ffmpeg. The instruments are those of the resort's music (parkstudio.py)."""
import os, sys
from concurrent.futures import ProcessPoolExecutor
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import parkmusic as P
from fowlmusic import save
from parkbands import B, CB, COOL, JAZZ, JB, MB, MIN, SIDE
from parkstudio import SR
P.SECS['worlds'] = 150
def world(id, key, bpm, seed): return {'id': id, 'band': id, 'key': key, 'bpm': bpm, 'seed': seed, 'place': 'worlds'}
B.update({
  # skins, bones and a low horn over a herd on the move
  'dawn': SIDE(six=8, feel='reel', scale='mpen', swing=0, A=['im|im|bVII|im|im|bVI|bVII|im', 'im|bIII|bVII|im|bVI|bVII|im|im'], B=['bVI|bVI|bVII|bVII|im|im|bVII|V7', 'bIII|bVII|bIII|bVII|bVI|bVII|im|bVII'], lead=['marimba', 'horn'], comp=[['tresillo', 'marimba', .55, -.35], ['pulse16', 'cello', .4, .3]], bass=['two', 'cello', 1.2], drums={'T': 'x..x..x.x..x.oxo', 'j': 'x..o..x..o..x.o.', 'K': 'x.......x.......', 'x': 'xoxoxoxoxoxoxoxo', 'l': '....x.......x..x'}, room=1.8, harm=.5, answer='man', counter='horn'),
  # a warm morning, much too big
  'garden': SIDE(six=8, feel='song', scale='maj', swing=.08, A=['I|IV|I|V|vi|IV|ii V|I', 'I|iii|IV|I|ii|V|I|V7'], B=['IV|V|iii|vi|ii|V|I|I7', 'vi|iii|IV|I|II7|II7|V|V7'], lead=['flute', 'clarinet'], comp=[['off', 'pizz', .75, .3], ['arp', 'harp', .45, -.35]], bass=['two', 'pizz', 1.2], drums={'k': 'x.......x.......', 'x': 'o.x.o.x.o.x.o.x.', 'w': '....x.......x.x.', 'i': 'o...............'}, room=1.5, harm=.45, counter='cello', noodle='glock', pad='strings'),
  # glass, echoes and a pulse from below
  'cavern': SIDE(six=8, feel='song', scale='dor', swing=0, A=['im9|im9|bVIM9|bVIM9|ivm9|ivm9|bVII|bVII', 'im|bVII|IV|IV|im|bVII|bVI|bVII'], B=['bVI|bVII|im|im|bVI|bVII|bIII|bVII', 'ivm|im|bVII|im|ivm|im|V|V'], lead=['celesta', 'glass'], comp=[['arp16', 'blip', .4, .4], ['arp', 'glass', .4, -.4]], bass=['eight', 'sbass', 1], drums={'k': 'x...x...x...x...', 'h': '..x...x...x...x.', 'a': '....o.......o...', 'x': 'o.oxo.oxo.oxo.ox'}, room=3.0, pad='pad'),
  # the night market, haggling at full speed
  'bazaar': SIDE(six=8, feel='reel', scale='har', swing=0, A=MIN[1:] + ['I|I|bII|I|I|bVIIm|bII|I'], B=MB, lead=['fiddle', 'clarinet'], comp=[['off', 'accordion', .5, .35], ['pulse16', 'nylon', .4, -.35]], bass=['tresillo', 'upright', 1.2], drums={'j': 'x..o..x.x..o.oxo', 'g': '..x...x...x..x.x', 'n': '....x.......x..o', 'k': 'x.......x.......', 'q': 'o.x.o.x.o.x.o.x.'}, room=1.3, harm=.45, counter='cello', noodle='flute'),
  # a rooftop orchestra in evening dress
  'metro': SIDE(six=8, feel='swing', scale='blu', swing=.3, A=JAZZ[1:] + COOL[2:], B=JB[1:] + CB[:1], lead=['trumpet', 'clarinet'], comp=[['stab', 'trombone', .55, .35], ['quarter', 'guitar', .5, -.4], ['charles', 'piano', .45, -.2]], bass=['walk', 'upright', 1.25], drums={'r': 'x...x..xx...x..x', 'k': 'x...x...x...x...', 'h': '....x.......x...', 's': '....o.o.....o.oo', 'T': 'o.....o.o.....o.'}, room=1.4, harm=.7, counter='sax', noodle='vibes'),
})
SONGS = [world('dawn', 57, 132, 31), world('garden', 55, 116, 8), world('cavern', 57, 122, 14), world('bazaar', 57, 134, 23), world('metro', 58, 176, 6)]
def song(s): y = P.render(s, {}); save(os.path.join(P.ROOT, 'data', 'music', s['id'] + '.mp3'), y, -16); return s['id'], round(y.shape[1] / SR, 1)
if __name__ == '__main__':
    want = sys.argv[1:]; L = [s for s in SONGS if not want or s['id'] in want]
    with ProcessPoolExecutor(2) as ex: print(dict(ex.map(song, L)))
