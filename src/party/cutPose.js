// How a bird holds itself in the short films (cut.js): the one it is about celebrates or squirms, the others look on.
import { CUTS, cutting } from './cut.js';
import { LAND } from './pinFlight.js';
import { TURN, lift, SHOWS } from './castleShots.js';
import { point } from './hoopsFlair.js';
const { sin, abs } = Math;
export function cutPose(s, i, t) {
  if (!cutting(s)) return null; const c = s.cut, T = t + i * 1.7, me = c.who === i || c.pal === i;
  if (c.kind === 'blank') return i % 2 ? { pitch: 0.18, up: -0.1, neck: (k) => [0, -0.35 * k, 0.2 * k], head: [0.5, 0.25 * sin(T), 0], reach: 1.2 } : { wing: (k) => point(k, 0.8, 0.3 + 0.08 * sin(T * 3), 0.35), head: [-0.15, 0, 0.25 * sin(T * 1.4)], reach: 1.6 };
  if (!me) return null; if (c.kind === 'accused') return { up: -0.1, neck: (k) => [0.05 * sin(T * 20) * k, -0.12 * k, 0], head: [0.05, 0.55 * sin(T * 2.6), 0], wing: (k) => point(k, 0.7, 0.2 + 0.1 * sin(T * 7), 0.5), reach: 1.4 };
  if (c.kind === 'duel') return { pitch: 0.1, neck: (k) => [0, 0.08 * k, 0.1 * k], head: [0.1, (c.who === i ? 1 : -1) * 0.35, 0.05 * sin(T * 2)] }; if (c.kind === 'meet') return { up: 0.03 * abs(sin(T * 4)), pitch: 0.1 + 0.06 * sin(T * 2), neck: (k) => [0, 0.14 * sin(T * 2.4) * k, 0.1 * k], head: [0.2 * abs(sin(T * 2.4)), 0, 0.2 * sin(T * 1.7)] };
  if (c.kind === 'final') return { up: -0.04, pitch: 0.06, neck: (k) => [0, 0.05 * sin(T * 2) * k, 0], head: [-0.2, 0.1 * sin(T * 1.3), 0] };
  if (c.kind === 'castle') { const k = 1 - s.left / s.span, up = lift(c.n, k), on = Math.max(0, Math.min(1, (k - TURN - 0.04) * 10)); const act = castlePose(SHOWS[c.n].id, k); if (act) return act; if (up > 0.05) return { hip: (q) => 0.25 * q + 0.2 * sin(T * 3 + q), knee: () => 0.5, wing: (q) => point(q, 0.9, 0.5, 0.2 + 0.2 * sin(T * 6)), head: [0.1, 0.4 * sin(T * 1.5), 0], reach: 1.6 }; return { up: on * 0.12 * abs(sin(T * 5.5)), pitch: -0.1 * (1 - on), neck: (q) => [0, 0.05 * q, -0.1 * q * (1 - on)], head: [-0.32 + 0.12 * on, 0.15 * sin(T * 1.6), 0.08 * on * sin(T * 5)], wing: (q) => point(q, 0.6, 0.1 + 0.8 * on, 0.12 + 0.08 * on * sin(T * 11 + q)), reach: 0.8 + 1.2 * on }; }   // it stares, and then it celebrates
  if (c.kind === 'pin') { const k = 1 - s.left / s.span, on = Math.max(0, Math.min(1, (k - LAND - 0.05) * 8)), hold = 1 - on; /* chest out and eyes on it, and then the wings go up. The chest itself stays still, for everybody to see */ return { pitch: -0.16, up: 0, neck: (q) => [0, 0.06 * q, -0.16 * q], head: [k < LAND ? -0.18 + 0.5 * Math.max(0, (k - 0.35) / 0.27) : 0.32 * hold - 0.1, 0.1 * sin(T * 2.2), 0.12 * on * sin(T * 4)], wing: (q) => point(q, 0.9, -0.5 + 1.35 * on, 0.1 + 0.06 * on * sin(T * 9 + q)), reach: 0.5 + 1.5 * on }; }
  return CUTS[c.kind][4] ? { up: -0.05 + 0.13 * abs(sin(T * 5.5)), wing: (k) => point(k, 0.55, 0.9, 0.12 + 0.08 * sin(T * 11 + k)), head: [-0.25, 0.12 * sin(T * 3), 0.1 * sin(T * 5)], reach: 2 } : null;
}

