# Aria Gomes · Developer portfolio

A space-themed portfolio built with strict TypeScript, React, Three.js, React Three Fiber, and Vite. One WebGL canvas connects four sections.

## Run locally

Use Node.js 22.12 or later and npm (or other similar toolkit). From the directory containing `package.json`, run

```sh
npm ci
npm run dev
```

## Build and deploy

```sh
npm run typecheck
npm run build
npm run preview
```

Vite writes the production files to `dist/`. 

## Credits

- [Starfield](src/Starfield.tsx) adapts Stars from @react-three/drei 10.7.9 under the [MIT license](public/licenses/drei.txt).

- The animated [astronaut model](https://www.turbosquid.com/3d-models/3d-model-lowpoly-astronaut-1882865) comes from the original portfolio prototype.
- The globe uses [Natural Earth](https://www.naturalearthdata.com/) public-domain land outlines from [World Atlas](https://github.com/topojson/world-atlas). The 1:50m land data was projected into the equirectangular mask in `public/land.png`.
- Space Grotesk and IBM Plex Mono are bundled through [Fontsource](https://fontsource.org/). Interface icons come from [Lucide](https://lucide.dev/).
- Technology marks come from [Devicon](https://devicon.dev/) under its [MIT license](public/logos/LICENSE.txt), [Simple Icons](https://simpleicons.org/) for Ollama, and [Nous Research](https://github.com/NousResearch/hermes-agent/tree/main/apps/desktop/assets/appx) for Hermes Agent. Product marks belong to their respective owners.
