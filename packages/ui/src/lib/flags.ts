/**
 * Country flags as compact drawing instructions, rendered to inline SVG by
 * CountryFlag. Every flag here was drawn by hand for Kairos on a 24 × 18
 * grid (4:3): stripes, crosses and proportions follow the official
 * construction sheets, emblems and coats of arms are reduced to simple
 * recognisable shapes. No third-party artwork is copied. National flags
 * themselves are generally not subject to copyright; this geometry ships
 * under the Kairos licence (MIT).
 *
 * Flag colours are literal values on purpose: a flag is an image, not
 * theme chrome, and must look the same in light and dark.
 *
 * Instruction set, one per `;`:
 *   h c c c          horizontal stripes, top to bottom (`c*2` = double weight)
 *   v c c c          vertical stripes, hoist to fly
 *   r x y w h c      rectangle
 *   c cx cy r c      circle
 *   o cx cy r c w    ring (stroked circle)
 *   s cx cy r c [deg]  five-point star, point up, rotated
 *   z cx cy R n r c  n stars on a circle of radius R
 *   g x y w h cols rows r c   grid of dots (US-style star field)
 *   p c x,y x,y …    polygon
 *   d c PATH         filled path
 *   L c w PATH       stroked path
 *   l c w x,y x,y    line
 *   x c cx cy t      cross through (cx, cy), bars t thick
 *   m cx cy R r d deg c   crescent: circle R minus circle r offset d, opening at deg (0 = towards the fly)
 *   j x y w h        Union Jack in the box
 *   e bg [badge]     British ensign: bg field, Union Jack canton, badge disc
 *   =XX              same flag as XX
 * Prefixes set how the drawing is cropped to other ratios (see CountryFlag):
 *   `<` keep the hoist (left edge) when cropping the sides
 *   `^` keep the top when cropping top and bottom (cantons, top-hoist stars)
 *   `!` never crop: letterbox instead (non-rectangular flags)
 */

const PALETTE: Record<string, string> = {
  w: "#ffffff",
  k: "#000000",
  r: "#da291c",
  R: "#b22234",
  b: "#0052b4",
  n: "#012169",
  l: "#4aadd6",
  g: "#009b3a",
  y: "#ffce00",
  o: "#ff8200",
};

const UK_RED = "#c8102e";

