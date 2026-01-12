import Module from 'manifold-3d';
import type { ManifoldToplevel, Manifold, Mesh, Vec3 } from 'manifold-3d';
import type {
  ModelSpec,
  ModelMetadata,
  BoundingBox,
  ResolvedModelSpec,
  ResolvedVolumeNode,
  ResolvedPrimitiveVolume,
  ResolvedBooleanVolume,
  ResolvedTransformedVolume,
  Vector3,
  ScalingStrategyType,
} from '../../domain/entities';
import { resolveSpec, createBoundingBox } from '../../domain/entities';
import {
  getScalingStrategy,
  getDefaultScalingStrategy,
  normalizeScale,
} from '../../domain/strategies/scaling';
import type { GeneratedGeometry, SlicePlane, GeometryService } from '../../domain/interfaces';

// Manifold module instance (lazy initialized)
let manifoldModule: ManifoldToplevel | null = null;

/**
 * Initialize the Manifold module
 */
async function getManifold(): Promise<ManifoldToplevel> {
  if (!manifoldModule) {
    manifoldModule = await Module();
    manifoldModule.setup();
  }
  return manifoldModule;
}

/**
 * Convert degrees to radians
 */
function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Manifold 3D implementation of GeometryService
 */
export class ManifoldGeometryService implements GeometryService {
  /**
   * Generate geometry from a model specification
   */
  async generateFromSpec(spec: ModelSpec): Promise<GeneratedGeometry> {
    const wasm = await getManifold();
    const resolved = resolveSpec(spec);

    // Build the manifold from the resolved spec
    const manifold = this.buildManifold(wasm, resolved.root);

    // Get the mesh
    const mesh = manifold.getMesh();

    // Extract geometry data
    const geometry = this.meshToGeometry(mesh);

    // Clean up
    manifold.delete();

    return geometry;
  }

  /**
   * Build a Manifold from a resolved volume node
   */
  private buildManifold(wasm: ManifoldToplevel, node: ResolvedVolumeNode): Manifold {
    switch (node.type) {
      case 'primitive':
        return this.buildPrimitive(wasm, node);
      case 'boolean':
        return this.buildBoolean(wasm, node);
      case 'transform':
        return this.buildTransformed(wasm, node);
      default:
        throw new Error(`Unknown volume node type: ${(node as ResolvedVolumeNode).type}`);
    }
  }

  /**
   * Build a primitive shape
   */
  private buildPrimitive(wasm: ManifoldToplevel, node: ResolvedPrimitiveVolume): Manifold {
    const { Manifold } = wasm;
    const d = node.dimensions;

    switch (node.shape) {
      case 'box':
        return Manifold.cube([d.width as number, d.height as number, d.depth as number], true);

      case 'sphere':
        return Manifold.sphere(d.radius as number, 32);

      case 'cylinder':
        return Manifold.cylinder(d.height as number, d.radius as number, d.radius as number, 32, true);

      case 'cone':
        return Manifold.cylinder(
          d.height as number,
          d.radiusBottom as number,
          d.radiusTop as number,
          32,
          true
        );

      case 'torus': {
        // Manifold doesn't have a native torus, so we revolve a circle
        const majorRadius = d.majorRadius as number;
        const minorRadius = d.minorRadius as number;
        // Create a circle cross-section and revolve it
        const circle = Manifold.cylinder(0.001, minorRadius, minorRadius, 32, true);
        // Translate to major radius and revolve (simplified - use sphere approximation for now)
        // TODO: Implement proper torus using revolve when available
        return this.buildTorusApproximation(wasm, majorRadius, minorRadius);
      }

      case 'rounded-box':
        return this.buildRoundedBox(
          wasm,
          d.width as number,
          d.height as number,
          d.depth as number,
          d.radius as number,
          (d.segments as number) || 8
        );

      case 'chamfered-box':
        return this.buildChamferedBox(
          wasm,
          d.width as number,
          d.height as number,
          d.depth as number,
          d.chamfer as number
        );

      case 'capsule':
        return this.buildCapsule(wasm, d.radius as number, d.length as number);

      case 'stadium':
        return this.buildStadium(
          wasm,
          d.width as number,
          d.height as number,
          d.radius as number
        );

      case 'hexagonal-prism':
        return this.buildHexagonalPrism(
          wasm,
          d.radius as number,
          d.height as number,
          d.flatTop as boolean ?? true
        );

      case 'triangular-prism':
        return this.buildTriangularPrism(wasm, d.side as number, d.height as number);

      case 'wedge':
        return this.buildWedge(
          wasm,
          d.width as number,
          d.height as number,
          d.depth as number
        );

      case 'pipe':
        return this.buildPipe(
          wasm,
          d.outerRadius as number,
          d.innerRadius as number,
          d.height as number
        );

      case 'tube':
        return this.buildTube(
          wasm,
          d.majorRadius as number,
          d.minorRadius as number,
          d.arc as number
        );

      default:
        throw new Error(`Unknown primitive shape: ${node.shape}`);
    }
  }

