// Unified Procedural 3D Model Builders for All Smartven Blueprint Series:
// - SV 22 Frozen Elevator | SV 49 Frozen Elevator | SV 49 TCN Chiller
// - SV 55" Touchscreen | SV Wall-Mounted | VM Fuji Pink
// - SV 10 XY Slim | TCN SV 10 Big | SV 10 Slim TCN
// All dimensions derived strictly from /Users/kickavenue/Downloads/SV Gambar Kerja CAD PDFs.

import * as THREE from 'three'
import type {
  DoorGlassRegion,
  StickerSide,
  Vending3DModelType,
  VendingModelInstance,
} from '@/types/editor3d'
import {
  buildBaseFeet,
  buildDisplayInterior,
  buildDispenserHatch,
  buildRectWindowAndBezel,
  createDefaultSkinTexture,
  createFrontWrapGeometry,
  createInteractiveScreenTexture,
  createSlimPaymentTexture,
  rectHolePoints,
  type DispenserStyle,
  type InteriorProductKind,
  type ScreenPreset,
  type SkinTheme,
} from './vending3dPrimitives'

interface StandardChillerGlassSpec {
  W: number
  H: number
  D: number
  feetH: number
  doorW: number
  glassW: number
  glassH: number
  glassLeftMargin: number
  glassTopMargin: number
  bezelColor?: number
  dispenserW: number
  dispenserH: number
  dispenserCenterX: number
  dispenserBottomOffset: number
  dispenserStyle: DispenserStyle
  interiorKind: InteriorProductKind
  interiorLanes: number
  ledColor?: number
  feetStyle: 'casters' | 'tapered_legs'
  skinTheme: SkinTheme
  screenPreset: ScreenPreset
  /** Optional screen in console tower (x from left edge of tower center, w, h, topMargin) */
  towerScreen?: { w: number; h: number; topMargin: number }
  /** Vertical slim payment strip (SV49_FROZEN / SV49_TCN) */
  slimTowerBar?: { w: number; h: number; topMargin: number; xOffsetFromRight?: number; color: number; handleBeside?: boolean }
  /** Stacked green buttons (TCN SV 10 BIG) */
  tcnButtons?: { x: number; startY: number }
  /** Overhanging side-mounted 10" box on slim doors (XY_SLIM / TVN_SLIM) */
  sideMountBox?: { w: number; h: number; d: number; topMargin: number; screen?: { w: number; h: number; topInset: number } }
  /** Vertical door lock / handle */
  handle?: { x: number; y: number; h: number }
  /** Uses the front door display area as a full-door touchscreen (e.g. 49" SV49) instead of a glass window */
  frontDoorScreen?: boolean
}

const LIGHT_SKIN = {
  topColor: '#F8FAFC',
  midColor: '#EFF3F8',
  bottomColor: '#E2E8F0',
  accentHex: '#4F46E5',
}

