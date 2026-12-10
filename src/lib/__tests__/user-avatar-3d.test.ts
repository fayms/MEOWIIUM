import { describe, expect, it } from "vitest";
import {
  animateExplorerRig,
  createExplorerAvatarRig,
  createGroundRadarRing,
} from "@/lib/user-avatar-3d";

describe("user-avatar-3d stickman explorer rig", () => {
  it("builds clothed male and female stickman rigs with cat-ears headbands", () => {
    const maleRig = createExplorerAvatarRig("male");
    expect(maleRig.gender).toBe("male");
    expect(maleRig.catEarsGroup.name).toBe("cat-ears-headband");
    // Headband + left ear + right ear
    expect(maleRig.catEarsGroup.children).toHaveLength(3);
    expect(maleRig.leftLeg.children.length).toBeGreaterThanOrEqual(3);
    expect(maleRig.leftArm.children.length).toBeGreaterThanOrEqual(3);

    const femaleRig = createExplorerAvatarRig("female");
    expect(femaleRig.gender).toBe("female");
    expect(femaleRig.catEarsGroup.name).toBe("cat-ears-headband");
    expect(femaleRig.catEarsGroup.children).toHaveLength(3);
    expect(femaleRig.bodyPivot.children.length).toBeGreaterThan(
      maleRig.bodyPivot.children.length - 4
    );
  });

  it("animates walking stride when moving and decays limbs cleanly when idle", () => {
    const rig = createExplorerAvatarRig("male");
    animateExplorerRig(rig, 0.25, 1.5);
    expect(Math.abs(rig.leftLeg.rotation.x)).toBeGreaterThan(0.1);
    expect(rig.leftLeg.rotation.x).toBeCloseTo(-rig.rightLeg.rotation.x, 5);

    const beforeIdle = Math.abs(rig.leftLeg.rotation.x);
    animateExplorerRig(rig, 0.5, 0);
    expect(Math.abs(rig.leftLeg.rotation.x)).toBeLessThan(beforeIdle);
  });

  it("creates flat 40m pulsing ground radar ring at y = 0.05", () => {
    const radar = createGroundRadarRing(40);
    expect(radar.mesh.position.y).toBeCloseTo(0.05, 4);
    expect(radar.uniforms.uTime.value).toBe(0);
  });
});