  /**
   * Build a boolean operation
   */
  private buildBoolean(wasm: ManifoldToplevel, node: ResolvedBooleanVolume): Manifold {
    if (node.children.length < 2) {
      throw new Error('Boolean operation requires at least 2 children');
    }

    const firstChild = node.children[0];
    if (!firstChild) {
      throw new Error('Boolean operation requires at least 2 children');
    }

    let result = this.buildManifold(wasm, firstChild);

    for (let i = 1; i < node.children.length; i++) {
      const childNode = node.children[i];
      if (!childNode) continue;

      const child = this.buildManifold(wasm, childNode);

      switch (node.operation) {
        case 'union':
          result = result.add(child);
          break;
        case 'difference':
          result = result.subtract(child);
          break;
        case 'intersection':
          result = result.intersect(child);
          break;
      }

      child.delete();
    }

    return result;
  }

  /**
   * Build a transformed volume
   */
  private buildTransformed(wasm: ManifoldToplevel, node: ResolvedTransformedVolume): Manifold {
    let manifold = this.buildManifold(wasm, node.child);

    // Apply scale first
    if (node.scale !== undefined) {
      const scaleInput = normalizeScale(
        typeof node.scale === 'number' ? node.scale : node.scale
      );

      // Get the scaling strategy
      const strategyType: ScalingStrategyType = node.scalingStrategy || 'uniform';
      const strategy = getScalingStrategy(strategyType);

      // Get bounds for scaling context
      const mesh = manifold.getMesh();
      const bounds = this.calculateBounds(mesh);

      // Apply scaling strategy
      const adjustedScale = strategy.apply(scaleInput, {
        originalBounds: bounds,
      });

      manifold = manifold.scale(adjustedScale as Vec3);
    }

    // Apply rotation (convert degrees to radians)
    if (node.rotate) {
      const [rx, ry, rz] = node.rotate;
      if (rx !== 0) manifold = manifold.rotate([degToRad(rx), 0, 0]);
      if (ry !== 0) manifold = manifold.rotate([0, degToRad(ry), 0]);
      if (rz !== 0) manifold = manifold.rotate([0, 0, degToRad(rz)]);
    }

    // Apply translation
    if (node.translate) {
      manifold = manifold.translate(node.translate as Vec3);
    }

    return manifold;
  }

  // ===================
  // DESIGN PRIMITIVES
  // ===================

  private buildRoundedBox(
    wasm: ManifoldToplevel,
    width: number,
    height: number,
    depth: number,
    radius: number,
    _segments: number
  ): Manifold {
    const { Manifold } = wasm;

    // Clamp radius to half the smallest dimension
    const maxRadius = Math.min(width, height, depth) / 2;
    const r = Math.min(radius, maxRadius);

    // Use hull of spheres at corners for rounded box
    const spheres: Manifold[] = [];
    const hw = width / 2 - r;
    const hh = height / 2 - r;
    const hd = depth / 2 - r;

    for (const x of [-hw, hw]) {
      for (const y of [-hh, hh]) {
        for (const z of [-hd, hd]) {
          spheres.push(Manifold.sphere(r, 16).translate([x, y, z]));
        }
      }
    }

    // Combine all spheres and take hull
    let result = spheres[0]!;
    for (let i = 1; i < spheres.length; i++) {
      result = result.add(spheres[i]!);
    }

    // Clean up individual spheres
    for (const sphere of spheres) {
      sphere.delete();
    }

    return result.hull();
  }

