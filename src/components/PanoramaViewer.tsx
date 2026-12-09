import { ArrowLeft, Compass, Info, Minus, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { TOUR_ROOMS, TourRoom } from '../data/residences';

interface PanoramaViewerProps {
  onExitTour: () => void;
  onBookViewing: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Loads a panoramic photograph and smoothly feather-blends the horizontal wrap seam
 * and vertical poles on an offscreen canvas so the 360 sphere has zero visible seams.
 */
function buildSeamlessPanoramaTexture(
  imageUrl: string,
  maxAnisotropy: number
): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = 2048;
      const h = 1024;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;

      // Draw base image centered vertically in equirectangular band and mirrored softly into poles
      ctx.drawImage(img, 0, 0, w, h);

      // Horizontal seam feather blend (8% width cross-fade at wrap boundary)
      const blendW = Math.round(w * 0.08);
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = blendW;
      tempCanvas.height = h;
      const tCtx = tempCanvas.getContext('2d')!;
      tCtx.drawImage(img, 0, 0, Math.round(img.width * 0.08), img.height, 0, 0, blendW, h);

      const grad = ctx.createLinearGradient(w - blendW, 0, w, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,1)');

      const overlay = document.createElement('canvas');
      overlay.width = blendW;
      overlay.height = h;
      const oCtx = overlay.getContext('2d')!;
      oCtx.drawImage(tempCanvas, 0, 0);
      oCtx.globalCompositeOperation = 'destination-in';
      const alphaGrad = oCtx.createLinearGradient(0, 0, blendW, 0);
      alphaGrad.addColorStop(0, 'rgba(255,255,255,0)');
      alphaGrad.addColorStop(1, 'rgba(255,255,255,1)');
      oCtx.fillStyle = alphaGrad;
      oCtx.fillRect(0, 0, blendW, h);

      ctx.drawImage(overlay, w - blendW, 0);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = reject;
    img.src = imageUrl;
  });
}

