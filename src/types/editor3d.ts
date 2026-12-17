// 3D Vending Machine Model & Sticker Configuration
// References:
// - Gambar Kerja SV 22 Chiller & Figma 5.3-D-UI Settings (1097:21058)
// - Cardshack Indonesia Mock-up (Cardshack Vending_Indonesia_Mock_02 Nov 2026.ai)
// - SV Gambar Kerja (SV 22 Frozen, SV 49 Frozen, SV 49 TCN, SV 55, SV WM, VM Fuji Pink, SV 10 XY Slim, TCN SV 10 Big, SV 10 Slim TCN)

import type * as THREE from 'three'
import type { NewVendingType } from './kelolaVending'

export type StickerSide = 'front' | 'left' | 'right' | 'back'

export type Vending3DModelType =
  | 'SV22'
  | 'CARDSHACK'
  | 'SV22_FROZEN'
  | 'SV49_FROZEN'
  | 'SV49_TCN'
  | 'SV55'
  | 'SV_WM'
  | 'VM_FUJI_PINK'
  | 'VM_SV10_XY_SLIM'
  | 'VM_TCN_SV10_BIG'
  | 'VM_TVN_SV10_SLIM'
  | 'SV22_SPIRAL_ELEVATOR'
  | 'SV22_CONVEYOR'
  | 'SV49_ELEVATOR'
  | 'SV22_PUSHER'
  | 'SV7'
  | 'CLAW'

export interface Vending3DModelMeta {
  id: Vending3DModelType
  label: string
  shortName: string
  dimensionsLabel: string
  filePrefix: string
  category: string
  cameraPos: [number, number, number]
  cameraTarget: [number, number, number]
}

