// ---- The Lens Visual Kit on the Desk (Raed, 12 Dec 2026: "apply the latest design system from the lens chat for the desk and the engine") ----
// Source: the Kit board of "Atlas Lens: the new screen design" (https://claude.ai/artifact/8EEigUpkGmAM7CVTJYfwDe#artboard-Kit),
// the system the Lens shell is built from. One dark ground (#040B14, a faint 40 px grid); panels #081626 at 92% with 10 px cyan
// corner brackets and square corners; card titles in Plex Mono caps with a rule that fades right; numbers in Rajdhani 700;
// labels #9FB6C8, notes #6F8AA0, figures #F2FBFF; cyan #38E1FF for live data and the active control (soft glow), gold #F5B83D
// for the item in focus (full glow); fall #FF8A7F, rise #3DDC97, DEMO #FF6FAE. Glow only on live numbers, the active control and
// the selected item. This layer is added last, after every part's CSS: it restyles, it does not move anything.
const DKKBR=k=>`linear-gradient(${k},${k}) left top/10px 2px no-repeat,linear-gradient(${k},${k}) left top/2px 10px no-repeat,linear-gradient(${k},${k}) right bottom/10px 2px no-repeat,linear-gradient(${k},${k}) right bottom/2px 10px no-repeat`;
const DKKP='linear-gradient(180deg,rgba(8,22,38,.92),rgba(4,12,22,.86))';
const DKKCARD=['.dktile','.dkbrief','.dkpost','.dkrl','.dkmsg','.dk4a','.dkegc','.dkst1','.dkea1','.dkeng','.dkwd','.dkwr','.dkmm','.dkegw'].map(c=>'#desk '+c).join(',');
const DKKSQ=['.dktile','.dkbrief','.dkpost','.dkrl','.dkmsg','.dk4a','.dkegc','.dkst1','.dkea1','.dkeng','.dkwd','.dkwr','.dkmm','.dkegw','.dkmd','.dkphy','.dkdraft',
  '.dkth','.dkr','.dkt','.dksrch','.dksel','.dktg','.dksc button','.dkpills button','.dkchips button','.dklang button','.dkbtn','.dkBrand','.dkrk2','.dk4st','.dk4m','#desk .bar','#desk .bar i','.dkdemo','.dk4cmp']
  .map(c=>c.startsWith('#')?c:'#desk '+c).join(',');
