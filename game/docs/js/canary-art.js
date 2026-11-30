/* Canary Reforged: hand-placed pixel art for the head (one art pixel = 1.5 world units).
   Editable: each string is one row, facing right. Legend:
   K ink  H hair  h hair shade  L hair light  S skin  s skin shade  E iris  e eye light  Q eye white  r blush  m mouth  B lash  D upper iris  P lower iris
   Heads are hand-drawn; nothing here is generated. */
(function (g) {
  "use strict";
  const FT = g.FT;
  // Exact E2 cel grids from the approved Soft Pastel animation lab.
  const HEADS = {
  "side": [
    "....KKKKKK.....",
    "..KKHHHHHHKK...",
    ".KHHLLLHHHHHK..",
    "KHHLLHHHHHHHHK.",
    "KHHHHHHHHHHHHK.",
    "KhHHHhHHHhHHhK.",
    "KhHHhSHHhSSShK.",
    "KhHhsSHhSBBBK..",
    ".KhhsSSSQeDSK..",
    ".KhhsSSSQEDSK..",
    "..KhsSSSQPPSK..",
    "...KssSrSSmK...",
    "....KKSSSKK....",
    "......KKK......"
  ],
  "front": [
    "....KKKKKKK....",
    "..KKHHHHHHHKK..",
    ".KHHLLLHHHHHHK.",
    "KHHLLHHHHHHHHHK",
    "KHHHHHHHHHHHHHK",
    "KhHHhHHHHHhHHhK",
    "KhHhSHHHHHShHhK",
    "KhhSBBShSBBShhK",
    ".KhSQeDSDeQShK.",
    ".KhSQEDSDEQShK.",
    "..KsQPPSPPQsK..",
    "...KssrSmrsK...",
    "....KKSSSKK....",
    "......KKK......"
  ],
  "focus": [
    "....KKKKKK.....",
    "..KKHHHHHHKK...",
    ".KHHLLLHHHHHK..",
    "KHHLLHHHHHHHHK.",
    "KHHHHHHHHHHHHK.",
    "KhHHHhHHHhHHhK.",
    "KhHHhSHHhSSShK.",
    "KhHhsSHhSBBBK..",
    ".KhhsSSSBeDSK..",
    ".KhhsSSSBEDSK..",
    "..KhsSSSQPPSK..",
    "...KssSrSSmK...",
    "....KKSSSKK....",
    "......KKK......"
  ],
  "hurt": [
    "....KKKKKK.....",
    "..KKHHHHHHKK...",
    ".KHHLLLHHHHHK..",
    "KHHLLHHHHHHHHK.",
    "KHHHHHHHHHHHHK.",
    "KhHHHhHHHhHHhK.",
    "KhHHhSHHhSSShK.",
    "KhHhsSHhSSSSK..",
    ".KhhsSSSSSSSK..",
    ".KhhsSSSSBBSK..",
    "..KhsSSSSSSSK..",
    "...KssSrSSmK...",
    "....KKSSSKK....",
    "......KKK......"
  ],
  "smirk": [
    "....KKKKKK.....",
    "..KKHHHHHHKK...",
    ".KHHLLLHHHHHK..",
    "KHHLLHHHHHHHHK.",
    "KHHHHHHHHHHHHK.",
    "KhHHHhHHHhHHhK.",
    "KhHHhSHHhSSShK.",
    "KhHhsSHhSBBBK..",
    ".KhhsSSSQeDSK..",
    ".KhhsSSSQEDSK..",
    "..KhsSSSQPPSK..",
    "...KssSrSSBK...",
    "....KKSSSKK....",
    "......KKK......"
  ],
  "ko": [
    "....KKKKKK.....",
    "..KKHHHHHHKK...",
    ".KHHLLLHHHHHK..",
    "KHHLLHHHHHHHHK.",
    "KHHHHHHHHHHHHK.",
    "KhHHHhHHHhHHhK.",
    "KhHHhSHHhSSShK.",
    "KhHhsSHhSSSSK..",
    ".KhhsSSSSSSSK..",
    ".KhhsSSSSBBSK..",
    "..KhsSSSSSSSK..",
    "...KssSrSSmK...",
    "....KKSSSKK....",
    "......KKK......"
  ],
  "back": [
    "....KKKKKKK....",
    "..KKHHHHHHHKK..",
    ".KHHLLLHHHHHHK.",
    "KHHLLHHHHHHHHHK",
    "KHHHHHHHHHHHHHK",
    "KhHHhHHHHHhHHhK",
    "KhHhhHHHHHhhHhK",
    "KhhhHHhhhHHhhhK",
    ".KhhHHHhHHHhhK.",
    ".KhhHHHhHHHhhK.",
    "..KhHHHhHHHhK..",
    "...KhhHhHHhK...",
    "....KKSSSKK....",
    "......KKK......"
  ]
};
  const NECK = {"side": [8, 13], "front": [8, 13], "focus": [8, 13], "hurt": [8, 13], "smirk": [8, 13], "ko": [8, 13], "back": [8, 13]};
  const COLORS = {"K": "#24232c", "H": "#f7d884", "h": "#d3a060", "L": "#fff4c2", "S": "#ffe0bc", "s": "#eab595", "E": "#7098cd", "e": "#e6f6ff", "Q": "#fff8ed", "r": "#f3c2ae", "m": "#b86a62", "B": "#675168", "D": "#4b6194", "P": "#a4d6e9"};
  // School uniforms (Northfield navy / Suncrest orange-burgundy), matching the existing seat palettes.
  const UNIFORMS = [
    { top: "#3a5592", topD: "#243560", topL: "#5f7fbd", skirt: "#243560", skirtD: "#18213f", pleat: "#3a5592", trim: "#a2c6f3", collar: "#f4efe1", collarD: "#c9c2b0", tie: "#83c7ff", bow: "#83c7ff", bowD: "#4f86c6" },
    { top: "#e28c3c", topD: "#b4632a", topL: "#f4b169", skirt: "#713445", skirtD: "#4f2232", pleat: "#934556", trim: "#ffe09a", collar: "#fbf3e2", collarD: "#d8c9ad", tie: "#c2384c", bow: "#f58a95", bowD: "#c45666" }
  ];
  const BODY = { ink: "#24232c", skin: "#ffe0bc", skinD: "#e3b08f", sock: "#eef0f2", sockD: "#c3c9d4", shoe: "#3a2f36", shoeD: "#24202a", shoeL: "#5c4a52", hair: "#f7d884", hairD: "#d3a060", hairL: "#fff4c2", watch: "#d8c58a", watchD: "#7d6a40", cord: "#efe5c3" };
  FT.CanaryArt = { HEADS, NECK, COLORS, UNIFORMS, BODY };
})(globalThis);