  private buildChamferedBox(
    wasm: ManifoldToplevel,
    width: number,
    height: number,
    depth: number,
    chamfer: number
  ): Manifold {
    const { Manifold } = wasm;

    // Start with a regular box
    let result = Manifold.cube([width, height, depth], true);

    // Create chamfer planes at each edge (simplified - just corners for now)
    const c = chamfer;
    const hw = width / 2;
    const hh = height / 2;
    const hd = depth / 2;

    // Chamfer by intersecting with a slightly larger box rotated
    // This is a simplified implementation - true chamfers would need more complex geometry
    const chamferBox = Manifold.cube([width - c, height - c, depth + c * 2], true);
    const chamferBox2 = Manifold.cube([width + c * 2, height - c, depth - c], true);
    const chamferBox3 = Manifold.cube([width - c, height + c * 2, depth - c], true);

    result = result.intersect(chamferBox).intersect(chamferBox2).intersect(chamferBox3);

    chamferBox.delete();
    chamferBox2.delete();
    chamferBox3.delete();

    return result;
  }

  private buildCapsule(wasm: ManifoldToplevel, radius: number, length: number): Manifold {
    const { Manifold } = wasm;

    // Capsule = cylinder + two hemispheres
    const cylinderHeight = length - 2 * radius;
    if (cylinderHeight <= 0) {
      // Just a sphere if length <= 2*radius
      return Manifold.sphere(radius, 32);
    }

    const cylinder = Manifold.cylinder(cylinderHeight, radius, radius, 32, true);
    const topSphere = Manifold.sphere(radius, 32).translate([0, 0, cylinderHeight / 2]);
    const bottomSphere = Manifold.sphere(radius, 32).translate([0, 0, -cylinderHeight / 2]);

    const result = cylinder.add(topSphere).add(bottomSphere);

    cylinder.delete();
    topSphere.delete();
    bottomSphere.delete();

    return result;
  }

  private buildStadium(
    wasm: ManifoldToplevel,
    width: number,
    height: number,
    radius: number
  ): Manifold {
    const { Manifold } = wasm;

    // Stadium = rectangle with semicircle ends, extruded
    const straightLength = width - 2 * radius;

    if (straightLength <= 0) {
      // Just a cylinder if width <= 2*radius
      return Manifold.cylinder(height, radius, radius, 32, true);
    }

    // Create two cylinders at the ends and a box in the middle
    const leftCyl = Manifold.cylinder(height, radius, radius, 32, true).translate([
      -straightLength / 2,
      0,
      0,
    ]);
    const rightCyl = Manifold.cylinder(height, radius, radius, 32, true).translate([
      straightLength / 2,
      0,
      0,
    ]);
    const middle = Manifold.cube([straightLength, radius * 2, height], true);

    const result = leftCyl.add(rightCyl).add(middle);

    leftCyl.delete();
    rightCyl.delete();
    middle.delete();

    return result;
  }

  private buildHexagonalPrism(
    wasm: ManifoldToplevel,
    radius: number,
    height: number,
    flatTop: boolean
  ): Manifold {
    const { Manifold, CrossSection } = wasm;

    // Create hexagonal cross-section
    const points: [number, number][] = [];
    const startAngle = flatTop ? Math.PI / 6 : 0;

    for (let i = 0; i < 6; i++) {
      const angle = startAngle + (i * Math.PI * 2) / 6;
      points.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
    }

    const crossSection = CrossSection.ofPolygons([points]);
    const result = Manifold.extrude(crossSection, height).translate([0, 0, -height / 2]);

    crossSection.delete();

    return result;
  }

  private buildTriangularPrism(wasm: ManifoldToplevel, side: number, height: number): Manifold {
    const { Manifold, CrossSection } = wasm;

    // Equilateral triangle
    const h = (side * Math.sqrt(3)) / 2;
    const points: [number, number][] = [
      [0, (2 * h) / 3],
      [-side / 2, -h / 3],
      [side / 2, -h / 3],
    ];

    const crossSection = CrossSection.ofPolygons([points]);
    const result = Manifold.extrude(crossSection, height).translate([0, 0, -height / 2]);

    crossSection.delete();

    return result;
  }