// prettier-ignore
const FLAGS: Record<string, string> = {
  AD: "v #10069f y*1.15 #d50032;c 12 9 2.1 #c7b37f;r 11.2 7.6 1.6 2.6 #d50032",
  AE: "<h #00732f w k;r 0 0 6 18 #ff0000",
  AF: "v k #be0000 #007a36;o 12 9 2.6 w .7",
  AG: "h #ce1126;p k 0,0 24,0 12,18;c 12 8 3 #fcd116;p #0072c6 5.33,8 18.67,8 16,12 8,12;p w 8,12 16,12 12,18",
  AI: "e n w",
  AL: "h #e41e20;p k 12,4 14,6 17,4.6 16.2,7.6 18.4,9.8 14.4,10.6 13,14 12,12.8 11,14 9.6,10.6 5.6,9.8 7.8,7.6 7,4.6 10,6",
  AM: "h #d90012 #0033a0 #f2a800",
  AO: "h #cc092f k;o 12 9 3.1 #ffcb00 .9;s 13.2 7.6 1 #ffcb00;l #ffcb00 .8 10,11 14,7",
  AQ: "h #3a7dce;d w M8,6 Q11,4 13.5,5.5 Q17,5 16.5,8.5 Q17.5,12 13.5,12.5 Q10,13.5 8.5,11 Q6.5,9 8,6Z",
  AR: "h #74acdf w #74acdf;c 12 9 1.7 #f6b40e",
  AS: "h #00205b;p w 24,0 24,18 0,9;p #bf0d3e 24,1.6 24,16.4 3.4,9;c 17 9 1.6 #f2c75c",
  AT: "h #c8102e w #c8102e",
  AU: "<^h n;j 0 0 12 9;s 6 13.5 2 w;s 18 3.6 .9 w;s 15 7.6 .9 w;s 21 6.8 .9 w;s 18 14.4 1 w;s 19.6 10.2 .5 w",
  AW: "h #418fde;r 0 11.4 24 1 #fbe122;r 0 13.4 24 1 #fbe122;s 4 4 2.2 w;s 4 4 1.6 #ef3340",
  AX: "h #0053a5;x #ffce00 8.7 9 5;x #d21034 8.7 9 2.2",
  AZ: "h #0092bc #e4002b #00af66;m 11.6 9 2.3 1.9 .7 0 w;s 14.2 9 .9 w",
  BA: "<h #002395;p #fecb00 6,0 18,0 18,18;s 4.2 1.2 .8 w;s 6.2 4 .8 w;s 8.2 6.8 .8 w;s 10.2 9.6 .8 w;s 12.2 12.4 .8 w;s 14.2 15.2 .8 w",
  BB: "v #00267f #ffc726 #00267f;r 11.5 5 1 9 k;p k 9,5 10,5 10,9 14,9 14,5 15,5 15,10 9,10",
  BD: "h #006a4e;c 10.8 9 4.5 #f42a41",
  BE: "v k #fdda24 #ef3340",
  BF: "h #ef2b2d #009e49;s 12 9 2.6 #fcd116",
  BG: "h w #00966e #d62612",
  BH: "<h #ce1126;p w 0,0 7,0 9,1 7,2 9,3 7,4 9,5 7,6 9,7 7,8 9,9 7,10 9,11 7,12 9,13 7,14 9,15 7,16 9,17 7,18 0,18",
  BI: "h #ce1126;p #1eb53a 0,0 12,9 0,18;p #1eb53a 24,0 12,9 24,18;l w 2.4 0,0 24,18;l w 2.4 24,0 0,18;c 12 9 4 w;s 12 7.6 .9 #ce1126;s 10.7 10 .9 #ce1126;s 13.3 10 .9 #ce1126",
  BJ: "<h #fcd116 #e8112d;r 0 0 9.6 18 #008751",
  BL: "=FR",
  BM: "e #c8102e w",
  BN: "h #f7e017;p w 0,2 24,11 24,14 0,5;p k 0,5 24,14 24,17 0,8;c 12 9 2.6 #cf1126",
  BO: "h #d52b1e #f9e300 #007934",
  BQ: "=NL",
  BR: "h #009b3a;p #fedf00 2,9 12,2 22,9 12,16;c 12 9 4 #002776;L w .7 M8.1,8.2 Q12,7 15.9,9.6",
  BS: "<h #00778b #ffc72c #00778b;p k 0,0 10,9 0,18",
  BT: "h #ff4e12;p #ffd520 0,0 24,0 0,18;d w M7,12 Q10,7 14,8 Q17,9 16,6 Q19,8 17,10.5 Q13,10 11,12.5Z",
  BV: "=NO",
  BW: "h #6da9d2;r 0 7.2 24 3.6 w;r 0 7.8 24 2.4 k",
  BY: "h #c8313e*2 #4aa657*1;r 0 0 3.4 18 w;L #c8313e .8 M1.7,0 l1,1.5 -1,1.5 -1,-1.5Z M1.7,4.5 l1,1.5 -1,1.5 -1,-1.5Z M1.7,9 l1,1.5 -1,1.5 -1,-1.5Z M1.7,13.5 l1,1.5 -1,1.5 -1,-1.5Z",
  BZ: "h #ce1126*1 #003f87*8 #ce1126*1;c 12 9 4.4 w;o 12 9 3.8 #007a3d .6;c 12 9 1.6 #8ab4e8",
  CA: "<v #d52b1e w*2 #d52b1e;p #d52b1e 12,3.5 13,5.5 14.2,5 13.8,8 15.5,6.5 16,7.5 17.5,7.2 16.8,9 17.5,9.6 14.8,11.8 15,12.6 12.3,12.3 12.3,14.5 11.7,14.5 11.7,12.3 9,12.6 9.2,11.8 6.5,9.6 7.2,9 6.5,7.2 8,7.5 8.5,6.5 10.2,8 9.8,5 11,5.5",
  CC: "h #008000;s 20 3 1 #ffe000;s 17 8.6 1 #ffe000;s 21.4 9.2 .6 #ffe000;s 19.6 14.6 1 #ffe000;c 6 6 2.6 #ffe000;c 6 6 1.8 #008000;m 12 9 2 1.7 .8 0 #ffe000",
  CD: "h #007fff;l #f7d618 5.4 0,18 24,0;l #ce1021 3.4 0,18 24,0;s 4 4 2.4 #f7d618",
  CF: "h #003082 w #289728 #ffce00;r 10 0 4 18 #d21034;s 3 2.2 1.6 #ffce00",
  CG: "h #dc241f;p #fbde4a 0,0 24,0 8,18 0,18;p #009543 0,0 16,0 0,18",
  CH: "h #da291c;r 10.25 3.375 3.5 11.25 w;r 6.375 7.25 11.25 3.5 w",
  CI: "v #f77f00 w #009e60",
  CK: "<^h #00247d;j 0 0 12 9;z 18 9.6 3.6 15 .55 w",
  CL: "<^h w #d52b1e;r 0 0 8 9 #0039a6;s 4 4.5 1.9 w",
  CM: "v #007a5e #ce1126 #fcd116;s 12 9 2 #fcd116",
  CN: "<^h #ee1c25;s 4 4.5 2.7 #ffff00;s 8 1.8 .9 #ffff00 20;s 9.6 3.6 .9 #ffff00 45;s 9.6 6.3 .9 #ffff00 0;s 8 8.1 .9 #ffff00 20",
  CO: "h #fcd116*2 #003893 #ce1126",
  CR: "h #002b7f w #ce1126*2 w #002b7f",
  CU: "<h #002a8f w #002a8f w #002a8f;p #cf142b 0,0 15.6,9 0,18;s 5 9 2.3 w",
  CV: "h #003893*6 w*1 #cf2027*1 w*1 #003893*3;z 9 11 4 10 .6 #f7d116",
  CW: "h #002b7f*5 #f9e814*1 #002b7f*2;s 3.5 3 1.1 w;s 6 5.4 1.5 w",
  CX: "h #0021ad;p #1c8a42 0,0 24,0 24,18;c 12 9 3 #ffc639;s 3 4 .8 w;s 6 8 .8 w;s 3 13 .8 w;s 8 12.4 .6 w",
  CY: "h w;p #d57800 6.5,8 9.5,6.6 14,6 18.2,5 16.6,7.2 14,8.8 12,9.8 8.6,9.6;L #4e5b31 .8 M8.6,12.2 Q12,14.6 15.4,12.2",
  CZ: "<h w #d7141a;p #11457e 0,0 12,9 0,18",
  DE: "h k #dd0000 #ffce00",
  DJ: "<h #6ab2e7 #12ad2b;p w 0,0 12,9 0,18;s 4.6 9 1.6 #d7141a",
  DK: "h #c8102e;x w 9 9 2.4",
  DM: "h #006b3f;x #fcd116 12 9 2.4;x k 12 9 1.6;x w 12 9 .8;c 12 9 3.4 #d41c30;z 12 9 2.7 10 .4 #009e49",
  DO: "h #002d62;r 12 0 12 9 #ce1126;r 0 9 12 9 #ce1126;x w 12 9 3;c 12 9 1.3 #00843d",
  DZ: "v #006233 w;m 12.6 9 4.4 3.6 1.3 0 #d21034;s 14.3 9 1.6 #d21034 -90",
  EC: "h #ffdd00*2 #034ea2 #ed1c24;c 12 9 2.2 #8c6239;c 12 8.6 1.2 #6fb6e8",
  EE: "h #0072ce k w",
  EG: "h #ce1126 w k;d #c09300 M11,7.4 h2 l.6,3.2 h-3.2Z",
  EH: "<h k w #007a3d;p #c4111b 0,0 9,9 0,18;m 12.6 9 2.2 1.9 .9 0 #c4111b;s 13.9 9 1 #c4111b -90",
  ER: "<h #12ad2b #4189dd;p #ea0437 0,0 24,9 0,18;o 6 9 3 #ffc726 .7;l #ffc726 .5 6,6.4 6,12",
  ES: "h #aa151b #f1bf00*2 #aa151b;r 5.4 6.4 3.2 4.6 #ad1519;r 5.4 6.4 3.2 1.6 #c8b100;r 4.6 6.4 .6 4.6 #c8b100;r 8.6 6.4 .6 4.6 #c8b100",
  ET: "h #078930 #fcdd09 #da121a;c 12 9 3.2 #0f47af;s 12 9 2.1 #fcdd09",
  EU: "h #003399;z 12 9 6 12 .9 #ffcc00",
  FI: "h w;x #002f6c 8.7 9 4.9",
  FJ: "e #68bfe5 w",
  FK: "e n w",
  FM: "h #75b2dd;s 12 4.4 1.4 w;s 12 13.6 1.4 w;s 7.4 9 1.4 w;s 16.6 9 1.4 w",
  FO: "h w;x #0065bd 8.7 9 4.5;x #ef303e 8.7 9 2.2",
  FR: "v #002654 w #ed2939",
  GA: "h #009e60 #fcd116 #3a75c4",
  GB: "j 0 0 24 18",
  GD: "h #ce1126;r 2 2 20 14 #007a5e;p #fcd116 2,2 22,2 12,9;p #fcd116 2,16 22,16 12,9;c 12 9 2 #ce1126;s 12 9 1.2 #fcd116;s 6 1 .7 #fcd116;s 12 1 .7 #fcd116;s 18 1 .7 #fcd116;s 6 17 .7 #fcd116;s 12 17 .7 #fcd116;s 18 17 .7 #fcd116",
  GE: "h w;x #ff0000 12 9 3;x #ff0000 5.3 4.2 .9;x #ff0000 18.7 4.2 .9;x #ff0000 5.3 13.8 .9;x #ff0000 18.7 13.8 .9;r 0 0 3.4 18 w;r 7.2 0 1.8 7.5 w;r 7.2 10.5 1.8 7.5 w;r 15 0 1.8 7.5 w;r 15 10.5 1.8 7.5 w;r 20.6 0 3.4 18 w;r 0 0 24 2.3 w;r 0 15.7 24 2.3 w;r 0 6.1 9 1.4 w;r 15 6.1 9 1.4 w;r 0 10.5 9 1.4 w;r 15 10.5 9 1.4 w",
  GF: "=FR",
  GG: "h w;x #e8112d 12 9 4.4;x #f9dd16 12 9 1.4",
  GH: "h #ce1126 #fcd116 #006b3f;s 12 9 2.6 k",
  GI: "h w*2 #da000c*1;r 8.6 4 6.8 6 #da000c;r 10.6 2.4 2.8 2.2 #da000c;r 11.6 12.4 .8 3.4 #f8d80f",
  GL: "h w #d00c33;d #d00c33 M4.5,9 A4.5,4.5 0 0,1 13.5,9Z;d w M4.5,9 A4.5,4.5 0 0,0 13.5,9Z",
  GM: "h #ce1126*6 w*1 #0c1c8c*4 w*1 #3a7728*6",
  GN: "v #ce1126 #fcd116 #009460",
  GP: "=FR",
  GQ: "h #3e9a00 w #e32118;p #0073ce 0,0 7,9 0,18;r 11 7 2 3.2 #8a8a8a",
  GR: "<^h #0d5eaf w #0d5eaf w #0d5eaf w #0d5eaf w #0d5eaf;r 0 0 10 10 #0d5eaf;r 4 0 2 10 w;r 0 4 10 2 w",
  GS: "e n w",
  GT: "v #4997d0 w #4997d0;o 12 9 2 #6c9e4a .6;c 12 9 1 #d9c37a",
  GU: "h #c62139;r .9 .9 22.2 16.2 #00297b;d #8fc2e8 M12,3.6 Q16,9 12,14.4 Q8,9 12,3.6Z;d #e2c05a M10.6,11.6 h2.8 l-.6,1.6 h-1.6Z",
  GW: "<h #fcd116 #009e49;r 0 0 8 18 #ce1126;s 4 9 2 k",
  GY: "<h #009e49;p w 0,0 24,9 0,18;p #fcd116 0,.9 22,9 0,17.1;p k 0,0 12,9 0,18;p #ce1126 0,1.3 10.4,9 0,16.7",
  HK: "h #de2910;s 12 9 4.3 w;c 12 9 1.1 #de2910;z 12 9 2.4 5 .35 #de2910",
  HM: "=AU",
  HN: "h #0073cf w #0073cf;s 12 9 .8 #0073cf;s 9 7.6 .8 #0073cf;s 15 7.6 .8 #0073cf;s 9 10.4 .8 #0073cf;s 15 10.4 .8 #0073cf",
  HR: "h #ff0000 w #171796;r 10 4.8 4 6 w;r 10 4.8 1 1 #ff0000;r 12 4.8 1 1 #ff0000;r 11 5.8 1 1 #ff0000;r 13 5.8 1 1 #ff0000;r 10 6.8 1 1 #ff0000;r 12 6.8 1 1 #ff0000;r 11 7.8 1 1 #ff0000;r 13 7.8 1 1 #ff0000;r 10 8.8 1 1 #ff0000;r 12 8.8 1 1 #ff0000;r 11 9.8 1 1 #ff0000;r 13 9.8 1 1 #ff0000;r 10 3.6 4 1 #3c7ad6",
  HT: "h #00209f #d21034;r 9 6.5 6 5 w;c 12 9 1.4 #016a16",
  HU: "h #ce2939 w #477050",
  ID: "h #ce1126 w",
  IE: "v #169b62 w #ff883e",
  IL: "h w;r 0 2 24 2.6 #0038b8;r 0 13.4 24 2.6 #0038b8;L #0038b8 .7 M12,5.6 L15.2,11 L8.8,11Z;L #0038b8 .7 M12,12.4 L8.8,7 L15.2,7Z",
  IM: "h #cf1020;L w 1 M12,9 L12,4.5 L14,4 M12,9 L8.1,11.25 L7,9.5 M12,9 L15.9,11.25 L15.6,13.3",
  IN: "h #ff9933 w #138808;o 12 9 2 #000080 .4;c 12 9 .5 #000080",
  IO: "<^h w #003c71 w #003c71 w #003c71 w #003c71 w #003c71;j 0 0 12 9;d #006c3c M17.4,8 l1,6 l1,-6Z",
  IQ: "h #ce1126 w k;L #007a3d .7 M8.4,10.4 h7.2 M9.6,8 v2.4 M12,8 v2.4 M14.4,8 v2.4",
  IR: "h #239f40 w #da0000;o 12 9 1.4 #da0000 .5",
  IS: "h #02529c;x w 8.7 9 4;x #dc1e35 8.7 9 2",
  IT: "v #009246 w #ce2b37",
  JE: "h w;l #df112d 2 0,0 24,18;l #df112d 2 24,0 0,18;d #df112d M10.5,2.4 h3 v2.6 q-1.5,1.2 -3,0Z;c 12 1.6 .6 #fcdd09",
  JM: "h #009b3a;p k 0,0 12,9 0,18;p k 24,0 12,9 24,18;l #fed100 2.4 0,0 24,18;l #fed100 2.4 24,0 0,18",
  JO: "<h k w #007a3d;p #ce1126 0,0 12,9 0,18;s 4 9 1.4 w",
  JP: "h w;c 12 9 5.4 #bc002d",
  KE: "h k*6 w*1 #bb0000*4 w*1 #006600*6;d #bb0000 M12,3 Q15.2,9 12,15 Q8.8,9 12,3Z;d k M12,3 Q10.2,6 10.1,8 h3.8 Q13.8,6 12,3Z;d k M10.1,10 Q10.2,12 12,15 Q13.8,12 13.9,10Z;c 12 9 .6 w",
  KG: "h #e8112d;c 12 9 3.6 #ffef00;c 12 9 2.3 #e8112d;o 12 9 1.6 #ffef00 .4",
  KH: "h #032ea1*1 #e00025*2 #032ea1*1;p w 8,12 16,12 15,10 14,10 13.5,7 12,5.5 10.5,7 10,10 9,10",
  KI: "h #ce1126*9 #003f87*9;r 0 10.6 24 1 w;r 0 13.6 24 1 w;r 0 16.6 24 1 w;d #fcd116 M7,9.4 A5,5 0 0,1 17,9.4Z;L #fcd116 .8 M8,4.4 Q12,2.6 16,4.4",
  KM: "<h #ffc61e w #ce1126 #3a75c4;p #3d8e33 0,0 10,9 0,18;m 3.6 9 3 2.6 1.3 0 w;s 4.6 7 .4 w;s 5.1 8.3 .4 w;s 5.1 9.7 .4 w;s 4.6 11 .4 w",
  KN: "h #009e49;p #ce1126 24,0 24,18 0,18;l #fcd116 6 0,18 24,0;l k 4 0,18 24,0;s 9 11 1.1 w;s 15 7 1.1 w",
  KP: "h #024fa2*6 w*1 #ed1c27*22 w*1 #024fa2*6;c 8 9 3.3 w;s 8 9 3.1 #ed1c27",
  KR: "h w;c 12 9 4.4 #cd2e3a;d #0047a0 M7.6,9 A4.4,4.4 0 0,0 16.4,9 A2.2,2.2 0 0,0 12,9 A2.2,2.2 0 0,1 7.6,9Z;l k .6 2.4,3.4 4.8,1.6;l k .6 3,4.2 5.4,2.4;l k .6 3.6,5 6,3.2;l k .6 21.6,3.4 19.2,1.6;l k .6 21,4.2 18.6,2.4;l k .6 20.4,5 18,3.2;l k .6 2.4,14.6 4.8,16.4;l k .6 3,13.8 5.4,15.6;l k .6 3.6,13 6,14.8;l k .6 21.6,14.6 19.2,16.4;l k .6 21,13.8 18.6,15.6;l k .6 20.4,13 18,14.8",
  KW: "<h #007a3d w #ce1126;p k 0,0 6,6 6,12 0,18",
  KY: "e n w",
  KZ: "h #00afca;c 12 8 3 #fec50c;L #fec50c .7 M8,12.4 Q12,14.6 16,12.4;r 1.6 0 1 18 #fec50c",
  LA: "h #ce1126*1 #002868*2 #ce1126*1;c 12 9 3 w",
  LB: "h #ed1c24*1 w*2 #ed1c24*1;p #00a650 12,4.6 16,12.4 8,12.4;r 11.6 12.4 .8 1.2 #00a650",
  LC: "h #65cfff;p w 12,3 16.5,15 7.5,15;p k 12,4.6 15.5,15 8.5,15;p #fcd116 12,10 16.5,15 7.5,15",
  LI: "h #002b7f #ce1126;d #ffd83d M4,6 h4 l-.4,-2.4 -1,1.2 -.6,-1.6 -.6,1.6 -1,-1.2Z",
  LK: "h #ffb700;r 1 1 4 16 #005f56;r 5 1 4 16 #ff5b00;r 10 1 13 16 #8d153a;p #ffb700 13.4,7 20,7 19.2,12 14.2,12",
  LR: "<^h #bf0a30 w #bf0a30 w #bf0a30 w #bf0a30 w #bf0a30 w #bf0a30;r 0 0 8.2 8.2 #002868;s 4.1 4.1 2.6 w",
  LS: "h #00209f w*2 #009543;d k M10.2,10.6 l1.8,-4 1.8,4Z",
  LT: "h #fdb913 #006a44 #c1272d",
  LU: "h #ed2939 w #00a1de",
  LV: "h #9e3039*2 w*1 #9e3039*2",
  LY: "h #e70013*1 k*2 #239e46*1;m 11.6 9 2.2 1.8 .9 0 w;s 13.4 9 .9 w -90",
  MA: "h #c1272d;L #006233 .6 M12,5.2 L14.3,12.2 L8.3,7.9 L15.7,7.9 L9.7,12.2Z",
  MC: "h #ce1126 w",
  MD: "v #0046ae #ffd200 #cc092f;d #b07e3e M10.4,6.6 h3.2 v3 q-1.6,1.8 -3.2,0Z",
  ME: "h #d3ae3b;r .9 .9 22.2 16.2 #c40308;c 12 9 2.8 #d3ae3b",
  MF: "=FR",
  MG: "<h #fc3d32 #007e3a;r 0 0 8 18 w",
  MH: "h #003893;l #dd7500 1.4 0,16.2 24,1.6;l w 1.4 0,17.6 24,4.2;s 5 5 2.2 w",
  MK: "h #d20000;l #ffe600 3 0,0 24,18;l #ffe600 3 24,0 0,18;l #ffe600 3 12,0 12,18;l #ffe600 3 0,9 24,9;c 12 9 2.6 #d20000;c 12 9 2 #ffe600",
  ML: "v #14b53a #fcd116 #ce1126",
  MM: "h #fecb00 #34b233 #ea2839;s 12 9.8 5 w",
  MN: "v #c4272f #015197 #c4272f;c 4 5.6 1 #f9cf02;r 3 7.6 2 6 #f9cf02",
  MO: "h #00785e;d w M8,11.6 Q12,7.6 16,11.6Z;s 12 4.4 1.2 #fbd116;s 9 5.4 .6 #fbd116;s 15 5.4 .6 #fbd116;r 8 12.4 8 .5 w;r 9 13.4 6 .5 w",
  MP: "h #0071bc;o 12 9 4.2 #6a7d3e .8;r 11 5.6 2 6.8 #a9a9a9;s 12 9 1.6 w",
  MQ: "=FR",
  MR: "h #d01c1f*1 #00a95c*5 #d01c1f*1;m 12 9 3.8 3.4 1.6 -90 #ffd700;s 12 6.6 1.2 #ffd700",
  MS: "e n w",
  MT: "v w #cf142b;r 3 1.2 1 3.2 #b6b6b6;r 1.9 2.3 3.2 1 #b6b6b6",
  MU: "h #ea2839 #1a206d #ffd500 #00a551",
  MV: "h #d21034;r 4 3 16 12 #007e3a;m 11.4 9 3.4 3 1.3 0 w",
  MW: "h k #ce1126 #339e35;d #ce1126 M8,6 A4,4 0 0,1 16,6Z",
  MX: "v #006847 w #ce1126;c 12 9 2 #8c5a2e;L #006847 .5 M10,10.6 Q12,12 14,10.6",
  MY: "<^h #cc0001 w #cc0001 w #cc0001 w #cc0001 w #cc0001 w #cc0001 w #cc0001 w;r 0 0 12 10.3 #010066;m 5 5.15 3.6 3 1.4 0 #ffcc00;s 9.4 5.15 1.8 #ffcc00",
  MZ: "<h #009a44*6 w*.6 k*5 w*.6 #fce100*6;p #e21b1c 0,0 10,9 0,18;s 4 9 2.2 #fce100",
  NA: "h #003580;p #009543 24,0 24,18 0,18;l w 5 0,18 24,0;l #d21034 3.4 0,18 24,0;c 5 4.5 1.8 #ffce00",
  NC: "h #0035ad #ed4135 #007a3d;c 9 9 6 #fae600;d k M8.2,4.5 h1.6 v9 h-1.6Z",
  NE: "h #e05206 w #0db02b;c 12 9 2 #e05206",
  NF: "v #007a3d w*1.3 #007a3d;p #007a3d 12,4 15,13 9,13",
  NG: "v #008751 w #008751",
  NI: "h #0067c6 w #0067c6;p #2b7cd3 12,7 14,10.5 10,10.5;o 12 9 2 #c9a33e .3",
  NL: "h #ae1c28 w #21468b",
  NO: "h #ba0c2f;x w 8.7 9 4;x #00205b 8.7 9 2",
  NP: "!p #003893 4.6,0 19.2,8.6 9.6,8.6 19.2,18 4.6,18;p #dc143c 5.6,1.7 16.2,7.9 7.6,7.9 16.2,17.2 5.6,17.2;m 8.6 5.6 1.6 1.3 .7 90 w;s 8.6 13 1.5 w",
  NR: "h #002b7f*8 #ffc61e*1 #002b7f*8;s 6 13.4 1.6 w",
  NU: "<^h #fedd00;j 0 0 12 9;c 6 4.5 1.4 #012169;s 6 4.5 1 #fedd00",
  NZ: "<^h #012169;j 0 0 12 9;s 18 3.8 1.2 w;s 18 3.8 .9 #c8102e;s 15.6 7.8 1.2 w;s 15.6 7.8 .9 #c8102e;s 20.6 7.2 1.1 w;s 20.6 7.2 .8 #c8102e;s 18 14 1.3 w;s 18 14 1 #c8102e",
  OM: "<h w #db161b #008000;r 0 0 7 18 #db161b;L w .5 M1.6,1.6 l2,2 M3.6,1.6 l-2,2 M2.6,1 v3",
  PA: "<h w;r 12 0 12 9 #da121a;r 0 9 12 9 #072357;s 6 4.5 1.8 #072357;s 18 13.5 1.8 #da121a",
  PE: "v #d91023 w #d91023",
  PF: "h #ce1126*1 w*2 #ce1126*1;c 12 9 3 #ffce00;r 9 9.2 6 1.4 #083d9c",
  PG: "h #ce1126;p k 0,0 24,18 0,18;s 7 11 1 w;s 5 13.4 1 w;s 9 13.4 1 w;s 7 16 1 w;s 7.4 14 .5 w;d #fcd116 M14,6 Q17,2 20,4 Q17,5 18,8 Q16,6 14,6Z",
  PH: "<h #0038a8 #ce1126;p w 0,0 15.6,9 0,18;c 5 9 1.6 #fcd116;s 1.6 2 .6 #fcd116;s 1.6 16 .6 #fcd116;s 12.4 9 .6 #fcd116 90",
  PK: "h w;r 6 0 18 18 #01411c;m 14.8 9.4 4.4 3.9 1.5 -45 w;s 17.4 6.6 1.4 w 15",
  PL: "h w #dc143c",
  PM: "=FR",
  PN: "e n w",
  PR: "<h #e92228 w #e92228 w #e92228;p #0050f0 0,0 15.6,9 0,18;s 5 9 2 w",
  PS: "<h k w #009639;p #ed2e38 0,0 12,9 0,18",
  PT: "v #006600*2 #ff0000*3;c 9.6 9 3.3 #ffff00;r 8.1 7 3 3.8 #ff0000;r 8.6 7.5 2 2.8 w",
  PW: "h #4aadd6;c 10.5 9 4.8 #ffde00",
  PY: "h #d52b1e w #0038a8;o 12 9 1.6 #0038a8 .4",
  QA: "<h #8d1b3d;r 0 0 8 18 w;p w 8,0 10,1 8,2 10,3 8,4 10,5 8,6 10,7 8,8 10,9 8,10 10,11 8,12 10,13 8,14 10,15 8,16 10,17 8,18",
  RE: "=FR",
  RO: "v #002b7f #fcd116 #ce1126",
  RS: "h #c6363c #0c4076 w;r 6 5.2 3.6 5.6 #c6363c;r 6 5.2 3.6 1.2 #edb92e",
  RU: "h w #0039a6 #d52b1e",
  RW: "h #00a1de*2 #fad201*1 #20603d*1;c 19 4.4 2 #e5be01",
  SA: "h #006c35;L w 1 M6.4,7 h11.2;L w .5 M7,11 h10 M15.6,10.4 l1.4,.6",
  SB: "h #0051ba;p #215b33 0,18 24,0 24,18;l #fcd116 1.4 0,18 24,0;s 3 2.4 .9 w;s 7 2.4 .9 w;s 5 4.4 .9 w;s 3 6.4 .9 w;s 7 6.4 .9 w",
  SC: "<p #003f87 0,18 0,0 8,0;p #fcd856 0,18 8,0 16,0;p #d62828 0,18 16,0 24,0 24,6;p w 0,18 24,6 24,12;p #007a3d 0,18 24,12 24,18",
  SD: "<h #d21034 w k;p #007229 0,0 9,9 0,18",
  SE: "h #006aa7;x #fecc00 8.7 9 3",
  SG: "<h #ef3340 w;m 4.6 4.5 3 2.8 1.2 0 w;s 7.6 2.9 .6 w;s 9.2 4.2 .6 w;s 8.6 6.1 .6 w;s 6.6 6.1 .6 w;s 6 4.2 .6 w",
  SH: "e n w",
  SI: "h w #0000ff #ff0000;d #0000ff M5,3 h5 v3.6 q0,3 -2.5,4 q-2.5,-1 -2.5,-4Z;p w 5.6,8.6 6.8,7 7.5,8 8.2,7 9.4,8.6",
  SJ: "=NO",
  SK: "h w #0b4ea2 #ee1c25;d w M5,4.2 h7 v4 q0,4.5 -3.5,6 q-3.5,-1.5 -3.5,-6Z;d #ee1c25 M5.6,4.8 h5.8 v3.4 q0,4 -2.9,5.2 q-2.9,-1.2 -2.9,-5.2Z;r 8.1 5.8 .8 5.6 w;r 6.6 7.2 3.8 .7 w;r 7 8.6 3 .7 w;c 8.5 11.6 1.3 #0b4ea2",
  SL: "h #1eb53a w #0072c6",
  SM: "h w #5eb6e4;c 12 9 2 #f1bf31;c 12 9 1.3 #5eb6e4",
  SN: "v #00853f #fdef42 #e31b23;s 12 9 2 #00853f",
  SO: "h #4189dd;s 12 9 3.6 w",
  SR: "h #377e3f*2 w*1 #b40a2d*4 w*1 #377e3f*2;s 12 9 2.6 #ecc81d",
  SS: "<h k*6 w*1 #da121a*5 w*1 #078930*6;p #0f47af 0,0 10,9 0,18;s 3.6 9 1.8 #fcdd09",
  ST: "<h #12ad2b #ffce00*1.6 #12ad2b;p #d21034 0,0 7,9 0,18;s 11 9 1.5 k;s 17 9 1.5 k",
  SV: "h #0047ab w #0047ab;p #ffcc00 12,7 14,10.6 10,10.6;o 12 9.4 2 #397e3f .4",
  SX: "<h #ed2939 #002868;p w 0,0 12,9 0,18;c 4.4 9 1.6 #f9d90f",
  SY: "h #007a3d w k;s 7.5 9 1.2 #ce1126;s 12 9 1.2 #ce1126;s 16.5 9 1.2 #ce1126",
  SZ: "h #3e5eb9*3 #ffd900*1 #b10c0c*8 #ffd900*1 #3e5eb9*3;d w M6,9 Q12,4 18,9 Q12,14 6,9Z;d k M12,5.25 Q15.6,6.6 18,9 Q15.6,11.4 12,12.75Z",
  TC: "e n w",
  TD: "v #002664 #fecb00 #c60c30",
  TF: "<^h #002395;r 0 0 12 9 w;r .5 .5 3.7 8 #002395;r 7.8 .5 3.7 8 #ed2939;s 18 12 1.2 w;s 14 15 .7 w;s 20 15.6 .7 w;s 16 9 .7 w;s 21 9 .7 w",
  TG: "<^h #006a4e #ffce00 #006a4e #ffce00 #006a4e;r 0 0 10.8 10.8 #d21034;s 5.4 5.4 3 w",
  TH: "h #a51931*1 w*1 #2d2a4a*2 w*1 #a51931*1",
  TJ: "h #cc0000*2 w*3 #006600*2;d #f8c300 M10,10.4 l2,-2 2,2Z;s 9.6 7.4 .4 #f8c300;s 12 6.6 .4 #f8c300;s 14.4 7.4 .4 #f8c300",
  TK: "h #00247d;d #fed100 M4,13 Q14,12 20,4 Q17,11 6,15Z;s 5 5 .8 w;s 8 3 .8 w;s 8 8 .8 w;s 10.6 5.6 .8 w",
  TL: "<h #dc241f;p #ffc726 0,0 12,9 0,18;p k 0,0 8,9 0,18;s 2.8 9 1.6 w -30",
  TM: "<h #00843d;r 4 0 4.5 18 #d22630;c 6.25 4 .7 w;c 6.25 7 .7 w;c 6.25 10 .7 w;c 6.25 13 .7 w;m 11.6 4.6 2 1.7 .8 0 w;s 14 3 .4 w;s 14.4 4.6 .4 w;s 14 6.2 .4 w",
  TN: "h #e70013;c 12 9 4.2 w;m 12 9 3.2 2.6 1 0 #e70013;s 12.9 9 1.5 #e70013 -90",
  TO: "<^h #c10000;r 0 0 10 9 w;r 4 1.5 2 6 #c10000;r 2 3.5 6 2 #c10000",
  TR: "h #e30a17;m 10 9 4.5 3.6 1.2 0 w;s 13.8 9 1.5 w -90",
  TT: "h #da1a35;l w 6.4 0,0 24,18;l k 4.4 0,0 24,18",
  TV: "<^h #5b97b1;j 0 0 12 9;s 15 14 .8 #ffce00;s 17 11 .8 #ffce00;s 19 15 .8 #ffce00;s 20 9 .8 #ffce00;s 22 13 .8 #ffce00;s 21 5 .8 #ffce00;s 22.6 2.6 .8 #ffce00;s 14.4 6 .8 #ffce00;s 16.6 3 .8 #ffce00",
  TW: "<^h #fe0000;r 0 0 12 9 #000095;z 6 4.5 1.9 12 .55 w;c 6 4.5 1.6 w;c 6 4.5 1.25 #000095;c 6 4.5 1 w",
  TZ: "h #1eb53a;p #00a3dd 24,0 24,18 0,18;l #fcd116 5 0,18 24,0;l k 3.2 0,18 24,0",
  UA: "h #0057b7 #ffd700",
  UG: "h k #fcdc04 #d90000 k #fcdc04 #d90000;c 12 9 2.8 w;c 12.2 9.2 1.2 #9ca69c",
  UM: "=US",
  US: "<^h R w R w R w R w R w R w R;r 0 0 9.6 9.69 #3c3b6e;g .8 .8 8 8.1 6 5 .34 w",
  UY: "<^h w #0038a8 w #0038a8 w #0038a8 w #0038a8 w;r 0 0 10 10 w;s 5 5 2.8 #fcd116;c 5 5 1.6 #fcd116",
  UZ: "h #0099b5*10 #ce1126*1 w*10 #ce1126*1 #1eb53a*10;m 3.6 2.9 1.8 1.5 .7 0 w;g 6.2 1.2 5.6 3.6 5 3 .3 w",
  VA: "v #ffe000 w;L #b5a05a .8 M16,6 L20,12 M20,6 L16,12;c 18 9 .9 #b5a05a",
  VC: "v #002674*1 #fcd116*2 #009e60*1;p #009e60 10,6 11.5,9 10,12 8.5,9;p #009e60 14,6 15.5,9 14,12 12.5,9;p #009e60 12,9.6 13.5,12.6 12,15.6 10.5,12.6",
  VE: "h #ffcc00 #00247d #cf142b;s 8.95 9.5 .45 w;s 9.4 8.6 .45 w;s 10.1 7.9 .45 w;s 11 7.4 .45 w;s 13 7.4 .45 w;s 13.9 7.9 .45 w;s 14.6 8.6 .45 w;s 15.05 9.5 .45 w",
  VG: "e n w",
  VI: "h w;d #f4c53d M8,5 L12,13 L16,5 Q12,8 8,5Z;c 12 8 1.4 #0a3b7d",
  VN: "h #da251d;s 12 9 4 #ffff00",
  VU: "<h #d21034 #009543;L k 3.4 M0,1.3 L11,9 L0,16.7 M11,9 H24;L #fdce12 1.4 M0,1.3 L11,9 L0,16.7 M11,9 H24;p k 0,2.6 9,9 0,15.4;o 3.6 9 1.5 #fdce12 .5",
  WF: "<^h #ed2939;r 0 0 12 9 w;r .4 .4 3.7 8.2 #002395;r 7.9 .4 3.7 8.2 #ed2939;l w 1.2 14,10 20,16;l w 1.2 20,10 14,16",
  WS: "<^h #ce1126;r 0 0 12 9 #002b7f;s 6 2 .9 w;s 4 4.5 .9 w;s 8.2 4 .8 w;s 6 7.3 1 w;s 7.3 5.6 .5 w",
  XK: "h #244aa5;d #d0a650 M8.4,7.6 L11,6.6 15,7.2 16,10 13.2,12.4 9.4,11.4Z;s 7 5.4 .7 w;s 8.8 4.2 .7 w;s 10.9 3.5 .7 w;s 13.1 3.5 .7 w;s 15.2 4.2 .7 w;s 17 5.4 .7 w",
  YE: "h #ce1126 w k",
  YT: "=FR",
  ZA: "<h #e03c31 #001489;L w 6 M0,0 L10,9 L0,18 M10,9 H24;L #007a4d 3.6 M0,0 L10,9 L0,18 M10,9 H24;p #ffb612 0,2.6 7.4,9 0,15.4;p k 0,4 5.8,9 0,14",
  ZM: "h #198a00;r 15 7 3 11 #de2010;r 18 7 3 11 k;r 21 7 3 11 #ef7d00;d #ef7d00 M17.6,3.6 Q19.6,1.8 21.6,3.6 Q19.6,3 19.6,5.2Z",
  ZW: "<h #319208 #ffd200 #de2010 k #de2010 #ffd200 #319208;p k 0,0 10.6,9 0,18;p w 0,1 9.4,9 0,17;s 3.6 9 1.8 #de2010",
};

