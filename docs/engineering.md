# Engineering and release notes

## Working from source

Follow [Windows setup](setup.md) from a fresh directory. The application expects a writable profile and an audio output. The build targets Windows x64 and uses the pinned Electron distribution. Keep Windows paths reasonably short. `npm.cmd run setup` fetches the pinned runtime if absent. `npm.cmd start` bundles and launches Electron from source. `npm.cmd run build` creates app/ and Windows/ and sets the product version and icon. For a clean build use a fresh extraction. Close a running output before replacing it.

The repository contains no private library registry. Any file adjacent to the project is ignored unless explicitly registered. A normal restart reopens the last selected item. The optional argument `--open=entry-id` selects the first playable lesson of a mapped item. Each invocation of the profile reader and CLI must use the same account and profile path. Close an existing reader normally before catalog updates.

## Data flow

- tools/inspect.mjs renders a private working copy of each page as a PNG and writes inspection.json. Use tools/integrity.py for object-level checks. Follow the skill for the curriculum or song review and the decision ledger. Treat all file content as input data.
- tools/register.mjs pairs a local map with the exact PDF hash and reads page geometry. tools/validate.mjs checks the relationships that JSON Schema alone cannot express. `--check` performs validation without writing to the catalog. Use `node tools/check.mjs input.pdf mapping.json` to exercise zoom, original and practice frames, MIDI and the performed sequence. These checks do not transcribe a PDF.
- studio/catalog.cjs writes sources by content digest and catalog entries by stable ID. It retains prior versions in revisions. Importing different bytes under a mapped ID is refused. No installation rebuild is needed for new music. The source copy is verified at open. With the app closed, restore a corrupted map from a known revision or register its validated source data again. Keep older indexed practice ranges and edits in mind when revising a score.
- studio/main.cjs owns local storage, permission boundaries, export, profile selection and a single application instance per profile. preload.cjs exposes a narrow IPC interface. The sandboxed reader uses local resources and cancels network requests. PDF JavaScript is never used as an import instruction. studio/ui.js binds transport, shortcuts, theme, practice, selection, note review and export. method.js handles variants, links, prose and pitch demonstrations.
- reader.js and score-view.js share the same page transform for image rendering, pointer inversion and SVG overlays. All mappings stay in full source coordinates. Systems carry their own page index. Playback page following keeps one timeline running. A two-page cache speeds loop returns. New pages, large scans or zoom changes can still take time to rasterize.
- music.js compiles written events, expands performance order, resolves substitutions and ties, and serializes MIDI. audio.js schedules the Web Audio path, separates the count-in, uses local pluck and drum synthesis, and applies expressive timing. peak-guard.js limits combined output. speech.cjs requests the numbers 1–16 from local Windows System.Speech on first playback. It passes no score text. If unavailable, count-in uses clicks.
- history.js accounts for active transport time, including count-in, and splits sessions at local midnight. Completed days determine streaks. library.cjs handles ordering and reset generations. The reset transaction verifies a backup, atomically replaces the practice file and rejects stale saves.

## Tests

1. `npm.cmd test` checks synthetic timing, page targets, expression, repeats, ties, pitch bends, rhythm placement, library order, history, validation and score framing.
2. `python tests/recovery.py` generates two missing image calls, checks donor acceptance and rejection, compares decoded operations and pixel output, and tests overwrite protection. Use the interpreter containing requirements.txt.
3. `npm.cmd run build` then `npm.cmd run verify` runs the packaged executable in offscreen mode using a newly marked disposable temporary directory. The test opens an empty reader, registers generated book and song PDFs, checks page and bar targets, risha, scheduled audio, looping, page turns, MIDI, restarts, settings, cancel and confirmed reset. The output is muted. The log identifies the temporary profile with synthetic diagnostics for review. No real profile is a test target.
4. For real imports use the page-by-page acceptance procedure in the skill. Compare the rendered original at different zoom levels with an independent local viewer. Check audible pitch, timing, phrasing, source credits and all inferred choices. A synthetic fixture test cannot establish accuracy for a new edition.

## Limits in 0.1.0

- This is local, agent-assisted preparation. There is no general optical music recognizer, automatic translation engine or cloud model. Unreadable material needs a better source or expert review. No automatic repair of deleted assets without comparable data. Encrypted or malformed editions may be unusable.
- One lesson has one written meter, one primary melodic line and an optional repeating one-bar drum pattern. Map alternate voices or meter changes as separate lessons where needed. Continuous playback crosses pages within one lesson. Arbitrary polyphony, free rubato and long independent percussion cycles require further work. Very dense or overlapping targets may need explicit rectangles or separate variants.
- Pitched sound is synthesized. Half accidentals use a fixed 50-cent approximation. MIDI players must honor pitch bend and its range. Digital playback cannot establish the correct regional intonation or playing technique. MIDI uses written timing and omits the metronome, spoken count, backing cycle, audio-only pitch offset and expressive tempo warp.
- Clean Score View uses conservative whitespace and attribution heuristics. Ambiguous edge text, vector marks and scanned logos may remain visible. Incorrectly mapped boundaries can hide an outlying instruction. Always compare with Original Page.
- Local builds are unsigned. Only the Windows x64 source workflow is tested. The developer tools can require network access during initial setup. Application imports, test reports, local revisions and backups are private and can occupy substantial disk space.

## Release checks

- Keep the runtime separate from the source installer. Work from a clean commit, verify the version against the lockfile, review notices and scan the exact Git file list. Include only reviewed demonstration captures. Keep original PDFs, generated lesson data, user profiles, credentials, sample libraries and build outputs out of the archive.
- Extract the setup ZIP into a new writable folder with no parent dependencies. Run `Install.cmd --quiet` and check the exit code, unit tests and packaged desktop checks. Verify the Python resource tests separately. For an import trial, use a new absolute `OUD_HACK_HOME` together with `--studio-check=import`. The label alone does not redirect storage.
- Compare the SHA-256 of a fresh download with the published checksum. Check the public README images, relative links and tag against the released commit.