const STANDARD_SPECS: Partial<Record<Vending3DModelType, StandardChillerGlassSpec>> = {
  SV22_FROZEN: {
    W: 1.380,
    H: 1.890,
    D: 0.880,
    feetH: 0.090,
    doorW: 0.980,
    glassW: 0.780,
    glassH: 1.075,
    glassLeftMargin: 0.100,
    glassTopMargin: 0.100,
    bezelColor: 0x1E293B,
    dispenserW: 0.485,
    dispenserH: 0.310,
    dispenserCenterX: -1.380 / 2 + 0.245 + 0.485 / 2,
    dispenserBottomOffset: 0.285,
    dispenserStyle: 'yellow_frozen',
    interiorKind: 'frozen_boxes',
    interiorLanes: 6,
    ledColor: 0xE0F7FA,
    feetStyle: 'casters',
    skinTheme: {
      topColor: '#F4F7FB',
      midColor: '#E8EFF6',
      bottomColor: '#DCE6F0',
      brandTitle: 'SV 22 FROZEN',
      accentHex: '#0284C7',
      doorSplitRatio: 98 / 138,
    },
    screenPreset: 'frozen',
    towerScreen: { w: 0.280, h: 0.515, topMargin: 0.270 },
    handle: { x: 1.380 / 2 - 0.400 + 0.025, y: 1.05, h: 0.09 },
  },

  SV49_FROZEN: {
    W: 1.160,
    H: 1.870,
    D: 0.945,
    feetH: 0.100,
    doorW: 0.980,
    glassW: 0.610,
    glassH: 1.080,
    glassLeftMargin: 0.185,
    glassTopMargin: 0.100,
    bezelColor: 0x1E293B,
    dispenserW: 0.500,
    dispenserH: 0.360,
    dispenserCenterX: -1.160 / 2 + 0.240 + 0.500 / 2,
    dispenserBottomOffset: 0.230,
    dispenserStyle: 'yellow_frozen',
    interiorKind: 'frozen_boxes',
    interiorLanes: 5,
    ledColor: 0xE0F7FA,
    feetStyle: 'casters',
    skinTheme: {
      topColor: '#F4F7FB',
      midColor: '#E8EFF6',
      bottomColor: '#DCE6F0',
      brandTitle: 'SV 49 FROZEN',
      accentHex: '#0284C7',
      doorSplitRatio: 98 / 116,
    },
    screenPreset: 'frozen',
    frontDoorScreen: true,
    slimTowerBar: { w: 0.105, h: 0.410, topMargin: 0.350, color: 0x0F172A, handleBeside: true },
  },

  SV49_TCN: {
    W: 1.055,
    H: 1.880,
    D: 0.900,
    feetH: 0.090,
    doorW: 0.850,
    glassW: 0.650,
    glassH: 1.080,
    glassLeftMargin: 0.100,
    glassTopMargin: 0.102,
    bezelColor: 0x1E293B,
    dispenserW: 0.410,
    dispenserH: 0.180,
    dispenserCenterX: -1.055 / 2 + 0.155 + 0.410 / 2 + 0.04,
    dispenserBottomOffset: 0.320,
    dispenserStyle: 'green_tcn',
    interiorKind: 'drinks',
    interiorLanes: 6,
    feetStyle: 'casters',
    skinTheme: {
      topColor: '#F8FAFC',
      midColor: '#EFF3F8',
      bottomColor: '#E2E8F0',
      brandTitle: 'SV 49',
      accentHex: '#10B981',
      doorSplitRatio: 84.5 / 105.5,
    },
    screenPreset: 'chiller',
    frontDoorScreen: true,
    slimTowerBar: { w: 0.075, h: 0.705, topMargin: 0.375, xOffsetFromRight: 0.135, color: 0x16A34A, handleBeside: true },
  },

  VM_TCN_SV10_BIG: {
    W: 1.030,
    H: 1.860,
    D: 0.740,
    feetH: 0.030,
    doorW: 0.870,
    glassW: 0.780,
    glassH: 1.260,
    glassLeftMargin: 0.045,
    glassTopMargin: 0.045,
    bezelColor: 0xE2E8F0, // Signature brushed aluminum bezel
    dispenserW: 0.410,
    dispenserH: 0.170,
    dispenserCenterX: -1.030 / 2 + 0.870 / 2,
    dispenserBottomOffset: 0.190,
    dispenserStyle: 'green_tcn',
    interiorKind: 'snacks',
    interiorLanes: 6,
    feetStyle: 'tapered_legs',
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 10 BIG', doorSplitRatio: 87 / 103 },
    screenPreset: 'slim10',
    towerScreen: { w: 0.105, h: 0.215, topMargin: 0.230 },
    tcnButtons: { x: 1.030 / 2 - 0.080, startY: 1.860 - 0.50 },
  },

  VM_SV10_XY_SLIM: {
    W: 0.595,
    H: 1.840,
    D: 0.860,
    feetH: 0.040,
    doorW: 0.595,
    glassW: 0.430,
    glassH: 1.180,
    glassLeftMargin: 0.085,
    glassTopMargin: 0.085,
    bezelColor: 0x334155,
    dispenserW: 0.335,
    dispenserH: 0.265,
    dispenserCenterX: 0,
    dispenserBottomOffset: 0.195,
    dispenserStyle: 'gold_xy',
    interiorKind: 'drinks',
    interiorLanes: 4,
    feetStyle: 'tapered_legs',
    skinTheme: {
      topColor: '#C8CDD3',
      midColor: '#BAC0C7',
      bottomColor: '#ADB4BC',
      brandTitle: 'SV 10 SLIM',
      accentHex: '#CA8A04',
    },
    screenPreset: 'slim10',
    sideMountBox: { w: 0.163, h: 0.290, d: 0.055, topMargin: 0.350 },
    handle: { x: -0.595 / 2 + 0.032, y: 0.67, h: 0.14 },
  },

  VM_TVN_SV10_SLIM: {
    W: 0.570,
    H: 1.860,
    D: 0.755,
    feetH: 0.040,
    doorW: 0.570,
    glassW: 0.450,
    glassH: 1.240,
    glassLeftMargin: 0.060,
    glassTopMargin: 0.060,
    bezelColor: 0x64748B,
    dispenserW: 0.360,
    dispenserH: 0.225,
    dispenserCenterX: 0,
    dispenserBottomOffset: 0.130,
    dispenserStyle: 'taupe_slim',
    interiorKind: 'snacks',
    interiorLanes: 4,
    feetStyle: 'tapered_legs',
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 10 SLIM' },
    screenPreset: 'slim10',
    sideMountBox: {
      w: 0.210,
      h: 0.500,
      d: 0.055,
      topMargin: 0.300,
      screen: { w: 0.140, h: 0.215, topInset: 0.075 },
    },
    handle: { x: -0.570 / 2 + 0.025, y: 0.84, h: 0.11 },
  },
}

// Cabinets of the machine catalogue (smartven-interactive-catalogue.vercel.app). The elevator ones share their
// front with the frozen cabinets above.
Object.assign(STANDARD_SPECS, {
  SV22_SPIRAL_ELEVATOR: {
    ...STANDARD_SPECS.SV22_FROZEN!,
    W: 1.370,
    D: 0.900,
    dispenserStyle: 'blue_elevator',
    interiorKind: 'snacks',
    interiorLanes: 8,
    ledColor: undefined,
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 22 ELEVATOR', doorSplitRatio: 98 / 137 },
    screenPreset: 'chiller',
  },
  SV22_CONVEYOR: {
    ...STANDARD_SPECS.SV22_FROZEN!,
    W: 1.460,
    D: 0.900,
    doorW: 1.000,
    glassW: 0.820,
    glassLeftMargin: 0.090,
    dispenserW: 0.420,
    dispenserH: 0.180,
    dispenserCenterX: -1.460 / 2 + 0.500,
    dispenserStyle: 'blue_elevator',
    interiorKind: 'drinks',
    interiorLanes: 9,
    ledColor: undefined,
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 22 CONVEYOR', doorSplitRatio: 100 / 146 },
    screenPreset: 'chiller',
    handle: { x: 1.460 / 2 - 0.460 + 0.025, y: 1.05, h: 0.09 },
  },
  SV49_ELEVATOR: {
    ...STANDARD_SPECS.SV49_FROZEN!,
    dispenserStyle: 'blue_elevator',
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 49 ELEVATOR', doorSplitRatio: 98 / 116 },
    screenPreset: 'chiller',
  },
  SV22_PUSHER: {
    W: 1.100,
    H: 1.830,
    D: 0.900,
    feetH: 0.030,
    doorW: 0.640,
    glassW: 0.500,
    glassH: 1.190,
    glassLeftMargin: 0.110,
    glassTopMargin: 0.080,
    bezelColor: 0x0F172A,
    dispenserW: 0.520,
    dispenserH: 0.180,
    dispenserCenterX: 0,
    dispenserBottomOffset: 0.220,
    dispenserStyle: 'push_flap',
    interiorKind: 'cosmetics',
    interiorLanes: 10,
    feetStyle: 'tapered_legs',
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 22 PUSHER' },
    screenPreset: 'chiller',
    towerScreen: { w: 0.300, h: 0.533, topMargin: 0.160 },
  },
  SV7: {
    W: 1.000,
    H: 1.790,
    D: 0.850,
    feetH: 0.060,
    doorW: 0.780,
    glassW: 0.620,
    glassH: 1.180,
    glassLeftMargin: 0.080,
    glassTopMargin: 0.080,
    bezelColor: 0x334155,
    dispenserW: 0.380,
    dispenserH: 0.150,
    dispenserCenterX: -1.000 / 2 + 0.390,
    dispenserBottomOffset: 0.210,
    dispenserStyle: 'push_flap',
    interiorKind: 'snacks',
    interiorLanes: 6,
    feetStyle: 'tapered_legs',
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'SV 7', doorSplitRatio: 78 / 100 },
    screenPreset: 'slim10',
    towerScreen: { w: 0.095, h: 0.155, topMargin: 0.480 },
  },
  // shortcut: a generic claw machine, the catalogue has none; replace when there are drawings of the real one.
  CLAW: {
    W: 0.850,
    H: 1.800,
    D: 0.850,
    feetH: 0.060,
    doorW: 0.850,
    glassW: 0.730,
    glassH: 0.950,
    glassLeftMargin: 0.060,
    glassTopMargin: 0.140,
    bezelColor: 0x334155,
    dispenserW: 0.300,
    dispenserH: 0.260,
    dispenserCenterX: -0.190,
    dispenserBottomOffset: 0.180,
    dispenserStyle: 'push_flap',
    interiorKind: 'claw',
    interiorLanes: 6,
    feetStyle: 'tapered_legs',
    skinTheme: { ...LIGHT_SKIN, brandTitle: 'CLAW MACHINE' },
    screenPreset: 'slim10',
    sideMountBox: { w: 0.210, h: 0.340, d: 0.040, topMargin: 1.180 },
  },
} satisfies Partial<Record<Vending3DModelType, StandardChillerGlassSpec>>)

