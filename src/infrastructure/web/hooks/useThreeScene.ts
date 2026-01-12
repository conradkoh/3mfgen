import { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export interface SceneSetup {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  clipPlane: THREE.Plane;
}

export function useThreeScene(containerRef: React.RefObject<HTMLDivElement | null>) {
  const sceneRef = useRef<SceneSetup | null>(null);
  const animationFrameRef = useRef<number>(0);

  const initScene = useCallback(() => {
    if (!containerRef.current || sceneRef.current) return;

    const container = containerRef.current;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      2000
    );
    camera.position.set(50, 50, 50);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.8;
    controls.zoomSpeed = 1.2;
    controls.panSpeed = 0.8;

    // Lighting - Three-point lighting setup
    setupLighting(scene);

    // Grid
    const gridHelper = new THREE.GridHelper(200, 20, 0x0f3460, 0x0a1628);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // Axes helper
    const axesHelper = new THREE.AxesHelper(30);
    scene.add(axesHelper);

    // Clipping plane
    const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

    sceneRef.current = { scene, camera, renderer, controls, clipPlane };

    // Animation loop
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameRef.current);
      renderer.dispose();
      controls.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [containerRef]);

  useEffect(() => {
    const cleanup = initScene();
    return () => {
      cleanup?.();
      sceneRef.current = null;
    };
  }, [initScene]);

  const resetView = useCallback((bounds: THREE.Box3 | null) => {
    if (!sceneRef.current || !bounds) return;
    const { camera, controls } = sceneRef.current;
    
    const size = bounds.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const distance = maxDim * 2;
    
    camera.position.set(distance, distance * 0.8, distance);
    controls.target.set(0, 0, 0);
    controls.update();
  }, []);

  return { sceneRef, resetView };
}

function setupLighting(scene: THREE.Scene) {
  // Ambient light - soft overall illumination
  const ambient = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambient);

  // Hemisphere light - sky/ground gradient
  const hemisphere = new THREE.HemisphereLight(0xffffff, 0x444444, 0.4);
  hemisphere.position.set(0, 100, 0);
  scene.add(hemisphere);

  // Key light - main directional light
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(100, 150, 100);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  scene.add(keyLight);

  // Fill light - soften shadows on opposite side
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
  fillLight.position.set(-100, 50, -100);
  scene.add(fillLight);

  // Back/rim light - edge definition
  const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
  backLight.position.set(0, 50, -150);
  scene.add(backLight);

  // Top light - additional coverage
  const topLight = new THREE.DirectionalLight(0xffffff, 0.2);
  topLight.position.set(0, 200, 0);
  scene.add(topLight);
}
