import type { Server, ServerWebSocket } from 'bun';
import { join } from 'path';
import type { PreviewService, PreviewServerState } from '../../domain/interfaces';

interface WebSocketData {
  modelId: string | null;
}

// Get the directory where web assets are located
const WEB_DIR = join(import.meta.dir, '../web');

/**
 * Bun.serve() implementation of PreviewService
 * Serves the React-based preview viewer
 */
export class BunPreviewService implements PreviewService {
  private server: Server<WebSocketData> | null = null;
  private modelId: string | null = null;
  private modelsBasePath: string;
  private clients: Set<ServerWebSocket<WebSocketData>> = new Set();
  private bundledApp: string | null = null;

  constructor(workspacePath: string) {
    this.modelsBasePath = join(workspacePath, '.stlgenerator', 'models');
  }

  async start(port: number): Promise<void> {
    if (this.server) {
      throw new Error('Preview server is already running');
    }

    // Bundle the React app
    await this.bundleApp();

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
              headers: { 
                'Content-Type': 'model/gltf-binary',
                'Cache-Control': 'no-cache',
              },
            });
          }
          return new Response('Model not found', { status: 404 });
        }

        // Serve bundled React app
        if (path === '/app.js') {
          return new Response(self.bundledApp || '', {
            headers: { 
              'Content-Type': 'application/javascript',
              'Cache-Control': 'no-cache',
            },
          });
        }

        // Serve CSS
        if (path === '/styles.css') {
          const cssPath = join(WEB_DIR, 'styles/preview.css');
          const file = Bun.file(cssPath);
          if (await file.exists()) {
            return new Response(file, {
              headers: { 'Content-Type': 'text/css' },
            });
          }
        }

        // Serve index.html for root and any other path (SPA)
        if (path === '/' || path === '/index.html') {
          return new Response(self.getIndexHtml(), {
            headers: { 'Content-Type': 'text/html' },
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

    const actualPort = this.server.port;
    console.log(`Preview server started at http://localhost:${actualPort}`);
  }

  private async bundleApp(): Promise<void> {
    try {
      const result = await Bun.build({
        entrypoints: [join(WEB_DIR, 'index.tsx')],
        outdir: '/tmp/stlgen-preview',
        minify: false,
        sourcemap: 'inline',
        target: 'browser',
        external: ['three', 'three/addons/*'],
      });

      if (result.success && result.outputs.length > 0 && result.outputs[0]) {
        this.bundledApp = await result.outputs[0].text();
      } else {
        console.error('Bundle errors:', result.logs);
        throw new Error('Failed to bundle React app');
      }
    } catch (err) {
      console.error('Failed to bundle app:', err);
      throw err;
    }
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
  <link rel="stylesheet" href="/styles.css">
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
    }
  }
  </script>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/app.js"></script>
</body>
</html>`;
  }
}
