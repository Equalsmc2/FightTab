const assert = require("node:assert/strict");
const test = require("node:test");
const FT = require("./load.cjs");
const Motion = require("../tools/animation/motion-api.cjs");
const Vfx = require("../tools/animation/vfx.cjs");

test("native cels add sub-rig detail while preserving limb anchors and using the lowered visual head", () => {
  const R = FT.CharReforged;
  for (const yaw of [0, 46, 90, 270, 180]) {
    for (const uniform of FT.CanaryArt.UNIFORMS) {
      const clip = Motion.preset("kick");
      const pose = { ...Motion.compile(clip).frames[0].pose, yaw };
      const legacy = new R.Ras(R.W, R.H);
      const native = new R.Ras(R.W, R.H, 2);
      const old = R.paint(legacy, pose, uniform, {});
      const fresh = R.paint(native, pose, uniform, {});
      assert.deepEqual(fresh.out.hands, old.out.hands);
      assert.deepEqual(fresh.out.joints, old.out.joints);
      const layout=R.headLayout(R.preparePose(pose),fresh.s,fresh.P,true);
      const v=layout.rotV([0,-8]); assert.deepEqual(fresh.out.head,layout.pitch?[layout.hx+v[0],layout.hy+v[1]]:[layout.hx,layout.hy-8]);
      assert.equal(native.w, legacy.w * 2);
      let detailed = false;
      for (let i = 0; i < native.u.length; i += 2) {
        if (native.u[i] && native.u[i + 1] && native.u[i] !== native.u[i + 1]) {
          detailed = true;
          break;
        }
      }
      assert.ok(detailed);
    }
  }
});

test("motion and VFX workshop native renders keep the same authored frame clock", () => {
  const recipe = Vfx.preset("kick");
  const low = Motion.render(recipe, 0, 1);
  const high = Motion.render(recipe, 0, 2);
  assert.equal(high.meta.n, low.meta.n);
  assert.equal(high.raw.length, low.raw.length * 4);
  assert.deepEqual(high.meta.frames.map(f => f.hand), low.meta.frames.map(f => f.hand));
  const effect = Vfx.render(recipe, 1, { density: 2 });
  assert.equal(effect.meta.n, recipe.duration);
  assert.equal(effect.raw.length, effect.meta.w * effect.meta.h * effect.meta.n * 4);
});