/**
 * Parameterized builder covering all glass-front cabinet architectures cleanly
 */
function buildStandardVendingModel(spec: StandardChillerGlassSpec): VendingModelInstance {
  const root = new THREE.Group()
  const { W, H, D, feetH, doorW } = spec
  const bodyCenterY = feetH + H / 2
  const frontZ = D / 2

  const glassLeftX = -W / 2 + spec.glassLeftMargin
  const glassCenterX = glassLeftX + spec.glassW / 2
  const glassBottomFromBody = H - spec.glassTopMargin - spec.glassH
  const glassCenterY = feetH + glassBottomFromBody + spec.glassH / 2

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1E293B,
    metalness: 0.55,
    roughness: 0.35,
  })
  const coreMat = new THREE.MeshStandardMaterial({
    color: spec.skinTheme.darkBody ? 0x3F4349 : 0xCBD5E1,
    metalness: 0.3,
    roughness: 0.4,
  })
  const extraTextures: THREE.Texture[] = []

  const towerW = W - doorW

  let doorGlassMesh: THREE.Mesh | null = null

  if (spec.frontDoorScreen) {
    // Solid cabinet body for full-door touchscreen models (SV49_TCN, SV49_FROZEN)
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), coreMat)
    body.position.set(0, bodyCenterY, 0)
    body.castShadow = true
    body.receiveShadow = true
    root.add(body)
  } else {
    // 1. Hollow structural chassis around display cavity
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.04), coreMat)
    backWall.position.set(0, bodyCenterY, -D / 2 + 0.02)
    backWall.castShadow = true
    backWall.receiveShadow = true
    root.add(backWall)

    const roof = new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, D), coreMat)
    roof.position.set(0, feetH + H - 0.02, 0)
    roof.castShadow = true
    root.add(roof)

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, D), coreMat)
    basePlate.position.set(0, feetH + 0.02, 0)
    basePlate.receiveShadow = true
    root.add(basePlate)

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.04, H, D), coreMat)
    leftWall.position.set(-W / 2 + 0.02, bodyCenterY, 0)
    leftWall.castShadow = true
    root.add(leftWall)

    // Right wall or tower block
    if (towerW > 0.08) {
      const towerCore = new THREE.Mesh(new THREE.BoxGeometry(towerW, H, D), coreMat)
      towerCore.position.set(W / 2 - towerW / 2, bodyCenterY, 0)
      towerCore.castShadow = true
      towerCore.receiveShadow = true
      root.add(towerCore)
    } else {
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.04, H, D), coreMat)
      rightWall.position.set(W / 2 - 0.02, bodyCenterY, 0)
      rightWall.castShadow = true
      root.add(rightWall)
    }

    // Front framing plates above/below glass cavity
    const lowerPlate = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, glassBottomFromBody, 0.04),
      coreMat,
    )
    lowerPlate.position.set(-W / 2 + doorW / 2, feetH + glassBottomFromBody / 2, frontZ - 0.02)
    root.add(lowerPlate)

    const upperPlate = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, spec.glassTopMargin, 0.04),
      coreMat,
    )
    upperPlate.position.set(-W / 2 + doorW / 2, feetH + H - spec.glassTopMargin / 2, frontZ - 0.02)
    root.add(upperPlate)

    // 2. Display cavity interior & shelves
    buildDisplayInterior(root, {
      centerX: glassCenterX,
      centerY: glassCenterY,
      centerZ: 0.02,
      width: spec.glassW + 0.02,
      height: spec.glassH,
      depth: D - 0.12,
      shelfCount: 5,
      lanes: spec.interiorLanes,
      productKind: spec.interiorKind,
      ledColor: spec.ledColor,
    })

    // 3. Glass window + closed 4-sided frame
    doorGlassMesh = buildRectWindowAndBezel(root, {
      cx: glassCenterX,
      cy: glassCenterY,
      z: frontZ + 0.015,
      w: spec.glassW,
      h: spec.glassH,
      bezelColor: spec.bezelColor,
    })
  }

  // 4. Dispenser chute
  const dispenserCY = feetH + spec.dispenserBottomOffset + spec.dispenserH / 2
  const dispTex = buildDispenserHatch(root, {
    cx: spec.dispenserCenterX,
    cy: dispenserCY,
    z: frontZ + 0.008,
    w: spec.dispenserW,
    h: spec.dispenserH,
    style: spec.dispenserStyle,
  })
  if (dispTex) extraTextures.push(dispTex)

  // 5. Screen & Console Controls
  const screenTex = createInteractiveScreenTexture(spec.screenPreset)
  let screenMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null

  if (spec.frontDoorScreen) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(spec.glassW + 0.036, spec.glassH + 0.036, 0.022),
      darkMetalMat,
    )
    bezel.position.set(glassCenterX, glassCenterY, frontZ + 0.011)
    root.add(bezel)

    screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.glassW, spec.glassH),
      new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.12, emissive: 0x1E293B, emissiveIntensity: 0.25 }),
    ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
    screenMesh.position.set(glassCenterX, glassCenterY, frontZ + 0.023)
    root.add(screenMesh)
  } else if (spec.towerScreen) {
    const { w, h, topMargin } = spec.towerScreen
    const tx = W / 2 - towerW / 2
    const ty = feetH + H - topMargin - h / 2
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.024, h + 0.024, 0.02), darkMetalMat)
    bezel.position.set(tx, ty, frontZ + 0.01)
    root.add(bezel)

    screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.16, emissive: 0x1E293B, emissiveIntensity: 0.2 }),
    ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
    screenMesh.position.set(tx, ty, frontZ + 0.021)
    root.add(screenMesh)
  } else if (spec.sideMountBox) {
    const sb = spec.sideMountBox
    const boxX = W / 2 - sb.w / 2 - 0.015
    const boxY = feetH + H - sb.topMargin - sb.h / 2
    const box = new THREE.Mesh(new THREE.BoxGeometry(sb.w, sb.h, sb.d), darkMetalMat)
    box.position.set(boxX, boxY, frontZ + sb.d / 2)
    box.castShadow = true
    root.add(box)

    const sw = sb.screen?.w ?? sb.w - 0.03
    const sh = sb.screen?.h ?? sb.h - 0.06
    const sy = sb.screen
      ? boxY + sb.h / 2 - sb.screen.topInset - sh / 2
      : boxY
    screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(sw, sh),
      new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.16, emissive: 0x1E293B, emissiveIntensity: 0.2 }),
    ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
    screenMesh.position.set(boxX, sy, frontZ + sb.d + 0.002)
    root.add(screenMesh)
  }

  // Right-hand slim payment hardware strip (SV49_FROZEN, SV49_TCN) or fallback screen strip
  if (spec.slimTowerBar || !screenMesh) {
    const bar = spec.slimTowerBar ?? { w: 0.105, h: 0.41, topMargin: 0.35, color: 0x0F172A }
    const barX = bar.xOffsetFromRight
      ? W / 2 - bar.xOffsetFromRight - bar.w / 2
      : W / 2 - towerW / 2
    const barY = feetH + H - bar.topMargin - bar.h / 2

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(bar.w + 0.02, bar.h + 0.02, 0.018),
      new THREE.MeshStandardMaterial({ color: bar.color, metalness: 0.4, roughness: 0.3 }),
    )
    bezel.position.set(barX, barY, frontZ + 0.009)
    root.add(bezel)

    const barTex = spec.frontDoorScreen
      ? createSlimPaymentTexture(spec.skinTheme.accentHex)
      : screenTex
    if (spec.frontDoorScreen) {
      extraTextures.push(barTex)
    }

    const barFace = new THREE.Mesh(
      new THREE.PlaneGeometry(bar.w, bar.h),
      new THREE.MeshStandardMaterial({ map: barTex, roughness: 0.22, emissive: 0x0F172A, emissiveIntensity: 0.16 }),
    ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
    barFace.position.set(barX, barY, frontZ + 0.019)
    root.add(barFace)

    if (!screenMesh) {
      screenMesh = barFace
    }

    if (bar.handleBeside) {
      const latch = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.085, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xCA8A04, metalness: 0.5, roughness: 0.3 }),
      )
      latch.position.set(barX + bar.w / 2 + 0.032, barY - bar.h / 2 + 0.08, frontZ + 0.012)
      root.add(latch)
    }
  }

  // Optional TCN stacked green buttons & indicator
  if (spec.tcnButtons) {
    const greenBtnMat = new THREE.MeshStandardMaterial({ color: 0x4CAF50, roughness: 0.3, metalness: 0.2 })
    const { x, startY } = spec.tcnButtons
    ;[0, -0.09].forEach((dy) => {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.072, 0.016), greenBtnMat)
      btn.position.set(x, feetH + startY + dy, frontZ + 0.01)
      root.add(btn)
    })
    const coinSlot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.025, 0.016), darkMetalMat)
    coinSlot.position.set(x, feetH + startY - 0.17, frontZ + 0.01)
    root.add(coinSlot)
  }

  // Optional handle
  if (spec.handle) {
    const hMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, spec.handle.h, 0.022), darkMetalMat)
    hMesh.position.set(spec.handle.x, feetH + spec.handle.y, frontZ + 0.014)
    root.add(hMesh)
  }

  // 6. Feet / Casters
  buildBaseFeet(root, { W, D, feetH, style: spec.feetStyle })

  // 7. Full-Coverage 4-Side Stickers
  const frontGeom = spec.frontDoorScreen
    ? createFrontWrapGeometry(W, H)
    : createFrontWrapGeometry(W, H, rectHolePoints(glassLeftX, glassBottomFromBody, spec.glassW, spec.glassH))

  return attachFourSideStickers(root, {
    W,
    H,
    D,
    feetH,
    frontGeom,
    skinTheme: spec.skinTheme,
    screenMesh,
    screenTex,
    screenPreset: spec.screenPreset,
    extraTextures,
    doorGlass: doorGlassMesh
      ? {
          mesh: doorGlassMesh,
          repeat: [spec.glassW / W, spec.glassH / H],
          offset: [(glassLeftX + W / 2) / W, glassBottomFromBody / H],
        }
      : undefined,
  })
}