export const VENDING_3D_MODELS: Vending3DModelMeta[] = [
  {
    id: 'SV22',
    label: 'SV 22 Chiller (128 × 75.5 × 197 cm)',
    shortName: 'SV 22 Chiller',
    dimensionsLabel: '128 × 75.5 × 197 cm',
    filePrefix: 'SV22_Chiller',
    category: 'Chiller Series',
    cameraPos: [2.45, 1.45, 2.95],
    cameraTarget: [0, 1.02, 0],
  },
  {
    id: 'CARDSHACK',
    label: 'Cardshack Full-Wrap (125.5 × 79 × 185.5 cm)',
    shortName: 'Cardshack Vending',
    dimensionsLabel: '125.5 × 79 × 185.5 cm',
    filePrefix: 'Cardshack_Vending',
    category: 'Custom Series',
    cameraPos: [2.45, 1.45, 2.95],
    cameraTarget: [0, 0.98, 0],
  },
  {
    id: 'SV22_FROZEN',
    label: 'SV 22 Frozen Elevator (138 × 88 × 198 cm)',
    shortName: 'SV 22 Frozen',
    dimensionsLabel: '138 × 88 × 198 cm',
    filePrefix: 'SV22_Frozen',
    category: 'Frozen Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.02, 0],
  },
  {
    id: 'SV49_FROZEN',
    label: 'SV 49 Frozen Elevator (116 × 94.5 × 197 cm)',
    shortName: 'SV 49 Frozen',
    dimensionsLabel: '116 × 94.5 × 197 cm',
    filePrefix: 'SV49_Frozen',
    category: 'Frozen Series',
    cameraPos: [2.45, 1.45, 2.95],
    cameraTarget: [0, 1.02, 0],
  },
  {
    id: 'SV49_TCN',
    label: 'SV 49 Chiller (105.5 × 90 × 197 cm)',
    shortName: 'SV 49 Chiller',
    dimensionsLabel: '105.5 × 90 × 197 cm',
    filePrefix: 'SV49_TCN_Chiller',
    category: 'Chiller Series',
    cameraPos: [2.35, 1.45, 2.9],
    cameraTarget: [0, 1.02, 0],
  },
  {
    id: 'SV55',
    label: 'SV 55" Full Touchscreen (127 × 89.3 × 192.5 cm)',
    shortName: 'SV 55 Touchscreen',
    dimensionsLabel: '127 × 89.3 × 192.5 cm',
    filePrefix: 'SV55_Touchscreen',
    category: 'Digital Display',
    cameraPos: [2.45, 1.45, 2.95],
    cameraTarget: [0, 1.0, 0],
  },
  {
    id: 'SV_WM',
    label: 'SV Wall-Mounted Vending (70 × 31.3 × 100 cm)',
    shortName: 'SV Wall-Mounted',
    dimensionsLabel: '70 × 31.3 × 100 cm',
    filePrefix: 'SV_WallMounted',
    category: 'Compact / Wall',
    cameraPos: [1.72, 1.08, 2.08],
    cameraTarget: [0, 0.96, 0],
  },
  {
    id: 'VM_FUJI_PINK',
    label: 'VM Fuji Pink (140 × 92.5 × 200 cm)',
    shortName: 'VM Fuji Pink',
    dimensionsLabel: '140 × 92.5 × 200 cm',
    filePrefix: 'VM_Fuji_Pink',
    category: 'Custom Series',
    cameraPos: [2.6, 1.5, 3.1],
    cameraTarget: [0, 1.04, 0],
  },
  {
    id: 'VM_SV10_XY_SLIM',
    label: 'SV 10 XY Slim Elevator (59.5 × 86 × 188 cm)',
    shortName: 'SV 10 XY Slim',
    dimensionsLabel: '59.5 × 86 × 188 cm',
    filePrefix: 'SV10_XY_Slim',
    category: 'Slim 10" Series',
    cameraPos: [2.42, 1.44, 2.95],
    cameraTarget: [0, 0.98, 0],
  },
  {
    id: 'VM_TCN_SV10_BIG',
    label: 'SV 10 Big (103 × 74 × 189 cm)',
    shortName: 'SV 10 Big',
    dimensionsLabel: '103 × 74 × 189 cm',
    filePrefix: 'TCN_SV10_Big',
    category: '10" Series',
    cameraPos: [2.35, 1.42, 2.88],
    cameraTarget: [0, 0.98, 0],
  },
  {
    id: 'VM_TVN_SV10_SLIM',
    label: 'SV 10 Slim (57 × 75.5 × 190 cm)',
    shortName: 'SV 10 Slim',
    dimensionsLabel: '57 × 75.5 × 190 cm',
    filePrefix: 'SV10_Slim_TCN',
    category: 'Slim 10" Series',
    cameraPos: [2.42, 1.44, 2.95],
    cameraTarget: [0, 0.98, 0],
  },
  {
    id: 'SV22_SPIRAL_ELEVATOR',
    label: 'SV 22 Spiral Elevator (137 × 90 × 186 cm)',
    shortName: 'SV 22 Spiral Elevator',
    dimensionsLabel: '137 × 90 × 186 cm',
    filePrefix: 'SV22_Spiral_Elevator',
    category: 'Chiller Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.0, 0],
  },
  {
    id: 'SV22_CONVEYOR',
    label: 'SV 22 Conveyor Elevator (146 × 90 × 186 cm)',
    shortName: 'SV 22 Conveyor Elevator',
    dimensionsLabel: '146 × 90 × 186 cm',
    filePrefix: 'SV22_Conveyor_Elevator',
    category: 'Chiller Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.0, 0],
  },
  {
    id: 'SV49_ELEVATOR',
    label: 'SV 49 Spiral Elevator (117 × 95 × 186 cm)',
    shortName: 'SV 49 Spiral Elevator',
    dimensionsLabel: '117 × 95 × 186 cm',
    filePrefix: 'SV49_Spiral_Elevator',
    category: 'Chiller Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.0, 0],
  },
  {
    id: 'SV22_PUSHER',
    label: 'SV 22 Pusher (110 × 90 × 186 cm)',
    shortName: 'SV 22 Pusher',
    dimensionsLabel: '110 × 90 × 186 cm',
    filePrefix: 'SV22_Pusher',
    category: 'Non-Chiller Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.0, 0],
  },
  {
    id: 'SV7',
    label: 'SV 7 (100 × 85 × 185 cm)',
    shortName: 'SV 7',
    dimensionsLabel: '100 × 85 × 185 cm',
    filePrefix: 'SV7',
    category: '7" Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.0, 0],
  },
  {
    id: 'CLAW',
    label: 'Claw Machine (Ukuran perkiraan)',
    shortName: 'Claw Machine',
    dimensionsLabel: 'Ukuran perkiraan',
    filePrefix: 'Claw_Machine',
    category: 'Custom Series',
    cameraPos: [2.55, 1.48, 3.05],
    cameraTarget: [0, 1.0, 0],
  },
]

export function getVending3DModelMeta(type: Vending3DModelType): Vending3DModelMeta {
  return VENDING_3D_MODELS.find((m) => m.id === type) ?? VENDING_3D_MODELS[0]
}

const VENDING_3D_MODEL_ID_SET = new Set<Vending3DModelType>(VENDING_3D_MODELS.map((m) => m.id))

/** The machine types of the sheet (NEW_VENDING_TYPES). Elevator cabinets are wider than spiral ones. */
const TYPE_MODELS: Record<NewVendingType, Vending3DModelType> = {
  'Claw Machine': 'CLAW',
  'Custom/Non Standard': 'SV22',
  'SV 49F Conveyor Elevator': 'SV49_FROZEN',
  'SV 55C Spiral': 'SV55',
  'SV10C Big Spiral': 'VM_TCN_SV10_BIG',
  'SV10C Slim Spiral': 'VM_TVN_SV10_SLIM',
  'SV22C Conveyor Elevator': 'SV22_CONVEYOR',
  'SV22C Spiral': 'SV22',
  'SV22C Spiral Elevator': 'SV22_SPIRAL_ELEVATOR',
  'SV22F Spiral Elevator': 'SV22_FROZEN',
  'SV22NC Pusher': 'SV22_PUSHER',
  'SV22NC Pusher Arm': 'VM_FUJI_PINK',
  'SV22NC Spiral': 'SV22',
  'SV49C Spiral': 'SV49_TCN',
  'SV49C Spiral Elevator': 'SV49_ELEVATOR',
  'SV7C Elevator': 'SV7',
  'SV7C Spiral': 'SV7',
  'Wall Mounted Spiral': 'SV_WM',
}

