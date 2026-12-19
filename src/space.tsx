import type { Group, InstancedMesh } from "three";
import type { SceneProps } from "./types";
import React, { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Matrix4, type BufferGeometry } from "three";
import { rockPosition } from "./orbit";
import { terrain } from "./geometry";
function Asteroid({
  state,
  index,
  geometry,
  fragment,
}: SceneProps & {
  index: number;
  geometry: BufferGeometry;
  fragment: BufferGeometry;
}) {
  const rock = useRef<Group>(null!);
  const fragments = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    const mesh = fragments.current;
    const transform = new Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      const scale = 0.135 / (1 + i * 0.19);
      transform
        .makeScale(scale, scale, scale)
        .setPosition(
          Math.sin(i * 4) * 0.65 + 1.07 + i * 0.088,
          Math.cos(i * 2) * 0.4 + 0.8 + i * 0.155,
          Math.sin(i) * 0.65,
        );
      mesh.setMatrixAt(i, transform);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [fragment]);

  useFrame(({ size: { width: w, height: h } }) => {
    if (Math.abs(state.progress - 2) >= 0.78) {
      rock.current.visible = false;
      return;
    }
    const { x, y, size, scale, exit } = rockPosition(state, index, w, h);
    const body = rock.current;
    body.visible = scale > 0;
    body.position.set(x - w / 2, h / 2 - y, 0);
    body.scale.setScalar(
      size * 0.196 * scale * (state.skill === index ? 1.065 : 1),
    );
    body.rotation.set(
      0.31 * index + 0.1 * state.time,
      index * 2 + 0.15 * state.time + state.mouse.x * 0.59,
      -0.22 + index * 0.4 + exit * 3,
    );
  });
  return (
    <group ref={rock}>
      <mesh geometry={geometry}>
        <meshStandardMaterial flatShading vertexColors roughness={0.91} />
      </mesh>
      <instancedMesh ref={fragments} args={[fragment, undefined, 12]}>
        <meshStandardMaterial flatShading vertexColors />
      </instancedMesh>
    </group>
  );
}
export function Belt({ state }: SceneProps) {
  const { rocks } = React.use(terrain);
  return (
    <>
      {rocks.map((rock, i) => (
        <Asteroid key={i} index={i} state={state} {...rock} />
      ))}
    </>
  );
}
