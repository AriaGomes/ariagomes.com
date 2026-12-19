import type { SceneProps } from "./types";
import React, { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { smooth } from "./orbit";
import { Wake } from "./Wake";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
export default function Astronaut({ state }: SceneProps) {
  const group = useRef<THREE.Group>(null!);
  const { scene, animations } = useLoader(
    GLTFLoader,
    "/Astronaut.glb",
    (loader) => loader.setMeshoptDecoder(MeshoptDecoder),
  );
  const mixer = useMemo(() => {
    // The GLB exports a double-sided blended suit. Write depth before
    // drawing other parts so the rear of the suit cannot show through.
    scene.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) return;
      mesh.renderOrder = 1;
      mesh.material.depthTest = true;
      mesh.material.depthWrite = true;
      mesh.material.side = THREE.FrontSide;
      mesh.material.needsUpdate = true;
    });
    const m = new THREE.AnimationMixer(scene);
    if (animations[0]) m.clipAction(animations[0]).play();
    return m;
  }, [scene, animations]);
  const bounds = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    return {
      size: box.getSize(new THREE.Vector3()).length(),
      offset: box.getCenter(new THREE.Vector3()).negate(),
    };
  }, [scene]);
  useFrame(({ viewport }, dt) => {
    const { time: t, progress, paused, mouse } = state;

    const mobile = viewport.width / viewport.height < 0.95;
    const v = group.current;
    const u = smooth(progress / 0.83);
    v.visible = u < 1;
    if (!v.visible) {
      state.flight.initialized = false;
      if (state.flight.handle) state.flight.handle.style.visibility = "hidden";
      return;
    }
    if (!paused) mixer.update(Math.min(dt, 0.05));
    v.scale.setScalar(
      (viewport.height * (mobile ? 0.11 : 0.19) * (1 - u)) / bounds.size,
    );
    const f = state.flight;
    const w = viewport.width,
      h = viewport.height;
    const homeX =
      w *
      ((mobile ? 0.16 : 0.17) + Math.cos(t * 0.32) * 0.015 + mouse.x * 0.025);
    const homeY =
      h *
      ((mobile ? 0.45 : 0.555) - 0.024 * Math.sin(t * 0.65) - mouse.y * 0.022);
    const radius = Math.max(30, h * (mobile ? 0.055 : 0.091));
    if (!f.initialized || paused || u === 1) {
      f.initialized = true;
      f.x = homeX;
      f.y = homeY;
      f.vx = f.vy = f.spin = 0;
      f.pointer = null;
    }
    const step = Math.min(0.05, dt);
    if (f.pointer == null) {
      // A damped spring preserves the momentum of a throw, even at low frame rates.
      for (let i = 0; i < 4; i++) {
        const delta = step / 4;
        f.vx += (12 * (homeX - f.x) - 3.4 * f.vx) * delta;
        f.vy += (12 * (homeY - f.y) - 3.4 * f.vy) * delta;
        f.x += f.vx * delta;
        f.y += f.vy * delta;
      }
    } else {
      const speed = Math.max(0.008, step);
      f.vx = THREE.MathUtils.clamp((f.x - f.lastX) / speed, -1600, 1600);
      f.vy = THREE.MathUtils.clamp((f.y - f.lastY) / speed, -1600, 1600);
    }
    f.x = THREE.MathUtils.clamp(f.x, radius, w - radius);
    f.y = THREE.MathUtils.clamp(f.y, radius, h - radius);
    f.lastX = f.x;
    f.lastY = f.y;
    f.spin = Math.max(0, f.spin - step * 5);
    if (f.handle) {
      f.handle.style.width = radius * 2 + "px";
      f.handle.style.transform = `translate3d(${f.x - radius}px,${f.y - radius}px,0)`;
      f.handle.style.visibility =
        progress < 0.02 && !paused ? "visible" : "hidden";
    }
    v.position.set(
      THREE.MathUtils.lerp(f.x - w / 2, state.cx - w / 2, u),
      THREE.MathUtils.lerp(h / 2 - f.y, h / 2 - state.cy, u) +
        h * 0.23 * Math.sin(u * Math.PI),
      0,
    );
    v.rotation.set(
      -1.5,
      Math.sin(t * 0.45) * 0.38 + mouse.x * 0.65,
      -0.48 + 0.16 * Math.cos(t * 0.5) + u * 5 + f.spin - f.vx * 0.0005,
    );
  });
  return (
    <>
      <Wake state={state} target={group} />
      <group ref={group}>
        <group position={bounds.offset}>
          <primitive object={scene} />
        </group>
      </group>
    </>
  );
}
