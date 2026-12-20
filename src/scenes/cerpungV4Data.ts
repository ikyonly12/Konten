// Cerpung v4 choreography — SINGLE SOURCE OF TRUTH for scene + gate.
// v4 = user-approved CerpungMotionTest visual basis (atmosphere/particles/
// grade in cerpungMotionData.ts, LOCKED — see STYLE.md anti-regression rule)
// + the six v3 fixes layered on top: FK hands/layering, focus arriving with
// the action, ONE long take (zero cuts), directional contact shadow,
// textured surfaces, held prop as a 2D card. The long-take spline, FK arm
// joints, focus timing and shadow declaration come from cerpungV3Data.ts
// unchanged; this module only adapts them for the v4 scene/gate and adds the
// lantern world position (for deck reflection / rack-focus halo) derived
// from Mia's grip. Pure function of frame.
import {V3_FPS, V3_FRAMES, poseV3At} from './cerpungV3Data.ts';
import type {FrameV3} from './cerpungV3Data.ts';

export const V4_FPS = V3_FPS;
export const V4_FRAMES = V3_FRAMES; // 450 = 15.0 s long take
export type Vec3 = [number, number, number];

export type FrameV4 = FrameV3 & {
  /** World position of the 2D lantern card in Mia's left grip (approx. of
   *  the drawn grip point) — drives deck reflection streak + focus halo. */
  lantern: Vec3;
  lanternSwing: number;
  /** 0 = racked to keeper/background, 1 = sharp on Mia (focus.amount). */
  focusKid: number;
};

export function poseV4At(frame: number): FrameV4 {
  const st = poseV3At(frame);
  const kid = st.kid;
  // Grip point in card space is left-of-body at ~55% height; project to
  // world with the card's cheat yaw so FX track the held lantern.
  const gx = -0.62, gy = kid.height * 0.52 + kid.bob, gz = 0.32;
  const c = Math.cos(kid.rotY), s = Math.sin(kid.rotY);
  const lantern: Vec3 = [
    kid.pos[0] + gx * c + gz * s,
    gy - 0.42, // lantern body hangs below the handle
    kid.pos[2] - gx * s + gz * c,
  ];
  return {
    ...st,
    lantern,
    lanternSwing: Math.sin(frame * 0.09) * 0.06,
    focusKid: st.focus.amount,
  };
}
