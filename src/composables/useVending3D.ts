// Composable: useVending3D
// Orchestrates Three.js WebGL scene across all 11 Smartven & Custom 3D vending machine models,
// per-model camera framing presets, OrbitControls, 4-side live sticker texture mapping, and snapshot export.

import { ref, shallowRef } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import {
  getVending3DModelMeta,
  type StickerItem,
  type StickerSide,
  type Vending3DModelType,
  type VendingModelInstance,
} from '@/types/editor3d'
import { buildSV22Model } from '@/utils/sv22ModelBuilder'
import { buildCardshackModel } from '@/utils/cardshackModelBuilder'
import { buildSVSeriesModel } from '@/utils/svSeriesModelBuilder'

export interface ScreenFrameMetrics {
  /** Whether the active 3D model has a touchscreen suitable for the portrait kiosk iframe. */
  supported: boolean
  /** CSS pixel width of the screen container mapped onto the 3D bezel. */
  width: number
  /** CSS pixel height of the screen container mapped onto the 3D bezel. */
  height: number
  /** Scaled width passed to SmartvenKioskIframe so 9:16 fits cleanly inside the bezel. */
  iframeWidth: number
}

const KIOSK_BASE_HEIGHT_PX = 1920
const KIOSK_NATIVE_WIDTH_PX = 1080
const MIN_SCREEN_ASPECT_FOR_IFRAME = 0.35

