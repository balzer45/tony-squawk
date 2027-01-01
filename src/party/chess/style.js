export const style = `<style>
#panel:has(.rookery){padding:0;display:block;background:#1c122b}
.rookery{--light:#f9ddb2;--dark:#b16752;display:flex;justify-content:center;align-items:center;gap:24px;padding:14px;min-height:calc(100 * var(--vh));background:radial-gradient(ellipse at 12% 10%,#493359,transparent 65%),#1c122b;color:#fff2da}
.rookery.lagoon{--light:#d8edda;--dark:#478789}
.rookery .grid8{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:min(64%,calc(100 * var(--vh) - 44px));aspect-ratio:1;box-shadow:0 0 0 5px #352241,0 0 0 7px #ffbc71;touch-action:none;user-select:none;-webkit-user-select:none}
.rookery button.sq{position:relative;display:block;min-height:0;min-width:0;border-radius:0;padding:0;background:var(--light);box-shadow:none;transform:none;color:var(--dark);outline:none}
.rookery .sq.dark{background:var(--dark);color:var(--light)}
.rookery .sq.recent{background:color-mix(in srgb,var(--light),#ffc600 54%);color:#633b38}
.rookery .sq.dark.recent{background:#dca238}
.rookery .sq.chosen{background:#7ce5c6}
.rookery .sq.danger{background:#fb655e}
.rookery .sq:focus-visible,body.pad .rookery .sq:focus,.rookery .sq.lit{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #53215c;z-index:1}
.rookery .sq span,.rookery .sq svg{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.rookery .sq b,.rookery .sq i{position:absolute;left:3%;top:1%;font: bold clamp(8px,calc(1.6 * var(--vh)),15px) sans-serif}
.rookery .sq i{inset:auto 3% 0 auto}
.rookery .target:after{content:'';position:absolute;inset:36%;border-radius:50%;background:#28133577}
.rookery .target.occupied:after{inset:2%;border:4px solid #e63565;background:none}
.rookery aside{width:min(30%,330px);display:grid;gap:10px;line-height:1.25}
.rookery strong{color:#ffbf72;font-size:22px}
.rookery .notation{font:16px/1.6 monospace;max-height:calc(20 * var(--vh));overflow:auto;background:#130e2199;border-radius:12px;padding:8px 12px;white-space:pre-wrap}
.rookery .tools{display:flex;gap:6px;flex-wrap:wrap}
.rookery .tools button{font-size:16px;padding:8px 12px;min-height:40px}
@media(max-aspect-ratio:11/10){.rookery{flex-direction:column;gap:18px}.rookery .grid8{width:min(98%,calc(65 * var(--vh)))}.rookery aside{width:98%;gap:6px}.rookery .notation{max-height:64px}}
</style>`;
