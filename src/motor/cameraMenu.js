import { optRow } from '../ui/picker.js';
import { FIELDS, VIEWS, cleanCars } from './garage.js';

const CAMS = [...Object.entries(VIEWS).map(([id, [name, desc, cam]]) => [cam, name, desc, id]), [4, 'Trackside', 'TV cameras around the track', null]];

export function cameraMenu(ctx, kind, seat, back, live) {
  const { show, pickOne, btn } = ctx;
  const own = () => {
    const p = ctx.save()?.players?.[seat];
    if (!p) return null;
    return (p.cars = cleanCars(p.cars));
  };
  const car = () => live?.cars ?? own() ?? cleanCars(null);
  function shared(k, v) {
    if (live) live.cars = { ...car(), [k]: v };
    const o = own();
    if (o) { o[k] = v; ctx.persist(); }
  }
  const camNow = () => live?.camera ?? VIEWS[car().view]?.[2] ?? 0;
  function page() {
    const a = car(), cam = camNow(), camName = CAMS.find(([id]) => id === cam)?.[1] ?? VIEWS[a.view]?.[0] ?? 'Behind the car';
    show(() => [`<section class="card mid tall"><h2>Camera</h2>
      <p class="hint">Player ${seat + 1} &middot; Changes apply right away</p>
      <div class="stack">${optRow('Camera view', camName, 'view')}${optRow('Sim rig view', `${a.field ?? 38}° high`, 'field')}${kind === 'grand' ? optRow('Middle beam of the halo', a.post === false ? 'Hidden' : 'Shown', 'post', undefined, true) : ''}${btn('Done', 'back', undefined, 'main')}</div></section>`,
    {
      view: () => pickOne({
        title: 'Camera view',
        always: true,
        rows: () => CAMS.map(([id, name, desc]) => [id, name, desc]),
        now: camNow,
        set: (id) => {
          const entry = CAMS.find(([c]) => c === +id);
          if (live) live.camera = +id;
          if (entry?.[3]) shared('view', entry[3]);
        },
        back: page,
      }),
      field: () => pickOne({
        title: 'Sim rig view',
        always: true,
        rows: () => Object.entries(FIELDS).map(([d, w]) => [+d, `${d}°`, w]),
        now: () => car().field ?? 38,
        set: (v) => shared('field', +v),
        back: page,
      }),
      post: () => { shared('post', car().post === false); page(); },
      back,
    }], 'camera-menu');
  }
  page();
}

export function pauseCamera(ctx, back) {
  const ses = ctx.session(), kind = ses.sim.game.kind, drivers = ses.humans;
  const open = (i) => cameraMenu(ctx, kind, drivers[i].human, back, drivers[i]);
  if (drivers.length === 1) return open(0);
  ctx.show(() => [`<section class="card tall"><h2>Camera</h2><div class="stack">${drivers.map((b, i) => ctx.btn('Player ' + (b.human + 1), 'driver', i)).join('')}${ctx.btn('Back', 'back')}</div></section>`, { driver: open, back }], 'camera-seat');
}