// Actions run on the film clock, including when a client joins partway through.
function castlePose(id,k) {
  const ramp = (a,b) => Math.max(0,Math.min(1,(k-a)/(b-a))), beat = (a,b) => sin(Math.PI*ramp(a,b));
  const wave = sin(36*k), finish = ramp(.68,.82), bow = beat(.72,.99), shake = sin(104*k);
  let nod = 0, tilt = 0, lean = 0, turn = 0, leg = () => 0, wing = () => [.5,-.3,.1];
  switch (id) {
    case 'fanfare': lean = .86*bow; nod = lean-.15; wing = () => [.14,-1,-bow]; break;
    case 'parade': leg = s => .73*s*wave; wing = s => s>0 ? [.5,.85+.42*wave,.2] : [.3,-.3,-wave]; break;
    case 'curtain': lean = .7*bow; wing = s => [1,.6+.2*s*shake-lean,.25]; nod = lean; break;
    case 'clock': turn = -.72*beat(.05,.43); nod = .6*beat(.05,.43)+.35*beat(.46,.57); wing = s => [s<0 ? .12 : .5,beat(.62,.77),s<0?1:.1]; break;
    case 'snowglobe': nod = -.55*beat(.04,.52); tilt = .09*shake*beat(.5,.75); wing = s => [.4,.75*beat(.15,.52)+tilt*s,.6]; break;
    case 'aurora': nod = -.64; wing = s => [.84,(.65+.33*sin(19*k+s))*(1-finish),.32]; break;
    case 'fireflies': turn = .47*sin(10*k); lean = -.3*beat(.35,.54); wing = s => [.6,.16,s>0?beat(.36,.55):0]; break;
    case 'stainedglass': leg = s => s*.62*sin(15*k); tilt = .12*sin(15*k); wing = s => [.8,s*finish,.1]; break;
    case 'drawbridge': leg = s => s>0 ? ramp(.57,.7) : 0; lean = .6*beat(.82,1); wing = s => [1,s*wave,Math.cos(36*k)]; break;
    case 'teacups': lean = -.33*beat(.14,.72); tilt = .22*beat(.68,.94)*sin(43*k)+.05*shake*finish; wing = s => [1,s>0?wave:0,-.6]; break;
    case 'cannon': nod = .3*beat(.37,.62)-.45*beat(.72,.84); turn = .46*beat(.71,.81); wing = s => [.2,s>0?beat(.31,.67):-.2,.5]; break;
    case 'umbrella': leg = s => s<0 ? .8*beat(.55,.71) : 0; wing = s => s>0?[.55,.92,0]:[1,-.25,.2]; nod = .35*beat(.6,.83); break;
    case 'belltower': leg = s => s<0?finish:0; wing = () => [.9,.55*sin(31.416*k),.1]; nod = -.43*(1-finish); break;
    case 'organ': wing = s => [.32+finish, .32*sin(73*k+s)+finish,.88*(1-finish)]; lean = .27*(1-finish); turn = .3*wave; break;
    case 'disco': tilt = .17*wave; wing = s => [1-.7*finish,s*(.6*wave*(1-finish)+finish),.35]; leg = s => s*.48*wave; break;
    case 'bubbles': nod = -.54*(beat(.18,.33)+beat(.35,.48)); wing = s => [1,.14*sin(19*k+s),.2]; leg = s => s*.4*beat(.56,.89); break;
    case 'doves': nod = -.62*(1-finish); turn = .48*sin(k*15); wing = () => [1-.99*beat(.72,.91),.28,1]; break;
    case 'photo': lean = .58*(1-ramp(.44,.65)); tilt = -.45*lean; wing = s => [1,.77-lean*2+s*.16,.1]; break;
    case 'jackbox': lean = -.45*beat(.43,.59); nod = .37*sin((k-.45)*46)*ramp(.45,.58)*(1-ramp(.74,1)); wing = () => [.7,-lean*2,.2]; break;
    case 'sunrise': wing = s => [.45,s>0?beat(.2,.75):-.35,.08*shake*beat(.68,.82)]; nod = -.26+.5*bow; break;
    case 'explode': tilt = .065*shake*(beat(.06,.15)+beat(.2,.29)+beat(.82,.91)); nod = .22*beat(.3,.39)-.22*finish; wing = () => [.47+finish,-.6+.93*beat(.3,.39)+1.25*finish,0]; break;
    default: return null;
  }
  return { pitch: lean, roll: tilt, head: [nod,turn,-tilt], neck: q => [0,-.78*Math.max(0,lean)*q,lean*q], wing: s => point(s,...wing(s)), reach: 1.55, hip: leg, knee: s => abs(leg(s))*.82 };
}
