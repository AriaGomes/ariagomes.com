import { defineConfig } from "vite";

// Discover the hashed renderer chunks in the built HTML, without waiting
// for React to mount the canvas and then request the astronaut module.
export default defineConfig({
  plugins: [
    {
      name: "preload-scene",
      apply: "build",
      transformIndexHtml(html, { bundle }) {
        const scripts = Object.values(bundle ?? {}).filter(
          (file) => file.type === "chunk",
        );
        const scene = scripts.find((file) => file.name === "Scene");
        const astronaut = scripts.find((file) => file.name === "Astronaut");
        if (!scene || !astronaut) return html;
        return html.replace(
          "</head>",
          `
        <link rel="modulepreload" fetchpriority="low" crossorigin href="/${scene.fileName}" />
        <script>
          (() => {
            let section = location.hash.slice(1).toLowerCase();
            try {
              section = localStorage.getItem("aria-portfolio:last-section") || section;
            } catch {}
            function preload(path, as) {
              const link = document.createElement("link");
              link.rel = as ? "preload" : "modulepreload";
              if (as) link.as = as;
              link.href = path;
              link.fetchPriority = "low";
              link.crossOrigin = "anonymous";
              document.head.append(link);
            }
            if (!section || section === "home") {
              preload("/Astronaut.glb", "fetch");
              preload("/${astronaut.fileName}");
            } else if (section === "contact") {
              preload("/land.png", "image");
            }
          })();
        </script>
      </head>`,
        );
      },
    },
  ],
});
