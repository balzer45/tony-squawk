export const style = `<style>
#panel:has(.rookery){padding:0;display:block;background:#1c122b}
.rookery{--light:#f9ddb2;--dark:#b16752;display:flex;justify-content:center;align-items:center;gap:18px;padding:12px;min-height:calc(100 * var(--vh));background:radial-gradient(ellipse at 12% 10%,#493359,transparent 65%),#1c122b;color:#fff2da}
.rookery.lagoon{--light:#d8edda;--dark:#478789}
.rookery .boardWrap{position:relative;z-index:1;display:flex;align-items:stretch;gap:10px;width:min(66%,calc(100 * var(--vh) - 32px));max-width:760px}
.rookery .evalBar{position:relative;width:24px;flex:0 0 24px;border-radius:6px;overflow:hidden;background:#261a36;border:2px solid #352241;box-shadow:0 0 0 1px #ffbc7177}
.rookery .evalFill{position:absolute;left:0;right:0;bottom:0;height:50%;background:#fff4df;transition:height .28s ease}
.rookery .evalBar.flip .evalFill{bottom:auto;top:0}
.rookery .evalNum{position:absolute;left:0;right:0;top:4px;font:700 9px/1 sans-serif;text-align:center;color:#fff2da;text-shadow:0 1px 2px #000}
.rookery .evalBar.whiteLead .evalNum{top:auto;bottom:4px;color:#261a36;text-shadow:none}
.rookery .gridWrap{position:relative;z-index:1;flex:1;aspect-ratio:1;perspective:980px}
.rookery .grid8{position:relative;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:100%;height:100%;box-shadow:0 0 0 5px #352241,0 0 0 7px #ffbc71;touch-action:none;user-select:none;-webkit-user-select:none;transition:transform .28s ease,box-shadow .28s ease;transform-style:preserve-3d}
.rookery.is3d .gridWrap{padding:8px 0 26px}
.rookery.is3d .grid8{transform:rotateX(34deg) scale(0.95);transform-origin:50% 62%;box-shadow:0 0 0 5px #352241,0 0 0 7px #ffbc71,0 13px 0 #3a2346,0 19px 0 #24152e,0 32px 44px #000000b8}
.rookery.is3d .hintArrow{transform:rotateX(34deg) scale(0.95);transform-origin:50% 62%}
.rookery .hintArrow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;transition:transform .28s ease}
.rookery button.sq{position:relative;display:block;min-height:0;min-width:0;border-radius:0;padding:0;background:var(--light);box-shadow:none;transform:none;color:var(--dark);outline:none;cursor:pointer;transform-style:preserve-3d}
.rookery .sq.dark{background:var(--dark);color:var(--light)}
.rookery .sq.recent{background:color-mix(in srgb,var(--light),#ffc600 54%);color:#633b38}
.rookery .sq.dark.recent{background:#dca238}
.rookery .sq.chosen{background:#7ce5c6}
.rookery .sq.danger{background:#fb655e}
.rookery .sq:focus-visible,body.pad .rookery .sq:focus,.rookery .sq.lit{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #53215c;z-index:1}
.rookery .sq span.pc,.rookery .sq svg{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.rookery.is3d .sq span.pc{transform-origin:50% 88%;transform:rotateX(-34deg) translateY(-10%) scale(1.1);filter:drop-shadow(0 6px 3px #12091d88);z-index:2}
.rookery.is3d .sq span.pc svg{overflow:visible}
.rookery .sq b,.rookery .sq i{position:absolute;left:3%;top:1%;font: bold clamp(8px,calc(1.6 * var(--vh)),15px) sans-serif;pointer-events:none}
.rookery .sq i{inset:auto 3% 0 auto}
.rookery.coordsOut .sq b{left:-18%;top:36%;color:#ffca82}
.rookery.coordsOut .sq i{inset:auto 38% -22% auto;color:#ffca82}
.rookery .target:after{content:'';position:absolute;inset:36%;border-radius:50%;background:#28133577;pointer-events:none}
.rookery .target.occupied:after{inset:2%;border:4px solid #e63565;background:none}
.rookery aside{width:min(33%,380px);display:grid;gap:7px;line-height:1.25}
.rookery strong{color:#ffbf72;font-size:19px}
.rookery .playerRow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;background:#130e2199;border:1px solid #ffffff1a}
.rookery .playerRow.turn{border-color:#ff8fb1;background:#2f1d45}
.rookery .who{display:flex;flex-direction:column;gap:2px;min-width:0}
.rookery .who span.name{font-weight:700;font-size:14px;color:#fff2da}
.rookery .caps{display:flex;align-items:center;flex-wrap:wrap;min-height:18px;gap:1px}
.rookery .caps .cap{width:17px;height:17px;display:inline-block}
.rookery .caps .cap svg{width:100%;height:100%;display:block}
.rookery .caps em.lead{font:700 12px sans-serif;color:#ffca82;margin-left:4px;font-style:normal}
.rookery .clock{font:700 17px monospace;padding:4px 8px;border-radius:8px;background:#0e0918;color:#d6c7e5;min-width:64px;text-align:center}
.rookery .playerRow.turn .clock{color:#fff9ee;background:#53215c}
.rookery .clock.low{color:#fff;background:#d6344f;animation:rookPulse .8s ease-in-out infinite alternate}
@keyframes rookPulse{from{opacity:1}to{opacity:.68}}
.rookery .note{font-size:13px;color:#ffca82;min-height:16px}
.rookery .coach{font-size:13px;background:#2f1d45ee;border-left:4px solid #ff8fb1;border-radius:8px;padding:7px 10px;color:#fff4df}
.rookery .reviewBox{font-size:12px;background:#130e21dd;border:1px solid #ffffff22;border-radius:10px;padding:8px 10px;display:grid;gap:6px}
.rookery .reviewBox .acc{display:flex;justify-content:space-between;font-weight:700;font-size:14px;color:#fff9ee}
.rookery .reviewBox .ratings{display:flex;justify-content:space-between;font-size:11px;color:#d9c8ea}
.rookery .reviewBox .phases{display:flex;justify-content:space-between;font-size:11px;color:#b79ecf;border-top:1px solid #ffffff16;padding-top:4px}
.rookery .reviewBox .badges{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px}
.rookery .evalGraph{display:block;width:100%;height:56px;border-radius:6px;cursor:pointer;border:1px solid #ffffff22}
.rookery .lines{font:12px/1.45 monospace;color:#d9c8ea;background:#0e0918cc;border-radius:8px;padding:6px 8px;max-height:66px;overflow:auto;white-space:pre-line}
.rookery .notation{font:14px/1.55 monospace;max-height:calc(15 * var(--vh));overflow:auto;background:#130e2199;border-radius:12px;padding:6px 8px;display:flex;flex-wrap:wrap;gap:3px;align-content:flex-start}
.rookery .notation .num{color:#b79ecf;margin-left:4px;padding:2px 2px}
.rookery .notation button.mv{padding:2px 5px;min-height:0;font:13px monospace;border-radius:5px;background:#261a36;color:#fff2da;box-shadow:none;transform:none}
.rookery .notation button.mv.active{background:#ff8fb1;color:#1c122b;font-weight:700}
.rookery .notation button.mv em{font-style:normal;font-weight:700;margin-left:2px}
.rookery .scrub{display:flex;gap:4px}
.rookery .scrub button{flex:1;padding:4px 0;min-height:30px;font-size:13px}
.rookery .tools{display:flex;gap:5px;flex-wrap:wrap}
.rookery .tools button{font-size:13px;padding:6px 10px;min-height:34px}
.rookery .pgnModal{display:grid;gap:6px;background:#130e21f0;border:1px solid #ff8fb166;border-radius:10px;padding:10px}
.rookery .pgnModal textarea{width:100%;min-height:76px;font:12px monospace;background:#0e0918;color:#fff2da;border:1px solid #ffffff33;border-radius:6px;padding:6px;resize:vertical}
.customClock{display:flex;gap:8px;align-items:center;justify-content:center;font-size:13px;margin:4px 0}
.customClock input{width:56px;padding:4px 6px;border-radius:6px;background:#130e21;color:#fff2da;border:1px solid #ffffff33;text-align:center}
@media(max-aspect-ratio:11/10){.rookery{flex-direction:column;gap:12px}.rookery .boardWrap{width:min(98%,calc(58 * var(--vh)))}.rookery aside{width:98%;gap:6px}.rookery .notation{max-height:56px}}
</style>`;
