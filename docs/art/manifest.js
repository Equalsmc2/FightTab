/* Edit paths relative to index.html. All sprites face right. Empty paths use the test figures.
   Each animation lists atlas frame indices, a frame duration in simulation ticks, and optional loop.
   See ART.md in the project root for the complete pose list and dimensions. */
window.FightTabArt = {
  stage: "",
  fighters: [0,1,2,3].map(() => ({
    image: "", frameWidth: 64, frameHeight: 64, columns: 8,
    anchorX: 32, anchorY: 56, scale: 1,
    animations: { idle: { frames: [0], ticks: 8, loop: true } }
  }))
};