export function useVending3D() {
  const containerRef = shallowRef<HTMLElement | null>(null)
  const isLoaded = ref(false)
  const isAutoRotating = ref(false)
  const isPanning = ref(false)
  const isScreenInteractive = ref(false)
  const isLiveScreenEnabled = ref(true)
  const currentModelType = ref<Vending3DModelType>('SV22')
  const screenFrameMetrics = ref<ScreenFrameMetrics>({
    supported: true,
    width: KIOSK_NATIVE_WIDTH_PX,
    height: KIOSK_BASE_HEIGHT_PX,
    iframeWidth: KIOSK_NATIVE_WIDTH_PX,
  })

  // Reactive sticker state (all 4 faces)
  const stickers = ref<Record<StickerSide, StickerItem | null>>({
    front: null,
    back: null,
    left: null,
    right: null,
  })

  // Three.js non-reactive internals (kept outside Vue reactivity)
  let scene: THREE.Scene | null = null
  let cssScene: THREE.Scene | null = null
  let camera: THREE.PerspectiveCamera | null = null
  let renderer: THREE.WebGLRenderer | null = null
  let cssRenderer: CSS3DRenderer | null = null
  let cssObject: CSS3DObject | null = null
  let controls: OrbitControls | null = null
  let modelInstance: VendingModelInstance | null = null
  let animationFrameId: number | null = null
  let resizeObserver: ResizeObserver | null = null

  const activeCamPos = new THREE.Vector3(2.45, 1.45, 2.95)
  const activeTarget = new THREE.Vector3(0, 1.02, 0)

  // Scratch vectors reused inside the render loop & screen alignment to avoid per-frame allocations
  const screenWorldPos = new THREE.Vector3()
  const screenWorldQuat = new THREE.Quaternion()
  const screenWorldScale = new THREE.Vector3()
  const screenNormal = new THREE.Vector3()
  const toCameraVec = new THREE.Vector3()
  const screenBoxSize = new THREE.Vector3()
  let activeScreenHeightMeters = 0.47

  // Active custom uploaded textures map to dispose cleanly without touching model defaults
  const activeTextures = new Map<StickerSide, THREE.Texture>()

  // Opaque door-glass cover created from the front sticker (restores transparency on remove)
  let doorStickerMaterial: THREE.MeshStandardMaterial | null = null
  let doorStickerTexture: THREE.Texture | null = null
  let doorOriginalMaterial: THREE.Material | THREE.Material[] | null = null

  function clearDoorStickerState() {
    if (doorStickerTexture) {
      doorStickerTexture.dispose()
      doorStickerTexture = null
    }
    if (doorStickerMaterial) {
      doorStickerMaterial.dispose()
      doorStickerMaterial = null
    }
    doorOriginalMaterial = null
  }

  function restoreDoorGlass() {
    const target = modelInstance?.doorGlass
    if (target && doorOriginalMaterial) {
      target.mesh.material = doorOriginalMaterial
    }
    clearDoorStickerState()
  }

  /**
   * Covers the transparent front door glass with the matching sub-rectangle of
   * the uploaded front sticker so the wrap continues seamlessly across the door.
   */
  function applyDoorGlassSticker(source: THREE.Texture) {
    restoreDoorGlass()
    const target = modelInstance?.doorGlass
    if (!target) return
    const clone = source.clone()
    clone.repeat.set(target.repeat[0], target.repeat[1])
    clone.offset.set(target.offset[0], target.offset[1])
    clone.needsUpdate = true
    doorOriginalMaterial = target.mesh.material
    doorStickerMaterial = new THREE.MeshStandardMaterial({
      map: clone,
      roughness: 0.35,
      metalness: 0.05,
    })
    target.mesh.material = doorStickerMaterial
    doorStickerTexture = clone
  }

  /**
   * Renders on demand: asks for one frame, which is all a still scene needs. Camera moves arrive
   * through OrbitControls' `change` event; scene edits, resizes and auto-rotate call this directly.
   */
  function invalidate() {
    if (animationFrameId === null && renderer) animationFrameId = requestAnimationFrame(renderFrame)
  }

  function renderFrame() {
    animationFrameId = null
    if (!renderer || !scene || !camera) return
    // Hidden behind v-show (Layar UI Kiosk mode): skip it; the ResizeObserver asks again once it shows.
    if (!containerRef.value?.clientWidth) return

    // While damping settles or auto-rotate runs, update() moves the camera and fires `change`, which
    // asks for the next frame; once the camera is still, nothing does and the loop stops.
    controls?.update()

    if (cssObject) {
      if (screenFrameMetrics.value.supported && isLiveScreenEnabled.value) {
        toCameraVec.subVectors(camera.position, screenWorldPos).normalize()
        cssObject.visible = screenNormal.dot(toCameraVec) > 0.08
      } else {
        cssObject.visible = false
      }
    }

    renderer.render(scene, camera)
    if (cssRenderer && cssScene) cssRenderer.render(cssScene, camera)
  }

  function buildModelByType(type: Vending3DModelType): VendingModelInstance {
    if (type === 'CARDSHACK') return buildCardshackModel()
    if (type === 'SV22') return buildSV22Model()
    return buildSVSeriesModel(type) ?? buildSV22Model()
  }

  function applyCameraPreset(type: Vending3DModelType) {
    const meta = getVending3DModelMeta(type)
    activeCamPos.set(...meta.cameraPos)
    activeTarget.set(...meta.cameraTarget)
    if (camera && controls) {
      camera.position.copy(activeCamPos)
      controls.target.copy(activeTarget)
      controls.update()
    }
  }

  /**
   * Aligns the CSS3D iframe overlay onto the active 3D model's `screenMesh`.
   * Narrow vertical status/LED strips (aspect < 0.35, e.g. SV49_FROZEN / SV49_TCN)
   * keep the procedural texture instead of squeezing a portrait kiosk UI.
   */
  function syncScreenOverlay() {
    if (!modelInstance) return

    modelInstance.root.updateMatrixWorld(true)
    const { screenMesh } = modelInstance
    screenMesh.geometry.computeBoundingBox()
    const bbox = screenMesh.geometry.boundingBox
    if (!bbox) return

    bbox.getSize(screenBoxSize)
    screenMesh.getWorldPosition(screenWorldPos)
    screenMesh.getWorldQuaternion(screenWorldQuat)
    screenMesh.getWorldScale(screenWorldScale)

    const worldW = screenBoxSize.x * screenWorldScale.x
    const worldH = screenBoxSize.y * screenWorldScale.y
    const aspect = worldH > 0 ? worldW / worldH : 0
    const supported = worldH > 0 && aspect >= MIN_SCREEN_ASPECT_FOR_IFRAME

    activeScreenHeightMeters = worldH

    const pxH = KIOSK_BASE_HEIGHT_PX
    const pxW = Math.max(1, Math.round(pxH * Math.max(aspect, 0.01)))
    const iframeWidth = Math.min(KIOSK_NATIVE_WIDTH_PX, pxW)

    screenFrameMetrics.value = {
      supported,
      width: pxW,
      height: pxH,
      iframeWidth,
    }

    if (cssObject) {
      screenNormal.set(0, 0, 1).applyQuaternion(screenWorldQuat).normalize()
      cssObject.position.copy(screenWorldPos).addScaledVector(screenNormal, 0.0015)
      cssObject.quaternion.copy(screenWorldQuat)
      cssObject.scale.set(worldW / pxW, worldH / pxH, 1)
      cssObject.element.style.width = `${pxW}px`
      cssObject.element.style.height = `${pxH}px`
      cssObject.visible = supported && isLiveScreenEnabled.value
    }
    invalidate()
  }

  /**
   * Initializes WebGL + CSS3D hybrid scene inside the provided DOM element
   */
  function init(
    container: HTMLElement,
    initialType: Vending3DModelType = 'SV22',
    screenOverlayEl?: HTMLElement | null,
  ) {
    if (renderer) return
    containerRef.value = container
    currentModelType.value = initialType

    const meta = getVending3DModelMeta(initialType)
    activeCamPos.set(...meta.cameraPos)
    activeTarget.set(...meta.cameraTarget)

    const width = container.clientWidth || 800
    const height = container.clientHeight || 600

    // 1. Scene
    scene = new THREE.Scene()
    scene.background = new THREE.Color(0xF0F7FF)
    cssScene = new THREE.Scene()

    // 2. Camera
    camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50)
    camera.position.copy(activeCamPos)

    // 3. Renderers (WebGL hardware + synchronized CSS3D kiosk screen layer)
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.domElement.style.position = 'absolute'
    renderer.domElement.style.inset = '0'
    renderer.domElement.style.zIndex = '1'

    cssRenderer = new CSS3DRenderer()
    cssRenderer.setSize(width, height)
    cssRenderer.domElement.style.position = 'absolute'
    cssRenderer.domElement.style.inset = '0'
    cssRenderer.domElement.style.pointerEvents = 'none'
    cssRenderer.domElement.style.zIndex = '2'

    container.replaceChildren(renderer.domElement, cssRenderer.domElement)

    if (screenOverlayEl) {
      cssObject = new CSS3DObject(screenOverlayEl)
      cssObject.element.style.pointerEvents = isScreenInteractive.value ? 'auto' : 'none'
      cssScene.add(cssObject)
    }

    // 4. Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.8)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.15)
    keyLight.position.set(3.5, 4.5, 3.5)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.width = 1024
    keyLight.shadow.mapSize.height = 1024
    keyLight.shadow.camera.near = 0.5
    keyLight.shadow.camera.far = 15
    keyLight.shadow.bias = -0.001
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xE0EEFF, 0.75)
    fillLight.position.set(-3.5, 2.5, -3.0)
    scene.add(fillLight)

    const topLight = new THREE.DirectionalLight(0xFFFFFF, 0.4)
    topLight.position.set(0, 5, 1)
    scene.add(topLight)

    // 5. Contact Shadow & Ground Plane
    const groundGeom = new THREE.PlaneGeometry(12, 12)
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.14 })
    const groundMesh = new THREE.Mesh(groundGeom, groundMat)
    groundMesh.rotation.x = -Math.PI / 2
    groundMesh.position.y = 0
    groundMesh.receiveShadow = true
    scene.add(groundMesh)

    const shadowCanvas = document.createElement('canvas')
    shadowCanvas.width = 256
    shadowCanvas.height = 256
    const sCtx = shadowCanvas.getContext('2d')
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 20, 128, 128, 128)
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.35)')
      grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.15)')
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)')
      sCtx.fillStyle = grad
      sCtx.fillRect(0, 0, 256, 256)
    }
    const contactShadowTexture = new THREE.CanvasTexture(shadowCanvas)
    const contactShadowGeom = new THREE.PlaneGeometry(2.4, 1.8)
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      depthWrite: false,
    })
    const contactShadowMesh = new THREE.Mesh(contactShadowGeom, contactShadowMat)
    contactShadowMesh.rotation.x = -Math.PI / 2
    contactShadowMesh.position.set(0, 0.001, 0)
    scene.add(contactShadowMesh)

    // 6. Active 3D Model Instance
    modelInstance = buildModelByType(initialType)
    scene.add(modelInstance.root)
    syncScreenOverlay()

    // 7. OrbitControls
    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.target.copy(activeTarget)
    controls.minDistance = 0.4
    controls.maxDistance = 6.0
    controls.maxPolarAngle = Math.PI / 2 + 0.02
    controls.autoRotate = false
    controls.autoRotateSpeed = 2.0

    // 8. On-demand rendering (see invalidate)
    controls.addEventListener('change', invalidate)
    invalidate()

    // 9. Resize Observer (also fires when the view is shown again after v-show hid it)
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect
        if (w > 0 && h > 0 && camera && renderer) {
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h)
          cssRenderer?.setSize(w, h)
          invalidate()
        }
      }
    })
    resizeObserver.observe(container)

    isLoaded.value = true
  }

  /**
   * Switches the active 3D model geometry while preserving all custom uploaded stickers
   */
  function setModelType(type: Vending3DModelType, accentColor?: string) {
    if (currentModelType.value === type && modelInstance) return
    currentModelType.value = type

    if (!scene) return

    if (modelInstance) {
      scene.remove(modelInstance.root)
      modelInstance.dispose()
      modelInstance = null
    }

    restoreDoorGlass()

    modelInstance = buildModelByType(type)
    scene.add(modelInstance.root)
    applyCameraPreset(type)
    syncScreenOverlay()

    if (accentColor) {
      modelInstance.updateScreenTexture(accentColor)
    }

    const sides: StickerSide[] = ['front', 'back', 'left', 'right']
    sides.forEach((side) => {
      const customTex = activeTextures.get(side)
      const targetMesh = modelInstance?.stickerMeshes[side]
      if (customTex && targetMesh) {
        targetMesh.material.map = customTex
        targetMesh.material.color.setHex(0xFFFFFF)
        targetMesh.material.needsUpdate = true
      }
    })

    const frontTex = activeTextures.get('front')
    if (frontTex) {
      applyDoorGlassSticker(frontTex)
    }
    invalidate()
  }

  /**
   * Applies an uploaded sticker image to the specified side of the active vending model
   */
  async function applySticker(
    side: StickerSide,
    fileOrUrl: File | string,
    fileName?: string,
  ): Promise<void> {
    if (!modelInstance) return

    let url: string
    let name: string
    let sizeFormatted = 'PNG • Custom'

    if (fileOrUrl instanceof File) {
      url = URL.createObjectURL(fileOrUrl)
      name = fileOrUrl.name
      const kb = Math.round(fileOrUrl.size / 1024)
      sizeFormatted = `${fileOrUrl.type.split('/')[1]?.toUpperCase() || 'IMG'} • ${kb} KB`
    } else {
      url = fileOrUrl
      name = fileName || `${side}_sticker.png`
    }

    return new Promise((resolve, reject) => {
      const loader = new THREE.TextureLoader()
      loader.load(
        url,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace
          texture.flipY = true
          texture.wrapS = THREE.ClampToEdgeWrapping
          texture.wrapT = THREE.ClampToEdgeWrapping

          const oldTex = activeTextures.get(side)
          if (oldTex) oldTex.dispose()
          activeTextures.set(side, texture)

          const prevItem = stickers.value[side]
          if (prevItem?.url.startsWith('blob:') && prevItem.url !== url) {
            URL.revokeObjectURL(prevItem.url)
          }

          const targetMesh = modelInstance?.stickerMeshes[side]
          if (targetMesh) {
            targetMesh.material.map = texture
            targetMesh.material.color.setHex(0xFFFFFF)
            targetMesh.material.needsUpdate = true
          }

          if (side === 'front') {
            applyDoorGlassSticker(texture)
          }

          stickers.value[side] = {
            side,
            url,
            name,
            sizeFormatted,
            file: fileOrUrl instanceof File ? fileOrUrl : undefined,
          }

          invalidate()
          resolve()
        },
        undefined,
        (err) => {
          console.error(`[useVending3D] Failed to load sticker for side ${side}:`, err)
          reject(err)
        },
      )
    })
  }

  /**
   * Removes an applied sticker and reverts the side back to the model's factory default finish
   */
  function removeSticker(side: StickerSide) {
    if (!modelInstance) return

    const oldTex = activeTextures.get(side)
    if (oldTex) {
      oldTex.dispose()
      activeTextures.delete(side)
    }

    const currentItem = stickers.value[side]
    if (currentItem?.url.startsWith('blob:')) {
      URL.revokeObjectURL(currentItem.url)
    }

    modelInstance.resetStickerMaterial(side)
    if (side === 'front') {
      restoreDoorGlass()
    }
    stickers.value[side] = null
    invalidate()
  }

  function setScreenAccent(color: string) {
    modelInstance?.updateScreenTexture(color)
    invalidate()
  }

  function setScreenInteractive(interactive: boolean) {
    isScreenInteractive.value = interactive
    if (cssObject) {
      cssObject.element.style.pointerEvents = interactive ? 'auto' : 'none'
    }
    if (interactive && isAutoRotating.value) {
      toggleAutoRotate(false)
    }
  }

  function setLiveScreenEnabled(enabled: boolean) {
    isLiveScreenEnabled.value = enabled
    if (!enabled) {
      setScreenInteractive(false)
    }
    invalidate()
  }

  /**
   * Frames the camera straight-on in front of the active model's touchscreen
   */
  function focusScreen() {
    if (!camera || !controls || !modelInstance) return
    syncScreenOverlay()

    const halfFovRad = THREE.MathUtils.degToRad(camera.fov / 2)
    const fitDistance = (activeScreenHeightMeters / 2) / Math.tan(halfFovRad)
    const distance = THREE.MathUtils.clamp(
      fitDistance * 1.45,
      controls.minDistance,
      controls.maxDistance,
    )

    if (isAutoRotating.value) {
      toggleAutoRotate(false)
    }

    controls.target.copy(screenWorldPos)
    camera.position.copy(screenWorldPos).addScaledVector(screenNormal, distance)
    controls.update()
  }

  function resetCamera() {
    setScreenInteractive(false)
    applyCameraPreset(currentModelType.value)
  }

  function resetAll() {
    resetCamera()
    removeSticker('front')
    removeSticker('back')
    removeSticker('left')
    removeSticker('right')
  }

  function toggleAutoRotate(force?: boolean) {
    if (!controls) return
    isAutoRotating.value = force !== undefined ? force : !isAutoRotating.value
    controls.autoRotate = isAutoRotating.value
    invalidate()
  }

  function rotateByStep(angle: number) {
    if (!camera || !controls) return
    const offset = new THREE.Vector3().subVectors(camera.position, controls.target)
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
    camera.position.copy(controls.target).add(offset)
    controls.update()
  }

  function zoom(delta: number) {
    if (!camera || !controls) return
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target)
    const len = dir.length()
    const newLen = THREE.MathUtils.clamp(len + delta, controls.minDistance, controls.maxDistance)
    dir.normalize().multiplyScalar(newLen)
    camera.position.copy(controls.target).add(dir)
    controls.update()
  }

  function captureSnapshot(filename = 'Vending_3D_Preview.png') {
    if (!renderer || !scene || !camera) return
    renderer.render(scene, camera)
    const dataUrl = renderer.domElement.toDataURL('image/png')
    const link = document.createElement('a')
    link.download = filename
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function dispose() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }

    if (resizeObserver) {
      resizeObserver.disconnect()
      resizeObserver = null
    }

    activeTextures.forEach((tex) => tex.dispose())
    activeTextures.clear()

    restoreDoorGlass()
    modelInstance?.dispose()
    modelInstance = null

    controls?.dispose()
    controls = null

    if (renderer) {
      renderer.dispose()
      renderer.domElement.remove()
      renderer = null
    }

    if (cssRenderer) {
      cssRenderer.domElement.remove()
      cssRenderer = null
    }

    cssObject = null
    cssScene = null
    scene = null
    camera = null
    isLoaded.value = false
  }

  return {
    containerRef,
    isLoaded,
    isAutoRotating,
    isPanning,
    isScreenInteractive,
    isLiveScreenEnabled,
    screenFrameMetrics,
    currentModelType,
    stickers,
    init,
    setModelType,
    applySticker,
    removeSticker,
    setScreenAccent,
    setScreenInteractive,
    setLiveScreenEnabled,
    focusScreen,
    resetCamera,
    resetAll,
    toggleAutoRotate,
    rotateByStep,
    zoom,
    captureSnapshot,
    dispose,
  }
}
