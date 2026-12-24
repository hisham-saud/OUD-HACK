# Inspection, recovery and acceptance

## Before transcription

Use PowerShell from the checkout. Replace all example relative paths with private paths outside the checkout. Use a new render directory per run.

```powershell
node tools/inspect.mjs "..\input.pdf" "..\review-1"
python tools/integrity.py "..\input.pdf"
```

The renderer emits numbered, unrotated PNGs and inspection.json with the SHA-256, zero-based geometry, text positions, dark-pixel fraction, image paints and long blank bands. The Python tool walks page and Form image references and flags missing, empty and uncalled objects. Inspect warnings and retained source at high magnification. Compare with a second local PDF viewer or Poppler if available. Empty space, shared resources and text extraction failures are clues, never proof. A drawing invoked inside a clipped area may remain invisible. A PDF containing no record of lost notation cannot reveal its pitches.

Create a local ledger for every page with PDF ordinal, printed label, language, type, expected exercises, opening and closing bars, continuations, maps, photo areas, warnings and status. Reconcile contents, numbering, captions, cross-references, omitted figures, broken beams and lyrics, unfinished exercises, missing endings and abrupt changes in staff spacing. Compare physical page counts and logical numbering. Revisit earlier pages after reading later explanations.

**Curriculum**  Read all supplied languages, preliminary matter, illustrated technique, assignment verbs, examples, exception notes, scale charts, compositions and appendices. Track prerequisites and progression across volumes. Map instructions to concise guide entries. Provide printed models, prompted practice variants, listening demonstrations, and independent practice phases appropriate to the skill being taught. Compare each variant against the specified register, range, rhythm and stopping condition.

**Song**  Identify the actual title, language, alternate titles, credits, instrumentation, maqam, meter, tempo unit and form. Check text underlay against each attack. Map a single continuous timeline across pages using full-page coordinates. Account for every staff, lyric, response, dynamic, repeat and expressive marking. Protect titles with headers and include peripheral musical instructions in system bounds. Verify Original Page shows all source credits. Never crop the file, and never enable song cropping for pieces within a book.

## Evidence-based recovery

Only use a reliable matching edition supplied for comparison. Compare titles, publisher, pagination and unaffected renders first. Run the following in a private folder using a new output name.

```powershell
python tools/integrity.py "..\input.pdf" --donor "..\reference.pdf" --output "..\candidate.pdf"
node tools/inspect.mjs "..\candidate.pdf" "..\candidate-review"
```

Recovery accepts only a missing image call at a unique intact transformation before a graphics-state restore, equal simple image data and properties, matching page boxes, and otherwise identical operation sequences. More complex differences stop automatic repair. Compare every output render with both sources. Require changed regions to match the donor and verify all other ink and attribution. Keep original, donor, hashes, comparison record and candidate separate. Register a candidate only when verified and authorized. Otherwise register the original with readable passages and an issue flag. Never use image generation to reconstruct missing music.

## Verification and correction

1. Reconcile each lesson, bar and slot with the image. Compare clef, register, notehead, dot, flag, beam, accidental, rests, tie, slur, ornaments, finger, stroke and beat grid independently. Record local review findings. Preserve intentional differences between parallel passages.
2. Validate the map with --check. Run `node tools/check.mjs "input.pdf" "mapping.json"` for a headless check of page transforms at three zoom levels, click targets, sequence lengths, loop returns and decoded MIDI. Check any full-page fallback against the original. For an unresolved gap, use separate playable fragments with accurate labels and a guide for the gap. Keep independent pages available. Do not join fragments across missing music. Preserve a page ledger even for pages without lessons.
3. For a test import use a separate PowerShell process or save and restore OUD_HACK_HOME in a finally block. Point it at a new absolute directory. Run registration there without --check. Launch Windows\Oud-Hack.exe with --open=entry-id and --studio-check=import in that trial profile. Only OUD_HACK_HOME determines the profile. Never automate the user's main library. Check every page, F8 boundaries, the first and last attacks of each system, drags, page turns, Shift-click across a turn, and zoom. Press O to verify original attribution. Switch to an unrelated book and back. Verify tempo, count-in, optional accompaniment, rests, ties, tuning, risha, cursor, repeated sections, loop return and decoded MIDI. Restart and check persistence. If automation cannot see or hear the result, document that limit.
4. To amend strokes locally use Risha review and choose whether to propagate to repeats. For pitch or timing corrections edit the private mapping and decision ledger, revalidate and register with the same fingerprint and stable IDs. Back up the profile first. Do not alter the source to fit the mapping. If IDs or slots change, reconcile saved ranges and edits before reuse.
5. If the menu is empty, check the active profile, restart, and verify the catalog and source hashes. Reading only means the page has no playable mapping. A changed fingerprint requires a new review. For shifted hits check page origin, rotation, units, zoom and system numbering. For muted sound check the three levels, metronome mode and system output. A missing Windows speech engine falls back to clicks. For build failures use a clean Windows checkout, Node x64, npm ci and npm run setup. Close the generated executable before rebuilding. Never fix an import by clearing practice data.
