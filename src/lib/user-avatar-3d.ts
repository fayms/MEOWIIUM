import * as THREE from "three";
import type { AvatarGender } from "@/types/database";

export interface ExplorerAvatarRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  catEarsGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  gender: AvatarGender;
}

/**
 * Builds a stylized 3D stickman campus explorer wearing full IIUM-themed clothes
 * and a cat-ears headband, scaled cleanly for street-level chase camera views.
 */
export function createExplorerAvatarRig(
  gender: AvatarGender
): ExplorerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(1.35);
  group.add(bodyPivot);

  const stickLimbMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
  });
  const tealClothMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.52,
  });
  const creamClothMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.48,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf6d0b1,
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xc86d44,
    roughness: 0.62,
  });
  const darkEyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
  });
  const catEarOuterMat = new THREE.MeshStandardMaterial({
    color: 0x182320,
    roughness: 0.5,
  });
  const catEarInnerMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.45,
  });

  // Articulated slender stickman legs wearing trousers + sneakers (hip pivot y = 1.24)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 1.24, 0);

    // Dressed pant leg + slender lower stickman ankle
    const pantLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.86, 8),
      trouserMat
    );
    pantLeg.position.y = -0.43;

    const ankleRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.28, 8),
      stickLimbMat
    );
    ankleRod.position.y = -0.96;

    const sneaker = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.16, 0.38),
      creamClothMat
    );
    sneaker.position.set(0, -1.14, 0.07);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.05, 0.4),
      tealClothMat
    );
    sole.position.set(0, -1.21, 0.07);

    leg.add(pantLeg, ankleRod, sneaker, sole);
    return leg;
  };

  const leftLeg = makeLeg(-0.2);
  const rightLeg = makeLeg(0.2);
  bodyPivot.add(leftLeg, rightLeg);

  // Articulated slender stickman arms wearing sleeves + cuffs + hands (shoulder pivot y = 2.42)
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 2.42, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.075, 0.56, 8),
      gender === "female" ? creamClothMat : tealClothMat
    );
    sleeve.position.y = -0.28;

    const forearmStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.048, 0.42, 8),
      gender === "female" ? creamClothMat : stickLimbMat
    );
    forearmStick.position.y = -0.72;

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 8, 8),
      skinMat
    );
    hand.position.y = -0.96;

    arm.add(sleeve, forearmStick, hand);
    return arm;
  };

  const leftArm = makeArm(-0.48);
  const rightArm = makeArm(0.48);
  bodyPivot.add(leftArm, rightArm);

  // Stickman spine rod (subtle core beneath clothing)
  const spineRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1.35, 8),
    stickLimbMat
  );
  spineRod.position.y = 1.92;
  bodyPivot.add(spineRod);

  // Proper clothes per gender
  if (gender === "female") {
    // Modest long tunic/cardigan + IIUM teal outer vest + hem + sling bag
    const tunic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.54, 1.44, 10),
      creamClothMat
    );
    tunic.position.y = 1.78;

    const tealCardigan = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.92, 0.44),
      tealClothMat
    );
    tealCardigan.position.y = 2.02;

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.41, 0.1, 10),
      bagMat
    );
    belt.position.y = 1.62;

    const slingBag = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.38, 0.4),
      bagMat
    );
    slingBag.position.set(0.44, 1.54, -0.04);
    slingBag.rotation.z = -0.16;

    bodyPivot.add(tunic, tealCardigan, belt, slingBag);
  } else {
    // Crisp IIUM teal collared varsity jacket over white shirt + waist trim + backpack
    const jacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 1.18, 0.46),
      tealClothMat
    );
    jacket.position.y = 1.92;

    const shirtPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.82, 0.48),
      creamClothMat
    );
    shirtPanel.position.set(0, 2.04, 0.01);

    const whiteCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.25, 0.12, 10),
      creamClothMat
    );
    whiteCollar.position.set(0, 2.52, 0.01);

    const hemTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.11, 0.48),
      creamClothMat
    );
    hemTrim.position.y = 1.36;

    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.82, 0.3),
      bagMat
    );
    backpack.position.set(0, 1.95, -0.36);

    bodyPivot.add(jacket, shirtPanel, whiteCollar, hemTrim, backpack);
  }

  // Stickman head (+Z forward direction)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 14), skinMat);
  head.position.y = 2.96;
  bodyPivot.add(head);

  const eyeLeft = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    darkEyeMat
  );
  eyeLeft.position.set(-0.13, 2.97, 0.36);
  const eyeRight = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    darkEyeMat
  );
  eyeRight.position.set(0.13, 2.97, 0.36);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.018, 6, 10, Math.PI),
    darkEyeMat
  );
  smile.position.set(0, 2.86, 0.365);
  smile.rotation.z = Math.PI;
  bodyPivot.add(eyeLeft, eyeRight, smile);

  if (gender === "female") {
    const hijabCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.445, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
      tealClothMat
    );
    hijabCap.position.set(0, 2.99, -0.04);
    hijabCap.rotation.x = -0.2;

    const hijabBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.45, 0.68, 10),
      tealClothMat
    );
    hijabBack.position.set(0, 2.68, -0.14);

    const hijabShawl = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.58, 10),
      tealClothMat
    );
    hijabShawl.rotation.x = Math.PI;
    hijabShawl.position.set(0, 2.48, 0.14);

    bodyPivot.add(hijabCap, hijabBack, hijabShawl);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.425, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.position.set(0, 3.02, -0.04);
    hair.rotation.x = -0.14;
    bodyPivot.add(hair);
  }

  // Cat-ears headband perched on top of the stickman head / hijab
  const catEarsGroup = new THREE.Group();
  catEarsGroup.name = "cat-ears-headband";
  catEarsGroup.position.set(0, gender === "female" ? 3.36 : 3.32, 0.02);

  const headband = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.036, 8, 18, Math.PI),
    tealClothMat
  );
  headband.position.y = -0.04;
  catEarsGroup.add(headband);

  const addCatEar = (xSign: number) => {
    const ear = new THREE.Group();
    ear.position.set(xSign * 0.24, 0.12, 0.02);
    ear.rotation.z = -xSign * 0.28;

    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.34, 4),
      catEarOuterMat
    );
    outerCone.rotation.y = Math.PI / 4;

    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.22, 4),
      catEarInnerMat
    );
    innerCone.rotation.y = Math.PI / 4;
    innerCone.position.set(0, -0.02, 0.05);

    ear.add(outerCone, innerCone);
    return ear;
  };

  catEarsGroup.add(addCatEar(-1), addCatEar(1));
  bodyPivot.add(catEarsGroup);

  // Ground beacon indicator ring beneath explorer feet
  const feetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 24),
    new THREE.MeshBasicMaterial({
      color: 0x0f766e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  feetRing.rotation.x = -Math.PI / 2;
  feetRing.position.y = 0.08;
  group.add(feetRing);

  return {
    group,
    bodyPivot,
    catEarsGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    gender,
  };
}

export function animateExplorerRig(
  rig: ExplorerAvatarRig,
  elapsed: number,
  speedMps: number
): void {
  const isWalking = speedMps > 0.35;
  if (isWalking) {
    const stride = Math.sin(elapsed * 8.5) * 0.56;
    rig.leftLeg.rotation.x = stride;
    rig.rightLeg.rotation.x = -stride;
    rig.leftArm.rotation.x = -stride * 0.9;
    rig.rightArm.rotation.x = stride * 0.9;
    rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8.5)) * 0.14;
    rig.catEarsGroup.rotation.z = Math.sin(elapsed * 8.5) * 0.05;
  } else {
    rig.leftLeg.rotation.x *= 0.8;
    rig.rightLeg.rotation.x *= 0.8;
    rig.leftArm.rotation.x *= 0.8;
    rig.rightArm.rotation.x *= 0.8;
    rig.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.05;
    rig.catEarsGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.02;
  }
}

export function createGroundRadarRing(radiusMeters = 40): {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number } };
} {
  const uniforms = {
    uTime: { value: 0 },
  };
  const geo = new THREE.PlaneGeometry(radiusMeters * 2, radiusMeters * 2);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Crisp 40m geofence perimeter + soft inner radar tint
        float outerRim = smoothstep(0.955, 0.985, r) * (1.0 - smoothstep(0.99, 1.0, r));
        float innerFill = (1.0 - r) * 0.06;

        // Expanding radar pulse every 2.5 seconds
        float cycle = fract(uTime / 2.5);
        float pulseWidth = 0.07;
        float pulseDist = abs(r - cycle);
        float pulseRing = smoothstep(pulseWidth, 0.0, pulseDist) * (1.0 - cycle) * 0.62;

        float alpha = clamp(outerRim * 0.68 + innerFill + pulseRing, 0.0, 0.85);
        vec3 baseTeal = vec3(0.059, 0.463, 0.431);
        vec3 pulseTeal = vec3(0.176, 0.831, 0.749);
        vec3 col = mix(baseTeal, pulseTeal, clamp(pulseRing * 1.4, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.05;
  return { mesh, uniforms };
}
