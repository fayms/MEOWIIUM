import * as THREE from "three";
import type { AvatarGender } from "@/types/database";

export interface ExplorerAvatarRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  gender: AvatarGender;
}

export function createExplorerAvatarRig(
  gender: AvatarGender
): ExplorerAvatarRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.55,
  });
  const trimWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.68,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b18,
    roughness: 0.85,
  });
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xc86d44,
    roughness: 0.65,
  });
  const darkEyeMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.4,
  });

  // Legs pivoted at hip height (y = 1.25)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.26, 1.25, 0);
  const leftLegMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.15, 1.1, 8),
    trouserMat
  );
  leftLegMesh.position.y = -0.55;
  const leftShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.2, 0.48),
    trimWhiteMat
  );
  leftShoe.position.set(0, -1.12, 0.08);
  leftLeg.add(leftLegMesh, leftShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.26, 1.25, 0);
  const rightLegMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.15, 1.1, 8),
    trouserMat
  );
  rightLegMesh.position.y = -0.55;
  const rightShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.2, 0.48),
    trimWhiteMat
  );
  rightShoe.position.set(0, -1.12, 0.08);
  rightLeg.add(rightLegMesh, rightShoe);

  bodyPivot.add(leftLeg, rightLeg);

  // Arms pivoted at shoulder height (y = 2.45)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62, 2.45, 0);
  const leftSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.13, 0.95, 8),
    gender === "female" ? trimWhiteMat : tealMat
  );
  leftSleeve.position.y = -0.45;
  const leftHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    skinMat
  );
  leftHand.position.y = -0.95;
  leftArm.add(leftSleeve, leftHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.62, 2.45, 0);
  const rightSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.13, 0.95, 8),
    gender === "female" ? trimWhiteMat : tealMat
  );
  rightSleeve.position.y = -0.45;
  const rightHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    skinMat
  );
  rightHand.position.y = -0.95;
  rightArm.add(rightSleeve, rightHand);

  bodyPivot.add(leftArm, rightArm);

  // Torso & IIUM styling
  if (gender === "female") {
    // Modest long tunic (tapered cylinder + teal chest overlay)
    const tunic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.62, 1.5, 10),
      trimWhiteMat
    );
    tunic.position.y = 1.75;
    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.85, 0.56),
      tealMat
    );
    vest.position.y = 2.05;
    bodyPivot.add(tunic, vest);

    // Crossbody terracotta sling bag
    const slingBag = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.42, 0.44),
      bagMat
    );
    slingBag.position.set(0.5, 1.55, -0.05);
    slingBag.rotation.z = -0.14;
    bodyPivot.add(slingBag);
  } else {
    // Male IIUM teal jacket over white tee + backpack
    const jacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 1.22, 0.54),
      tealMat
    );
    jacket.position.y = 1.9;
    const collarShirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.8, 0.56),
      trimWhiteMat
    );
    collarShirt.position.set(0, 2.08, 0.01);
    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.92, 0.34),
      bagMat
    );
    backpack.position.set(0, 1.95, -0.42);
    bodyPivot.add(jacket, collarShirt, backpack);
  }

  // Head + forward eyes (+Z forward direction)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), skinMat);
  head.position.y = 2.98;
  bodyPivot.add(head);

  const eyeLeft = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 6, 6),
    darkEyeMat
  );
  eyeLeft.position.set(-0.14, 2.98, 0.38);
  const eyeRight = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 6, 6),
    darkEyeMat
  );
  eyeRight.position.set(0.14, 2.98, 0.38);
  bodyPivot.add(eyeLeft, eyeRight);

  if (gender === "female") {
    // Stylized IIUM teal modest hijab + draped chest shawl
    const hijabCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.465, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
      tealMat
    );
    hijabCap.position.set(0, 3.01, -0.04);
    hijabCap.rotation.x = -0.22;

    const hijabBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.72, 10),
      tealMat
    );
    hijabBack.position.set(0, 2.7, -0.14);

    const hijabShawl = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 0.62, 10),
      tealMat
    );
    hijabShawl.rotation.x = Math.PI;
    hijabShawl.position.set(0, 2.48, 0.14);

    bodyPivot.add(hijabCap, hijabBack, hijabShawl);
  } else {
    // Stylized hair cap + directional peak cap
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.445, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hair.position.set(0, 3.04, -0.04);
    hair.rotation.x = -0.15;

    const capBrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.07, 0.32),
      tealMat
    );
    capBrim.position.set(0, 3.24, 0.32);
    bodyPivot.add(hair, capBrim);
  }

  // Ground beacon indicator dot under explorer feet
  const feetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 0.95, 24),
    new THREE.MeshBasicMaterial({
      color: 0x0f766e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  feetRing.rotation.x = -Math.PI / 2;
  feetRing.position.y = 0.08;
  group.add(feetRing);

  return {
    group,
    bodyPivot,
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
  const isWalking = speedMps > 0.4;
  if (isWalking) {
    const stride = Math.sin(elapsed * 8.5) * 0.48;
    rig.leftLeg.rotation.x = stride;
    rig.rightLeg.rotation.x = -stride;
    rig.leftArm.rotation.x = -stride * 0.85;
    rig.rightArm.rotation.x = stride * 0.85;
    rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8.5)) * 0.11;
  } else {
    rig.leftLeg.rotation.x *= 0.8;
    rig.rightLeg.rotation.x *= 0.8;
    rig.leftArm.rotation.x *= 0.8;
    rig.rightArm.rotation.x *= 0.8;
    rig.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.04;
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