const DKKOFF=['#dkNav button','.dkday button','.dksc button','.dktg','.dkpills button','.dkchips button','.dklang button'].map(c=>c.startsWith('#')?'#desk '+c:'#desk '+c);
const DKKCSS=`
#desk{--dkc:#38e1ff;--dkl:#9fb6c8;--dkn:#6f8aa0;--dke:rgba(110,210,255,.16);--dke2:rgba(110,210,255,.3);--dkp:rgba(8,22,38,.9);--dkwait:#ff8a7f;--dkfoc:#f5b83d;--dkfoc2:#ffd98a;--dkrise:#3ddc97;--dkdemo:#ff6fae;
  background:linear-gradient(rgba(56,225,255,.04) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,rgba(56,225,255,.04) 1px,transparent 1px) 0 0/40px 40px,#040b14;
  -webkit-backdrop-filter:none;backdrop-filter:none;color:#e8f3fb}
#desk #dkTop{background:rgba(4,11,20,.94);border-bottom-color:rgba(110,210,255,.16)}
${DKKSQ}{border-radius:0}
${DKKCARD}{background:${DKKBR('#38e1ff')},${DKKP}}
#desk .dkbrief{border-color:rgba(56,225,255,.45);background:${DKKBR('#38e1ff')},linear-gradient(180deg,rgba(56,225,255,.08),rgba(56,225,255,.015)),${DKKP}}
#desk .dkmsg{border-color:rgba(110,210,255,.22)}
#desk #dkSide{background:${DKKBR('#38e1ff')},linear-gradient(180deg,rgba(8,22,38,.98),rgba(4,12,22,.98));background-color:#050d17;border-left-color:rgba(110,210,255,.3)}
#desk .dkth,#desk .dktb thead th{background:rgba(6,16,28,.96);color:#6f8aa0}
#desk .dkrow{background:${DKKP}}
#desk .dkrow:hover{background:linear-gradient(180deg,rgba(12,30,50,.94),rgba(6,16,28,.9))}
/* the selected row and the card in focus: gold, full glow */
#desk .dkrow.sel{background:linear-gradient(90deg,rgba(245,184,61,.13),rgba(245,184,61,.03)),rgba(8,22,38,.94);box-shadow:inset 3px 0 0 #f5b83d,0 0 14px rgba(245,184,61,.12)}
/* titles: caps, the rule fades right */
#desk .dkrl h3,#desk #dkSide h3,#desk .dkgh,#desk .dk4h{display:flex;align-items:center;gap:8px;font:600 10.5px/1.2 "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:#e8f3fb}
#desk .dkrl h3::after,#desk #dkSide h3::after,#desk .dkgh::after,#desk .dk4h::after{content:"";flex:1 1 24px;height:1px;background:linear-gradient(90deg,rgba(56,225,255,.55),rgba(56,225,255,0))}
#desk .dkhd h1{letter-spacing:.12em;text-shadow:none}
#desk .k{color:#6f8aa0}
/* numbers: Rajdhani 700; live numbers glow softly */
#desk .dkrow .c:not(.nm)>b,#desk .dkrow.v4 .c:not(.nm)>b{font:700 20px/1.05 Rajdhani,"IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;letter-spacing:.01em;color:#f2fbff}
#desk .dkrow .c:not(.nm)>b.lo,#desk .dkrow.v4 .c:not(.nm)>b.lo{color:#c7d6e2}
#desk .dkrow.sel .c.nm>b{color:#ffd98a}
#desk .dkrow.v4 .c>b.gd,#desk #dkSide .big b.gd{color:#3ddc97}
#desk .dkrow.v4 .c>b.bd,#desk #dkSide .big b.bd{color:#ff8a7f}
#desk .dktile b,#desk #dkSide .big b,#desk .dkcnt b{font-family:Rajdhani,"IBM Plex Mono",monospace;font-weight:700;text-shadow:0 0 10px rgba(56,225,255,.4)}
#desk .dkrings .rg{font-family:Rajdhani,"IBM Plex Mono",monospace;font-weight:700}
#desk .dk4cmp td{font-variant-numeric:tabular-nums}
#desk .dk4cmp td.win{color:#38e1ff;text-shadow:0 0 10px rgba(56,225,255,.4)}
/* controls: square, Plex Mono caps; the active one cyan with a soft glow */
${DKKOFF.join(',')}{background:rgba(6,16,28,.86);border-color:rgba(110,210,255,.22);color:#9fb6c8;font-family:"IBM Plex Mono",monospace;text-transform:uppercase}
#desk .dksc button{font-size:10.5px;font-weight:600;letter-spacing:.14em}
#desk .dksc button small{letter-spacing:.06em}
${DKKOFF.map(s=>s+'[aria-pressed="true"]').join(',')}{background:linear-gradient(180deg,rgba(56,225,255,.3),rgba(56,225,255,.08)),rgba(6,16,28,.9);border-color:#38e1ff;color:#f2fbff;box-shadow:0 0 12px rgba(56,225,255,.4)}
${DKKOFF.map(s=>s+':hover').join(',')}{color:#e8f3fb;border-color:rgba(110,210,255,.45)}
#desk .dksrch,#desk .dksel{background:rgba(6,16,28,.86);border-color:rgba(110,210,255,.22)}
#desk .dkr{border-color:rgba(110,210,255,.4);background:rgba(6,16,28,.9)}
#desk .dkBrand{background:rgba(6,16,28,.86);border-color:rgba(110,210,255,.22)}
/* bars: one scale, cyan, the value at the end */
#desk .bar{height:7px;background:rgba(56,225,255,.1)}
#desk .bar i{background:linear-gradient(90deg,rgba(56,225,255,.25),#38e1ff)}
/* DEMO tag */
#desk .dkdemo{border-color:#ff6fae;color:#ff9fc8}
#desk .dkrings .rg .dm{background:#ff6fae}
#desk .dkdn1 em{color:#ff6fae}
@media (max-width:899px){#desk{background-size:32px 32px,32px 32px,auto}#desk .dkrow .c:not(.nm)>b,#desk .dkrow.v4 .c:not(.nm)>b{font-size:19px}}
`;
