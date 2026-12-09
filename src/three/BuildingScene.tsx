import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ApartmentUnit,
  EXTERIOR_IMAGE_URL,
  LightingMode,
  TOWER_LEVELS,
  TowerId,
  ViewMode,
  getFloorLevel,
} from '../data/residences';
import { createProceduralTextures } from './proceduralTextures';

interface BuildingSceneProps {
  lightingMode: LightingMode;
  viewMode: ViewMode;
  selectedTower: TowerId;
  selectedLevel: number;
  hoveredLevelKey: string | null;
  selectedApartmentId: string | null;
  hoveredApartmentId: string | null;
  onSelectFloor: (tower: TowerId, level: number) => void;
  onHoverFloor: (key: string | null) => void;
  onSelectApartment: (apt: ApartmentUnit) => void;
  onHoverApartment: (aptId: string | null) => void;
  onSceneReady: () => void;
}

interface FloorMeshRecord {
  key: string;
  tower: TowerId;
  level: number;
  elevationY: number;
  group: THREE.Group;
  slabMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  highlightRing: THREE.Mesh;
  highlightMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
}

interface ApartmentMeshRecord {
  apartment: ApartmentUnit;
  group: THREE.Group;
  fillMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
}

const TOWER_X: Record<TowerId, number> = {
  east: 8.6,
  west: -8.6,
};

const TOWER_Z: Record<TowerId, number> = {
  east: -0.6,
  west: 0.9,
};

const LIGHTING_PRESETS: Record<
  LightingMode,
  {
    skyColor: number;
    fogColor: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    windowEmissive: number;
    bollardEmissive: number;
    waterColor: number;
    exposure: number;
  }
> = {
  day: {
    skyColor: 0xcbd9e4,
    fogColor: 0xcbd9e4,
    fogDensity: 0.0048,
    sunColor: 0xfff5e4,
    sunIntensity: 2.35,
    sunPos: [34, 48, 28],
    hemiSky: 0xd9ecff,
    hemiGround: 0x6b6257,
    hemiIntensity: 1.05,
    rimColor: 0xc4ddf2,
    rimIntensity: 0.65,
    windowEmissive: 0.12,
    bollardEmissive: 0.05,
    waterColor: 0x244c63,
    exposure: 1.05,
  },
  sunset: {
    skyColor: 0x2f2836,
    fogColor: 0x45323b,
    fogDensity: 0.0058,
    sunColor: 0xff9a52,
    sunIntensity: 2.5,
    sunPos: [-42, 16, 26],
    hemiSky: 0xf0a67e,
    hemiGround: 0x2c242b,
    hemiIntensity: 0.85,
    rimColor: 0x7a96c2,
    rimIntensity: 0.85,
    windowEmissive: 0.85,
    bollardEmissive: 1.15,
    waterColor: 0x1d2d3d,
    exposure: 1.12,
  },
  night: {
    skyColor: 0x090d14,
    fogColor: 0x0a0f17,
    fogDensity: 0.0064,
    sunColor: 0x9bb8e8,
    sunIntensity: 0.85,
    sunPos: [26, 40, -30],
    hemiSky: 0x293b59,
    hemiGround: 0x101318,
    hemiIntensity: 0.55,
    rimColor: 0x5c7ca8,
    rimIntensity: 0.65,
    windowEmissive: 1.45,
    bollardEmissive: 1.8,
    waterColor: 0x0b1622,
    exposure: 1.15,
  },
};

const _vecTargetPos = new THREE.Vector3();
const _vecTargetLook = new THREE.Vector3();
const _colorTmp = new THREE.Color();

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

