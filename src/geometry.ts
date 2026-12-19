import {
  IcosahedronGeometry,
  PlaneGeometry,
  Vector3,
  BufferGeometry,
  BufferAttribute,
} from "three";
import { sculpt, type Terrain, type GridData } from "./terrain";
import TerrainWorker from "./terrain.worker?worker&inline";

// Share vertices within each face. Flat shading uses the triangle's screen
// derivatives, so adjacent triangles can reuse the same crater and color samples.
function sphereGrid(segments: number) {
  const base = new IcosahedronGeometry(1);
  const face = base.attributes.position;
  const vertices = new Float32Array(
    ((20 * (segments + 1) * (segments + 2)) / 2) * 3,
  );
  const indices = new Uint16Array(60 * segments * segments);
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    point = new Vector3();
  let vertex = 0,
    offset = 0;
  for (let f = 0; f < face.count; f += 3) {
    a.fromBufferAttribute(face, f);
    b.fromBufferAttribute(face, f + 1).sub(a);
    c.fromBufferAttribute(face, f + 2).sub(a);
    for (let row = 0; row <= segments; row++) {
      const width = segments - row;
      for (let col = 0; col <= width; col++, vertex++) {
        point
          .copy(a)
          .addScaledVector(b, col / segments)
          .addScaledVector(c, row / segments)
          .normalize()
          .toArray(vertices, vertex * 3);
        if (col === width) continue;
        const below = vertex + width + 1;
        indices[offset++] = vertex;
        indices[offset++] = vertex + 1;
        indices[offset++] = below;
        if (col + 1 < width) {
          indices[offset++] = vertex + 1;
          indices[offset++] = below + 1;
          indices[offset++] = below;
        }
      }
    }
  }
  base.dispose();
  return { vertices, indices };
}

async function generate(data: GridData): Promise<Terrain> {
  // Keep the original grids available if a browser blocks worker creation.
  let worker: Worker | undefined;
  try {
    worker = new TerrainWorker();
    const task = worker;
    return await new Promise<Terrain>((resolve, reject) => {
      task.onmessage = ({ data }) => resolve(data);
      task.onerror = task.onmessageerror = reject;
      task.postMessage(data);
    });
  } catch {
    return sculpt(data);
  } finally {
    worker?.terminate();
  }
}

function rockMesh(
  { points, colors }: Terrain["rocks"][number]["body"],
  indices: Uint16Array,
) {
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}
async function buildTerrain() {
  const compact = innerWidth < 600;
  const land = new PlaneGeometry(
    1.32,
    1,
    compact ? 300 : 460,
    compact ? 72 : 108,
  );
  const large = sphereGrid(36),
    small = sphereGrid(4);
  const result = await generate({
    land: land.attributes.position.array as Float32Array,
    large: large.vertices,
    small: small.vertices,
  });
  land.setAttribute("position", new BufferAttribute(result.land, 3));
  const rocks = result.rocks.map(({ body, fragment }) => ({
    geometry: rockMesh(body, large.indices),
    fragment: rockMesh(fragment, small.indices),
  }));
  return { land, rocks };
}
// Start once as the scene module evaluates, in parallel with canvas creation.
export const terrain = buildTerrain();