  private buildWedge(
    wasm: ManifoldToplevel,
    width: number,
    height: number,
    depth: number
  ): Manifold {
    const { Manifold, CrossSection } = wasm;

    // Right-angle triangle extruded along width
    const points: [number, number][] = [
      [-depth / 2, -height / 2],
      [depth / 2, -height / 2],
      [-depth / 2, height / 2],
    ];

    const crossSection = CrossSection.ofPolygons([points]);
    const result = Manifold.extrude(crossSection, width)
      .rotate([90, 0, 90])
      .translate([0, 0, 0]);

    crossSection.delete();

    return result;
  }

  private buildPipe(
    wasm: ManifoldToplevel,
    outerRadius: number,
    innerRadius: number,
    height: number
  ): Manifold {
    const { Manifold } = wasm;

    const outer = Manifold.cylinder(height, outerRadius, outerRadius, 32, true);
    const inner = Manifold.cylinder(height + 1, innerRadius, innerRadius, 32, true);

    const result = outer.subtract(inner);

    outer.delete();
    inner.delete();

    return result;
  }

  private buildTube(
    wasm: ManifoldToplevel,
    majorRadius: number,
    minorRadius: number,
    arc: number
  ): Manifold {
    // For partial torus, we need to create a full torus and cut it
    const torus = this.buildTorusApproximation(wasm, majorRadius, minorRadius);

    if (arc >= 360) {
      return torus;
    }

    const { Manifold } = wasm;

    // Create a cutting box to remove the unwanted portion
    const boxSize = (majorRadius + minorRadius) * 3;
    const cutBox = Manifold.cube([boxSize, boxSize, minorRadius * 3], true);

    // Rotate and position cutting boxes based on arc
    const startAngle = -arc / 2;
    const endAngle = arc / 2;

    // This is simplified - for proper arc cutting, more complex geometry is needed
    // For now, return the full torus if arc < 360
    // TODO: Implement proper arc cutting

    return torus;
  }

  private buildTorusApproximation(
    wasm: ManifoldToplevel,
    majorRadius: number,
    minorRadius: number
  ): Manifold {
    const { Manifold, CrossSection } = wasm;

    // Create a circle cross-section
    const circlePoints: [number, number][] = [];
    const segments = 32;

    for (let i = 0; i < segments; i++) {
      const angle = (i * Math.PI * 2) / segments;
      circlePoints.push([
        majorRadius + minorRadius * Math.cos(angle),
        minorRadius * Math.sin(angle),
      ]);
    }

    const crossSection = CrossSection.ofPolygons([circlePoints]);
    const result = Manifold.revolve(crossSection, 64);

    crossSection.delete();

    return result;
  }

  // ===================
  // EXPORT METHODS
  // ===================

  async exportToSTL(geometry: GeneratedGeometry): Promise<Uint8Array> {
    // Binary STL format
    const triangleCount = geometry.indices.length / 3;
    const bufferSize = 84 + triangleCount * 50; // Header + triangles
    const buffer = new ArrayBuffer(bufferSize);
    const view = new DataView(buffer);

    // Header (80 bytes)
    const header = 'STL Generator - Model Studio';
    for (let i = 0; i < 80; i++) {
      view.setUint8(i, i < header.length ? header.charCodeAt(i) : 0);
    }

    // Triangle count
    view.setUint32(80, triangleCount, true);

    // Triangles
    let offset = 84;
    for (let i = 0; i < geometry.indices.length; i += 3) {
      const i0 = geometry.indices[i]!;
      const i1 = geometry.indices[i + 1]!;
      const i2 = geometry.indices[i + 2]!;

      // Get vertices
      const v0: [number, number, number] = [
        geometry.vertices[i0 * 3]!,
        geometry.vertices[i0 * 3 + 1]!,
        geometry.vertices[i0 * 3 + 2]!,
      ];
      const v1: [number, number, number] = [
        geometry.vertices[i1 * 3]!,
        geometry.vertices[i1 * 3 + 1]!,
        geometry.vertices[i1 * 3 + 2]!,
      ];
      const v2: [number, number, number] = [
        geometry.vertices[i2 * 3]!,
        geometry.vertices[i2 * 3 + 1]!,
        geometry.vertices[i2 * 3 + 2]!,
      ];

      // Calculate normal
      const normal = this.calculateNormal(v0, v1, v2);

      // Write normal
      view.setFloat32(offset, normal[0], true);
      view.setFloat32(offset + 4, normal[1], true);
      view.setFloat32(offset + 8, normal[2], true);
      offset += 12;

      // Write vertices
      for (const v of [v0, v1, v2]) {
        view.setFloat32(offset, v[0], true);
        view.setFloat32(offset + 4, v[1], true);
        view.setFloat32(offset + 8, v[2], true);
        offset += 12;
      }

      // Attribute byte count (0)
      view.setUint16(offset, 0, true);
      offset += 2;
    }

    return new Uint8Array(buffer);
  }

