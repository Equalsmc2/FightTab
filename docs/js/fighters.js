(function (global) {
  "use strict";
  const names = {
    lotte: {
      name: "Lotte Arendt", short: "Lotte", role: "Setup", ability: "Time Stop",
      color: "#f6cf79", shade: "#233e6b", speed: 0.97,
      detail: "Stop the other fighters for one second. Move and attack to leave up to three clock seals. They arm in sequence when time resumes.",
      moves: {},
      specials: {
        neutralSpecial: {name:"Hall Pass",tip:"Throw a folded pass straight ahead.",startup:7,active:1,recovery:18,prop:"pass"},
        sideSpecial: {name:"Pendulum Swing",tip:"Swing the watch chain in a wide forward arc.",startup:8,active:5,recovery:17,
          drive:1.3,damage:10,base:3.15,growth:.058,vector:[.86,-.51],box:[2,-31,39,25],hitlag:4},
        upSpecial: {name:"Bell Spring",tip:"Spring high off a binder. Steer sideways as you rise.",startup:4,active:9,recovery:26,
          lift:8.25,drift:.65,damage:8,base:3.2,growth:.049,vector:[.25,-.97],box:[-10,-38,24,32],hitlag:4},
        downSpecial: {name:"Pop Quiz",tip:"Drop a pop quiz. Once it lands and arms, stepping near it sets it off.",startup:10,active:1,recovery:18,prop:"quiz"}
      }
    },
    ines: {
      name: "Inés Vega", short: "Inés", role: "Rushdown", ability: "Veil Step",
      color: "#e5a5d7", shade: "#663450", speed: 1.12,
      detail: "Tap to blink behind a nearby rival. Hold a direction to blink that way. Cancel a connected strike into a blink and attack from the other side.",
      moves: {
        jab: { recovery: 6, box: [4,-23,18,12] },
        aerial: { startup: 3, recovery: 8, box: [-2,-24,24,18] },
        smash: { startup: 8, recovery: 17, damage: 12, box: [2,-28,27,25] },
        downLight: { startup: 3, recovery: 7, box: [1,-10,22,10] }
      },
      specials: {
        neutralSpecial: {name:"Mixtape Toss",tip:"Throw a mix CD that can hit on the way out and back.",startup:6,active:1,recovery:14,prop:"disc"},
        sideSpecial: {name:"Hallway Slide",tip:"Slide forward with a low kick.",startup:4,active:8,recovery:14,
          drive:4.6,damage:8,base:2.75,growth:.049,vector:[.94,-.35],box:[2,-13,25,13],hitlag:3},
        upSpecial: {name:"Fire Escape",tip:"Kick diagonally upward. Aim left or right to choose the takeoff direction.",startup:3,active:10,recovery:25,
          lift:7.45,drift:3.6,damage:9,base:3.05,growth:.055,vector:[.56,-.83],box:[-3,-36,27,29],hitlag:4},
        downSpecial: {name:"Heel Drop",tip:"Dive heel-first. Landing sends a short shockwave across the floor.",startup:6,active:20,recovery:11,
          dive:7.8,damage:10,base:3.2,growth:.054,vector:[.22,.98],box:[-6,-8,18,17],hitlag:4}
      }
    }
  };
  const moves = global.FT_RULES.moves;
  for (const fighter of Object.values(names)) {
    const normals=Object.fromEntries(Object.entries(moves).map(([k,m])=>[k, {...m, ...fighter.moves[k]}]));
    fighter.moves={...normals,...fighter.specials};
  }
  names.ines.moves.stompLand={name:"Heel Drop · landing",startup:1,active:4,recovery:13,
    damage:9,base:3.1,growth:.052,vector:[.66,-.75],box:[-25,-11,50,13],hitlag:4};
  const props={
    pass:{w:11,h:5,life:46,speed:3.25,damage:7,base:2.45,growth:.043,vector:[.92,-.38],hitlag:3},
    disc:{w:11,h:6,life:96,speed:3.7,turn:20,returnSpeed:4.7,damage:4,base:1.8,growth:.028,vector:[.76,-.60],hitlag:2},
    quiz:{w:17,h:7,life:216,arm:18,radius:23,damage:10,base:3.35,growth:.055,vector:[.43,-.90],hitlag:4}
  };
  const tempo = { wind: 7, stop: 60, watchCharge: 390, thawGuard: 75,
    maxMarks: 3, arm: 12, beat: 9, markLife: 136, radius: 20,
    blinkRange: 78, blinkTravel: 57, crossGap: 17, blinkStock: 2, blinkCharge: 156, blinkLock: 14 };
  global.FTFighters = { names, tempo, props, valid: id => Object.hasOwn(names, id),
    defaultFor: slot => slot % 2 ? "ines" : "lotte" };
  if (typeof module !== "undefined") module.exports = global.FTFighters;
})(globalThis);
