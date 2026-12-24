# From a PDF to an interactive lesson

Use this workflow with [Codex](../AGENTS.md) or [Claude Code](../CLAUDE.md). Complete [Windows setup](setup.md) first. The installed reader works locally. An agent prepares a separate map for each edition. Opening a PDF alone provides reading access.

## 1. Inspect the original

Use PowerShell from the project root. For a ZIP installation, first put the folder-local Node tools on this shell's PATH as described in setup. Provide an absolute path to an authorized PDF and create a private work folder outside the checkout and outside synced folders. The examples use a fresh subfolder in LocalAppData. Keep this session open.

```powershell
$pdf = (Resolve-Path -LiteralPath (Read-Host 'Full path to the PDF')).Path
$work = Join-Path $env:LOCALAPPDATA ("OudReview-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
$pages = Join-Path $work 'pages'
$map = Join-Path $work 'mapping.json'
node tools/inspect.mjs "$pdf" "$pages"
if ($LASTEXITCODE) { throw 'Inspect the page errors before continuing' }
.\.venv\Scripts\python.exe tools/integrity.py "$pdf"
```

Read `inspection.json` and the numbered renders. Follow the [page review checklist](../.agents/skills/oud-hack/references/review.md). Reconcile the full page count, original script, credits, printed numbering, translations, exercises, examples, photos, captions and appendices. Review blank bands and missing resources against a second rendering where possible. Preserve the input, page boxes, rotation and hash. A scan can be readable even when text extraction is empty.

## 2. Write the map

The agent writes UTF-8 JSON to `$map` using the [schema](../schemas/collection.schema.json), [mapping reference](../.agents/skills/oud-hack/references/mapping.md) and [musical guidance](../.agents/skills/oud-hack/references/music.md). See the data shape in [the original test fixture](../tests/fixture.mjs). Derive every coordinate and musical event from this edition.

- Keep one `entry` per edition. Give it a stable ID, title, `sha256` from the inspection report and `kind` of `book` or `composition`. Use numeric `volume` for ordered books. A new edition requires a new comparison and ID.
- Give each item in `maps` a unique ID and a zero-based `pageIndex`. Choose `melody` for Read, Play and Play & Sing, `practice` for a drill, `listen` for a demonstration or `guide` for text. Separate printed examples from derived variants. Map continuous multi-page pieces with a page index on every system.
- Preserve the page geometry in unrotated PDF coordinates measured rightward and downward from the visible top left. Divide render coordinates by the inspection scale. Include title rectangles, staff bounds, lyrics, cues, dynamics, actual bar edges and note centers. Song framing is automatic. Never subtract its margins. Retain the full page in books.
- Encode written events once. Check accidentals in context, distinguish ties from slurs and verify rests, pickups, duration totals, verses, endings and `playOrder`. Keep the edition's sounding octave separate from the semitone slider. Set only evidenced strokes, distinguish timing arrows from risha, respect the scope of Simile and keep student-assigned strokes open. Clearly label fingering, tempo and other suggestions.
- Keep a private evidence ledger. Give unclear marks stable question IDs, source locations, possible readings and a recommendation. Use guide entries for unresolved spans and retain independent playable passages. Never invent missing notes.

## Rhythm and sound

A lesson supports one optional repeating bar of accompaniment. Ask which variation is intended if the name is ambiguous. Compare the requested cycle with the printed meter, tempo unit, accents, rests and pickups. Meter alone cannot identify the rhythm. Keep the request or source in the ledger and label a practice adaptation explicitly.

1. Use the lesson's `pattern.name` and `pattern.beats`. Each hit is a pair of an integer offset from the written bar start and a lowercase `dom` or `tak`. Use 480 ticks per quarter. Each offset must be below `1920 × numerator / denominator`. The existing [test fixture](../tests/fixture.mjs) shows the syntax.
2. Leave `pattern` absent when no pattern is supported. Use `freeBars` for specified unaccompanied free measures. Keep pickups aligned with `beatOffset`. For incompatible meters, multiple independent voices or longer cycles, document the mismatch and agree on a supported reading before adapting it.
3. Reuse [the existing player](../studio/audio.js). Compare **Click**, **Iqa’** and **Both**. Start mid-bar, loop the range and check the first hit after the return. Check the count-in, including whether it repeats. **Click / Rhythm** shares one gain and the spoken count has a separate level. The tuning slider affects pitched audio only.
4. Keep the built-in synthesized **Dom** and **Tak**. If the user supplies an authorized replacement, use **Sound & practice → Darbuka → Load WAV** for that sound, up to 24 MB per one-shot. A replacement is local to the profile. Never copy recordings, voices or overrides into a public package. A MIDI export excludes the backing cycle.

## 3. Validate and try a separate profile

```powershell
node tools/register.mjs "$pdf" "$map" --check
if ($LASTEXITCODE) { throw 'Resolve mapping errors' }
node tools/check.mjs "$pdf" "$map"
if ($LASTEXITCODE) { throw 'Resolve transport or geometry errors' }
$id = (Get-Content -Raw -Encoding UTF8 -LiteralPath $map | ConvertFrom-Json).entry.id
$prior = $env:OUD_HACK_HOME
try {
    $env:OUD_HACK_HOME = Join-Path $work ("trial-" + [guid]::NewGuid())
    node tools/register.mjs "$pdf" "$map"
    if ($LASTEXITCODE) { throw 'Trial registration failed' }
    Start-Process -FilePath '.\Windows\Oud-Hack.exe' -ArgumentList "--open=$id","--studio-check=import" -Wait
} finally {
    $env:OUD_HACK_HOME = $prior
}
```

The trial uses the explicit profile directory for isolation. The studio-check label alone does not select a profile. It waits for the trial reader to close. Inspect the original with **O**, verify the anchor overlay with **F8** and compare the first and last targets of every system, zoom, page turns and cross-page loops. Check written and sounding pitch, duration, rests, bends, fingering, risha, timing, musical phrasing and exported MIDI independently. Check saved settings on restart. Note exactly which comparisons were possible.

## 4. Deliver the reviewed material

Confirm the intended profile path. Close the reader normally and back up its existing data. Only for an authorized import, register the accepted edition in that profile.

```powershell
node tools/register.mjs "$pdf" "$map"
if ($LASTEXITCODE) { throw 'Registration failed' }
```

The user can open `Windows\Oud-Hack.exe` and choose the title in Library. New data needs no rebuild. Report the installation location, reviewed pages, playable coverage, supported accompaniment, assumptions, test results and unresolved passages. Retain the original, private map and ledger for corrections. Keep IDs stable when revising the same edition and check saved selections before reindexing.