  async exportTo3MF(geometry: GeneratedGeometry, metadata?: ModelMetadata): Promise<Uint8Array> {
    // 3MF is a ZIP archive containing XML files
    // We'll create a minimal valid 3MF structure

    const meshXml = this.generateMeshXml(geometry, metadata);
    const contentTypesXml = this.generate3MFContentTypes();
    const relsXml = this.generate3MFRels();

    // Use Bun's built-in zip functionality or a simple implementation
    // For now, return a placeholder - full 3MF implementation would need proper ZIP creation
    const encoder = new TextEncoder();

    // Create a simple ZIP file structure
    // This is a minimal implementation - for production, use a proper ZIP library
    return this.createZipArchive({
      '[Content_Types].xml': encoder.encode(contentTypesXml),
      '_rels/.rels': encoder.encode(relsXml),
      '3D/3dmodel.model': encoder.encode(meshXml),
    });
  }

  async exportToGLB(geometry: GeneratedGeometry): Promise<Uint8Array> {
    // GLB is binary glTF format
    // Create a minimal GLB with the geometry

    const gltf = {
      asset: { version: '2.0', generator: 'STL Generator' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0 }],
      meshes: [
        {
          primitives: [
            {
              attributes: { POSITION: 0, NORMAL: 1 },
              indices: 2,
            },
          ],
        },
      ],
      accessors: [
        {
          bufferView: 0,
          componentType: 5126, // FLOAT
          count: geometry.vertices.length / 3,
          type: 'VEC3',
          min: [geometry.bounds.min[0], geometry.bounds.min[1], geometry.bounds.min[2]],
          max: [geometry.bounds.max[0], geometry.bounds.max[1], geometry.bounds.max[2]],
        },
        {
          bufferView: 1,
          componentType: 5126, // FLOAT
          count: geometry.normals.length / 3,
          type: 'VEC3',
        },
        {
          bufferView: 2,
          componentType: 5125, // UNSIGNED_INT
          count: geometry.indices.length,
          type: 'SCALAR',
        },
      ],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: geometry.vertices.byteLength },
        {
          buffer: 0,
          byteOffset: geometry.vertices.byteLength,
          byteLength: geometry.normals.byteLength,
        },
        {
          buffer: 0,
          byteOffset: geometry.vertices.byteLength + geometry.normals.byteLength,
          byteLength: geometry.indices.byteLength,
        },
      ],
      buffers: [
        {
          byteLength:
            geometry.vertices.byteLength +
            geometry.normals.byteLength +
            geometry.indices.byteLength,
        },
      ],
    };

    const jsonString = JSON.stringify(gltf);
    const jsonBuffer = new TextEncoder().encode(jsonString);

    // Pad JSON to 4-byte boundary
    const jsonPadding = (4 - (jsonBuffer.length % 4)) % 4;
    const paddedJsonLength = jsonBuffer.length + jsonPadding;

    // Binary buffer
    const binBuffer = new Uint8Array(
      geometry.vertices.byteLength + geometry.normals.byteLength + geometry.indices.byteLength
    );
    binBuffer.set(new Uint8Array(geometry.vertices.buffer), 0);
    binBuffer.set(new Uint8Array(geometry.normals.buffer), geometry.vertices.byteLength);
    binBuffer.set(
      new Uint8Array(geometry.indices.buffer),
      geometry.vertices.byteLength + geometry.normals.byteLength
    );

    // Pad binary to 4-byte boundary
    const binPadding = (4 - (binBuffer.length % 4)) % 4;
    const paddedBinLength = binBuffer.length + binPadding;

    // GLB header + chunks
    const glbLength = 12 + 8 + paddedJsonLength + 8 + paddedBinLength;
    const glb = new ArrayBuffer(glbLength);
    const glbView = new DataView(glb);
    const glbArray = new Uint8Array(glb);

    // GLB header
    glbView.setUint32(0, 0x46546c67, true); // magic: "glTF"
    glbView.setUint32(4, 2, true); // version
    glbView.setUint32(8, glbLength, true); // length

    // JSON chunk
    let offset = 12;
    glbView.setUint32(offset, paddedJsonLength, true);
    glbView.setUint32(offset + 4, 0x4e4f534a, true); // "JSON"
    glbArray.set(jsonBuffer, offset + 8);
    for (let i = 0; i < jsonPadding; i++) {
      glbArray[offset + 8 + jsonBuffer.length + i] = 0x20; // space padding
    }

    // Binary chunk
    offset += 8 + paddedJsonLength;
    glbView.setUint32(offset, paddedBinLength, true);
    glbView.setUint32(offset + 4, 0x004e4942, true); // "BIN\0"
    glbArray.set(binBuffer, offset + 8);

    return new Uint8Array(glb);
  }

  async slice(geometry: GeneratedGeometry, plane: SlicePlane): Promise<GeneratedGeometry> {
    // For slicing, we'd need to clip the geometry against the plane
    // This is typically done in the viewer using Three.js clipping planes
    // For server-side slicing, we'd need to rebuild the manifold and use CSG
    // For now, return the original geometry - slicing is done client-side
    return geometry;
  }

  // ===================
  // HELPER METHODS
  // ===================

  private meshToGeometry(mesh: Mesh): GeneratedGeometry {
    const vertProps = mesh.vertProperties;
    const triVerts = mesh.triVerts;

    // Extract vertices and normals
    const vertexCount = vertProps.length / mesh.numProp;
    const vertices = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);

    for (let i = 0; i < vertexCount; i++) {
      const base = i * mesh.numProp;
      vertices[i * 3] = vertProps[base] ?? 0;
      vertices[i * 3 + 1] = vertProps[base + 1] ?? 0;
      vertices[i * 3 + 2] = vertProps[base + 2] ?? 0;

      // Normals (if available, otherwise calculate later)
      if (mesh.numProp >= 6) {
        normals[i * 3] = vertProps[base + 3] ?? 0;
        normals[i * 3 + 1] = vertProps[base + 4] ?? 0;
        normals[i * 3 + 2] = vertProps[base + 5] ?? 0;
      }
    }

    // Convert indices
    const indices = new Uint32Array(triVerts);

    // Calculate bounds
    const bounds = this.calculateBoundsFromVertices(vertices);

    // Calculate normals if not provided
    if (mesh.numProp < 6) {
      this.calculateVertexNormals(vertices, indices, normals);
    }

    return { vertices, indices, normals, bounds };
  }

  private calculateBounds(mesh: Mesh): BoundingBox {
    const vertProps = mesh.vertProperties;
    const numProp = mesh.numProp;
    const vertexCount = vertProps.length / numProp;

    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity;

    for (let i = 0; i < vertexCount; i++) {
      const base = i * numProp;
      const x = vertProps[base] ?? 0;
      const y = vertProps[base + 1] ?? 0;
      const z = vertProps[base + 2] ?? 0;

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      maxZ = Math.max(maxZ, z);
    }

    return createBoundingBox([minX, minY, minZ], [maxX, maxY, maxZ]);
  }

  private calculateBoundsFromVertices(vertices: Float32Array): BoundingBox {
    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity;

    for (let i = 0; i < vertices.length; i += 3) {
      minX = Math.min(minX, vertices[i] ?? 0);
      minY = Math.min(minY, vertices[i + 1] ?? 0);
      minZ = Math.min(minZ, vertices[i + 2] ?? 0);
      maxX = Math.max(maxX, vertices[i] ?? 0);
      maxY = Math.max(maxY, vertices[i + 1] ?? 0);
      maxZ = Math.max(maxZ, vertices[i + 2] ?? 0);
    }

    return createBoundingBox([minX, minY, minZ], [maxX, maxY, maxZ]);
  }

  private calculateNormal(
    v0: [number, number, number],
    v1: [number, number, number],
    v2: [number, number, number]
  ): [number, number, number] {
    const ax = v1[0] - v0[0];
    const ay = v1[1] - v0[1];
    const az = v1[2] - v0[2];
    const bx = v2[0] - v0[0];
    const by = v2[1] - v0[1];
    const bz = v2[2] - v0[2];

    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;

    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (len === 0) return [0, 0, 1];

    return [nx / len, ny / len, nz / len];
  }

  private calculateVertexNormals(
    vertices: Float32Array,
    indices: Uint32Array,
    normals: Float32Array
  ): void {
    // Initialize normals to zero
    normals.fill(0);

    // Accumulate face normals for each vertex
    for (let i = 0; i < indices.length; i += 3) {
      const i0 = indices[i] ?? 0;
      const i1 = indices[i + 1] ?? 0;
      const i2 = indices[i + 2] ?? 0;

      const v0: [number, number, number] = [
        vertices[i0 * 3] ?? 0,
        vertices[i0 * 3 + 1] ?? 0,
        vertices[i0 * 3 + 2] ?? 0,
      ];
      const v1: [number, number, number] = [
        vertices[i1 * 3] ?? 0,
        vertices[i1 * 3 + 1] ?? 0,
        vertices[i1 * 3 + 2] ?? 0,
      ];
      const v2: [number, number, number] = [
        vertices[i2 * 3] ?? 0,
        vertices[i2 * 3 + 1] ?? 0,
        vertices[i2 * 3 + 2] ?? 0,
      ];

      const normal = this.calculateNormal(v0, v1, v2);

      // Add normal contribution to each vertex
      const addNormal = (idx: number) => {
        const base = idx * 3;
        normals[base] = (normals[base] ?? 0) + normal[0];
        normals[base + 1] = (normals[base + 1] ?? 0) + normal[1];
        normals[base + 2] = (normals[base + 2] ?? 0) + normal[2];
      };
      addNormal(i0);
      addNormal(i1);
      addNormal(i2);
    }

    // Normalize all vertex normals
    for (let i = 0; i < normals.length; i += 3) {
      const nx = normals[i] ?? 0;
      const ny = normals[i + 1] ?? 0;
      const nz = normals[i + 2] ?? 0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len > 0) {
        normals[i] = nx / len;
        normals[i + 1] = ny / len;
        normals[i + 2] = nz / len;
      }
    }
  }

  private generateMeshXml(geometry: GeneratedGeometry, metadata?: ModelMetadata): string {
    const verticesStr = Array.from({ length: geometry.vertices.length / 3 }, (_, i) => {
      const x = (geometry.vertices[i * 3] ?? 0).toFixed(6);
      const y = (geometry.vertices[i * 3 + 1] ?? 0).toFixed(6);
      const z = (geometry.vertices[i * 3 + 2] ?? 0).toFixed(6);
      return `      <vertex x="${x}" y="${y}" z="${z}"/>`;
    }).join('\n');

    const trianglesStr = Array.from({ length: geometry.indices.length / 3 }, (_, i) => {
      const v1 = geometry.indices[i * 3];
      const v2 = geometry.indices[i * 3 + 1];
      const v3 = geometry.indices[i * 3 + 2];
      return `      <triangle v1="${v1}" v2="${v2}" v3="${v3}"/>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
  <metadata name="Title">${metadata?.description || 'Model'}</metadata>
  <metadata name="Designer">${metadata?.author || 'STL Generator'}</metadata>
  <resources>
    <object id="1" type="model">
      <mesh>
        <vertices>
${verticesStr}
        </vertices>
        <triangles>
${trianglesStr}
        </triangles>
      </mesh>
    </object>
  </resources>
  <build>
    <item objectid="1"/>
  </build>
</model>`;
  }

  private generate3MFContentTypes(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>`;
  }

  private generate3MFRels(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>`;
  }

  private createZipArchive(files: Record<string, Uint8Array>): Uint8Array {
    // Minimal ZIP implementation
    // For production, use a proper ZIP library
    const entries: { name: string; data: Uint8Array; offset: number }[] = [];
    let offset = 0;

    // Calculate local file headers
    const localHeaders: Uint8Array[] = [];
    for (const [name, data] of Object.entries(files)) {
      const nameBytes = new TextEncoder().encode(name);
      const header = new ArrayBuffer(30 + nameBytes.length);
      const view = new DataView(header);

      view.setUint32(0, 0x04034b50, true); // Local file header signature
      view.setUint16(4, 20, true); // Version needed
      view.setUint16(6, 0, true); // General purpose bit flag
      view.setUint16(8, 0, true); // Compression method (none)
      view.setUint16(10, 0, true); // Last mod time
      view.setUint16(12, 0, true); // Last mod date
      view.setUint32(14, 0, true); // CRC-32 (would need to calculate)
      view.setUint32(18, data.length, true); // Compressed size
      view.setUint32(22, data.length, true); // Uncompressed size
      view.setUint16(26, nameBytes.length, true); // File name length
      view.setUint16(28, 0, true); // Extra field length

      const headerArray = new Uint8Array(header);
      headerArray.set(nameBytes, 30);

      entries.push({ name, data, offset });
      localHeaders.push(headerArray);
      offset += headerArray.length + data.length;
    }

    // Calculate central directory
    const centralDir: Uint8Array[] = [];
    let cdOffset = 0;
    let entryIndex = 0;

    for (const [name, data] of Object.entries(files)) {
      const nameBytes = new TextEncoder().encode(name);
      const header = new ArrayBuffer(46 + nameBytes.length);
      const view = new DataView(header);

      view.setUint32(0, 0x02014b50, true); // Central file header signature
      view.setUint16(4, 20, true); // Version made by
      view.setUint16(6, 20, true); // Version needed
      view.setUint16(8, 0, true); // General purpose bit flag
      view.setUint16(10, 0, true); // Compression method
      view.setUint16(12, 0, true); // Last mod time
      view.setUint16(14, 0, true); // Last mod date
      view.setUint32(16, 0, true); // CRC-32
      view.setUint32(20, data.length, true); // Compressed size
      view.setUint32(24, data.length, true); // Uncompressed size
      view.setUint16(28, nameBytes.length, true); // File name length
      view.setUint16(30, 0, true); // Extra field length
      view.setUint16(32, 0, true); // File comment length
      view.setUint16(34, 0, true); // Disk number start
      view.setUint16(36, 0, true); // Internal file attributes
      view.setUint32(38, 0, true); // External file attributes
      view.setUint32(42, entries[entryIndex]?.offset ?? 0, true); // Relative offset of local header

      const headerArray = new Uint8Array(header);
      headerArray.set(nameBytes, 46);

      centralDir.push(headerArray);
      cdOffset += headerArray.length;
      entryIndex++;
    }

    // End of central directory
    const eocd = new ArrayBuffer(22);
    const eocdView = new DataView(eocd);
    eocdView.setUint32(0, 0x06054b50, true); // End of central dir signature
    eocdView.setUint16(4, 0, true); // Number of this disk
    eocdView.setUint16(6, 0, true); // Disk where central directory starts
    eocdView.setUint16(8, entries.length, true); // Number of central directory records on this disk
    eocdView.setUint16(10, entries.length, true); // Total number of central directory records
    eocdView.setUint32(12, cdOffset, true); // Size of central directory
    eocdView.setUint32(16, offset, true); // Offset of start of central directory
    eocdView.setUint16(20, 0, true); // Comment length

    // Combine all parts
    const totalSize =
      localHeaders.reduce((sum, h) => sum + h.length, 0) +
      entries.reduce((sum, e) => sum + e.data.length, 0) +
      centralDir.reduce((sum, h) => sum + h.length, 0) +
      22;

    const result = new Uint8Array(totalSize);
    let pos = 0;

    // Write local file headers and data
    for (let i = 0; i < entries.length; i++) {
      const header = localHeaders[i];
      const entry = entries[i];
      if (header && entry) {
        result.set(header, pos);
        pos += header.length;
        result.set(entry.data, pos);
        pos += entry.data.length;
      }
    }

    // Write central directory
    for (const header of centralDir) {
      result.set(header, pos);
      pos += header.length;
    }

    // Write end of central directory
    result.set(new Uint8Array(eocd), pos);

    return result;
  }
}
