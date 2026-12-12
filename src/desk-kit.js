// ---- The Desk in the Lens's liquid glass (Raed, 12 Dec 2026: "the look is not right! That was glass liquid modern style") ----
// The Lens's live look since 10 Dec (head.html, body.lk2.lq: "transparent glass liquid style"): see-through glass over the city,
// a light sheen at the top edge, rounded panes (18 px cards, 16 px number tiles), pill buttons, one glass capsule for the tabs,
// cyan for the active control, gold for the item in focus. The Lens's blur budget holds here too: the Desk blurs the city behind
// it once; the panes inside take a light glass fill and no blur of their own (a blur re-reads the moving map every frame).
// Numbers stay in Rajdhani, labels in Plex Mono caps, prose in Plex Sans. This layer is added last, after every part's CSS:
// it restyles, it does not move anything.
const DKKPANE='var(--lqs),linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.022))';
const DKKCARD=['.dktile','.dkbrief','.dkpost','.dkrl','.dkmsg','.dk4a','.dkegc','.dkst1','.dkea1','.dkeng','.dkwd','.dkwr','.dkmm','.dkegw','.dkmd','.dkdraft','.dktr','.dknote']
  .map(c=>'#desk '+c).join(',');
const DKKPILL=['.dksc button','.dktg','.dkpills button','.dkchips button','.dklang button','.dkbtn','.dkday button','.dksrch','.dksel','.dkBrand','.dkt','.dk4st','.dk4m','.dkdemo','.dkmore']
  .map(c=>'#desk '+c).join(',');