/**
 * SV 55: Massive 55" Digital Touchscreen Vending (No transparent glass window; 127 x 89.3 x 192.5 cm)
 */
function buildSV55Model(): VendingModelInstance {
  const root = new THREE.Group()
  const W = 1.270
  const H = 1.875
  const D = 0.893
  const feetH = 0.040
  const bodyCenterY = feetH + H / 2
  const frontZ = D / 2

  const coreMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.25, roughness: 0.35 })
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, metalness: 0.5, roughness: 0.35 })

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), coreMat)
  body.position.set(0, bodyCenterY, 0)
  body.castShadow = true
  body.receiveShadow = true
  root.add(body)

  // Huge 55" Portrait Screen (67.9 x 110.7 cm on left 95cm door; 13.6cm margin, 18.7cm top margin)
  const sw = 0.679
  const sh = 1.107
  const sx = -W / 2 + 0.136 + sw / 2 // -0.1595m
  const sy = feetH + (H - 0.187 - sh / 2)

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, sh + 0.04, 0.022), darkMetalMat)
  bezel.position.set(sx, sy, frontZ + 0.011)
  root.add(bezel)

  const screenTex = createInteractiveScreenTexture('big55')
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(sw, sh),
    new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.12, emissive: 0x1E293B, emissiveIntensity: 0.25 }),
  ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  screenMesh.position.set(sx, sy, frontZ + 0.023)
  root.add(screenMesh)

  // Green + Dual Yellow Arrows Dispenser Chute (45.9 x 30.0 cm, 4.0 cm below 55" screen)
  const chuteTex = buildDispenserHatch(root, {
    cx: sx,
    cy: feetH + 0.241 + 0.150,
    z: frontZ + 0.008,
    w: 0.459,
    h: 0.300,
    style: 'green_arrows_55',
  })

  // Vertical door latch on right column (85.8 cm from bottom)
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.095, 0.022), darkMetalMat)
  handle.position.set(W / 2 - 0.31 + 0.032, feetH + 0.858, frontZ + 0.012)
  root.add(handle)

  buildBaseFeet(root, { W, D, feetH, style: 'casters' })

  return attachFourSideStickers(root, {
    W,
    H,
    D,
    feetH,
    frontGeom: createFrontWrapGeometry(W, H),
    skinTheme: {
      topColor: '#F8FAFC',
      midColor: '#EEF2F6',
      bottomColor: '#E2E8F0',
      brandTitle: 'SV 55 ULTRA',
      accentHex: '#22C55E',
      doorSplitRatio: 95 / 127,
    },
    screenMesh,
    screenTex,
    screenPreset: 'big55',
    extraTextures: chuteTex ? [chuteTex] : [],
  })
}