export type FlagNode =
  | { tag: "rect" | "circle" | "polygon" | "path" | "line"; attrs: Record<string, string | number> }
  | { tag: "g"; attrs: Record<string, string | number>; children: FlagNode[] };

export interface FlagDrawing {
  nodes: FlagNode[];
  /** Horizontal focal point for side crops: 0 = hoist, 0.5 = centre. */
  focusX: number;
  /** Vertical focal point for top/bottom crops: 0 = top, 0.5 = centre. */
  focusY: number;
  /** Never crop; letterbox at other ratios. */
  contain: boolean;
}

/** Native size of the drawing grid. */
export const FLAG_GRID = { width: 24, height: 18 } as const;

/** Codes that have a drawing (every ISO 3166-1 alpha-2 code, XK and EU). */
export const FLAG_CODES: readonly string[] = Object.keys(FLAGS);

export function hasFlag(code: string): boolean {
  return code.toUpperCase() in FLAGS;
}

const W = 24;
const H = 18;

const color = (token: string) => PALETTE[token] ?? token;
const num = (s: string | undefined) => Number(s ?? 0);
const round = (n: number) => Math.round(n * 100) / 100;

function starPoints(cx: number, cy: number, r: number, rotate = 0): string {
  const inner = r * 0.382;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const angle = ((-90 + rotate + i * 36) * Math.PI) / 180;
    pts.push(`${round(cx + radius * Math.cos(angle))},${round(cy + radius * Math.sin(angle))}`);
  }
  return pts.join(" ");
}

