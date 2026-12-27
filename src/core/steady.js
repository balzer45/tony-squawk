// Browsers and processors disagree about the last digit of Math.sin, Math.hypot and friends. That is enough to make the same race code draw a different road
// on another computer, or start it on the other side. Everything here is made of + - * / and square roots, which are exact everywhere, so a world built with it is
// the same on every computer. Files that build worlds import it as Math. Use sq() and Math.pow there, never **, which has the same problem.
const { PI, abs, floor, sqrt, round } = Math, A = [1.6666666666666632e-1, -8.333333333322490e-3, 1.9841269829857949e-4, -2.7557313707070068e-6, 2.5050760253406863e-8, -1.5896909952115501e-10];
const B = [4.16666666666666019037e-2, -1.38888888888741095749e-3, 2.48015872894767294178e-5, -2.75573143513906633035e-7, 2.08757232129817482790e-9, -1.13596475577881948265e-11];
const sin0 = (x) => { const z = x * x; return x - x * z * (A[0] + z * (A[1] + z * (A[2] + z * (A[3] + z * (A[4] + z * A[5]))))); };
const cos0 = (x) => { const z = x * x; return 1 - (z * 0.5 - z * z * (B[0] + z * (B[1] + z * (B[2] + z * (B[3] + z * (B[4] + z * B[5])))))); };
/** Quarter turns, and what is left over. */
const turn = (x, add) => { const n = round(x / (PI / 2)), r = x - n * 1.5707963267341256 - n * 6.077100506506192e-11, q = (((n + add) % 4) + 4) % 4; return q === 0 ? sin0(r) : q === 1 ? cos0(r) : q === 2 ? -sin0(r) : -cos0(r); };
const sin = (x) => turn(x, 0), cos = (x) => turn(x, 1);
const T = [3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.11111104054623557880e-1, 9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2, 4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2];
const [T0, T1, T2, T3, T4, T5, T6, T7, T8, T9, T10] = T, atan0 = (x) => { const z = x * x; return x - x * z * ((((((((((T10 * z + T9) * z + T8) * z + T7) * z + T6) * z + T5) * z + T4) * z + T3) * z + T2) * z + T1) * z + T0); };
const atan = (x) => { const a = abs(x), r = a > 2.414213562373095 ? PI / 2 + atan0(-1 / a) : a > 0.41421356237309503 ? PI / 4 + atan0((a - 1) / (a + 1)) : atan0(a); return x < 0 ? -r : r; };
const atan2 = (y, x) => (x > 0 ? atan(y / x) : x < 0 ? atan(y / x) + (y < 0 || Object.is(y, -0) ? -PI : PI) : y > 0 ? PI / 2 : y < 0 ? -PI / 2 : Object.is(x, -0) ? (Object.is(y, -0) ? -PI : PI) : y);
const twos = (n) => { let r = 1, b = n < 0 ? 0.5 : 2; for (let k = abs(n); k > 0; k = floor(k / 2)) { if (k % 2) r *= b; b *= b; } return r; };
const exp = (x) => { if (x !== x || x > 709 || x < -740) return x !== x ? x : x > 0 ? Infinity : 0; const n = round(x / 0.6931471805599453), r = x - n * 0.6931471803691238 - n * 1.9082149292705877e-10; let s = 1; for (let i = 16; i > 0; i--) s = 1 + (s * r) / i; return s * twos(n); };
const log = (x) => { if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; let n = 0; while (x > 1.4142135623730951) { x /= 2; n++; } while (x < 0.7071067811865476) { x *= 2; n--; } const f = (x - 1) / (x + 1), z = f * f; let s = 0; for (let i = 21; i > 0; i -= 2) s = s * z + 1 / i; return 2 * f * s + n * 0.6931471805599453; };
const pow = (x, y) => { if (y === round(y) && abs(y) < 65) { let r = 1, b = x; for (let k = abs(y); k > 0; k = floor(k / 2)) { if (k % 2) r *= b; b *= b; } return y < 0 ? 1 / r : r; } return y === 0.5 ? sqrt(x) : x === 0 ? (y > 0 ? 0 : Infinity) : exp(y * log(x)); };
const hypot = (a = 0, b = 0, c = 0, ...v) => { let s = a * a + b * b + c * c; for (const q of v) s += q * q; return sqrt(s); }, tan = (x) => sin(x) / cos(x), tanh = (x) => { const a = exp(2 * x); return a === Infinity ? 1 : (a - 1) / (a + 1); };
export const sq = (x) => x * x;
const steady = {}; for (const k of Object.getOwnPropertyNames(Math)) steady[k] = Math[k];
for (const k of ['asin', 'acos', 'sinh', 'cosh', 'asinh', 'acosh', 'atanh', 'expm1', 'log1p', 'log2', 'log10', 'cbrt']) delete steady[k];   // no steady version yet: better a clear error than a quiet difference
Object.assign(steady, { sin, cos, tan, atan, atan2, exp, log, pow, hypot, tanh });
export { steady as Math };