/**
 * SV WM: Wall-Mounted Compact Kiosk (700 x 313 x 1000 mm, elevated at wall height)
 */
function buildSVWMModel(): VendingModelInstance {
  const root = new THREE.Group()
  const W = 0.700
  const H = 1.000
  const D = 0.313
  const feetH = 0.460 // Elevated at wall-mount viewing height (~0.46m to ~1.46m)
  const bodyCenterY = feetH + H / 2
  const frontZ = D / 2

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, metalness: 0.35, roughness: 0.4 })

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), coreMat)
  body.position.set(0, bodyCenterY, 0)
  body.castShadow = true
  body.receiveShadow = true
  root.add(body)

  // Subtle rear wall mounting bar bracket
  const mountBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.75, 0.05, 0.02), darkMat)
  mountBar.position.set(0, bodyCenterY, -D / 2 - 0.01)
  root.add(mountBar)

  // LCD 21.5" Portrait Display (270 x 479 mm) on front door
  const sw = 0.270
  const sh = 0.479
  const sx = -0.055
  const sy = feetH + 0.625

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.028, sh + 0.028, 0.02), darkMat)
  bezel.position.set(sx, sy, frontZ + 0.01)
  root.add(bezel)

  const screenTex = createInteractiveScreenTexture('wallmount')
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(sw, sh),
    new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.16, emissive: 0x1E293B, emissiveIntensity: 0.2 }),
  ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  screenMesh.position.set(sx, sy, frontZ + 0.021)
  root.add(screenMesh)

  // Lower compact pickup tray (365 x 140 mm)
  buildDispenserHatch(root, {
    cx: sx,
    cy: feetH + 0.20,
    z: frontZ + 0.008,
    w: 0.365,
    h: 0.140,
    style: 'wall_chute',
  })

  // Right control room scanner / keypad module
  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.018), darkMat)
  ctrlBox.position.set(0.24, feetH + 0.35, frontZ + 0.01)
  root.add(ctrlBox)

  return attachFourSideStickers(root, {
    W,
    H,
    D,
    feetH,
    frontGeom: createFrontWrapGeometry(W, H),
    skinTheme: {
      topColor: '#CBD5E1',
      midColor: '#B8C4D0',
      bottomColor: '#94A3B8',
      brandTitle: 'SV WALL MOUNT',
      accentHex: '#3B82F6',
      doorSplitRatio: 560 / 700,
    },
    screenMesh,
    screenTex,
    screenPreset: 'wallmount',
  })
}

/** Closed polygon `points` with corners rounded by `radius` (clamped to half of each edge). */
function roundedPolygonShape(points: Array<[number, number]>, radius: number): THREE.Shape {
  const shape = new THREE.Shape()
  const n = points.length
  const cut = (from: [number, number], to: [number, number]): [number, number] => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1])
    const r = Math.min(radius, len / 2) / len
    return [from[0] + (to[0] - from[0]) * r, from[1] + (to[1] - from[1]) * r]
  }
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n]
    const curr = points[i]
    const next = points[(i + 1) % n]
    const a = cut(curr, prev)
    const b = cut(curr, next)
    if (i === 0) shape.moveTo(a[0], a[1])
    else shape.lineTo(a[0], a[1])
    shape.quadraticCurveTo(curr[0], curr[1], b[0], b[1])
  }
  shape.closePath()
  return shape
}