function stripes(tokens: string[], vertical: boolean): FlagNode[] {
  const parts = tokens.map((t) => {
    const [c, w] = t.split("*");
    return { fill: color(c!), weight: w ? Number(w) : 1 };
  });
  const total = parts.reduce((sum, p) => sum + p.weight, 0);
  const size = vertical ? W : H;
  let at = 0;
  return parts.map((p) => {
    const length = (p.weight / total) * size;
    // overlap by a hair so anti-aliasing never shows a seam
    const node: FlagNode = {
      tag: "rect",
      attrs: vertical
        ? { x: round(at), y: 0, width: round(length + 0.05), height: H, fill: p.fill }
        : { x: 0, y: round(at), width: W, height: round(length + 0.05), fill: p.fill },
    };
    at += length;
    return node;
  });
}

function unionJack(x: number, y: number, w: number, h: number): FlagNode {
  const poly = (points: string, fill: string): FlagNode => ({ tag: "polygon", attrs: { points, fill } });
  // A group, not a nested <svg>: icon hosts size every descendant svg, which would squash it.
  // Diagonals are polygons clipped to the box by construction, so nothing spills past the canton.
  return {
    tag: "g",
    attrs: { transform: `translate(${x} ${y}) scale(${round(w / 60)} ${round(h / 30)})` },
    children: [
      { tag: "rect", attrs: { width: 60, height: 30, fill: "#012169" } },
      poly("0,0 6.71,0 60,26.65 60,30 53.29,30 0,3.35", "#ffffff"),
      poly("60,0 53.29,0 0,26.65 0,30 6.71,30 60,3.35", "#ffffff"),
      poly("0,0 2.24,0 60,28.88 60,30 57.76,30 0,1.12", UK_RED),
      poly("60,0 57.76,0 0,28.88 0,30 2.24,30 60,1.12", UK_RED),
      { tag: "rect", attrs: { x: 25, width: 10, height: 30, fill: "#ffffff" } },
      { tag: "rect", attrs: { y: 10, width: 60, height: 10, fill: "#ffffff" } },
      { tag: "rect", attrs: { x: 27, width: 6, height: 30, fill: UK_RED } },
      { tag: "rect", attrs: { y: 12, width: 60, height: 6, fill: UK_RED } },
    ],
  };
}