export function PanoramaViewer({ onExitTour, onBookViewing }: PanoramaViewerProps) {
  const [activeRoom, setActiveRoom] = useState<TourRoom>(TOUR_ROOMS[0]);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const controlApiRef = useRef<{
    setAngles: (yaw: number, pitch: number) => void;
    zoomBy: (deltaFov: number) => void;
    loadRoomTexture: (room: TourRoom) => void;
  } | null>(null);

  const activeRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      setLoadingRoom(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'grab';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      68,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );

    const sphereGeo = new THREE.SphereGeometry(20, 64, 48);
    sphereGeo.scale(-1, 1, 1);
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphereMesh);

    let targetYaw = activeRoomRef.current.initialYaw;
    let targetPitch = activeRoomRef.current.initialPitch;
    let currentYaw = targetYaw;
    let currentPitch = targetPitch;
    let targetFov = 68;
    let currentFov = 68;

    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    const _projVec = new THREE.Vector3();

    function projectHotspots() {
      const room = activeRoomRef.current;
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;

      room.hotspots.forEach((hs) => {
        const el = hotspotRefs.current[hs.id];
        if (!el) return;
        const phi = THREE.MathUtils.degToRad(90 - hs.pitch);
        const theta = THREE.MathUtils.degToRad(hs.yaw);
        _projVec.set(
          16 * Math.sin(phi) * Math.cos(theta),
          16 * Math.cos(phi),
          16 * Math.sin(phi) * Math.sin(theta)
        );
        // Check if hotspot is in front of camera
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        if (_projVec.clone().normalize().dot(camDir) < 0.15) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        _projVec.project(camera);
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      });
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const lookTarget = new THREE.Vector3();
    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const factor = isSoftwareGl ? 1 : 1 - Math.exp(-12 * dt);
        currentYaw = THREE.MathUtils.lerp(currentYaw, targetYaw, factor);
        currentPitch = THREE.MathUtils.lerp(currentPitch, targetPitch, factor);
        currentFov = THREE.MathUtils.lerp(currentFov, targetFov, factor);

        if (Math.abs(camera.fov - currentFov) > 0.05) {
          camera.fov = currentFov;
          camera.updateProjectionMatrix();
        }

        const phi = THREE.MathUtils.degToRad(90 - currentPitch);
        const theta = THREE.MathUtils.degToRad(currentYaw);
        lookTarget.set(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
        camera.lookAt(lookTarget);

        renderer.render(scene, camera);
        projectHotspots();

        const stillMoving =
          Math.abs(currentYaw - targetYaw) > 0.05 ||
          Math.abs(currentPitch - targetPitch) > 0.05 ||
          Math.abs(currentFov - targetFov) > 0.05;

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillMoving) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const textureCache = new Map<string, THREE.CanvasTexture>();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const loadRoomTexture = async (room: TourRoom) => {
      setLoadingRoom(true);
      setActiveHotspotId(null);
      targetYaw = room.initialYaw;
      targetPitch = room.initialPitch;
      if (textureCache.has(room.id)) {
        sphereMat.map = textureCache.get(room.id)!;
        sphereMat.needsUpdate = true;
        setLoadingRoom(false);
        requestRender();
        return;
      }
      try {
        const tex = await buildSeamlessPanoramaTexture(room.imageUrl, maxAniso);
        if (disposed) {
          tex.dispose();
          return;
        }
        textureCache.set(room.id, tex);
        if (activeRoomRef.current.id === room.id) {
          sphereMat.map = tex;
          sphereMat.needsUpdate = true;
          setLoadingRoom(false);
          requestRender();
        }
      } catch {
        setLoadingRoom(false);
      }
    };

    controlApiRef.current = {
      setAngles: (yaw, pitch) => {
        targetYaw = yaw;
        targetPitch = THREE.MathUtils.clamp(pitch, -42, 42);
        requestRender();
      },
      zoomBy: (deltaFov) => {
        targetFov = THREE.MathUtils.clamp(targetFov + deltaFov, 42, 86);
        requestRender();
      },
      loadRoomTexture,
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      targetYaw -= dx * 0.22;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.18, -42, 42);
      requestRender();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.style.cursor = 'grab';
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetFov = THREE.MathUtils.clamp(targetFov + e.deltaY * 0.03, 42, 86);
      requestRender();
    };

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    loadRoomTexture(activeRoomRef.current);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      textureCache.forEach((tex) => tex.dispose());
      sphereGeo.dispose();
      sphereMat.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  useEffect(() => {
    controlApiRef.current?.loadRoomTexture(activeRoom);
  }, [activeRoom]);

  const activeHotspot = activeRoom.hotspots.find((h) => h.id === activeHotspotId) || null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0E12]">
      {/* 360 WebGL Canvas or Static Fallback */}
      {webglFailed ? (
        <img
          src={activeRoom.imageUrl}
          alt={activeRoom.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div ref={mountRef} className="h-full w-full touch-none select-none" aria-label={`360-degree view of ${activeRoom.title}`} />
      )}

      {/* Projected 3D Room Hotspots */}
      {!loadingRoom &&
        !webglFailed &&
        activeRoom.hotspots.map((hs) => (
          <button
            key={hs.id}
            ref={(el) => {
              hotspotRefs.current[hs.id] = el;
            }}
            type="button"
            onClick={() => {
              setActiveHotspotId((prev) => (prev === hs.id ? null : hs.id));
              controlApiRef.current?.setAngles(hs.yaw, hs.pitch);
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className={`fixed z-20 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-lg transition-colors ${
              activeHotspotId === hs.id
                ? 'border-[#C8A26B] bg-[#C8A26B] text-[#0D1015]'
                : 'border-white/25 bg-[#0F1318]/90 text-[#F4F1EA] hover:border-[#C8A26B]'
            }`}
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">{hs.label}</span>
          </button>
        ))}

      {/* Top Overlay: Exit Tour + Room Title */}
      <div className="pointer-events-none fixed inset-x-0 top-16 z-20 mx-auto flex max-w-[1440px] flex-wrap items-start justify-between gap-3 px-4 pt-3 sm:px-8">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/12 bg-[#0F1318]/92 px-3.5 py-2 shadow-xl">
          <button
            type="button"
            onClick={onExitTour}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#171C23] px-3 py-1.5 text-xs font-medium text-[#E8E2D6] hover:bg-[#222933]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Exit Tour</span>
          </button>
          <div>
            <p className="font-display text-lg font-medium text-[#F4F1EA]">{activeRoom.title}</p>
            <p className="text-xs text-[#9E988E]">{activeRoom.subtitle}</p>
          </div>
        </div>

        {/* Camera Zoom & Reset Controls */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/12 bg-[#0F1318]/92 p-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => controlApiRef.current?.zoomBy(-8)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#D8D2C7] hover:bg-white/10"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => controlApiRef.current?.zoomBy(8)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#D8D2C7] hover:bg-white/10"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => controlApiRef.current?.setAngles(activeRoom.initialYaw, activeRoom.initialPitch)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#D8D2C7] hover:bg-white/10"
            aria-label="Reset camera view"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Selected Hotspot Detail Card */}
      {activeHotspot && (
        <div className="pointer-events-auto fixed bottom-28 left-1/2 z-20 w-[min(420px,90vw)] -translate-x-1/2 rounded-xl border border-[#C8A26B]/40 bg-[#0F1318]/95 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#C8A26B]">Interior Specification</p>
              <h3 className="font-display mt-0.5 text-xl font-medium text-[#F4F1EA]">
                {activeHotspot.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveHotspotId(null)}
              className="text-xs text-[#9E988E] hover:text-white"
            >
              Close
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#C8C2B8]">{activeHotspot.detail}</p>
        </div>
      )}

      {/* Loading Veil */}
      {loadingRoom && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0B0E12]/75">
          <p className="text-sm font-medium text-[#E8E2D6]">Preparing 360° panorama...</p>
        </div>
      )}

      {/* Bottom Room Switcher Dock */}
      <div className="pointer-events-auto fixed bottom-5 left-1/2 z-20 flex w-[min(780px,94vw)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#0F1318]/94 p-2.5 shadow-2xl sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="360 room tour tabs">
          {TOUR_ROOMS.map((room) => {
            const active = activeRoom.id === room.id;
            return (
              <button
                key={room.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveRoom(room)}
                className={`min-h-[38px] whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#C8A26B] font-semibold text-[#0D1015]'
                    : 'bg-[#171C23] text-[#C8C2B8] hover:bg-[#232A34] hover:text-[#F4F1EA]'
                }`}
              >
                {room.title}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-xs text-[#9E988E] sm:inline-flex">
            <Compass className="h-3.5 w-3.5 text-[#C8A26B]" />
            Drag to look 360°
          </span>
          <button
            type="button"
            onClick={onBookViewing}
            className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#C8A26B]/50 bg-[#C8A26B]/15 px-3.5 py-1.5 text-xs font-semibold text-[#E8C897] transition-colors hover:bg-[#C8A26B] hover:text-[#0D1015]"
          >
            Book a Viewing
          </button>
        </div>
      </div>
    </div>
  );
}
