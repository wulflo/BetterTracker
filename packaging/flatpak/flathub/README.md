# Flathub (build desde fuente)

Material para enviar Better Tracker a [Flathub](https://flathub.org). El
`.flatpak` que se adjunta a GitHub Releases vive en `packaging/flatpak/` y
empaqueta el `.deb`; este directorio es el del envío, que exige **compilar desde
fuente**.

## Archivos

| Archivo | Rol |
| :--- | :--- |
| `io.github.wulflo.BetterTracker.yml` | Manifest de Flathub (`type: dir` para CI; en el envío se cambia por el tag git). |
| `io.github.wulflo.BetterTracker.desktop` | Entrada de escritorio instalada con el App ID. |
| `flathub.json` | Arquitecturas: solo `x86_64`. |

`node-sources.json` y `cargo-sources.json` los genera el workflow de validación
y deberán commitearse en el envío real.

## Validación en CI

`.github/workflows/flatpak-source.yml` construye este manifest en el contenedor
de Flathub (GNOME 51), pasa `flatpak-builder-lint` y sube el bundle como
artefacto.

## Pendiente antes de enviar

1. Commitear `node-sources.json` y `cargo-sources.json` (el workflow los regenera).
2. `npm run flatpak:submission` genera `packaging/flatpak/submission/` con el tag
   actual y `x-checker-data`: Flathub abrirá solo el PR de cada versión nueva.
3. Abrir el PR en `flathub/flathub` contra la rama `new-pr` (título
   `Add io.github.wulflo.BetterTracker`). La política de IA de Flathub exige que
   el PR, su descripción y las respuestas a los revisores los escriba el autor.
