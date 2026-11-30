/* Canary Reforged: hand-placed pixel art for the head (one art pixel = 1.5 world units).
   Editable: each string is one row, facing right. Legend:
   K ink  H hair  h hair shade  L hair light  S skin  s skin shade  E iris  e eye light  r blush  m mouth
   Heads are hand-drawn; nothing here is generated. */
(function (g) {
  "use strict";
  const FT = g.FT;
  const HEADS = {
    "side": [
    ".....KKKKKK........",
    "...KKHHHHHHKK......",
    "..KHHLLLHHHHHK.....",
    ".KHHLLHHHHHHHHK....",
    ".KHHHHHHHHHHHHHK...",
    "KHHHHHHHHHHHHHHHK..",
    "KHHHHHHHHHHHHHHHHK.",
    "KHHHHHHHHHHhHHHhHHK",
    "KhHHHHHHHhSShHSShK.",
    "KhHHHHHHhSSSSKKKSK.",
    "KhHHHHHhsSSSSSEeSSK",
    "KhhHHHHhsSSSSSEESK.",
    "KhhHHHhSSSSSSrSSK..",
    ".KhhHhSSSSSSSSSmK..",
    ".KhhhKKsSSSSSSSK...",
    "..KKK..KKKKKKKK...."
    ],
    "focus": [
    ".....KKKKKK........",
    "...KKHHHHHHKK......",
    "..KHHLLLHHHHHK.....",
    ".KHHLLHHHHHHHHK....",
    ".KHHHHHHHHHHHHHK...",
    "KHHHHHHHHHHHHHHHK..",
    "KHHHHHHHHHHHHHHHHK.",
    "KHHHHHHHHHHhHHHhHHK",
    "KhHHHHHHHhSShHSShK.",
    "KhHHHHHHhSSSSSKKSK.",
    "KhHHHHHhsSSSSSKESSK",
    "KhhHHHHhsSSSSSEESK.",
    "KhhHHHhSSSSSSrSSK..",
    ".KhhHhSSSSSSSSSKK..",
    ".KhhhKKsSSSSSSSK...",
    "..KKK..KKKKKKKK...."
    ],
    "hurt": [
    ".....KKKKKK........",
    "...KKHHHHHHKK......",
    "..KHHLLLHHHHHK.....",
    ".KHHLLHHHHHHHHK....",
    ".KHHHHHHHHHHHHHK...",
    "KHHHHHHHHHHHHHHHK..",
    "KHHHHHHHHHHHHHHHHK.",
    "KHHHHHHHHHHhHHHhHHK",
    "KhHHHHHHHhSShHSShK.",
    "KhHHHHHHhSSSSSSSSK.",
    "KhHHHHHhsSSSSSSSSSK",
    "KhhHHHHhsSSSSKKKSK.",
    "KhhHHHhSSSSSSrSSK..",
    ".KhhHhSSSSSSSSKKK..",
    ".KhhhKKsSSSSSSSK...",
    "..KKK..KKKKKKKK...."
    ],
    "smirk": [
    ".....KKKKKK........",
    "...KKHHHHHHKK......",
    "..KHHLLLHHHHHK.....",
    ".KHHLLHHHHHHHHK....",
    ".KHHHHHHHHHHHHHK...",
    "KHHHHHHHHHHHHHHHK..",
    "KHHHHHHHHHHHHHHHHK.",
    "KHHHHHHHHHHhHHHhHHK",
    "KhHHHHHHHhSShHSShK.",
    "KhHHHHHHhSSSSKKKSK.",
    "KhHHHHHhsSSSSSEeSSK",
    "KhhHHHHhsSSSSSEESK.",
    "KhhHHHhSSSSSSrSmK..",
    ".KhhHhSSSSSSSSmSK..",
    ".KhhhKKsSSSSSSSK...",
    "..KKK..KKKKKKKK...."
    ],
    "ko": [
    ".....KKKKKK........",
    "...KKHHHHHHKK......",
    "..KHHLLLHHHHHK.....",
    ".KHHLLHHHHHHHHK....",
    ".KHHHHHHHHHHHHHK...",
    "KHHHHHHHHHHHHHHHK..",
    "KHHHHHHHHHHHHHHHHK.",
    "KHHHHHHHHHHhHHHhHHK",
    "KhHHHHHHHhSShHSShK.",
    "KhHHHHHHhSSSSSSSSK.",
    "KhHHHHHhsSSSSKSKSSK",
    "KhhHHHHhsSSSSSKSSK.",
    "KhhHHHhSSSSSSKSKK..",
    ".KhhHhSSSSSSSSSKK..",
    ".KhhhKKsSSSSSSSK...",
    "..KKK..KKKKKKKK...."
    ],
    "back": [
    ".....KKKKKKK.......",
    "...KKHHHHHHHKK.....",
    "..KHHHHLLLHHHHK....",
    ".KHHHHHLLHHHHHHK...",
    ".KHHHHHHHHHHHHHHK..",
    "KHHHHHhHHHHHhHHHHK.",
    "KHHHHhHHHHHHHhHHHK.",
    "KhHHHhHHHHHHHhHHHK.",
    "KhHHhHHHHHHHHHhHHK.",
    "KhHHhHHHHHHHHHhHhK.",
    "KhhHhHHHHHHHHHhhhK.",
    "KhhhHHHHHHHHHHhhK..",
    ".KhhhhHHHHHHhhhhK..",
    "..KKhhhhhhhhhhKK...",
    "....KKKsssssKK.....",
    "......KKKKKK......."
    ],
    "front": [
    "......KKKKKKK......",
    "....KKHHHHHHHKK....",
    "...KHHLLLHHHHHHK...",
    "..KHHLLHHHHHHHHHK..",
    ".KHHHHHHHHHHHHHHHK.",
    ".KHHHHHHHHHHHHHHHK.",
    "KHHHHhHHHHHHHhHHHHK",
    "KhHHhSShHHHhSShHHhK",
    "KhHhSSSShHhSSSSShhK",
    "KhHSKKKSSSSSKKKShhK",
    "KhhSSEeSSSSSEeSShhK",
    "KhhSSEESSSSSEESShhK",
    ".KhSrSSSSSSSSSrShK.",
    ".KhhSSSSSmSSSSShhK.",
    "..KhhKKSSSSSSKKhhK.",
    "...KK..KKKKKK..KK.."
    ]
    };
  // Head pivot: neck point inside each grid (column, row).
  const NECK = { side: [9, 15], focus: [9, 15], hurt: [9, 15], smirk: [9, 15], ko: [9, 15], back: [9, 15], front: [9, 15] };
  const COLORS = { K: "#24232c", H: "#ffd75e", h: "#d4973f", L: "#fff2a8", S: "#ffe0bc", s: "#eab595", E: "#2b62b8", e: "#bfe3ff", r: "#f2a7a0", m: "#b86a62" };
  // School uniforms (Northfield navy / Suncrest orange-burgundy), matching the existing seat palettes.
  const UNIFORMS = [
    { top: "#3a5592", topD: "#243560", topL: "#5f7fbd", skirt: "#243560", skirtD: "#18213f", pleat: "#3a5592", trim: "#a2c6f3", collar: "#f4efe1", collarD: "#c9c2b0", tie: "#83c7ff", bow: "#83c7ff", bowD: "#4f86c6" },
    { top: "#e28c3c", topD: "#b4632a", topL: "#f4b169", skirt: "#713445", skirtD: "#4f2232", pleat: "#934556", trim: "#ffe09a", collar: "#fbf3e2", collarD: "#d8c9ad", tie: "#c2384c", bow: "#f58a95", bowD: "#c45666" }
  ];
  const BODY = { ink: "#24232c", skin: "#ffe0bc", skinD: "#e3b08f", sock: "#eef0f2", sockD: "#c3c9d4", shoe: "#3a2f36", shoeD: "#24202a", shoeL: "#5c4a52", hair: "#ffd75e", hairD: "#d4973f", hairL: "#fff2a8", watch: "#d8c58a", watchD: "#7d6a40", cord: "#efe5c3" };
  FT.CanaryArt = { HEADS, NECK, COLORS, UNIFORMS, BODY };
})(globalThis);
