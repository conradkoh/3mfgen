import { useRef, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SceneSetup } from './useThreeScene';

export interface ModelInfo {
  bounds: THREE.Box3;
  size: THREE.Vector3;
  center: THREE.Vector3;
}

export function useModelLoader(sceneRef: React.RefObject<SceneSetup | null>) {
  const modelRef = useRef<THREE.Group | null>(null);
  const edgesRef = useRef<THREE.LineSegments[]>([]);
  const loaderRef = useRef(new GLTFLoader());

  const clearModel = useCallback(() => {
    if (!sceneRef.current || !modelRef.current) return;
    
    const { scene } = sceneRef.current;
    
    // Clear edges
    edgesRef.current.forEach(edge => {
      edge.geometry.dispose();
      (edge.material as THREE.Material).dispose();
    });
    edgesRef.current = [];
    
    // Clear model
    modelRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
    scene.remove(modelRef.current);
    modelRef.current = null;
  }, [sceneRef]);

  const loadModel = useCallback(async (modelId: string): Promise<ModelInfo | null> => {
    if (!sceneRef.current) return null;

    const { scene, clipPlane } = sceneRef.current;

    // Clear existing model
    clearModel();

    return new Promise((resolve, reject) => {
      loaderRef.current.load(
        `/models/${modelId}.glb`,
        (gltf) => {
          const model = gltf.scene;
          
          // Calculate bounds before centering
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          
          // Center the model
          model.position.sub(center);
          
          // Update bounding box after centering
          const centeredBox = new THREE.Box3().setFromObject(model);
          
          // Apply material to all meshes
          model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.material = new THREE.MeshStandardMaterial({
                color: 0x888888, // Neutral grey
                metalness: 0.0,
                roughness: 0.8,
                side: THREE.DoubleSide,
                clippingPlanes: [],
                clipShadows: true,
                flatShading: true, // Preserve flat faces for CAD models
              });
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          
          scene.add(model);
          modelRef.current = model;
          
          resolve({
            bounds: centeredBox,
            size,
            center: new THREE.Vector3(0, 0, 0), // Centered at origin
          });
        },
        undefined,
        (error) => {
          console.error('Error loading model:', error);
          reject(error);
        }
      );
    });
  }, [sceneRef, clearModel]);

  const updateMaterial = useCallback((options: {
    wireframe?: boolean;
    clippingEnabled?: boolean;
    clipPlane?: THREE.Plane;
  }) => {
    if (!modelRef.current || !sceneRef.current) return;

    const { clipPlane } = sceneRef.current;
    
    modelRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const material = child.material as THREE.MeshStandardMaterial;
        
        if (options.wireframe !== undefined) {
          material.wireframe = options.wireframe;
        }
        
        if (options.clippingEnabled !== undefined) {
          material.clippingPlanes = options.clippingEnabled ? [clipPlane] : [];
        }
        
        material.needsUpdate = true;
      }
    });
  }, [sceneRef]);

  const updateEdges = useCallback((showEdges: boolean, clippingEnabled: boolean) => {
    if (!modelRef.current || !sceneRef.current) return;

    const { scene, clipPlane } = sceneRef.current;
    
    // Remove existing edges
    edgesRef.current.forEach(edge => {
      scene.remove(edge);
      edge.geometry.dispose();
      (edge.material as THREE.Material).dispose();
    });
    edgesRef.current = [];
    
    if (!showEdges) return;
    
    // Create new edges for each mesh
    modelRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const edgesGeometry = new THREE.EdgesGeometry(child.geometry, 15);
        const edgesMaterial = new THREE.LineBasicMaterial({
          color: 0x000000,
          transparent: true,
          opacity: 0.4,
          clippingPlanes: clippingEnabled ? [clipPlane] : [],
        });
        
        const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
        edges.position.copy(child.position);
        edges.rotation.copy(child.rotation);
        edges.scale.copy(child.scale);
        
        // Apply parent transforms
        if (child.parent) {
          edges.position.add(child.parent.position);
        }
        
        // Match model position
        edges.position.copy(modelRef.current!.position);
        
        scene.add(edges);
        edgesRef.current.push(edges);
      }
    });
  }, [sceneRef]);

  const updateClipPlane = useCallback((
    axis: 'x' | 'y' | 'z',
    position: number, // 0-100
    bounds: THREE.Box3 | null
  ) => {
    if (!sceneRef.current || !bounds) return;

    const { clipPlane } = sceneRef.current;
    
    // Set normal based on axis
    const normals: Record<string, THREE.Vector3> = {
      x: new THREE.Vector3(-1, 0, 0),
      y: new THREE.Vector3(0, -1, 0),
      z: new THREE.Vector3(0, 0, -1),
    };
    const normal = normals[axis];
    if (normal) {
      clipPlane.normal.copy(normal);
    }
    
    // Calculate position along axis
    const size = bounds.getSize(new THREE.Vector3());
    const min = bounds.min;
    
    const axisSize = axis === 'x' ? size.x : axis === 'y' ? size.y : size.z;
    const axisMin = axis === 'x' ? min.x : axis === 'y' ? min.y : min.z;
    
    // Map 0-100 to max-min of the axis (inverted so 100% shows full object)
    const t = (100 - position) / 100;
    clipPlane.constant = -((axisMin ?? 0) + axisSize * t);
    
    // Update edge materials too
    edgesRef.current.forEach(edge => {
      const material = edge.material as THREE.LineBasicMaterial;
      material.clippingPlanes = [clipPlane];
      material.needsUpdate = true;
    });
  }, [sceneRef]);

  return {
    modelRef,
    loadModel,
    clearModel,
    updateMaterial,
    updateEdges,
    updateClipPlane,
  };
}