/** Convex polygon grown outwards by `t` on every edge. */
function growConvexPolygon(points: Array<[number, number]>, t: number): Array<[number, number]> {
  const n = points.length
  const cx = points.reduce((sum, p) => sum + p[0], 0) / n
  const cy = points.reduce((sum, p) => sum + p[1], 0) / n
  // Each edge as a line moved outwards: point + direction.
  const lines = points.map((p, i) => {
    const q = points[(i + 1) % n]
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const len = Math.hypot(dx, dy)
    let nx = -dy / len
    let ny = dx / len
    if (nx * ((p[0] + q[0]) / 2 - cx) + ny * ((p[1] + q[1]) / 2 - cy) < 0) {
      nx = -nx
      ny = -ny
    }
    return { px: p[0] + nx * t, py: p[1] + ny * t, dx, dy }
  })
  return lines.map((l2, i) => {
    const l1 = lines[(i - 1 + n) % n]
    const det = l1.dx * l2.dy - l1.dy * l2.dx
    const u = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / det
    return [l1.px + l1.dx * u, l1.py + l1.dy * u]
  })
}

/**
 * VM FUJI PINK (SV22NC Pusher Arm), after the design drawing "3D MODEL PORTRAIT A4 Fuji Pink" (May 2026):
 * white cabinet 140 x 92.5 x 192 cm; left door 99 cm with a 77 x 160 cm window whose bottom-right corner is cut
 * off, inside a raised rounded frame; right console 36 cm wide with speakers, a 31.5 x 51.5 cm screen, QR and card
 * reader, a pickup band with a `<` wing over the door and a wing round the right side, and a `^` notch at the foot.
 */
