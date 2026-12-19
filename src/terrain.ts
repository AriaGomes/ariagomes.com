import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { Vector3, MathUtils } from "three";
import { smooth } from "./orbit";
// A valley cut through a ridged height field. z increases toward the camera.
function valley(pos: Float32Array) {
  const noise = new ImprovedNoise();
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      z = 0.5 - pos[i + 1];
    let h = 0,
      amp = 0.52;
    for (let n = 0; n < 7; n++) {
      const f = 2 ** n;
      const r =
        1 - Math.abs(noise.noise((x * 6.7 + z * 0.7) * f, z * 3.8 * f, 11.83));
      h += amp * r * r;
      amp *= 0.52;
    }
    const base = 0.119 - 0.16 * z;
    const ridge = MathUtils.smoothstep(
      Math.abs(x + 0.04 * Math.sin(z * 8)),
      0.06,
      0.5,
    );
    const height = base + (h - 0.27) * (0.09 + 0.33 * ridge) + ridge * 0.035;
    pos[i + 1] = height - 0.34 * MathUtils.smoothstep(z, 0.8, 1);
    pos[i + 2] = z;
  }
  return pos;
}
function makeRock(index: number, vertices: Float32Array) {
  const noise = new ImprovedNoise();
  const points = vertices.slice();
  const v = new Vector3(),
    colors = new Float32Array(vertices.length);
  const pits = Array.from({ length: 24 }, (_, i) => {
    const phi = i * 2.39996 + index,
      z = 1 - (2 * (i + 0.5)) / 24;
    return {
      dir: new Vector3(
        Math.cos(phi) * Math.sqrt(1 - z * z),
        z,
        Math.sin(phi) * Math.sqrt(1 - z * z),
      ),
      size: 0.065 + 0.18 * (0.5 + 0.5 * Math.sin(i * 73 + index)),
    };
  });
  for (let i = 0; i < points.length; i += 3) {
    v.fromArray(points, i);
    const n = (k: number) =>
      noise.noise(v.x * k + index * 14, v.y * k, v.z * k);
    let r = 1 + 0.41 * n(1.7) + 0.14 * n(4) + 0.042 * n(11) + 0.014 * n(27);
    let lum = 0.14 + 0.12 * n(5) + 0.095 * n(17) + 0.055 * n(43);
    for (const pit of pits) {
      const d = v.distanceTo(pit.dir) / pit.size;
      if (d > 1.25) continue;
      r +=
        pit.size *
        (0.15 * Math.exp(-((d - 0.9) ** 2) * 40) - 0.42 * (1 - smooth(d)));
      lum *= 0.38 + 0.62 * smooth(d);
    }
    points[i] = r * v.x * 1.05;
    points[i + 1] = r * v.y * (index === 1 ? 1 : 0.87);
    points[i + 2] = r * v.z * 0.92;
    colors[i] = lum * 0.86;
    colors[i + 1] = lum * 0.82;
    colors[i + 2] = lum;
  }
  return { points, colors };
}

export interface GridData {
  land: Float32Array;
  large: Float32Array;
  small: Float32Array;
}
export function sculpt({ land, large, small }: GridData) {
  return {
    land: valley(land),
    rocks: [0, 1, 2].map((i) => ({
      body: makeRock(i, large),
      fragment: makeRock(i, small),
    })),
  };
}
export type Terrain = ReturnType<typeof sculpt>;
