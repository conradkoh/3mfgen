import type { Server, ServerWebSocket } from 'bun';
import { join } from 'path';
import type { PreviewService, PreviewServerState } from '../../domain/interfaces';

interface WebSocketData {
  modelId: string | null;
}

/**
 * Bun.serve() implementation of PreviewService
 * Serves the Three.js-based preview viewer
 */
export class BunPreviewService implements PreviewService {
  private server: Server<WebSocketData> | null = null;
  private modelId: string | null = null;
  private modelsBasePath: string;
  private clients: Set<ServerWebSocket<WebSocketData>> = new Set();

  constructor(workspacePath: string) {
    this.modelsBasePath = join(workspacePath, '.stlgenerator', 'models');
  }

  async start(port: number): Promise<void> {
    if (this.server) {
      throw new Error('Preview server is already running');
    }

    const self = this;

    this.server = Bun.serve<WebSocketData>({
      port,
      async fetch(req, server) {
        const url = new URL(req.url);
        const path = url.pathname;

        // WebSocket upgrade
        if (path === '/ws') {
          const upgraded = server.upgrade(req, {
            data: { modelId: self.modelId },
          });
          if (upgraded) return undefined;
          return new Response('WebSocket upgrade failed', { status: 400 });
        }

        // API: Get current model
        if (path === '/api/model') {
          if (!self.modelId) {
            return new Response(JSON.stringify({ error: 'No model loaded' }), {
              status: 404,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify({ modelId: self.modelId }), {
            headers: { 'Content-Type': 'application/json' },
          });
        }

        // Serve model GLB file
        if (path.startsWith('/models/') && path.endsWith('.glb')) {
          const modelId = path.replace('/models/', '').replace('.glb', '');
          const glbPath = join(self.modelsBasePath, modelId, 'model.glb');
          const file = Bun.file(glbPath);
          if (await file.exists()) {
            return new Response(file, {
              headers: { 'Content-Type': 'model/gltf-binary' },
            });
          }
          return new Response('Model not found', { status: 404 });
        }

        // Serve static files
        if (path === '/' || path === '/index.html') {
          return new Response(self.getIndexHtml(), {
            headers: { 'Content-Type': 'text/html' },
          });
        }

        if (path === '/viewer.js') {
          return new Response(self.getViewerJs(), {
            headers: { 'Content-Type': 'application/javascript' },
          });
        }

        return new Response('Not Found', { status: 404 });
      },

      websocket: {
        open(ws: ServerWebSocket<WebSocketData>) {
          self.clients.add(ws);
          // Send current model ID
          if (self.modelId) {
            ws.send(JSON.stringify({ type: 'model-loaded', modelId: self.modelId }));
          }
        },
        message(ws: ServerWebSocket<WebSocketData>, message) {
          try {
            const data = JSON.parse(message.toString());
            if (data.type === 'subscribe' && data.modelId) {
              ws.data.modelId = data.modelId;
            }
          } catch {
            // Ignore invalid messages
          }
        },
        close(ws: ServerWebSocket<WebSocketData>) {
          self.clients.delete(ws);
        },
      },
    });

    // Port 0 means OS assigned a random port - get actual port from server
    const actualPort = this.server.port;
    console.log(`Preview server started at http://localhost:${actualPort}`);
  }

  async stop(): Promise<void> {
    if (this.server) {
      this.server.stop();
      this.server = null;
      this.clients.clear();
      console.log('Preview server stopped');
    }
  }

  async loadModel(modelId: string): Promise<void> {
    // Verify the model exists
    const glbPath = join(this.modelsBasePath, modelId, 'model.glb');
    const file = Bun.file(glbPath);
    if (!(await file.exists())) {
      throw new Error(
        `Model "${modelId}" not found or geometry not generated. Run 'stlgen generate ${modelId}' first.`
      );
    }

    this.modelId = modelId;

    // Notify all clients
    this.notifyModelUpdated(modelId);
  }

  notifyModelUpdated(modelId: string): void {
    const message = JSON.stringify({
      type: 'model-updated',
      modelId,
      timestamp: Date.now(),
    });

    for (const client of this.clients) {
      client.send(message);
    }
  }

  getState(): PreviewServerState {
    return {
      running: this.server !== null,
      port: this.server?.port ?? 0,
      url: this.server ? `http://localhost:${this.server.port}` : '',
      modelId: this.modelId,
    };
  }

  getUrl(): string {
    if (!this.server) {
      throw new Error('Preview server is not running');
    }
    return `http://localhost:${this.server.port}`;
  }

  private getIndexHtml(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>STL Generator - Model Preview</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #1a1a2e; 
      color: #eee;
      overflow: hidden;
    }
    #container { width: 100vw; height: 100vh; }
    #toolbar {
      position: fixed;
      top: 10px;
      left: 10px;
      display: flex;
      gap: 8px;
      z-index: 100;
    }
    .btn {
      padding: 8px 16px;
      background: #16213e;
      border: 1px solid #0f3460;
      color: #e94560;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    .btn:hover { background: #0f3460; }
    .btn.active { background: #e94560; color: #fff; }
    #info {
      position: fixed;
      bottom: 10px;
      left: 10px;
      padding: 10px;
      background: rgba(22, 33, 62, 0.9);
      border-radius: 4px;
      font-size: 12px;
    }
    #cross-section-controls {
      position: fixed;
      top: 60px;
      left: 10px;
      padding: 10px;
      background: rgba(22, 33, 62, 0.9);
      border-radius: 4px;
      display: none;
    }
    #cross-section-controls.visible { display: block; }
    #cross-section-controls label { display: block; margin-bottom: 8px; }
    #cross-section-slider {
      width: 200px;
      margin-top: 8px;
    }
    .axis-btns { display: flex; gap: 4px; margin-bottom: 8px; }
    .axis-btn {
      padding: 4px 12px;
      background: #0f3460;
      border: none;
      color: #fff;
      border-radius: 4px;
      cursor: pointer;
    }
    .axis-btn.active { background: #e94560; }
  </style>
</head>
<body>
  <div id="toolbar">
    <button class="btn" id="btn-reset">Reset View</button>
    <button class="btn" id="btn-wireframe">Wireframe</button>
    <button class="btn" id="btn-cross-section">Cross Section</button>
  </div>
  
  <div id="cross-section-controls">
    <div class="axis-btns">
      <button class="axis-btn active" data-axis="x">X</button>
      <button class="axis-btn" data-axis="y">Y</button>
      <button class="axis-btn" data-axis="z">Z</button>
    </div>
    <label>
      Position: <span id="slice-value">50%</span>
      <input type="range" id="cross-section-slider" min="0" max="100" value="50">
    </label>
  </div>
  
  <div id="info">Loading model...</div>
  <div id="container"></div>
  
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
    }
  }
  </script>
  <script type="module" src="/viewer.js"></script>
