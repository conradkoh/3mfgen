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
    scene.background = new THREE.Color(0x1a1a1a);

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

    // Controls - no damping for instant response
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false; // No momentum/inertia
    controls.rotateSpeed = 1.5; // Fast rotation
    controls.zoomSpeed = 2.0; // Fast zoom
    controls.panSpeed = 1.5; // Fast pan

    // Lighting - Three-point lighting setup
    setupLighting(scene);

    // Grid - high contrast lines
    const gridHelper = new THREE.GridHelper(200, 20, 0x444444, 0x333333);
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
  // Strong ambient light for even base illumination
  // This ensures all faces have a reasonable minimum brightness
  const ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);

  // Hemisphere light - subtle sky/ground gradient for depth cue
  const hemisphere = new THREE.HemisphereLight(0xffffff, 0xcccccc, 0.3);
  hemisphere.position.set(0, 100, 0);
  scene.add(hemisphere);

  // Softer directional lights from multiple angles for even coverage
  // Key light - main light, reduced intensity since ambient is stronger
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.4);
  keyLight.position.set(100, 100, 100);
  scene.add(keyLight);

  // Fill light - opposite side
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
  fillLight.position.set(-100, 100, -100);
  scene.add(fillLight);

  // Front light - illuminates faces toward camera
  const frontLight = new THREE.DirectionalLight(0xffffff, 0.3);
  frontLight.position.set(0, 50, 150);
  scene.add(frontLight);

  // Back light - illuminates back faces
  const backLight = new THREE.DirectionalLight(0xffffff, 0.2);
  backLight.position.set(0, 50, -150);
  scene.add(backLight);

  // Bottom light - reduces dark undersides
  const bottomLight = new THREE.DirectionalLight(0xffffff, 0.15);
  bottomLight.position.set(0, -100, 0);
  scene.add(bottomLight);
}