export function BuildingScene({
  lightingMode,
  viewMode,
  selectedTower,
  selectedLevel,
  hoveredLevelKey,
  selectedApartmentId,
  hoveredApartmentId,
  onSelectFloor,
  onHoverFloor,
  onSelectApartment,
  onHoverApartment,
  onSceneReady,
}: BuildingSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const propsRef = useRef({
    lightingMode,
    viewMode,
    selectedTower,
    selectedLevel,
    hoveredLevelKey,
    selectedApartmentId,
    hoveredApartmentId,
    onSelectFloor,
    onHoverFloor,
    onSelectApartment,
    onHoverApartment,
    onSceneReady,
  });
  propsRef.current = {
    lightingMode,
    viewMode,
    selectedTower,
    selectedLevel,
    hoveredLevelKey,
    selectedApartmentId,
    hoveredApartmentId,
    onSelectFloor,
    onHoverFloor,
    onSelectApartment,
    onHoverApartment,
    onSceneReady,
  };

  const sceneSyncRef = useRef<(() => void) | null>(null);
  const cameraSnapRef = useRef<((mode: ViewMode, tower: TowerId, level: number) => void) | null>(null);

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
      propsRef.current.onSceneReady();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_PRESETS[propsRef.current.lightingMode].exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const initialLight = LIGHTING_PRESETS[propsRef.current.lightingMode];
    scene.background = new THREE.Color(initialLight.skyColor);
    scene.fog = new THREE.FogExp2(initialLight.fogColor, initialLight.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      450
    );
    camera.position.set(28, 20, 36);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 12;
    controls.maxDistance = 88;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(0, 10, 0);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Lighting rig (<= 3 shadow casters: 1 directional key light)
    const sunLight = new THREE.DirectionalLight(initialLight.sunColor, initialLight.sunIntensity);
    sunLight.position.set(...initialLight.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 140;
    const shadowBound = 32;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSky,
      initialLight.hemiGround,
      initialLight.hemiIntensity
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(initialLight.rimColor, initialLight.rimIntensity);
    rimLight.position.set(-28, 22, -32);
    scene.add(rimLight);

    // Shared architectural PBR materials
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x3b3127,
      roughness: 0.34,
      metalness: 0.82,
    });
    const darkSlateMat = new THREE.MeshStandardMaterial({
      color: 0x20242a,
      roughness: 0.65,
      metalness: 0.2,
    });
    const balustradeGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xaad4e6,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const paverMat = new THREE.MeshStandardMaterial({
      map: textures.paverMap,
      roughness: 0.82,
      metalness: 0.05,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x354d38,
      roughness: 0.92,
      metalness: 0.0,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: initialLight.waterColor,
      normalMap: textures.waterNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.1,
      metalness: 0.65,
    });
    const bollardMat = new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb35c,
      emissiveIntensity: initialLight.bollardEmissive,
      roughness: 0.3,
    });

    // Site & Waterfront Environment (extends continuously to horizon fog)
    const siteGroup = new THREE.Group();
    scene.add(siteGroup);

    const harborSea = new THREE.Mesh(new THREE.CircleGeometry(240, 64), waterMat);
    harborSea.rotation.x = -Math.PI / 2;
    harborSea.position.y = -0.35;
    harborSea.receiveShadow = true;
    siteGroup.add(harborSea);

    // Sculpted waterfront peninsula & granite podium
    const peninsula = new THREE.Mesh(new THREE.BoxGeometry(44, 0.8, 28), paverMat);
    peninsula.position.set(0, -0.05, 0);
    peninsula.receiveShadow = true;
    siteGroup.add(peninsula);

    const seawallTrim = new THREE.Mesh(new THREE.BoxGeometry(44.4, 0.35, 28.4), darkSlateMat);
    seawallTrim.position.set(0, -0.25, 0);
    siteGroup.add(seawallTrim);

    // Timber harbor boardwalk strip along front (+Z)
    const boardwalkMat = new THREE.MeshStandardMaterial({
      color: 0x6f553c,
      roughness: 0.78,
      metalness: 0.04,
    });
    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(44.2, 0.12, 3.2), boardwalkMat);
    boardwalk.position.set(0, 0.38, 12.6);
    boardwalk.receiveShadow = true;
    siteGroup.add(boardwalk);

    // Central infinity reflection pool between the two towers
    const poolBasin = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 14.4), darkSlateMat);
    poolBasin.position.set(0, 0.25, 1.5);
    siteGroup.add(poolBasin);

    const reflectionPool = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 13.8), waterMat);
    reflectionPool.rotation.x = -Math.PI / 2;
    reflectionPool.position.set(0, 0.42, 1.5);
    siteGroup.add(reflectionPool);

    // Manicured lawn beds flanking the promenade
    const lawnCoords: Array<[number, number, number, number]> = [
      [-17.2, 7.6, 7.6, 5.2],
      [17.2, 7.6, 7.6, 5.2],
      [-17.2, -7.8, 7.6, 7.2],
      [17.2, -7.8, 7.6, 7.2],
      [0, -9.2, 11.0, 5.4],
    ];
    lawnCoords.forEach(([lx, lz, lw, ld]) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.3, 0.24, ld + 0.3), darkSlateMat);
      curb.position.set(lx, 0.42, lz);
      curb.receiveShadow = true;
      siteGroup.add(curb);

      const lawn = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.26, ld), grassMat);
      lawn.position.set(lx, 0.45, lz);
      lawn.receiveShadow = true;
      siteGroup.add(lawn);
    });

    // Instanced Architectural Promenade Trees (>20 instances with computeBoundingSphere)
    const treePositions: Array<[number, number]> = [
      [-19.2, 9.0], [-16.2, 8.8], [-14.0, 9.2], [-19.4, 6.2],
      [19.2, 9.0], [16.2, 8.8], [14.0, 9.2], [19.4, 6.2],
      [-19.2, -6.5], [-16.5, -9.4], [-14.2, -7.2],
      [19.2, -6.5], [16.5, -9.4], [14.2, -7.2],
      [-4.4, -10.0], [0.0, -10.2], [4.4, -10.0],
      [-5.2, 8.4], [5.2, 8.4], [-19.8, 0.5], [19.8, 0.5],
      [-2.8, -8.2], [2.8, -8.2], [-15.2, -10.2], [15.2, -10.2],
    ];
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.8, 7);
    trunkGeo.translate(0, 0.9, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2d, roughness: 0.9 });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    trunkInst.castShadow = !isSoftwareGl;

    const canopyGeo = new THREE.DodecahedronGeometry(1.05, 1);
    canopyGeo.translate(0, 2.35, 0);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x466346, roughness: 0.88 });
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    canopyInst.castShadow = !isSoftwareGl;
    canopyInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    treePositions.forEach(([tx, tz], i) => {
      const scale = 0.85 + ((i * 37) % 10) * 0.032;
      dummy.position.set(tx, 0.52, tz);
      dummy.rotation.y = i * 1.1;
      dummy.scale.set(scale, scale * (0.95 + (i % 3) * 0.08), scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      canopyInst.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.32, 0.24 + (i % 4) * 0.03, 0.24 + (i % 5) * 0.025);
      canopyInst.setColorAt(i, tint);
    });
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    siteGroup.add(trunkInst, canopyInst);

    // Instanced Promenade Light Bollards
    const bollardX = [-18, -13, -8, -4, 4, 8, 13, 18];
    const bollardPostGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.65, 8);
    const bollardHeadGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.14, 8);
    bollardX.forEach((bx) => {
      const post = new THREE.Mesh(bollardPostGeo, darkSlateMat);
      post.position.set(bx, 0.75, 10.6);
      const lamp = new THREE.Mesh(bollardHeadGeo, bollardMat);
      lamp.position.set(bx, 1.12, 10.6);
      siteGroup.add(post, lamp);
    });

    // Build Both Sculpted Stepped Towers
    const floorRecords: FloorMeshRecord[] = [];
    const raycastTargets: THREE.Mesh[] = [];
    const towerGroups: Record<TowerId, THREE.Group> = {
      east: new THREE.Group(),
      west: new THREE.Group(),
    };

    const pbrBaseTravertine = new THREE.MeshStandardMaterial({
      map: textures.travertineMap,
      bumpMap: textures.travertineBump,
      bumpScale: 0.02,
      roughness: 0.74,
      metalness: 0.06,
    });

    (['east', 'west'] as TowerId[]).forEach((towerId) => {
      const towerGroup = towerGroups[towerId];
      towerGroup.position.set(TOWER_X[towerId], 0.35, TOWER_Z[towerId]);
      scene.add(towerGroup);

      // Ground contact shadow plane
      const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 14),
        new THREE.MeshBasicMaterial({
          map: textures.contactShadowMap,
          transparent: true,
          depthWrite: false,
          opacity: 0.55,
        })
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.02;
      towerGroup.add(contactShadow);

      // Podium Lobby Base (3-part composite: lobby glass + travertine piers + cantilevered canopy)
      const lobbyW = towerId === 'east' ? 12.6 : 11.6;
      const lobbyD = towerId === 'east' ? 8.8 : 8.4;
      const lobbyGroup = new THREE.Group();
      const lobbyCore = new THREE.Mesh(
        new THREE.BoxGeometry(lobbyW - 1.2, 1.8, lobbyD - 1.2),
        new THREE.MeshStandardMaterial({
          color: 0x3b3025,
          map: textures.windowGlowMap,
          emissive: 0xffc878,
          emissiveMap: textures.windowGlowMap,
          emissiveIntensity: initialLight.windowEmissive * 1.1,
          roughness: 0.25,
          metalness: 0.4,
        })
      );
      lobbyCore.position.y = 0.9;
      lobbyGroup.add(lobbyCore);

      // Structural perimeter colonnade piers
      const pierGeo = new THREE.BoxGeometry(0.45, 1.85, 0.45);
      [-lobbyW / 2 + 0.3, -lobbyW / 6, lobbyW / 6, lobbyW / 2 - 0.3].forEach((px) => {
        [-lobbyD / 2 + 0.3, lobbyD / 2 - 0.3].forEach((pz) => {
          const pier = new THREE.Mesh(pierGeo, pbrBaseTravertine);
          pier.position.set(px, 0.92, pz);
          pier.castShadow = !isSoftwareGl;
          pier.receiveShadow = true;
          lobbyGroup.add(pier);
        });
      });

      const entryCanopy = new THREE.Mesh(new THREE.BoxGeometry(lobbyW + 0.9, 0.26, lobbyD + 0.9), pbrBaseTravertine);
      entryCanopy.position.y = 1.92;
      entryCanopy.castShadow = !isSoftwareGl;
      entryCanopy.receiveShadow = true;
      lobbyGroup.add(entryCanopy);
      towerGroup.add(lobbyGroup);

      // Individual Interactive Levels
      const levels = TOWER_LEVELS[towerId];
      levels.forEach((floor) => {
        const levelGroup = new THREE.Group();
        levelGroup.position.y = floor.elevationMeters;
        towerGroup.add(levelGroup);

        const slabMat = pbrBaseTravertine.clone();
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x99b6c7,
          map: textures.windowGlowMap,
          emissive: new THREE.Color(0xffca80),
          emissiveMap: textures.windowGlowMap,
          emissiveIntensity: initialLight.windowEmissive,
          roughness: 0.14,
          metalness: 0.35,
          clearcoat: 0.85,
          clearcoatRoughness: 0.1,
        });

        // 1. Floor slab deck
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(floor.slabWidth, 0.26, floor.slabDepth),
          slabMat
        );
        slab.position.y = 0.13;
        slab.castShadow = !isSoftwareGl;
        slab.receiveShadow = true;
        levelGroup.add(slab);

        // 2. Glazed living volume
        const glassCore = new THREE.Mesh(
          new THREE.BoxGeometry(floor.slabWidth - 0.85, 1.32, floor.slabDepth - 0.85),
          glassMat
        );
        glassCore.position.y = 0.92;
        glassCore.castShadow = !isSoftwareGl;
        levelGroup.add(glassCore);

        // 3. Sculpted Bronze Vertical Mullions (corner + facade fins)
        const finGeo = new THREE.BoxGeometry(0.14, 1.36, 0.18);
        const halfW = (floor.slabWidth - 0.78) / 2;
        const halfD = (floor.slabDepth - 0.78) / 2;
        [-halfW, -halfW * 0.35, halfW * 0.35, halfW].forEach((fx) => {
          [-halfD, halfD].forEach((fz) => {
            const fin = new THREE.Mesh(finGeo, bronzeMat);
            fin.position.set(fx, 0.92, fz);
            levelGroup.add(fin);
          });
        });

        // 4. Cantilevered Balconies & Glass Balustrades (South & North elevations)
        const balcDepth = 0.62;
        const balcMat = balustradeGlassMat;
        [-1, 1].forEach((dir) => {
          const balcDeck = new THREE.Mesh(
            new THREE.BoxGeometry(floor.slabWidth * 0.78, 0.12, balcDepth),
            slabMat
          );
          balcDeck.position.set(0, 0.16, dir * (floor.slabDepth / 2 + balcDepth / 2 - 0.12));
          levelGroup.add(balcDeck);

          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(floor.slabWidth * 0.78, 0.42, 0.04),
            balcMat
          );
          rail.position.set(0, 0.42, dir * (floor.slabDepth / 2 + balcDepth - 0.14));
          levelGroup.add(rail);
        });

        // 5. Architectural Highlight Perimeter Frame (activates on hover / select)
        const highlightMat = new THREE.MeshBasicMaterial({
          color: 0xe8b976,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const highlightRing = new THREE.Mesh(
          new THREE.BoxGeometry(floor.slabWidth + 0.35, 0.36, floor.slabDepth + 0.35),
          highlightMat
        );
        highlightRing.position.y = 0.18;
        levelGroup.add(highlightRing);

        // 6. Simplified Invisible Hit Proxy on Layer 1 for crisp raycasting
        const hitMesh = new THREE.Mesh(
          new THREE.BoxGeometry(floor.slabWidth + 0.5, 1.62, floor.slabDepth + 0.8),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.y = 0.82;
        hitMesh.layers.set(1);
        hitMesh.userData = { kind: 'floor', tower: towerId, level: floor.level };
        levelGroup.add(hitMesh);
        raycastTargets.push(hitMesh);

        floorRecords.push({
          key: floor.id,
          tower: towerId,
          level: floor.level,
          elevationY: floor.elevationMeters + 0.35,
          group: levelGroup,
          slabMat,
          glassMat,
          highlightRing,
          highlightMat,
          hitMesh,
        });
      });

      // Rooftop Architectural Crown Pergola
      const topFloor = levels[levels.length - 1];
      const roofGroup = new THREE.Group();
      roofGroup.position.y = topFloor.elevationMeters + 1.65;
      const roofSlab = new THREE.Mesh(
        new THREE.BoxGeometry(topFloor.slabWidth + 0.2, 0.3, topFloor.slabDepth + 0.2),
        pbrBaseTravertine
      );
      roofSlab.castShadow = !isSoftwareGl;
      roofGroup.add(roofSlab);

      const crownCore = new THREE.Mesh(
        new THREE.BoxGeometry(topFloor.slabWidth * 0.55, 0.85, topFloor.slabDepth * 0.55),
        bronzeMat
      );
      crownCore.position.y = 0.55;
      roofGroup.add(crownCore);
      towerGroup.add(roofGroup);
      // Store roof group on towerGroup userData so Floor View can hide it cleanly
      towerGroup.userData.roofGroup = roofGroup;
    });

    // Dedicated 3D Floor View Cutaway Apartment Overlay Group
    const floorViewGroup = new THREE.Group();
    floorViewGroup.visible = false;
    scene.add(floorViewGroup);
    let apartmentRecords: ApartmentMeshRecord[] = [];
    const apartmentHitTargets: THREE.Mesh[] = [];

    function rebuildFloorViewUnits(towerId: TowerId, levelNum: number) {
      while (floorViewGroup.children.length > 0) {
        const child = floorViewGroup.children.pop()!;
        child.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        });
      }
      apartmentRecords = [];
      apartmentHitTargets.length = 0;

      const floorData = getFloorLevel(towerId, levelNum);
      floorViewGroup.position.set(
        TOWER_X[towerId],
        floorData.elevationMeters + 0.62,
        TOWER_Z[towerId]
      );

      // Central Elevator & Circulation Core
      const coreMesh = new THREE.Mesh(
        new THREE.BoxGeometry(floorData.slabWidth * 0.18, 0.82, floorData.slabDepth * 0.24),
        new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.7 })
      );
      coreMesh.position.y = 0.41;
      floorViewGroup.add(coreMesh);

      floorData.apartments.forEach((apt) => {
        const aptGroup = new THREE.Group();
        const cx = apt.plateBounds.x * (floorData.slabWidth - 1.1);
        const cz = apt.plateBounds.z * (floorData.slabDepth - 1.1);
        const uw = apt.plateBounds.w * (floorData.slabWidth - 1.1);
        const ud = apt.plateBounds.d * (floorData.slabDepth - 1.1);
        aptGroup.position.set(cx, 0, cz);

        const baseColor =
          apt.status === 'Available'
            ? 0xc8a26b
            : apt.status === 'Reserved'
              ? 0x8b6e4e
              : 0x434952;

        const fillMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.45,
          metalness: 0.15,
          emissive: new THREE.Color(baseColor),
          emissiveIntensity: 0.18,
        });

        // Interior hardwood/travertine floor plate
        const floorPlate = new THREE.Mesh(new THREE.BoxGeometry(uw, 0.12, ud), fillMat);
        floorPlate.position.y = 0.06;
        aptGroup.add(floorPlate);

        // Low architectural perimeter walls (3D cutaway walls)
        const wallMat = new THREE.MeshStandardMaterial({
          color: 0xf4efe6,
          roughness: 0.6,
          metalness: 0.05,
        });
        const wallH = 0.68;
        const wallT = 0.09;
        const northW = new THREE.Mesh(new THREE.BoxGeometry(uw, wallH, wallT), wallMat);
        northW.position.set(0, wallH / 2 + 0.06, -ud / 2);
        const southW = new THREE.Mesh(new THREE.BoxGeometry(uw, wallH, wallT), wallMat);
        southW.position.set(0, wallH / 2 + 0.06, ud / 2);
        const westW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, ud), wallMat);
        westW.position.set(-uw / 2, wallH / 2 + 0.06, 0);
        const eastW = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, ud), wallMat);
        eastW.position.set(uw / 2, wallH / 2 + 0.06, 0);

        // Interior partition cross-wall for architectural realism
        const innerPart = new THREE.Mesh(new THREE.BoxGeometry(uw * 0.55, wallH * 0.85, wallT * 0.8), wallMat);
        innerPart.position.set(-uw * 0.12, wallH * 0.42 + 0.06, 0);
        aptGroup.add(northW, southW, westW, eastW, innerPart);

        const hitMesh = new THREE.Mesh(
          new THREE.BoxGeometry(uw + 0.15, 0.9, ud + 0.15),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.y = 0.45;
        hitMesh.layers.set(1);
        hitMesh.userData = { kind: 'apartment', apartment: apt };
        aptGroup.add(hitMesh);
        apartmentHitTargets.push(hitMesh);

        floorViewGroup.add(aptGroup);
        apartmentRecords.push({
          apartment: apt,
          group: aptGroup,
          fillMat,
          wallMat,
          hitMesh,
        });
      });
    }

    // Camera animation state
    let isCameraAnimating = false;
    const desiredCamPos = new THREE.Vector3(28, 20, 36);
    const desiredCamTarget = new THREE.Vector3(0, 10, 0);

    controls.addEventListener('start', () => {
      // Cancel scripted camera glide immediately when user interacts
      isCameraAnimating = false;
    });

    cameraSnapRef.current = (mode: ViewMode, tower: TowerId, level: number) => {
      if (mode === 'floor') {
        const floor = getFloorLevel(tower, level);
        const tx = TOWER_X[tower];
        const tz = TOWER_Z[tower];
        const ty = floor.elevationMeters + 0.6;
        _vecTargetLook.set(tx, ty, tz);
        _vecTargetPos.set(tx + (tower === 'east' ? 2.5 : -2.5), ty + 14.5, tz + 10.5);
        desiredCamTarget.copy(_vecTargetLook);
        desiredCamPos.copy(_vecTargetPos);
        isCameraAnimating = true;
        controls.minDistance = 8;
        controls.maxDistance = 42;
      } else {
        desiredCamTarget.set(0, 10.5, 0);
        desiredCamPos.set(28, 19.5, 36);
        isCameraAnimating = true;
        controls.minDistance = 14;
        controls.maxDistance = 88;
      }
      requestRender();
    };

    // State sync handler (lighting, floor highlights, cutaway visibility)
    let activeFloorViewKey = '';
    const applySceneState = () => {
      const {
        lightingMode: lMode,
        viewMode: vMode,
        selectedTower: sTower,
        selectedLevel: sLevel,
        hoveredLevelKey: hKey,
        selectedApartmentId: sAptId,
        hoveredApartmentId: hAptId,
      } = propsRef.current;

      const preset = LIGHTING_PRESETS[lMode];
      (scene.background as THREE.Color).setHex(preset.skyColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(preset.fogColor);
        scene.fog.density = preset.fogDensity;
      }
      renderer.toneMappingExposure = preset.exposure;

      sunLight.color.setHex(preset.sunColor);
      sunLight.intensity = preset.sunIntensity;
      sunLight.position.set(...preset.sunPos);
      hemiLight.color.setHex(preset.hemiSky);
      hemiLight.groundColor.setHex(preset.hemiGround);
      hemiLight.intensity = preset.hemiIntensity;
      rimLight.color.setHex(preset.rimColor);
      rimLight.intensity = preset.rimIntensity;
      waterMat.color.setHex(preset.waterColor);
      bollardMat.emissiveIntensity = preset.bollardEmissive;

      const selectedKey = `${sTower}-${sLevel}`;
      const isFloorView = vMode === 'floor';
      floorViewGroup.visible = isFloorView;

      if (isFloorView && activeFloorViewKey !== selectedKey) {
        activeFloorViewKey = selectedKey;
        rebuildFloorViewUnits(sTower, sLevel);
      } else if (!isFloorView) {
        activeFloorViewKey = '';
      }

      // Update tower roof visibility when cutting away a floor
      (['east', 'west'] as TowerId[]).forEach((tId) => {
        const roof = towerGroups[tId].userData.roofGroup as THREE.Group | undefined;
        if (roof) {
          roof.visible = !(isFloorView && tId === sTower);
        }
      });

      floorRecords.forEach((rec) => {
        const isSelected = rec.key === selectedKey;
        const isHovered = rec.key === hKey;

        if (isFloorView && rec.tower === sTower) {
          rec.group.visible = rec.level <= sLevel;
        } else {
          rec.group.visible = true;
        }

        if (isSelected) {
          rec.highlightMat.color.setHex(0xe0b26d);
          rec.highlightMat.opacity = isFloorView ? 0.14 : 0.42;
          rec.glassMat.emissiveIntensity = Math.max(preset.windowEmissive, 1.25);
        } else if (isHovered) {
          rec.highlightMat.color.setHex(0xf3d4a2);
          rec.highlightMat.opacity = 0.28;
          rec.glassMat.emissiveIntensity = Math.max(preset.windowEmissive, 0.95);
        } else {
          rec.highlightMat.opacity = 0;
          rec.glassMat.emissiveIntensity = preset.windowEmissive;
        }
      });

      if (isFloorView) {
        apartmentRecords.forEach((rec) => {
          const isAptSelected = rec.apartment.id === sAptId;
          const isAptHovered = rec.apartment.id === hAptId;
          if (isAptSelected) {
            rec.fillMat.emissiveIntensity = 0.72;
            rec.wallMat.color.setHex(0xfff5e4);
          } else if (isAptHovered) {
            rec.fillMat.emissiveIntensity = 0.48;
            rec.wallMat.color.setHex(0xf7ecd8);
          } else {
            rec.fillMat.emissiveIntensity = 0.16;
            rec.wallMat.color.setHex(0xe9e3d8);
          }
        });
      }

      requestRender();
    };
    sceneSyncRef.current = applySceneState;

    // On-demand render & software WebGL frame pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastClockTime = performance.now();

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
        const delta = Math.min((now - lastClockTime) / 1000, 0.1);
        lastClockTime = now;

        let needsMoreFrames = false;

        if (isCameraAnimating) {
          const dampFactor = 1 - Math.exp(-5.2 * delta);
          camera.position.lerp(desiredCamPos, dampFactor);
          controls.target.lerp(desiredCamTarget, dampFactor);
          if (
            camera.position.distanceTo(desiredCamPos) < 0.08 &&
            controls.target.distanceTo(desiredCamTarget) < 0.05
          ) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredCamTarget);
            isCameraAnimating = false;
          } else {
            needsMoreFrames = true;
          }
        }

        const ctrlMoved = controls.update();
        if (ctrlMoved && !isSoftwareGl) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    controls.addEventListener('change', requestRender);

    // Raycasting for floor & apartment hover/selection (Layer 1 only, throttled pointermove)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let lastMoveCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    function updateNdc(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onPointerDown(e: PointerEvent) {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    }

    function onPointerMove(e: PointerEvent) {
      const now = performance.now();
      if (now - lastMoveCheck < 45) return;
      lastMoveCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      if (propsRef.current.viewMode === 'floor') {
        const hits = raycaster.intersectObjects(apartmentHitTargets, false);
        if (hits.length > 0) {
          const apt = hits[0].object.userData.apartment as ApartmentUnit;
          canvas.style.cursor = 'pointer';
          if (propsRef.current.hoveredApartmentId !== apt.id) {
            propsRef.current.onHoverApartment(apt.id);
          }
          return;
        }
        canvas.style.cursor = 'grab';
        if (propsRef.current.hoveredApartmentId !== null) {
          propsRef.current.onHoverApartment(null);
        }
        return;
      }

      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const { tower, level } = hits[0].object.userData as { tower: TowerId; level: number };
        const key = `${tower}-${level}`;
        canvas.style.cursor = 'pointer';
        if (propsRef.current.hoveredLevelKey !== key) {
          propsRef.current.onHoverFloor(key);
        }
      } else {
        canvas.style.cursor = 'grab';
        if (propsRef.current.hoveredLevelKey !== null) {
          propsRef.current.onHoverFloor(null);
        }
      }
    }

    function onPointerUp(e: PointerEvent) {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit drags

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      if (propsRef.current.viewMode === 'floor') {
        const hits = raycaster.intersectObjects(apartmentHitTargets, false);
        if (hits.length > 0) {
          const apt = hits[0].object.userData.apartment as ApartmentUnit;
          propsRef.current.onSelectApartment(apt);
        }
        return;
      }

      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const { tower, level } = hits[0].object.userData as { tower: TowerId; level: number };
        propsRef.current.onSelectFloor(tower, level);
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    function handleResize() {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    }
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    applySceneState();
    requestRender();
    propsRef.current.onSceneReady();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      textures.dispose();
      envTarget.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  // Re-sync scene appearance when lighting, selection, or hover changes
  useEffect(() => {
    sceneSyncRef.current?.();
  }, [lightingMode, viewMode, selectedTower, selectedLevel, hoveredLevelKey, selectedApartmentId, hoveredApartmentId]);

  // Smooth camera transition when switching between Exterior and Floor View or changing tower/level in Floor View
  useEffect(() => {
    cameraSnapRef.current?.(viewMode, selectedTower, selectedLevel);
  }, [viewMode, selectedTower, selectedLevel]);

  if (webglFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0B0E12]">
        <img
          src={EXTERIOR_IMAGE_URL}
          alt="Vespera Residences waterfront twin towers"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E12] via-[#0B0E12]/30 to-[#0B0E12]/60" />
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full touch-none select-none" aria-label="Interactive 3D view of Vespera Residences" />;
}