</body>
</html>`;
  }

  private getViewerJs(): string {
    return `import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Scene setup
const container = document.getElementById('container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

// Camera
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(50, 50, 50);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.localClippingEnabled = true;
container.appendChild(renderer.domElement);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(50, 50, 50);
scene.add(directionalLight);

const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
backLight.position.set(-50, -50, -50);
scene.add(backLight);

// Grid
const gridHelper = new THREE.GridHelper(100, 10, 0x0f3460, 0x0f3460);
scene.add(gridHelper);

// Axes
const axesHelper = new THREE.AxesHelper(20);
scene.add(axesHelper);

// Model
let currentModel = null;
let wireframeMode = false;
const loader = new GLTFLoader();

// Clipping plane for cross-section
const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
let crossSectionEnabled = false;
let currentAxis = 'x';
let modelBounds = null;

// Info display
const info = document.getElementById('info');

function loadModel(modelId) {
  info.textContent = 'Loading model...';
  
  if (currentModel) {
    scene.remove(currentModel);
    currentModel.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }

  loader.load(
    '/models/' + modelId + '.glb',
    (gltf) => {
      currentModel = gltf.scene;
      
      // Calculate bounds
      const box = new THREE.Box3().setFromObject(currentModel);
      modelBounds = box;
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      
      // Center the model
      currentModel.position.sub(center);
      
      // Set camera to fit model
      const maxDim = Math.max(size.x, size.y, size.z);
      camera.position.set(maxDim * 1.5, maxDim * 1.5, maxDim * 1.5);
      controls.target.set(0, 0, 0);
      controls.update();
      
      // Apply material with clipping
      currentModel.traverse((child) => {
        if (child.isMesh) {
          child.material = new THREE.MeshStandardMaterial({
            color: 0xe94560,
            metalness: 0.3,
            roughness: 0.7,
            wireframe: wireframeMode,
            side: THREE.DoubleSide,
            clippingPlanes: crossSectionEnabled ? [clipPlane] : [],
          });
        }
      });
      
      scene.add(currentModel);
      info.textContent = 'Model: ' + modelId + ' | Size: ' + 
        size.x.toFixed(1) + ' x ' + size.y.toFixed(1) + ' x ' + size.z.toFixed(1) + ' mm';
    },
    undefined,
    (error) => {
      console.error('Error loading model:', error);
      info.textContent = 'Error loading model';
    }
  );
}

// WebSocket for live reload
const ws = new WebSocket('ws://' + window.location.host + '/ws');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'model-loaded' || data.type === 'model-updated') {
    loadModel(data.modelId);
  }
};

