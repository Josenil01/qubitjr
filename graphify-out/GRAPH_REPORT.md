# Graph Report - src  (2026-12-12)

## Corpus Check
- 23 files · ~162,958 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2438 nodes · 6133 edges · 97 communities (45 shown, 52 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 203 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Project + Undo
- Path + SVG2Canvas
- Scripts + Block
- Sprite + ScratchJr
- AssignmentAuthorBar + CaptureRenderer
- UI
- Events + ScriptsPane
- Home + AssignmentNotice
- PaintAction + Paint
- WebInterface
- Paint + IO
- Library + IO
- Record + MissionsMenu
- SVG2Canvas + Camera
- SVG2Canvas + Camera (2)
- assignments + projectCaptures
- iOS
- BlockSpecs + MediaLib
- ScratchJr
- Lobby + Samples
- SVGTools + PaintAction
- IO + BlockSpecs
- teacher
- Transform + Path
- ScratchAudio + lib
- snap.svg-min
- GalleryRestriction
- Prims
- LiveWatch
- Ghost + PaintAction
- Layer + Path
- AssignmentBadge + GalleryRestriction
- HintEngine
- Palette + BlockSpecs
- Stage
- Grid + lib
- Thumbs
- Page
- Rectangle + Palette
- lib
- Grab + Grab.test
- index
- BlockArg
- snapsvg
- LiveMirror
- SVGImage + Path
- index + gettingstarted
- MyLessons
- ScratchJr + Stage
- editor + LiveWatch
- StagePlacementGhost
- player + Page_player
- Runtime + Prims
- hintExpected.test
- OfficialCatalog
- CostumeMenu + lib
- DrawPath + Alert
- GenerateActivityModal
- Stage + GrabHud
- AssignmentBadge + CenterModal
- Matrix
- PaintUndo
- hintAlignment.test + HintEngine.test
- publicProjectCaptures + publicProjectCaptures.test
- Vector + Path
- TimeTracker
- PollScheduler
- jszip
- Thread
- IO + iOS
- PNGCache
- stream
- hintInvariants.test
- hintRegressions.test
- AssignmentBadge + HintEngine
- AssignmentBadge
- AppUsage
- ZoomGuard
- decideHintAction.test
- Page + Thumbs
- RealtimeClient
- ScratchJr (3)

## God Nodes (most connected - your core abstractions)
1. `gn()` - 225 edges
2. `Paint` - 114 edges
3. `ScratchJr` - 95 edges
4. `SVG2Canvas` - 81 edges
5. `newHTML()` - 79 edges
6. `PaintAction` - 72 edges
7. `Sprite` - 64 edges
8. `UI` - 62 edges
9. `SVGTools` - 59 edges
10. `iOS` - 55 edges

## Surprising Connections (you probably didn't know these)
- `nextStep2()` --calls--> `gn()`  [EXTRACTED]
  src/app/src/editor/ui/Undo.js → src/app/src/utils/lib.js
- `fillWithColor()` --calls--> `rgb2hsb()`  [EXTRACTED]
  src/app/src/painteditor/SVGTools.js → src/app/src/utils/lib.js
- `setClassOfElementById()` --calls--> `gn()`  [EXTRACTED]
  src/app/src/entry/index.js → src/app/src/utils/lib.js
- `reposition()` --calls--> `gn()`  [EXTRACTED]
  src/app/src/lobby/MyLessons.js → src/app/src/utils/lib.js
- `reposition()` --calls--> `gn()`  [EXTRACTED]
  src/app/src/lobby/OfficialCatalog.js → src/app/src/utils/lib.js

## Import Cycles
- 2-file cycle: `src/app/src/editor/engine/Sprite.js -> src/app/src/editor/ui/Project.js -> src/app/src/editor/engine/Sprite.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/Record.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/Undo.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/ScriptsPane.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/painteditor/Camera.js -> src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Camera.js`
- 2-file cycle: `src/app/src/painteditor/Camera.js -> src/app/src/painteditor/PaintUndo.js -> src/app/src/painteditor/Camera.js`
- 2-file cycle: `src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/Path.js -> src/app/src/painteditor/PaintAction.js`
- 2-file cycle: `src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/SVGImage.js -> src/app/src/painteditor/PaintAction.js`
- 2-file cycle: `src/app/src/painteditor/SVGImage.js -> src/app/src/painteditor/SVGTools.js -> src/app/src/painteditor/SVGImage.js`
- 2-file cycle: `src/app/src/painteditor/SVGImage.js -> src/app/src/utils/SVG2Canvas.js -> src/app/src/painteditor/SVGImage.js`
- 2-file cycle: `src/app/src/painteditor/SVGTools.js -> src/app/src/painteditor/Transform.js -> src/app/src/painteditor/SVGTools.js`
- 2-file cycle: `src/app/src/lobby/Home.js -> src/app/src/lobby/Lobby.js -> src/app/src/lobby/Home.js`
- 2-file cycle: `src/app/src/painteditor/Ghost.js -> src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Ghost.js`
- 2-file cycle: `src/app/src/painteditor/Ghost.js -> src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/Ghost.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/PaintUndo.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Path.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/SVGTools.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Transform.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Path.js -> src/app/src/painteditor/SVGImage.js -> src/app/src/painteditor/Path.js`

## Communities (97 total, 52 thin omitted)

### Community 0 - "Project + Undo"
Cohesion: 0.05
Nodes (10): Project, doneProjectLoad(), doNext(), drawLoadedImage(), doNext(), getMD5(), saveDone(), savePNG() (+2 more)

### Community 3 - "Sprite + ScratchJr"
Cohesion: 0.06
Nodes (3): Sprite, doNext(), nextStep()

### Community 4 - "AssignmentAuthorBar + CaptureRenderer"
Cohesion: 0.06
Nodes (33): apiFetch(), AssignmentAuthorBar, renderList(), authHeader(), mocks, token(), cachedHints, getAuthorId() (+25 more)

### Community 6 - "Events + ScriptsPane"
Cohesion: 0.06
Nodes (4): ScriptsPane, Scroll, Events, CSSTransition3D()

### Community 7 - "Home + AssignmentNotice"
Cohesion: 0.06
Nodes (10): apiFetch(), AssignmentNotice, authHeader(), Events, Home, cleanup(), onCancel(), onConfirm() (+2 more)

### Community 11 - "Library + IO"
Cohesion: 0.07
Nodes (3): getGalleryRestriction(), Library, holdit()

### Community 12 - "Record + MissionsMenu"
Cohesion: 0.07
Nodes (5): Record, apiFetch(), authHeader(), MissionsMenu, Sound

### Community 13 - "SVG2Canvas + Camera"
Cohesion: 0.10
Nodes (23): Camera, maskCanvas, maskData, offscreen, targetOffscreen, deltaPoint, initialPoint, pensizes (+15 more)

### Community 15 - "assignments + projectCaptures"
Cohesion: 0.06
Nodes (36): { buildProjectFromPlan }, { buildStagePlacements }, canEditAssignment(), { computeProjectManifest, compareManifests }, { createClient }, express, findOwnedTemplateProject(), { generateActivityPlan } (+28 more)

### Community 17 - "BlockSpecs + MediaLib"
Cohesion: 0.06
Nodes (7): BlockSpecs, Menu, MediaLib, catalog, loadLibrary(), portuguese, {requestFromServer}

### Community 19 - "Lobby + Samples"
Cohesion: 0.10
Nodes (10): homeMain(), homeStrings(), inappAbout(), inappBlocksGuide(), inappInterfaceGuide(), inappPaintEditorGuide(), Lobby, Samples (+2 more)

### Community 22 - "IO + BlockSpecs"
Cohesion: 0.10
Nodes (13): costumes, fontcolors, fontsizes, getshapes, grabshapes, loadassets, sendshapes, speeds (+5 more)

### Community 23 - "teacher"
Cohesion: 0.12
Nodes (36): _addReleaseButton(), apiFetch(), authHeader(), _broadcastTeacherPreview(), _connectPresence(), _enableEditingMode(), _endSession(), _fatal() (+28 more)

### Community 25 - "ScratchAudio + lib"
Cohesion: 0.18
Nodes (15): slots, onBackButtonCallback, workingCanvas, workingCanvas2, buffer, pinchcenter, frame, isAndroid (+7 more)

### Community 26 - "snap.svg-min"
Cohesion: 0.25
Nodes (32): setCostumeRecord(), a(), b(), c(), d(), e(), f(), g() (+24 more)

### Community 27 - "GalleryRestriction"
Cohesion: 0.09
Nodes (11): blockBlinkEls, dismissedHintIds, wrongValueAlerted, allCharactersAtLimit(), isCharacterAtLimit(), registerGalleryRestrictionProvider(), registerMissionPendingProvider(), registerStagePlacementGhostRenderer() (+3 more)

### Community 29 - "LiveWatch"
Cohesion: 0.11
Nodes (21): acceptControlRequest(), apiPost(), authHeader(), broadcastPreview(), _checkTeacherWatchdog(), _confirmReturnToHelloyotta(), denyControlRequest(), endLocalSession() (+13 more)

### Community 32 - "AssignmentBadge + GalleryRestriction"
Cohesion: 0.11
Nodes (5): apiFetch(), AssignmentBadge, authHeader(), recordHintEvent(), refreshStagePlacementGhosts()

### Community 33 - "HintEngine"
Cohesion: 0.11
Nodes (27): ALERT_IDLE_MS, alertText(), alignmentInfo(), ALWAYS_PENDING_WHEN_TYPES, BLOCK_LABELS, blockLabel(), blockMatch(), candidatesFor() (+19 more)

### Community 36 - "Grid + lib"
Cohesion: 0.13
Nodes (10): hopList, Grid, drawScaled(), newCanvas(), newDiv(), newForm(), newImage(), newP() (+2 more)

### Community 39 - "Rectangle + Palette"
Cohesion: 0.13
Nodes (6): Rectangle, globalx(), globaly(), hitRect(), localx(), localy()

### Community 40 - "lib"
Cohesion: 0.10
Nodes (23): css_vh(), css_vw(), CSSTransition(), ensureEditorFrames(), fitInRect(), getDocumentWidth(), getFit(), getHex() (+15 more)

### Community 41 - "Grab + Grab.test"
Cohesion: 0.14
Nodes (5): Grab, notify(), setVisible(), slotIndexOfHolder(), slotIndexOfItem()

### Community 42 - "index"
Cohesion: 0.08
Nodes (20): allowedOrigins, app, assignmentsRoutes, cors, corsOptions, dbRoutes, envOrigins, express (+12 more)

### Community 44 - "snapsvg"
Cohesion: 0.09
Nodes (3): SnapElement, SnapPaper, SnapShim

### Community 45 - "LiveMirror"
Cohesion: 0.16
Nodes (13): applyHoverTarget(), applyStageState(), applyUiState(), buildMirrorPayload(), fakeTouchEvent(), _findHoverElement(), hideLockOverlay(), _lastSpriteIds (+5 more)

### Community 48 - "index + gettingstarted"
Cohesion: 0.17
Nodes (12): gettingStartedMain(), indexFirstTime(), indexGettingstarted(), indexGohome(), indexGoSettings(), indexInfo(), indexLoadOptions(), indexLoadStart() (+4 more)

### Community 50 - "MyLessons"
Cohesion: 0.23
Nodes (7): ALL_NIVEIS, apiFetch(), authHeader(), MyLessons, reposition(), NIVEL_LABELS, nivelLabel()

### Community 52 - "editor + LiveWatch"
Cohesion: 0.18
Nodes (10): getOwnStudentId(), initLiveWatch(), editorApiFetch(), editorMain(), doNext(), finishBoot(), patchIOForAssignmentEdit(), redirectAdminToMissionEditOrBoot() (+2 more)

### Community 53 - "StagePlacementGhost"
Cohesion: 0.25
Nodes (13): getStagePlacements(), buildGhost(), ghostTransform(), isNearTarget(), liveSpritesOf(), matchStagePlacements(), reconcile(), removeAllGhosts() (+5 more)

### Community 54 - "player + Page_player"
Cohesion: 0.24
Nodes (10): applyPagePlayerPatches(), applySpritePlayerPatches(), applyStagePlayerPatches(), applyScratchJrPlayerPatches(), EMOJIS, LABELS, playerMain(), _prefetchMedia() (+2 more)

### Community 56 - "hintExpected.test"
Cohesion: 0.13
Nodes (6): ALL_PROJECTS, CARETS, FIXTURE_DIR, fixtures, SYNTHETIC, TRIGGERS

### Community 57 - "OfficialCatalog"
Cohesion: 0.27
Nodes (4): apiFetch(), authHeader(), OfficialCatalog, reposition()

### Community 58 - "CostumeMenu + lib"
Cohesion: 0.27
Nodes (8): costumeOptions(), drawCostumeChoice(), drawPlaceholder(), imageCache, loadIO(), menuGrid(), drawThumbnail(), getDocumentHeight()

### Community 60 - "DrawPath + Alert"
Cohesion: 0.27
Nodes (4): Alert, DrawPath, getStringSize(), writeText()

### Community 61 - "GenerateActivityModal"
Cohesion: 0.29
Nodes (7): apiFetch(), authHeader(), closeOverlay(), GenerateActivityModal, gotoEditor(), guessDefaultLevel(), MOCK_STUDENT_TOKENS

### Community 66 - "AssignmentBadge + CenterModal"
Cohesion: 0.22
Nodes (6): render(), characterThumbSrc(), closeCenterModal(), isCenterModalOpen(), showCenterModal(), actorLabelFor()

### Community 70 - "publicProjectCaptures + publicProjectCaptures.test"
Cohesion: 0.20
Nodes (5): { CAPTURE_BUCKET }, { createClient }, express, express, routes

### Community 76 - "PollScheduler"
Cohesion: 0.28
Nodes (3): PollScheduler, scheduleNext(), trackActivity()

### Community 81 - "stream"
Cohesion: 0.29
Nodes (3): Readable, Transform, Writable

### Community 82 - "hintInvariants.test"
Cohesion: 0.29
Nodes (3): FIXTURE_DIR, fixtures, KNOWN

### Community 83 - "hintRegressions.test"
Cohesion: 0.33
Nodes (3): blockHint(), expectedHint(), intro

### Community 85 - "AssignmentBadge"
Cohesion: 0.53
Nodes (4): retry(), send(), completionLeaveGuard(), setCompletionPending()

### Community 87 - "ZoomGuard"
Cohesion: 0.60
Nodes (4): installZoomGuard(), onKeydown(), onWheel(), ZOOM_KEYS

### Community 88 - "decideHintAction.test"
Cohesion: 0.50
Nodes (3): decide(), detailedFor(), intro

## Knowledge Gaps
- **52 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `gn()` connect `Lobby + Samples` to `Project + Undo`, `Path + SVG2Canvas`, `Events + ScriptsPane`, `Home + AssignmentNotice`, `PaintAction + Paint`, `Paint + IO`, `Record + MissionsMenu`, `SVG2Canvas + Camera`, `SVGTools + PaintAction`, `Path + PaintAction`, `IO + BlockSpecs`, `teacher`, `Transform + Path`, `ScratchAudio + lib`, `GalleryRestriction`, `Ghost + PaintAction`, `Layer + Path`, `Palette + BlockSpecs`, `Grid + lib`, `Rectangle + Palette`, `lib`, `SVGImage + Path`, `Paint`, `index + gettingstarted`, `MyLessons`, `OfficialCatalog`, `Paint + SVGTools`, `PaintUndo`, `Paint + Camera`, `Paint + Events`, `Paint + PaintAction`?**
  _High betweenness centrality (0.203) - this node is a cross-community bridge._
- **Should `Project + Undo` be split into smaller, more focused modules?**
  _Cohesion score 0.05289450484866295 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project + Undo` to `Sprite + ScratchJr`, `Grid + lib`, `AssignmentAuthorBar + CaptureRenderer`, `AssignmentBadge + HintEngine`, `IO + BlockSpecs`, `player + Page_player`, `ScratchAudio + lib`, `GalleryRestriction`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `Path + SVG2Canvas` be split into smaller, more focused modules?**
  _Cohesion score 0.06918918918918919 - nodes in this community are weakly interconnected._
- **Why does `WebInterface` connect `WebInterface` to `GalleryRestriction`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Scripts + Block` be split into smaller, more focused modules?**
  _Cohesion score 0.05794556628621598 - nodes in this community are weakly interconnected._
- **Should `Sprite + ScratchJr` be split into smaller, more focused modules?**
  _Cohesion score 0.05970149253731343 - nodes in this community are weakly interconnected._