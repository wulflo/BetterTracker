#!/usr/bin/env node
/**
 * flatpak-submission.mjs — arma la carpeta lista para copiar al fork de
 * `flathub/flathub`:
 *
 *   npm run flatpak:submission
 *
 * Parte del manifest de validación (`packaging/flatpak/flathub/`), cambia la
 * fuente `dir` por el tag git de la versión actual (con x-checker-data para que
 * Flathub abra el PR de actualización solo) y aplana las rutas a la raíz del
 * repo de envío.
 *
 * No abre el PR (política de IA de Flathub): solo prepara los archivos.
 */
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "packaging/flatpak/flathub");
const OUT = path.join(ROOT, "packaging/flatpak/submission");
const APP_ID = "io.github.wulflo.BetterTracker";
const version = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).version;
const tag = `v${version}`;
let commit = "";
try {
  commit = execSync(`git rev-list -n 1 ${tag}`, { cwd: ROOT, encoding: "utf8" }).trim();
} catch {
  console.error(`No existe el tag ${tag}. Crea la release antes de generar el envío.`);
  process.exit(1);
}

const read = (relative) => readFileSync(path.join(SOURCE, relative), "utf8");
const requireText = (text, from, to, label) => {
  if (!text.includes(from)) {
    console.error(`No se encontró ${label} en el manifest.`);
    process.exit(1);
  }
  return text.replace(from, to);
};

let manifest = read(`${APP_ID}.yml`);
manifest = requireText(
  manifest,
  `      # En el envío a Flathub: type: git + tag/commit de la release.
      - type: dir
        path: ../../..
        skip:
          - .git
          - .flatpak-builder
          - builddir
          - dist
          - node_modules
          - repo
          - src-tauri/target
`,
  `      - type: git
        url: https://github.com/wulflo/BetterTracker.git
        tag: ${tag}
        commit: ${commit}
        x-checker-data:
          type: git
          tag-pattern: "^v([0-9.]+)$"
          is-main-source: true
`,
  "la fuente dir"
);
manifest = requireText(
  manifest,
  `path: ../${APP_ID}.metainfo.xml`,
  `path: ${APP_ID}.metainfo.xml`,
  "la ruta del metainfo"
);
manifest = requireText(
  manifest,
  "path: ../../../src-tauri/icons/128x128@2x.png",
  "path: 128x128@2x.png",
  "la ruta del icono"
);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(path.join(OUT, `${APP_ID}.yml`), manifest);

copyFileSync(
  path.join(ROOT, "packaging/flatpak", `${APP_ID}.metainfo.xml`),
  path.join(OUT, `${APP_ID}.metainfo.xml`)
);
for (const name of [`${APP_ID}.desktop`, "node-sources.json", "cargo-sources.json"]) {
  const from = path.join(SOURCE, name);
  if (!existsSync(from)) {
    console.error(`Falta ${from}: genera las fuentes de dependencias antes (ver README de flathub).`);
    process.exit(1);
  }
  copyFileSync(from, path.join(OUT, name));
}
copyFileSync(
  path.join(ROOT, "src-tauri/icons/128x128@2x.png"),
  path.join(OUT, "128x128@2x.png")
);

writeFileSync(
  path.join(OUT, "PERMISSIONS.md"),
  `# Permissions justification (${APP_ID})

- \`--filesystem=home\`: Better Tracker is a local-first app whose data vault is a
  folder the user picks under their home directory. It reads and writes that
  vault continuously (SQLite and attachments), so a one-shot document portal is
  not enough.
- \`--share=network\`: product metadata lookup and update checks. Under Flatpak
  the built-in updater detects the sandbox and defers to Flathub.
- \`--share=ipc\`, \`--socket=wayland\`, \`--socket=fallback-x11\`, \`--device=dri\`:
  standard WebKitGTK window and rendering access.
`
);

writeFileSync(
  path.join(OUT, "README.md"),
  `# Envío a Flathub (${tag})

Generado con \`npm run flatpak:submission\`. Copia el contenido de esta carpeta a
tu fork de \`flathub/flathub\` en una rama creada desde \`new-pr\` y abre el PR
contra \`new-pr\` con el título \`Add ${APP_ID}\`.

El PR, su descripción (puedes partir de \`PERMISSIONS.md\`) y las respuestas a los
revisores debes escribirlos tú: la política de IA de Flathub no permite que los
genere un agente.
`
);

console.log(`Envío ${tag} (${commit.slice(0, 7)}) preparado en ${path.relative(ROOT, OUT)}/`);