function buildVMFujiPinkModel(): VendingModelInstance {
  const root = new THREE.Group()
  const W = 1.400
  const H = 1.920
  const D = 0.925
  const feetH = 0.080
  const bodyCenterY = feetH + H / 2
  const frontZ = D / 2
  // Drawing x (cm from the left edge) and y (cm from the cabinet's foot) to model metres.
  const X = (cm: number) => -W / 2 + cm / 100
  const Y = (cm: number) => cm / 100

  // Window, bottom-right corner cut from 34.5 cm up on the right to 52 cm across at the bottom.
  const polyHole: Array<[number, number]> = [
    [X(5.5), Y(16)],
    [X(5.5), Y(176)],
    [X(82.5), Y(176)],
    [X(82.5), Y(34.5)],
    [X(52), Y(16)],
  ]

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xF8F8F6, metalness: 0.05, roughness: 0.45 })
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xECEDEB, metalness: 0.05, roughness: 0.4 })
  const consoleMat = new THREE.MeshStandardMaterial({ color: 0xD3D6DA, metalness: 0.3, roughness: 0.38 })
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xC5C9CE, metalness: 0.3, roughness: 0.38 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, metalness: 0.4, roughness: 0.4 })
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xF2A7B0, metalness: 0.1, roughness: 0.45 })

  const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    root.add(mesh)
    return mesh
  }
  /** A flat shape on the front, `depth` thick, its back at `z`. */
  const addPlate = (shape: THREE.Shape, depth: number, mat: THREE.Material, z: number) => {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }), mat)
    mesh.position.set(0, feetH, z)
    mesh.castShadow = true
    root.add(mesh)
    return mesh
  }

  // 1. Hollow white cabinet
  addBox(W, H, 0.04, whiteMat, 0, bodyCenterY, -D / 2 + 0.02)
  addBox(W, 0.04, D, whiteMat, 0, feetH + H - 0.02, 0)
  addBox(W, 0.04, D, whiteMat, 0, feetH + 0.02, 0).receiveShadow = true
  addBox(0.04, H, D, whiteMat, -W / 2 + 0.02, bodyCenterY, 0)
  addBox(0.04, H, D, whiteMat, W / 2 - 0.02, bodyCenterY, 0)
  // Front panel round the window (the front wrap lies on it)
  const frontPanel = new THREE.Shape()
  frontPanel.moveTo(-W / 2, 0)
  frontPanel.lineTo(W / 2, 0)
  frontPanel.lineTo(W / 2, H)
  frontPanel.lineTo(-W / 2, H)
  frontPanel.closePath()
  frontPanel.holes.push(new THREE.Path(polyHole.map(([x, y]) => new THREE.Vector2(x, y))))
  addPlate(frontPanel, 0.03, whiteMat, frontZ - 0.03)

  // 2. Interior display behind the window
  buildDisplayInterior(root, {
    centerX: X(44),
    centerY: feetH + Y(96),
    centerZ: 0.02,
    width: 0.79,
    height: 1.6,
    depth: D - 0.12,
    shelfCount: 6,
    lanes: 6,
    productKind: 'cosmetics',
  })

  // Wall between the display and the console, or the cabinet looks hollow through the window
  addBox(0.04, H - 0.08, D - 0.07, whiteMat, X(86), bodyCenterY, 0.005)

  // 3. Window glass and its raised rounded frame (about 7 cm wide, up to the cabinet's edge on the left, door edge
  // at 90 cm)
  const glassShape = new THREE.Shape()
  glassShape.moveTo(polyHole[0][0], polyHole[0][1])
  for (let i = 1; i < polyHole.length; i++) glassShape.lineTo(polyHole[i][0], polyHole[i][1])
  glassShape.closePath()
  const glassMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(glassShape),
    new THREE.MeshPhysicalMaterial({
      color: 0xF1F5F9,
      transmission: 0.92,
      opacity: 0.2,
      transparent: true,
      roughness: 0.05,
      ior: 1.5,
    }),
  )
  glassMesh.position.set(0, feetH, frontZ + 0.012)
  root.add(glassMesh)

  const frameOuter = growConvexPolygon(polyHole, 0.075).map(([x, y]): [number, number] => [Math.max(x, X(0)), y])
  const doorFrame = roundedPolygonShape(frameOuter, 0.09)
  // Its hole ends inside the seal: two walls on the same surface flicker
  doorFrame.holes.push(roundedPolygonShape(growConvexPolygon(polyHole, 0.003), 0.0375))
  addPlate(doorFrame, 0.022, frameMat, frontZ + 0.004)
  // Thin dark seal round the glass
  const seal = roundedPolygonShape(growConvexPolygon(polyHole, 0.006), 0.04)
  seal.holes.push(roundedPolygonShape(polyHole, 0.035))
  addPlate(seal, 0.024, darkMat, frontZ + 0.004)

  // Cooling grille above the door, 15–63 cm
  for (let i = 0; i < 14; i++) {
    addBox(0.016, 0.065, 0.012, darkMat, X(16.5 + i * 3.4), feetH + Y(186.5), frontZ + 0.008)
  }

  // 4. Console 99–135 cm, from 9 cm to 2 cm above the cabinet, with a `^` notch at its foot
  const consoleL = X(99)
  const consoleR = X(135)
  const consoleCX = (consoleL + consoleR) / 2
  const consoleShape = new THREE.Shape()
  consoleShape.moveTo(consoleL, Y(9))
  consoleShape.lineTo(consoleCX, Y(21))
  consoleShape.lineTo(consoleR, Y(9))
  consoleShape.lineTo(consoleR, Y(194))
  consoleShape.lineTo(consoleL, Y(194))
  consoleShape.closePath()
  const consoleFront = frontZ + 0.03
  addPlate(consoleShape, 0.03, consoleMat, frontZ)
  // Cap on top, from the console's back over the cabinet
  addBox(0.36, 0.03, 0.1, whiteMat, consoleCX, feetH + Y(192.5), frontZ - 0.05)

  // Top: accent slot, two speakers and the camera between them
  addBox(0.3, 0.012, 0.006, accentMat, consoleCX, feetH + Y(183), consoleFront + 0.003)
  for (const dx of [-0.085, 0.085]) {
    const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 24), darkMat)
    speaker.rotation.x = Math.PI / 2
    speaker.scale.set(1.25, 1, 0.8)
    speaker.position.set(consoleCX + dx, feetH + Y(171), consoleFront + 0.004)
    root.add(speaker)
  }
  addBox(0.045, 0.012, 0.006, darkMat, consoleCX, feetH + Y(171), consoleFront + 0.003)

  // Screen 31.5 x 51.5 cm (bezel), 108–159.5 cm
  const screenCY = feetH + Y(133.75)
  addBox(0.315, 0.515, 0.012, darkMat, consoleCX, screenCY, consoleFront + 0.006)
  const screenTex = createInteractiveScreenTexture('fuji')
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.285, 0.485),
    new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.16, emissive: 0x2E1025, emissiveIntensity: 0.22 }),
  ) as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  screenMesh.position.set(consoleCX, screenCY, consoleFront + 0.0125)
  root.add(screenMesh)

  // Payment strip 79–97.5 cm: QR scanner window and card reader
  const payCY = feetH + Y(88.25)
  addBox(0.36, 0.185, 0.02, whiteMat, consoleCX, payCY, consoleFront + 0.01)
  addBox(0.06, 0.065, 0.006, darkMat, X(108), payCY, consoleFront + 0.023)
  addBox(0.048, 0.053, 0.007, whiteMat, X(108), payCY, consoleFront + 0.025)
  addBox(0.1, 0.125, 0.012, frameMat, X(124), payCY, consoleFront + 0.026)
  addBox(0.07, 0.008, 0.004, darkMat, X(124), payCY + 0.035, consoleFront + 0.033)

  // Pickup band 48–77.5 cm: `<` wing over the door from 78 cm, past the right side to 141 cm
  const bandLo = Y(48)
  const bandHi = Y(77.5)
  const bandMid = (bandLo + bandHi) / 2
  const band = new THREE.Shape()
  band.moveTo(X(84.5), bandLo)
  band.lineTo(X(141), bandLo)
  band.lineTo(X(141), bandHi)
  band.lineTo(X(84.5), bandHi)
  band.lineTo(X(78), bandMid)
  band.closePath()
  const bandFront = consoleFront + 0.03
  addPlate(band, bandFront - frontZ, wingMat, frontZ)
  // `<` groove on the wing
  for (const sign of [1, -1]) {
    const groove = addBox(0.085, 0.01, 0.004, darkMat, X(85.5), feetH + bandMid + sign * 0.03, bandFront + 0.002)
    groove.rotation.z = sign * 0.95
  }
  // Wing round the right side, with a lock
  addBox(0.012, bandHi - bandLo, 0.2, wingMat, W / 2 + 0.006, feetH + bandMid, frontZ - 0.1 + (bandFront - frontZ))
  addBox(0.006, 0.05, 0.025, darkMat, W / 2 + 0.014, feetH + bandMid, frontZ - 0.09)

  // Pickup door 26 x 25.5 cm: yellow rounded rim round a window
  const doorW = 0.26
  const doorH = 0.255
  const doorCY = Y(63)
  const rimOuter: Array<[number, number]> = [
    [consoleCX - doorW / 2, doorCY - doorH / 2],
    [consoleCX - doorW / 2, doorCY + doorH / 2],
    [consoleCX + doorW / 2, doorCY + doorH / 2],
    [consoleCX + doorW / 2, doorCY - doorH / 2],
  ]
  const rimInner = growConvexPolygon(rimOuter, -0.025)
  const rim = roundedPolygonShape(rimOuter, 0.04)
  rim.holes.push(roundedPolygonShape(rimInner, 0.025))
  addPlate(rim, 0.012, new THREE.MeshStandardMaterial({ color: 0xE4DC4C, metalness: 0.2, roughness: 0.4 }), bandFront)
  const pane = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedPolygonShape(rimInner, 0.025)),
    new THREE.MeshStandardMaterial({ color: 0xE9C9CB, metalness: 0.1, roughness: 0.2, transparent: true, opacity: 0.85 }),
  )
  pane.position.set(0, feetH, bandFront + 0.002)
  root.add(pane)

  // `^` stripe above the notch
  for (const sign of [1, -1]) {
    const stripe = addBox(0.17, 0.012, 0.004, accentMat, consoleCX + sign * 0.075, feetH + Y(26), consoleFront + 0.002)
    stripe.rotation.z = -sign * Math.atan2(0.12, 0.18)
  }

  buildBaseFeet(root, { W, D, feetH, style: 'casters' })

  return attachFourSideStickers(root, {
    W,
    H,
    D,
    feetH,
    frontGeom: createFrontWrapGeometry(W, H, polyHole),
    skinTheme: {
      topColor: '#FFFFFF',
      midColor: '#F8F8F6',
      bottomColor: '#EFEFEC',
      brandTitle: 'FUJI PINK',
      accentHex: '#F472B6',
      doorSplitRatio: 99 / 140,
    },
    screenMesh,
    screenTex,
    screenPreset: 'fuji',
    // Chamfered ShapeGeometry UVs are raw shape coords, so map them into the
    // normalized front-wrap space to cover the door window with the sticker.
    doorGlass: {
      mesh: glassMesh as unknown as THREE.Mesh,
      repeat: [1 / W, 1 / H],
      offset: [0.5, 0],
    },
  })
}