const DKKOFF=['.dksc button','.dktg','.dkpills button','.dkchips button','.dklang button','.dkday button'].map(c=>'#desk '+c);
const DKKCSS=`
#desk{--gle:rgba(255,255,255,.16);--gle2:rgba(255,255,255,.26);
  --glh:inset 0 1px 0 rgba(255,255,255,.26),inset 0 -1px 0 rgba(255,255,255,.04),inset 0 0 0 1px rgba(255,255,255,.03),0 14px 40px rgba(0,0,0,.28);
  --lqs:linear-gradient(165deg,rgba(255,255,255,.12),rgba(255,255,255,.03) 40%,rgba(255,255,255,0) 62%);
  --glbt:rgba(12,22,36,.62);--dkp:rgba(255,255,255,.04);--dke:rgba(255,255,255,.12);--dke2:rgba(255,255,255,.22);
  --dkc:#38e1ff;--dkl:#a9bdcf;--dkn:#7f95a9;--dkwait:#ff8a7f;--dkfoc:#f5b83d;--dkrise:#3ddc97;
  background:radial-gradient(1100px 620px at 12% -8%,rgba(56,225,255,.11),transparent 62%),radial-gradient(900px 640px at 104% 6%,rgba(139,92,246,.09),transparent 60%),
    radial-gradient(1000px 700px at 46% 118%,rgba(245,184,61,.06),transparent 62%),rgba(6,12,22,.5);
  -webkit-backdrop-filter:blur(30px) saturate(170%) brightness(.52);backdrop-filter:blur(30px) saturate(170%) brightness(.52);color:#eef5fb}
/* with the Desk open only the city stays under the glass: the Lens's own controls, tags and panels hide (no layout change) */
body.desk #app>:not(#stage),body.desk #stage>:not(#vin):not(#vout):not(#mapw):not(#twin):not(#twc):not(#xr):not(#bn):not(#tint){visibility:hidden!important}
/* the top: a glass band; the parts in one glass capsule */
#desk #dkTop{background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.015));border-bottom:1px solid rgba(255,255,255,.1);box-shadow:inset 0 -1px 0 rgba(0,0,0,.25)}
#desk .dkBrand{background:var(--glbt);border-color:var(--gle);box-shadow:var(--glh)}
#desk #dkNav{gap:4px;padding:4px;border:1px solid var(--gle);border-radius:22px;background:var(--lqs),linear-gradient(180deg,rgba(30,44,62,.42),rgba(8,16,28,.34));box-shadow:var(--glh)}
#desk #dkNav button{height:32px;padding:0 12px;letter-spacing:.12em;border:1px solid transparent;border-radius:16px;background:rgba(255,255,255,.04);color:#a9bdcf}
#desk #dkNav{min-width:0;flex:0 1 auto}
#desk #dkNav button:hover{background:rgba(255,255,255,.12);color:#eef5fb}
#desk #dkNav button[aria-pressed="true"]{background:linear-gradient(180deg,rgba(56,225,255,.38),rgba(56,225,255,.14));border-color:rgba(56,225,255,.45);color:#f2fbff;box-shadow:0 0 14px rgba(56,225,255,.25)}
/* panes: glass with a sheen, rounded, no blur of their own */
${DKKCARD}{background:${DKKPANE};border:1px solid var(--gle);border-radius:18px;box-shadow:var(--glh);text-shadow:0 1px 2px rgba(0,0,0,.3)}
#desk .dktile{border-radius:16px;border-left-width:1px;box-shadow:var(--glh),inset 3px 0 0 var(--tc,rgba(255,255,255,.2))}
#desk .dkegc{box-shadow:var(--glh),inset 3px 0 0 var(--ec,rgba(255,255,255,.2));border-left-width:1px}
#desk .dkbrief{border-color:rgba(56,225,255,.38);background:var(--lqs),linear-gradient(180deg,rgba(56,225,255,.12),rgba(56,225,255,.03)),linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02))}
#desk .dkpost .dkeng,#desk .dkpost .dkdraft,#desk .dkpost .dkmd{background:rgba(255,255,255,.035);box-shadow:inset 0 1px 0 rgba(255,255,255,.12);border-radius:14px}
#desk .dkphy{border-radius:12px;background:rgba(255,255,255,.04);border-color:var(--gle)}
/* the lists: one glass pane, rows split by hairlines */
#desk .dkth{border:1px solid var(--gle);border-bottom-color:rgba(255,255,255,.08);border-radius:18px 18px 0 0;background:linear-gradient(180deg,rgba(30,44,62,.9),rgba(14,24,38,.9));color:#7f95a9;box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
#desk .dkrow{border-color:var(--gle);border-top:1px solid rgba(255,255,255,.07);background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.02))}
#desk .dkrow:hover{background:linear-gradient(180deg,rgba(255,255,255,.085),rgba(255,255,255,.04))}
#desk .dkrow.sel{background:linear-gradient(90deg,rgba(245,184,61,.16),rgba(245,184,61,.04)),rgba(255,255,255,.04);box-shadow:inset 3px 0 0 #f5b83d}
#desk .dkrow.sel .c.nm>b{color:#ffd98a}
#desk .dktb{border-radius:18px;overflow:hidden}#desk .dktb thead th{background:rgba(30,44,62,.6);color:#7f95a9}
#desk .dk4cmp{border-collapse:separate;border-spacing:0;border:1px solid var(--gle);border-radius:18px;overflow:hidden;background:${DKKPANE};box-shadow:var(--glh)}
#desk .dk4cmp th,#desk .dk4cmp td{border-top:1px solid rgba(255,255,255,.07)}#desk .dk4cmp thead tr:first-child th{border-top:0}
/* the side card: a floating glass sheet */
#desk #dkSide{top:64px;right:10px;bottom:10px;border:1px solid var(--gle2);border-radius:24px;background:var(--lqs),linear-gradient(180deg,rgba(26,40,58,.9),rgba(8,14,24,.94));background-color:#0a1320;
  -webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 24px 70px rgba(0,0,0,.5)}
#desk #dkSide section{border-top-color:rgba(255,255,255,.1)}
#desk #dkSide .pt{border-radius:14px;background:rgba(255,255,255,.04);border-color:var(--gle)}
/* controls: pills; the active one cyan glass */
${DKKPILL}{border-radius:999px}
${DKKOFF.join(',')}{background:var(--glbt);border-color:var(--gle);color:#a9bdcf;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
${DKKOFF.map(s=>s+':hover').join(',')}{background:rgba(26,40,58,.7);color:#eef5fb}
${DKKOFF.map(s=>s+'[aria-pressed="true"]').join(',')}{background:linear-gradient(180deg,rgba(56,225,255,.38),rgba(56,225,255,.14)),rgba(12,22,36,.5);border-color:rgba(56,225,255,.45);color:#f2fbff;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 0 14px rgba(56,225,255,.22)}
#desk .dksrch,#desk .dksel{background:var(--glbt);border-color:var(--gle);box-shadow:inset 0 1px 0 rgba(255,255,255,.1)}
#desk .dkbtn{background:linear-gradient(180deg,rgba(56,225,255,.32),rgba(56,225,255,.12));border:1px solid rgba(56,225,255,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
#desk .dkmore{border:1px solid var(--gle);background:var(--glbt)}
#desk .dkr{border-radius:10px;border-color:rgba(255,255,255,.28);background:rgba(12,22,36,.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}
#desk .dkr.sm{border-radius:8px}
#desk .dkrk2{border-radius:8px}
/* titles: caps, a rule that fades right */
#desk .dkrl h3,#desk #dkSide h3,#desk .dkgh,#desk .dk4h{display:flex;align-items:center;gap:8px;font:600 10.5px/1.2 "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:#eef5fb}
#desk .dkrl h3::after,#desk #dkSide h3::after,#desk .dkgh::after,#desk .dk4h::after{content:"";flex:1 1 24px;height:1px;background:linear-gradient(90deg,rgba(56,225,255,.5),rgba(56,225,255,0))}
#desk .dkhd h1{text-shadow:0 2px 18px rgba(56,225,255,.22)}
/* numbers: Rajdhani 700; names stay in Plex Sans */
#desk .dkrow .c:not(.nm)>b,#desk .dkrow.v4 .c:not(.nm)>b{font:700 20px/1.05 Rajdhani,"IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;letter-spacing:.01em;color:#f2fbff}
#desk .dkrow .c:not(.nm)>b.lo,#desk .dkrow.v4 .c:not(.nm)>b.lo{color:#c7d6e2}
#desk .dkrow.v4 .c>b.gd,#desk #dkSide .big b.gd{color:#3ddc97}
#desk .dkrow.v4 .c>b.bd,#desk #dkSide .big b.bd{color:#ff8a7f}
#desk .dktile b,#desk #dkSide .big b,#desk .dkcnt b{font-family:Rajdhani,"IBM Plex Mono",monospace;font-weight:700;text-shadow:0 0 12px rgba(56,225,255,.3),0 1px 2px rgba(0,0,0,.4)}
#desk .dkrings .rg{font-family:Rajdhani,"IBM Plex Mono",monospace;font-weight:700}
#desk .dk4cmp td.win{color:#38e1ff}
/* bars: rounded, the Lens's cyan */
#desk .bar{height:7px;border-radius:999px;background:rgba(255,255,255,.08)}
#desk .bar i{border-radius:999px;background:linear-gradient(90deg,rgba(56,225,255,.35),#38e1ff)}
/* DEMO */
#desk .dkdemo{border-color:#ff6fae;color:#ff9fc8;border-radius:6px}
#desk .dkrings .rg .dm{background:#ff6fae}
#desk .dkdn1 em{color:#ff6fae}
@media (max-width:899px){
  #desk #dkNav{border-radius:18px}
  #desk .dkrow{border-radius:16px;border-top:1px solid var(--gle);margin-bottom:8px}
  #desk .dkrow .c:not(.nm)>b,#desk .dkrow.v4 .c:not(.nm)>b{font-size:19px}
  #desk #dkSide{top:0;right:0;bottom:0;left:0;border-radius:0;border:0}
}
`;