ws.onopen = () => {
  console.log('WebSocket connected');
};

// Initial model load
fetch('/api/model')
  .then(res => res.json())
  .then(data => {
    if (data.modelId) {
      loadModel(data.modelId);
    }
  })
  .catch(() => {
    info.textContent = 'No model loaded. Run: stlgen preview <model-id>';
  });

// UI Controls
document.getElementById('btn-reset').addEventListener('click', () => {
  if (modelBounds) {
    const size = modelBounds.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    camera.position.set(maxDim * 1.5, maxDim * 1.5, maxDim * 1.5);
    controls.target.set(0, 0, 0);
    controls.update();
  }
});

document.getElementById('btn-wireframe').addEventListener('click', (e) => {
  wireframeMode = !wireframeMode;
  e.target.classList.toggle('active', wireframeMode);
  if (currentModel) {
    currentModel.traverse((child) => {
      if (child.isMesh) {
        child.material.wireframe = wireframeMode;
      }
    });
  }
});

document.getElementById('btn-cross-section').addEventListener('click', (e) => {
  crossSectionEnabled = !crossSectionEnabled;
  e.target.classList.toggle('active', crossSectionEnabled);
  document.getElementById('cross-section-controls').classList.toggle('visible', crossSectionEnabled);
  updateClipping();
});

document.querySelectorAll('.axis-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.axis-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    currentAxis = e.target.dataset.axis;
    updateClipping();
  });
});

document.getElementById('cross-section-slider').addEventListener('input', (e) => {
  document.getElementById('slice-value').textContent = e.target.value + '%';
  updateClipping();
});

function updateClipping() {
  if (!currentModel || !modelBounds) return;
  
  const size = modelBounds.getSize(new THREE.Vector3());
  const center = modelBounds.getCenter(new THREE.Vector3());
  const sliderValue = parseInt(document.getElementById('cross-section-slider').value) / 100;
  
  // Set normal based on axis
  const normals = {
    x: new THREE.Vector3(-1, 0, 0),
    y: new THREE.Vector3(0, -1, 0),
    z: new THREE.Vector3(0, 0, -1)
  };
  clipPlane.normal.copy(normals[currentAxis]);
  
  // Calculate position along axis
  const axisSize = { x: size.x, y: size.y, z: size.z }[currentAxis];
  const axisMin = { x: -size.x/2, y: -size.y/2, z: -size.z/2 }[currentAxis];
  clipPlane.constant = axisMin + axisSize * sliderValue;
  
  // Update materials
  currentModel.traverse((child) => {
    if (child.isMesh) {
      child.material.clippingPlanes = crossSectionEnabled ? [clipPlane] : [];
      child.material.needsUpdate = true;
    }
  });
}

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

// Resize handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
`;
  }
}