/**
 * Attaches the 4 full-coverage sticker wrap planes (Front, Left, Right, Back) & returns unified instance
 */
function attachFourSideStickers(
  root: THREE.Group,
  opts: {
    W: number
    H: number
    D: number
    feetH: number
    frontGeom: THREE.BufferGeometry
    skinTheme: SkinTheme
    screenMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
    screenTex: THREE.CanvasTexture
    screenPreset: ScreenPreset
    extraTextures?: THREE.Texture[]
    doorGlass?: DoorGlassRegion
  },
): VendingModelInstance {
  const { W, H, D, feetH, frontGeom, skinTheme, screenMesh, screenPreset, doorGlass } = opts
  const bodyCenterY = feetH + H / 2
  const frontZ = D / 2

  const defaultFront = createDefaultSkinTexture('front', W / H, skinTheme)
  const defaultLeft = createDefaultSkinTexture('left', D / H, skinTheme)
  const defaultRight = createDefaultSkinTexture('right', D / H, skinTheme)
  const defaultBack = createDefaultSkinTexture('back', W / H, skinTheme)

  const defaults: Record<StickerSide, THREE.CanvasTexture> = {
    front: defaultFront,
    left: defaultLeft,
    right: defaultRight,
    back: defaultBack,
  }

  const makeWrapMat = (tex: THREE.CanvasTexture) =>
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.08 })

  const frontMesh = new THREE.Mesh(frontGeom, makeWrapMat(defaultFront))
  frontMesh.name = 'Sticker_Front'
  frontMesh.position.set(0, feetH, frontZ + 0.002)
  root.add(frontMesh)

  const leftMesh = new THREE.Mesh(new THREE.PlaneGeometry(D, H), makeWrapMat(defaultLeft))
  leftMesh.name = 'Sticker_Left'
  leftMesh.rotation.y = -Math.PI / 2
  leftMesh.position.set(-W / 2 - 0.002, bodyCenterY, 0)
  root.add(leftMesh)

  const rightMesh = new THREE.Mesh(new THREE.PlaneGeometry(D, H), makeWrapMat(defaultRight))
  rightMesh.name = 'Sticker_Right'
  rightMesh.rotation.y = Math.PI / 2
  rightMesh.position.set(W / 2 + 0.002, bodyCenterY, 0)
  root.add(rightMesh)

  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), makeWrapMat(defaultBack))
  backMesh.name = 'Sticker_Back'
  backMesh.rotation.y = Math.PI
  backMesh.position.set(0, bodyCenterY, -D / 2 - 0.002)
  root.add(backMesh)

  const stickerMeshes: Record<
    StickerSide,
    THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  > = {
    front: frontMesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>,
    left: leftMesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>,
    right: rightMesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>,
    back: backMesh as unknown as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>,
  }

  function resetStickerMaterial(side: StickerSide) {
    const mesh = stickerMeshes[side]
    if (!mesh) return
    mesh.material.map = defaults[side]
    mesh.material.color.setHex(0xFFFFFF)
    mesh.material.needsUpdate = true
  }

  function updateScreenTexture(accentColor?: string) {
    const newTex = createInteractiveScreenTexture(screenPreset, accentColor)
    screenMesh.material.map?.dispose()
    screenMesh.material.map = newTex
    screenMesh.material.needsUpdate = true
  }

  function dispose() {
    defaultFront.dispose()
    defaultLeft.dispose()
    defaultRight.dispose()
    defaultBack.dispose()
    opts.screenTex.dispose()
    opts.extraTextures?.forEach((t) => t.dispose())
    root.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose())
        } else if (child.material) {
          child.material.dispose()
        }
      }
    })
  }

  return {
    root,
    stickerMeshes,
    screenMesh,
    doorGlass,
    updateScreenTexture,
    resetStickerMaterial,
    dispose,
  }
}

/**
 * Dispatcher building any of the 9 models defined in /Users/kickavenue/Downloads/SV Gambar Kerja
 */
export function buildSVSeriesModel(type: Vending3DModelType): VendingModelInstance | null {
  if (type === 'SV55') return buildSV55Model()
  if (type === 'SV_WM') return buildSVWMModel()
  if (type === 'VM_FUJI_PINK') return buildVMFujiPinkModel()

  const spec = STANDARD_SPECS[type]
  if (!spec) return null
  return buildStandardVendingModel(spec)
}