function crescent(cx: number, cy: number, R: number, r: number, d: number, deg: number, fill: string): FlagNode {
  // Intersection of the outer circle and the offset inner one, in local coordinates.
  const ix = (d * d + R * R - r * r) / (2 * d);
  const iy = Math.sqrt(Math.max(R * R - ix * ix, 0));
  const top = `${round(cx + ix)},${round(cy - iy)}`;
  const bottom = `${round(cx + ix)},${round(cy + iy)}`;
  return {
    tag: "path",
    attrs: {
      d: `M${top} A${R},${R} 0 1,0 ${bottom} A${r},${r} 0 0,1 ${top}Z`,
      fill,
      transform: deg ? `rotate(${deg} ${cx} ${cy})` : "",
    },
  };
}

/** Turns a drawing in the instruction set above into nodes. Use it for your own flags: `drawFlag("v #0055a4 w #ef4135")`. */
export function drawFlag(source: string): FlagDrawing {
  return parse(source);
}

function parse(source: string): FlagDrawing {
  let spec = source;
  let hoist = false;
  let top = false;
  let contain = false;
  for (;;) {
    if (spec.startsWith("<")) hoist = true;
    else if (spec.startsWith("^")) top = true;
    else if (spec.startsWith("!")) contain = true;
    else break;
    spec = spec.slice(1);
  }
  if (spec.startsWith("=")) {
    const base = parse(FLAGS[spec.slice(1)] ?? "");
    return { ...base, focusX: hoist ? 0 : base.focusX, focusY: top ? 0 : base.focusY, contain: contain || base.contain };
  }
  const nodes: FlagNode[] = [];
  for (const op of spec.split(";")) {
    const kind = op[0];
    const body = op.slice(1).trim();
    const a = body.split(/\s+/);
    switch (kind) {
      case "h":
      case "v":
        nodes.push(...stripes(a, kind === "v"));
        break;
      case "r":
        nodes.push({ tag: "rect", attrs: { x: num(a[0]), y: num(a[1]), width: num(a[2]), height: num(a[3]), fill: color(a[4]!) } });
        break;
      case "c":
        nodes.push({ tag: "circle", attrs: { cx: num(a[0]), cy: num(a[1]), r: num(a[2]), fill: color(a[3]!) } });
        break;
      case "o":
        nodes.push({ tag: "circle", attrs: { cx: num(a[0]), cy: num(a[1]), r: num(a[2]), fill: "none", stroke: color(a[3]!), "stroke-width": num(a[4]) } });
        break;
      case "s":
        nodes.push({ tag: "polygon", attrs: { points: starPoints(num(a[0]), num(a[1]), num(a[2]), num(a[4])), fill: color(a[3]!) } });
        break;
      case "z": {
        const [cx, cy, R, n, r] = a.slice(0, 5).map(Number) as [number, number, number, number, number];
        for (let i = 0; i < n; i++) {
          const angle = ((-90 + (360 / n) * i) * Math.PI) / 180;
          nodes.push({ tag: "polygon", attrs: { points: starPoints(cx + R * Math.cos(angle), cy + R * Math.sin(angle), r), fill: color(a[5]!) } });
        }
        break;
      }
      case "g": {
        const [x, y, w, h, cols, rows, r] = a.slice(0, 7).map(Number) as [number, number, number, number, number, number, number];
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            nodes.push({
              tag: "circle",
              attrs: { cx: round(x + (cols > 1 ? (w * col) / (cols - 1) : 0)), cy: round(y + (rows > 1 ? (h * row) / (rows - 1) : 0)), r, fill: color(a[7]!) },
            });
          }
        }
        break;
      }
      case "p":
        nodes.push({ tag: "polygon", attrs: { points: a.slice(1).join(" "), fill: color(a[0]!) } });
        break;
      case "d":
        nodes.push({ tag: "path", attrs: { d: a.slice(1).join(" "), fill: color(a[0]!) } });
        break;
      case "L":
        nodes.push({ tag: "path", attrs: { d: a.slice(2).join(" "), fill: "none", stroke: color(a[0]!), "stroke-width": num(a[1]), "stroke-linejoin": "round" } });
        break;
      case "l": {
        const [x1, y1] = a[2]!.split(",").map(Number);
        const [x2, y2] = a[3]!.split(",").map(Number);
        nodes.push({ tag: "line", attrs: { x1: x1!, y1: y1!, x2: x2!, y2: y2!, stroke: color(a[0]!), "stroke-width": num(a[1]) } });
        break;
      }
      case "x": {
        const [cx, cy, t] = [num(a[1]), num(a[2]), num(a[3])];
        const fill = color(a[0]!);
        nodes.push({ tag: "rect", attrs: { x: round(cx - t / 2), y: 0, width: t, height: H, fill } });
        nodes.push({ tag: "rect", attrs: { x: 0, y: round(cy - t / 2), width: W, height: t, fill } });
        break;
      }
      case "m":
        nodes.push(crescent(num(a[0]), num(a[1]), num(a[2]), num(a[3]), num(a[4]), num(a[5]), color(a[6]!)));
        break;
      case "j":
        nodes.push(unionJack(num(a[0]), num(a[1]), num(a[2]), num(a[3])));
        break;
      case "e":
        nodes.push({ tag: "rect", attrs: { width: W, height: H, fill: color(a[0]!) } }, unionJack(0, 0, 12, 9));
        if (a[1]) {
          nodes.push({ tag: "circle", attrs: { cx: 18, cy: 9, r: 3.3, fill: color(a[1]) } });
          nodes.push({ tag: "path", attrs: { d: "M16.2,7.6 h3.6 v1.6 q0,1.8 -1.8,2.6 q-1.8,-0.8 -1.8,-2.6Z", fill: "#4f8a3c" } });
        }
        break;
      default:
        break;
    }
  }
  const ensign = /(^|;)e /.test(spec);
  return { nodes, focusX: hoist || ensign ? 0 : 0.5, focusY: top || ensign ? 0 : 0.5, contain };
}

const cache = new Map<string, FlagDrawing | null>();

/** The drawing for a code, or null when there is none. Parsed once per code. */
export function getFlagDrawing(code: string): FlagDrawing | null {
  if (typeof code !== "string") return null;
  const key = code.toUpperCase();
  if (cache.has(key)) return cache.get(key)!;
  const source = FLAGS[key];
  const drawing = source ? parse(source) : null;
  cache.set(key, drawing);
  return drawing;
}