/**
 * Maps backend `vending_machines.type_machine` values (from GET /vending-machines/:code or
 * GET /vending-machines) to the corresponding procedural 3D model preset.
 */
export function resolveVending3DModelType(typeMachine?: string | null): Vending3DModelType {
  if (!typeMachine) return 'SV22'
  const model = TYPE_MODELS[typeMachine as NewVendingType]
  if (model) return model
  const raw = typeMachine.trim().toUpperCase()
  if (!raw) return 'SV22'

  // 1. Canonical Vending3DModelType IDs (allowing spaces or hyphens instead of underscores)
  const token = raw.replace(/[\s-]+/g, '_')
  if (VENDING_3D_MODEL_ID_SET.has(token as Vending3DModelType)) {
    return token as Vending3DModelType
  }

  // 2. Named custom / special hardware series
  if (token.includes('CARDSHACK') || token.includes('CARD_SHACK')) return 'CARDSHACK'
  if (token.includes('FUJI')) return 'VM_FUJI_PINK'
  if (
    token.includes('WALL_MOUNT') ||
    token.includes('WALLMOUNT') ||
    token.includes('SV_WM') ||
    token.includes('SVWM') ||
    /(^|_)WM($|_)/.test(token)
  ) {
    return 'SV_WM'
  }

  // 3. 55" Touchscreen
  if (/(^|[^0-9])55([^0-9]|$)/.test(token)) return 'SV55'

  // 4. 10" Slim / Big Series (check before generic TCN/SV)
  if (/(^|[^0-9])10([^0-9]|$)/.test(token) || token.includes('SV10')) {
    if (token.includes('XY')) return 'VM_SV10_XY_SLIM'
    if (token.includes('BIG')) return 'VM_TCN_SV10_BIG'
    if (token.includes('TVN') || token.includes('SLIM')) return 'VM_TVN_SV10_SLIM'
    return 'VM_TCN_SV10_BIG'
  }
  if (token.includes('XY_SLIM') || token.includes('XY')) return 'VM_SV10_XY_SLIM'

  // 5. Frozen series (check before non-frozen 49 / 22)
  if (token.includes('FROZEN')) {
    if (/(^|[^0-9])49([^0-9]|$)/.test(token)) return 'SV49_FROZEN'
    return 'SV22_FROZEN'
  }

  // 6. 49" Chiller series (e.g. TCN49, TCN-49, SV49, SV49_TCN)
  if (/(^|[^0-9])49([^0-9]|$)/.test(token)) return 'SV49_TCN'

  // 7. 22" Chiller series (e.g. TCN22, TCN-22, TCN-DCC-22N, SV22)
  if (/(^|[^0-9])22([^0-9]|$)/.test(token)) return 'SV22'

  return 'SV22'
}

export const VENDING_3D_MODEL_GROUPS: Array<{ category: string; items: Vending3DModelMeta[] }> =
  Array.from(
    VENDING_3D_MODELS.reduce((map, model) => {
      const existing = map.get(model.category) ?? []
      existing.push(model)
      map.set(model.category, existing)
      return map
    }, new Map<string, Vending3DModelMeta[]>()),
    ([category, items]) => ({ category, items }),
  )

export interface DoorGlassRegion {
  /** Transparent front door pane that a front sticker wrap can cover. */
  mesh: THREE.Mesh
  /** UV sub-rectangle of the full-front sticker texture visible through this pane. */
  repeat: [number, number]
  offset: [number, number]
}

export interface VendingModelInstance {
  root: THREE.Group
  stickerMeshes: Record<StickerSide, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>
  screenMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  /** Present on models with a transparent front glass door (e.g. SV22, Cardshack). */
  doorGlass?: DoorGlassRegion
  updateScreenTexture: (accentColor?: string) => void
  resetStickerMaterial: (side: StickerSide) => void
  dispose: () => void
}

export interface StickerItem {
  side: StickerSide
  file?: File
  url: string
  name: string
  sizeFormatted: string
  width?: number
  height?: number
}

export interface MachineDimensions {
  width: number
  height: number
  depth: number
  feetHeight: number
  doorWidth: number
  towerWidth: number
}

export interface Vending3DState {
  machineCode: string
  machineName: string
  machineType: string
  model3dType: Vending3DModelType
  stickers: Record<StickerSide, StickerItem | null>
  isAutoRotating: boolean
  isWireframe: boolean
  cameraFov: number
}
