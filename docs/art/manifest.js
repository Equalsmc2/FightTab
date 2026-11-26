/* All paths are optional and relative to docs/index.html. Use your own right-facing artwork. */
function blankFightTabSheet() {
  return {image:"",frameWidth:64,frameHeight:64,columns:1,anchorX:32,anchorY:56,scale:1,
    animations:{idle:{frames:[0],ticks:8,loop:true}}};
}
window.FightTabArt = {
  stage: "",
  characters: {lotte:blankFightTabSheet(),ines:blankFightTabSheet()},
  fighters: Array.from({length:4},blankFightTabSheet)
};
