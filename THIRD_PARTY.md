# Dependencies and notices for 0.1.0

The setup archive contains the project's source, tests, documentation, screenshots and notices. Setup downloads the runtime and dependencies on the user's computer. The library starts empty. No practice data, PDF editions, font files, recorded voices or percussion samples are included. No project-wide software license has been adopted for this release. Each dependency retains its own terms.

- [Node.js 24.24.0](https://nodejs.org/dist/v24.24.0/) supplies the folder-local Node and npm tools used by the Windows setup script. Its distribution includes its license and the licenses of the accompanying components. The manual installation can use an existing compatible copy.
- The documentation screenshots show the project's own Two Leaves and Pulse Lab test material. Two Leaves was typeset for this demonstration using **Bravura**, copyright © 2026 Steinberg Media Technologies GmbH, under the [SIL Open Font License 1.1](notices/bravura.txt). The illustrated fingering is a practice suggestion. The activity and notes are from a temporary demonstration profile.

## Desktop components

- Electron 45.8.1 provides the desktop runtime. See [Electron terms](notices/electron.txt). The build keeps its LICENSE and LICENSES.chromium.html alongside the Windows binary. The local build changes PE branding and version resources and is unsigned.
- PDF.js 6.5.438 renders PDFs locally. See [Apache 2.0](notices/pdfjs-dist.txt). The build copies the renderer and worker unchanged, its LICENSE, and the following directories including their upstream notices. Keep the directories and notices together.
- Lucide 1.94.0 supplies interface symbols. [ISC and inherited MIT notices](notices/lucide.txt) cover the icon set. The bundle includes selected icons and the build copies its notice. The sky-blue oud badge and inline instrument artwork are project vectors. Text uses available system fonts.
- Count-in speech comes from the user's Windows speech engine, in memory. The project supplies no recorded speech or voice model. Project synthesis creates pitched strings, clicks, Dom and Tak. User-selected samples stay in the profile. No sample redistribution permission is assumed.
- esbuild builds the renderer. The canvas package and its native backends support local inspection and icon generation. pe-library and resedit construct the local executable. midi-file decodes verification exports. These tools are installation dependencies. Their packages and native implementations are excluded from the source archive.
- Optional pypdf 6.21.4 provides local resource inspection and recovery under its upstream BSD-3-Clause license. Install from requirements.txt. No Python interpreter, module or wheel ships here.

| PDF.js resource | Upstream notice retained by local builds |
| --- | --- |
| Adobe character maps | cmaps/LICENSE |
| ICC profiles | iccs/LICENSE (CC0 1.0) |
| Foxit fallback faces | standard_fonts/LICENSE_FOXIT (PDFium terms) |
| Liberation Sans fallback faces | standard_fonts/LICENSE_LIBERATION (GPL v2 with font exceptions and accompanying terms) |
| JBIG2 and OpenJPEG decoders | wasm/LICENSE_JBIG2, LICENSE_OPENJPEG, LICENSE_PDFJS_JBIG2 and LICENSE_PDFJS_OPENJPEG |
| Color management and QuickJS | wasm/LICENSE_QCMS, LICENSE_QUICKJS, LICENSE_PDFJS_QCMS and LICENSE_PDFJS_QUICKJS |

Keep all upstream notices with local installations. Review the terms for the exact components before redistributing a binary or any external material. A user's access to a score, replacement sample or installed voice does not establish redistribution rights.

## Complete npm lock inventory

License identifiers below are the declarations in package-lock.json, including optional binaries for other platforms. See the upstream texts for details. Lucide also includes the inherited MIT notice above.

| Package | Version | Declared license |
| --- | --- | --- |
| @electron-internal/extract-zip | 1.0.11 | MIT |
| @electron/get | 5.1.1 | MIT |
| @esbuild/aix-ppc64 | 0.28.2 | MIT |
| @esbuild/android-arm | 0.28.2 | MIT |
| @esbuild/android-arm64 | 0.28.2 | MIT |
| @esbuild/android-x64 | 0.28.2 | MIT |
| @esbuild/darwin-arm64 | 0.28.2 | MIT |
| @esbuild/darwin-x64 | 0.28.2 | MIT |
| @esbuild/freebsd-arm64 | 0.28.2 | MIT |
| @esbuild/freebsd-x64 | 0.28.2 | MIT |
| @esbuild/linux-arm | 0.28.2 | MIT |
| @esbuild/linux-arm64 | 0.28.2 | MIT |
| @esbuild/linux-ia32 | 0.28.2 | MIT |
| @esbuild/linux-loong64 | 0.28.2 | MIT |
| @esbuild/linux-mips64el | 0.28.2 | MIT |
| @esbuild/linux-ppc64 | 0.28.2 | MIT |
| @esbuild/linux-riscv64 | 0.28.2 | MIT |
| @esbuild/linux-s390x | 0.28.2 | MIT |
| @esbuild/linux-x64 | 0.28.2 | MIT |
| @esbuild/netbsd-arm64 | 0.28.2 | MIT |
| @esbuild/netbsd-x64 | 0.28.2 | MIT |
| @esbuild/openbsd-arm64 | 0.28.2 | MIT |
| @esbuild/openbsd-x64 | 0.28.2 | MIT |
| @esbuild/openharmony-arm64 | 0.28.2 | MIT |
| @esbuild/sunos-x64 | 0.28.2 | MIT |
| @esbuild/win32-arm64 | 0.28.2 | MIT |
| @esbuild/win32-ia32 | 0.28.2 | MIT |
| @esbuild/win32-x64 | 0.28.2 | MIT |
| @napi-rs/canvas | 1.2.1 | MIT |
| @napi-rs/canvas-android-arm64 | 1.2.1 | MIT |
| @napi-rs/canvas-darwin-arm64 | 1.2.1 | MIT |
| @napi-rs/canvas-darwin-x64 | 1.2.1 | MIT |
| @napi-rs/canvas-linux-arm-gnueabihf | 1.2.1 | MIT |
| @napi-rs/canvas-linux-arm64-gnu | 1.2.1 | MIT |
| @napi-rs/canvas-linux-arm64-musl | 1.2.1 | MIT |
| @napi-rs/canvas-linux-riscv64-gnu | 1.2.1 | MIT |
| @napi-rs/canvas-linux-x64-gnu | 1.2.1 | MIT |
| @napi-rs/canvas-linux-x64-musl | 1.2.1 | MIT |
| @napi-rs/canvas-win32-arm64-msvc | 1.2.1 | MIT |
| @napi-rs/canvas-win32-x64-msvc | 1.2.1 | MIT |
| @types/node | 24.19.5 | MIT |
| debug | 4.4.3 | MIT |
| electron | 45.8.1 | MIT |
| env-paths | 3.0.0 | MIT |
| esbuild | 0.28.2 | MIT |
| graceful-fs | 4.2.12 | BlueOak-1.0.0 |
| lucide | 1.94.0 | ISC |
| midi-file | 1.2.4 | MIT |
| ms | 2.1.3 | MIT |
| pdfjs-dist | 6.5.438 | Apache-2.0 |
| pe-library | 2.0.3 | MIT |
| progress | 2.0.3 | MIT |
| resedit | 3.1.1 | MIT |
| semver | 7.8.6 | ISC |
| sumchecker | 3.0.1 | Apache-2.0 |
| undici | 7.30.5 | MIT |
| undici-types | 7.24.6 | MIT |
