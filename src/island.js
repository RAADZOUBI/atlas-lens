// ---------- Creek Island, real sales (Raed's Drive: "Atlas — Creek Island, Dubai Creek Harbour", register of 2 Dec 2026) ----------
// 22 residential projects on the island: January–October 2026 registered sales by bedroom (published DLD-based medians from the
// projects' fact sheets, October 2026), each project's point and height from the register's building file (OpenStreetMap footprints).
// p: name, lat, lon, floors (tallest), sales, ≈AED/ft² (the bedroom medians weighted by their sales), [[beds, sales, median AED,
// median AED/ft², smallest ft², largest ft², small sample]], fact sheet (file name), status
const CI={n:792,psf:2476,from:'Jan',to:'Oct 2026',fs:'https://www.dubaicreekbroker.com/assets/docs/factsheets/',
  dxb:{'Creek Waters':[41,2600000,2330],'Creek Waters 2':[49,2550000,2360]},   // DXB Interact, trailing 12 months, looked up 1 Dec 2026
  p:[
    ["17 Icon Bay",25.203418,55.34548,43,20,2103,[[1,9,1650000,2078,742,1365,0],[2,9,2350000,2120,1077,1132,0],[3,2,3600000,2136,1686,1686,1]],"17-icon-bay-oct-2026.pdf","Completed"],
    ["Address Harbour Point",25.209225,55.343552,66,44,3411,[[1,13,2650000,3555,729,872,0],[2,23,3880000,3240,548,1589,0],[3,7,5200000,3621,1423,2657,0],[4,1,12800000,4016,3187,3187,1]],"address-harbour-point-oct-2026.pdf","Completed"],
    ["Creek Crescent",25.209911,55.346775,22,20,2614,[[1,8,1670000,2493,198,684,0],[2,8,2910000,2766,1053,1131,0],[3,4,4030000,2551,1578,2168,1]],"creek-crescent-oct-2026.pdf","Completed"],
    ["Creek Edge",25.209943,55.345548,40,34,2403,[[1,15,1750000,2265,688,825,0],[2,17,2790000,2512,1041,1459,0],[3,2,3880000,2506,1549,1551,1]],"creek-edge-oct-2026.pdf","Completed"],
    ["Creek Horizon",25.206829,55.344855,43,34,2216,[[1,12,1670000,2179,751,1106,0],[2,15,2650000,2224,1127,1214,0],[3,7,3700000,2264,1626,1775,0]],"creek-horizon-oct-2026.pdf","Completed"],
    ["Creek Palace Residences",25.203099,55.346423,34,35,2848,[[1,13,1880000,2921,642,644,0],[2,10,3150000,2986,1052,1125,0],[3,12,4390000,2653,1655,1664,0]],"creek-palace-residences-oct-2026.pdf","Completed"],
    ["Creek Rise",25.208675,55.346024,38,49,2165,[[1,11,1800000,2174,780,928,0],[2,27,2550000,2183,1107,1256,0],[3,8,3200000,2026,1447,1667,0],[4,3,8400000,2343,2988,4364,1]],"creek-rise-oct-2026.pdf","Completed"],
    ["Creek Waters",25.208355,55.348449,52,34,2378,[[1,15,1760000,2327,753,781,0],[2,10,2910000,2495,1130,1492,0],[3,5,3500000,2111,1599,2936,0],[4,4,6660000,2607,2440,2804,1]],"creek-waters-oct-2026.pdf","Under construction"],
    ["Creek Waters 2",25.207669,55.34827,52,39,2334,[[1,15,1820000,2394,755,918,0],[2,21,2780000,2312,1120,1255,0],[3,2,3740000,2020,1848,1857,1],[4,1,6180000,2540,2435,2435,1]],"creek-waters-2-oct-2026.pdf","Under construction"],
    ["Creekside 18",25.204027,55.344552,37,29,2246,[[1,3,1530000,2260,673,677,1],[2,11,2650000,2311,560,1352,0],[3,15,3550000,2195,1613,1620,0]],"creekside-18-oct-2026.pdf","Completed"],
    ["Dubai Creek Gate",25.205919,55.346879,36,21,2292,[[1,6,1670000,2313,720,720,0],[2,7,2550000,2422,1045,1115,0],[3,8,3200000,2162,1480,1480,0]],"dubai-creek-gate-oct-2026.pdf","Completed"],
    ["Dubai Creek Residences North",25.206546,55.343317,44,30,2289,[[1,8,2070000,1846,981,1170,0],[2,13,3450000,2184,1363,2837,0],[3,8,6000000,2814,1931,5457,0],[4,1,10000000,2985,3350,3350,1]],"dubai-creek-residences-north-oct-2026.pdf","Ready per building directory"],
    ["Dubai Creek Residences South",25.204347,55.343315,44,27,2339,[[1,5,2050000,2081,879,1167,0],[2,13,3500000,2241,1363,2838,0],[3,9,6300000,2624,1930,3346,0]],"dubai-creek-residences-south-oct-2026.pdf","Ready per building directory"],
    ["Harbour Gate",25.207717,55.347129,37,33,2215,[[1,7,1590000,2221,680,847,0],[2,19,2550000,2221,1082,1381,0],[3,6,3550000,2167,1639,1640,0],[4,1,7300000,2346,3112,3112,1]],"harbour-gate-oct-2026.pdf","Completed"],
    ["Harbour Views",25.205487,55.344952,51,33,2265,[[1,11,1730000,2398,709,828,0],[2,11,2600000,2206,1155,1218,0],[3,10,3830000,2233,1546,2356,0],[4,1,6200000,1769,3504,3504,1]],"harbour-views-oct-2026.pdf","Completed"],
    ["Island Park I",25.208547,55.344786,10,18,2389,[[1,4,1820000,2485,728,735,1],[2,6,2580000,2285,1088,1237,0],[3,8,3790000,2419,1433,1648,0]],"island-park-1-oct-2026.pdf","Ready per building directory"],
    ["Island Park II",25.207661,55.344284,10,17,2357,[[1,8,1800000,2461,727,785,0],[2,5,2600000,2218,1090,1237,0],[3,4,3750000,2323,1608,1621,1]],"island-park-2-oct-2026.pdf","Ready per building directory"],
    ["Palace Residences",25.203929,55.347018,44,27,2899,[[1,14,2120000,3021,700,713,0],[2,10,3230000,2815,1095,1188,0],[3,3,4700000,2613,1779,1799,1]],"palace-residences-oct-2026.pdf","Completed"],
    ["Palace Residences North",25.205756,55.347792,35,71,2660,[[1,28,1750000,2722,642,644,0],[2,34,2830000,2628,996,1123,0],[3,9,4500000,2586,1654,1942,0]],"palace-residences-north-oct-2026.pdf","Completed"],
    ["The Cove",25.201533,55.345136,22,25,2308,[[1,4,1730000,2314,724,826,1],[2,15,3000000,2278,1206,1662,0],[3,5,4400000,2274,1746,2199,0],[4,1,12000000,2901,4136,4136,1]],"the-cove-oct-2026.pdf","Completed"],
    ["The Cove II",25.201521,55.343195,23,83,2377,[[1,22,1670000,2156,734,807,0],[2,40,2900000,2318,1106,1784,0],[3,19,4650000,2753,1562,3315,0],[4,2,14000000,2413,4951,6927,1]],"the-cove-ii-oct-2026.pdf","100% construction, June 2026"],
    ["The Grand at Dubai Creek Harbour",25.207364,55.342529,62,69,2663,[[1,18,2290000,2861,791,805,0],[2,42,3330000,2503,124,2996,0],[3,8,5550000,2994,1829,2278,0],[4,1,10000000,3164,3161,3161,1]],"the-grand-at-dubai-creek-harbour-oct-2026.pdf","Completed"],
  ]};
Object.assign(SRCS,{
  cifs:['Creek Island register, 2 Dec 2026: January–October 2026 registered sales by bedroom, 22 island projects, from each project\'s fact sheet (October 2026, DLD-based medians)','https://www.dubaicreekbroker.com/assets/docs/factsheets/creek-waters-2-oct-2026.pdf'],
  cidxb:['DXB Interact project profiles: Creek Waters and Creek Waters 2, trailing 12 months, looked up 1 Dec 2026','https://dxbinteract.com/']});
const ciGet=n=>CI.p.find(x=>x[0]===n);
const ciBeds=(n,b)=>{const x=ciGet(n);return x?x[6].find(r=>r[0]===b):null};   // [beds, sales, median AED, AED/ft², min ft², max ft², small sample]
// short names for the map's chips and the lists
const CISN={'Dubai Creek Residences North':'DCR North','Dubai Creek Residences South':'DCR South','The Grand at Dubai Creek Harbour':'The Grand',
  'Palace Residences North':'Palace Res. North','Address Harbour Point':'Address H. Point','Creek Palace Residences':'Creek Palace','Dubai Creek Gate':'Creek Gate'};
