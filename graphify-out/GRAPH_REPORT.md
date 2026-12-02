# Graph Report - ScratchJr-Desktop-master  (2026-12-01)

## Corpus Check
- 81 files · ~159,052 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2381 nodes · 5914 edges · 104 communities (46 shown, 58 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 189 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Project: Project
- Path: Path
- Scripts: Block
- Palette: gn()
- Sprite: Sprite
- UI: UI
- Prims: Prims
- WebInterface: WebInterface
- Events: Events
- ScriptsPane: Palette.js
- PaintAction: PaintAction
- Home: Home
- iOS: iOS
- assignments: assignments.js
- Transform: Transform
- Stage: Stage
- SVGImage: Paint.js
- Ghost: Ghost
- Thumbs: Thumbs
- BlockSpecs: Project.js
- AssignmentBadge: AssignmentBadge
- teacher: teacher.js
- HintEngine: HintEngine.js
- Paint: Paint
- ScratchJr: ScratchJr
- LiveWatch: LiveWatch.js
- snap.svg-min: snap.svg-min.js
- SVG2Canvas: SVG2Canvas
- SVGTools: SVGTools
- IO: IO
- Path: .deleteDot()
- Page: Page
- Library: Library
- lib: lib.js
- Record: Record
- index: ScratchAudio
- index: src/index.js
- Rectangle: Rectangle
- Layer: Layer
- BlockArg: BlockArg
- misc: AssignmentBadge.js
- snapsvg: SnapShim
- AssignmentAuthorBar: .open()
- CaptureRenderer: AssignmentCapture.js
- LiveMirror: LiveMirror.js
- MediaLib: MediaLib
- Grid: newDiv()
- Paint: .sndFX()
- Menu: ScratchJr.js
- player: player.js
- MyLessons: MyLessons.js
- StagePlacementGhost: StagePlacementGhost.js
- Paint: newHTML()
- hintExpected.test: hintExpected.test.js
- BlockSpecs: BlockSpecs
- OfficialCatalog: OfficialCatalog
- SVG2Canvas: .processXMLnode()
- CostumeMenu: CostumeMenu.js
- GalleryRestriction: GalleryRestriction.js
- AssignmentAuthorBar: AssignmentAuthorBar.js
- editor: decodeJwtPayloadUnsafe()
- PaintUndo: PaintUndo
- Matrix: Matrix
- hintAlignment.test: hintAlignment.test.js
- AssignmentCapture.test: ref_vitest
- publicProjectCaptures: publicProjectCaptures.js
- Library: .addThumbnails()
- Vector: Vector
- Samples: Samples
- TimeTracker: TimeTracker
- PollScheduler: PollScheduler.js
- jszip: JSZipShim
- MissionsMenu: MissionsMenu.js
- PNGCache: PNGCache
- stream: stream.js
- player: render()
- AssignmentNotice: AssignmentNotice.js
- hintInvariants.test: hintInvariants.test.js
- hintRegressions.test: hintRegressions.test.js
- AssignmentBadge: setCompletionPending()
- DrawPath: DrawPath
- AppUsage: AppUsage
- Sound: Sound
- ZoomGuard: ZoomGuard.js
- decideHintAction.test: decideHintAction.test.js
- RealtimeClient: connectChannel()

## God Nodes (most connected - your core abstractions)
1. `gn()` - 244 edges
2. `Paint` - 116 edges
3. `ScratchJr` - 91 edges
4. `newHTML()` - 90 edges
5. `SVG2Canvas` - 83 edges
6. `PaintAction` - 72 edges
7. `UI` - 65 edges
8. `Sprite` - 61 edges
9. `SVGTools` - 59 edges
10. `WebInterface` - 55 edges

## Surprising Connections (you probably didn't know these)
- `render()` --indirect_call--> `token()`  [INFERRED]
  src/app/src/entry/player.js → src/app/src/editor/ui/AssignmentAuthorBar.autocapture.test.js
- `doNext()` --indirect_call--> `h()`  [INFERRED]
  src/app/src/editor/ui/Project.js → src/app/src/snap/snap.svg-min.js
- `doNext()` --indirect_call--> `w()`  [INFERRED]
  src/app/src/editor/ui/Project.js → src/app/src/snap/snap.svg-min.js
- `nextStep2()` --calls--> `gn()`  [EXTRACTED]
  src/app/src/editor/ui/Undo.js → src/app/src/utils/lib.js
- `setClassOfElementById()` --calls--> `gn()`  [EXTRACTED]
  src/app/src/entry/index.js → src/app/src/utils/lib.js

## Import Cycles
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/Record.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/ScriptsPane.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/Undo.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/iPad/IO.js -> src/app/src/iPad/MediaLib.js -> src/app/src/iPad/IO.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/PaintUndo.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Path.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/SVGTools.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Transform.js -> src/app/src/painteditor/Paint.js`
- 2-file cycle: `src/app/src/painteditor/Camera.js -> src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Camera.js`
- 2-file cycle: `src/app/src/painteditor/Camera.js -> src/app/src/painteditor/PaintUndo.js -> src/app/src/painteditor/Camera.js`
- 2-file cycle: `src/app/src/lobby/Lobby.js -> src/app/src/lobby/Samples.js -> src/app/src/lobby/Lobby.js`
- 2-file cycle: `src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/Path.js -> src/app/src/painteditor/PaintAction.js`
- 2-file cycle: `src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/SVGImage.js -> src/app/src/painteditor/PaintAction.js`
- 2-file cycle: `src/app/src/painteditor/SVGImage.js -> src/app/src/painteditor/SVGTools.js -> src/app/src/painteditor/SVGImage.js`
- 2-file cycle: `src/app/src/painteditor/SVGImage.js -> src/app/src/utils/SVG2Canvas.js -> src/app/src/painteditor/SVGImage.js`
- 2-file cycle: `src/app/src/painteditor/SVGTools.js -> src/app/src/painteditor/Transform.js -> src/app/src/painteditor/SVGTools.js`
- 2-file cycle: `src/app/src/painteditor/Ghost.js -> src/app/src/painteditor/Paint.js -> src/app/src/painteditor/Ghost.js`
- 2-file cycle: `src/app/src/painteditor/Ghost.js -> src/app/src/painteditor/PaintAction.js -> src/app/src/painteditor/Ghost.js`
- 2-file cycle: `src/app/src/painteditor/Path.js -> src/app/src/painteditor/SVGImage.js -> src/app/src/painteditor/Path.js`

## Communities (104 total, 58 thin omitted)

### Community 0 - "Project: Project"
Cohesion: 0.06
Nodes (10): Project, doneProjectLoad(), doNext(), drawLoadedImage(), doNext(), getMD5(), saveDone(), savePNG() (+2 more)

### Community 3 - "Palette: gn()"
Cohesion: 0.07
Nodes (9): Palette, homeMain(), homeStrings(), inappAbout(), inappBlocksGuide(), inappInterfaceGuide(), inappPaintEditorGuide(), Lobby (+1 more)

### Community 6 - "Prims: Prims"
Cohesion: 0.06
Nodes (3): Prims, Runtime, Thread

### Community 8 - "Events: Events"
Cohesion: 0.07
Nodes (5): clearEvents(), clickMe(), Scroll, Events, CSSTransition3D()

### Community 9 - "ScriptsPane: Palette.js"
Cohesion: 0.10
Nodes (16): ScriptsPane, pinchcenter, getDocumentHeight(), getDocumentWidth(), getStringSize(), globalx(), globaly(), hit3DRect() (+8 more)

### Community 11 - "Home: Home"
Cohesion: 0.08
Nodes (10): apiFetch(), authHeader(), closeOverlay(), GenerateActivityModal, gotoEditor(), guessDefaultLevel(), MOCK_STUDENT_TOKENS, Events (+2 more)

### Community 13 - "assignments: assignments.js"
Cohesion: 0.06
Nodes (36): { buildProjectFromPlan }, { buildStagePlacements }, canEditAssignment(), { computeProjectManifest, compareManifests }, { createClient }, express, findOwnedTemplateProject(), { generateActivityPlan } (+28 more)

### Community 16 - "SVGImage: Paint.js"
Cohesion: 0.12
Nodes (22): maskCanvas, maskData, offscreen, targetOffscreen, deltaPoint, initialPoint, pensizes, cmdForClick (+14 more)

### Community 19 - "BlockSpecs: Project.js"
Cohesion: 0.11
Nodes (17): costumes, fontcolors, fontsizes, getshapes, loadassets, sendshapes, speeds, buffer (+9 more)

### Community 20 - "AssignmentBadge: AssignmentBadge"
Cohesion: 0.10
Nodes (3): AssignmentBadge, isCenterModalOpen(), refreshStagePlacementGhosts()

### Community 21 - "teacher: teacher.js"
Cohesion: 0.12
Nodes (36): _addReleaseButton(), apiFetch(), authHeader(), _broadcastTeacherPreview(), _connectPresence(), _enableEditingMode(), _endSession(), _fatal() (+28 more)

### Community 22 - "HintEngine: HintEngine.js"
Cohesion: 0.10
Nodes (32): render(), characterThumbSrc(), actorLabelFor(), ALERT_IDLE_MS, alertText(), alignmentInfo(), ALWAYS_PENDING_WHEN_TYPES, BLOCK_LABELS (+24 more)

### Community 25 - "LiveWatch: LiveWatch.js"
Cohesion: 0.11
Nodes (23): acceptControlRequest(), apiPost(), authHeader(), broadcastPreview(), _checkTeacherWatchdog(), _confirmReturnToHelloyotta(), denyControlRequest(), endLocalSession() (+15 more)

### Community 26 - "snap.svg-min: snap.svg-min.js"
Cohesion: 0.25
Nodes (32): setCostumeRecord(), a(), b(), c(), d(), e(), f(), g() (+24 more)

### Community 29 - "IO: IO"
Cohesion: 0.10
Nodes (3): IO, loadInnerImages(), refreshLobby()

### Community 33 - "lib: lib.js"
Cohesion: 0.10
Nodes (22): colorToRGBA(), css_vh(), css_vw(), CSSTransition(), drawScaled(), ensureEditorFrames(), getHex(), getRGB() (+14 more)

### Community 35 - "index: ScratchAudio"
Cohesion: 0.12
Nodes (13): gettingStartedMain(), indexFirstTime(), indexGettingstarted(), indexGohome(), indexGoSettings(), indexInfo(), indexLoadOptions(), indexLoadStart() (+5 more)

### Community 36 - "index: src/index.js"
Cohesion: 0.08
Nodes (20): allowedOrigins, app, assignmentsRoutes, cors, corsOptions, dbRoutes, envOrigins, express (+12 more)

### Community 41 - "misc: AssignmentBadge.js"
Cohesion: 0.13
Nodes (7): apiFetch(), authHeader(), blockBlinkEls, dismissedHintIds, recordHintEvent(), wrongValueAlerted, LIBRARY_ASSET_VERSION

### Community 42 - "snapsvg: SnapShim"
Cohesion: 0.09
Nodes (3): SnapElement, SnapPaper, SnapShim

### Community 43 - "AssignmentAuthorBar: .open()"
Cohesion: 0.25
Nodes (3): Alert, apiFetch(), AssignmentAuthorBar

### Community 44 - "CaptureRenderer: AssignmentCapture.js"
Cohesion: 0.22
Nodes (16): automaticChecks, ensureAssignmentCaptures(), saveAssignmentCaptures(), canvas(), CAPTURE_RENDERER_VERSION, captureActor(), captureScripts(), cloneNode() (+8 more)

### Community 46 - "LiveMirror: LiveMirror.js"
Cohesion: 0.16
Nodes (13): applyHoverTarget(), applyStageState(), applyUiState(), buildMirrorPayload(), fakeTouchEvent(), _findHoverElement(), hideLockOverlay(), _lastSpriteIds (+5 more)

### Community 47 - "MediaLib: MediaLib"
Cohesion: 0.12
Nodes (5): MediaLib, catalog, loadLibrary(), portuguese, {requestFromServer}

### Community 48 - "Grid: newDiv()"
Cohesion: 0.23
Nodes (4): hopList, Grid, newDiv(), newP()

### Community 50 - "Menu: ScratchJr.js"
Cohesion: 0.20
Nodes (5): Menu, onBackButtonCallback, workingCanvas, workingCanvas2, costumeVariants

### Community 51 - "player: player.js"
Cohesion: 0.18
Nodes (10): applyPagePlayerPatches(), applySpritePlayerPatches(), applyStagePlayerPatches(), applyScratchJrPlayerPatches(), EMOJIS, LABELS, playerMain(), _prefetchMedia() (+2 more)

### Community 53 - "MyLessons: MyLessons.js"
Cohesion: 0.23
Nodes (7): ALL_NIVEIS, apiFetch(), authHeader(), MyLessons, reposition(), NIVEL_LABELS, nivelLabel()

### Community 55 - "StagePlacementGhost: StagePlacementGhost.js"
Cohesion: 0.25
Nodes (13): getStagePlacements(), buildGhost(), ghostTransform(), isNearTarget(), liveSpritesOf(), matchStagePlacements(), reconcile(), removeAllGhosts() (+5 more)

### Community 57 - "hintExpected.test: hintExpected.test.js"
Cohesion: 0.13
Nodes (6): ALL_PROJECTS, CARETS, FIXTURE_DIR, fixtures, SYNTHETIC, TRIGGERS

### Community 59 - "OfficialCatalog: OfficialCatalog"
Cohesion: 0.27
Nodes (4): apiFetch(), authHeader(), OfficialCatalog, reposition()

### Community 61 - "CostumeMenu: CostumeMenu.js"
Cohesion: 0.22
Nodes (9): costumeOptions(), drawCostumeChoice(), drawPlaceholder(), imageCache, loadIO(), menuGrid(), drawThumbnail(), fitInRect() (+1 more)

### Community 62 - "GalleryRestriction: GalleryRestriction.js"
Cohesion: 0.17
Nodes (8): allCharactersAtLimit(), isCharacterAtLimit(), registerGalleryRestrictionProvider(), registerMissionPendingProvider(), registerStagePlacementGhostRenderer(), registerStagePlacementsProvider(), registerZeroBlockDefaultsProvider(), useZeroBlockDefaults()

### Community 64 - "AssignmentAuthorBar: AssignmentAuthorBar.js"
Cohesion: 0.21
Nodes (7): renderList(), authHeader(), cachedHints, getAuthorId(), HINT_WHEN_LABELS, hintWhenLabel(), isAllowedReturnUrl()

### Community 65 - "editor: decodeJwtPayloadUnsafe()"
Cohesion: 0.24
Nodes (9): getOwnStudentId(), initLiveWatch(), editorApiFetch(), editorMain(), doNext(), finishBoot(), patchIOForAssignmentEdit(), redirectAdminToMissionEditOrBoot() (+1 more)

### Community 73 - "publicProjectCaptures: publicProjectCaptures.js"
Cohesion: 0.20
Nodes (5): { CAPTURE_BUCKET }, { createClient }, express, express, routes

### Community 79 - "PollScheduler: PollScheduler.js"
Cohesion: 0.28
Nodes (3): PollScheduler, scheduleNext(), trackActivity()

### Community 81 - "MissionsMenu: MissionsMenu.js"
Cohesion: 0.43
Nodes (3): apiFetch(), authHeader(), MissionsMenu

### Community 83 - "stream: stream.js"
Cohesion: 0.29
Nodes (3): Readable, Transform, Writable

### Community 84 - "player: render()"
Cohesion: 0.38
Nodes (6): mocks, token(), _renderReactions(), onCooldown(), render(), saveLastReacted()

### Community 85 - "AssignmentNotice: AssignmentNotice.js"
Cohesion: 0.52
Nodes (3): apiFetch(), AssignmentNotice, authHeader()

### Community 86 - "hintInvariants.test: hintInvariants.test.js"
Cohesion: 0.29
Nodes (3): FIXTURE_DIR, fixtures, KNOWN

### Community 87 - "hintRegressions.test: hintRegressions.test.js"
Cohesion: 0.33
Nodes (3): blockHint(), expectedHint(), intro

### Community 88 - "AssignmentBadge: setCompletionPending()"
Cohesion: 0.53
Nodes (4): retry(), send(), completionLeaveGuard(), setCompletionPending()

### Community 94 - "ZoomGuard: ZoomGuard.js"
Cohesion: 0.60
Nodes (4): installZoomGuard(), onKeydown(), onWheel(), ZOOM_KEYS

### Community 95 - "decideHintAction.test: decideHintAction.test.js"
Cohesion: 0.50
Nodes (3): decide(), detailedFor(), intro

## Knowledge Gaps
- **58 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `gn()` connect `Palette: gn()` to `Project: Project`, `Path: Path`, `Scripts: Block`, `Prims: Prims`, `Events: Events`, `ScriptsPane: Palette.js`, `PaintAction: PaintAction`, `Transform: Transform`, `SVGImage: Paint.js`, `Ghost: Ghost`, `BlockSpecs: Project.js`, `AssignmentBadge: AssignmentBadge`, `teacher: teacher.js`, `Paint: Paint`, `SVGTools: SVGTools`, `IO: IO`, `Path: .deleteDot()`, `Library: Library`, `lib: lib.js`, `Record: Record`, `index: ScratchAudio`, `Rectangle: Rectangle`, `Path: .diff()`, `Layer: Layer`, `misc: AssignmentBadge.js`, `Paint: .savePageImage()`, `Grid: newDiv()`, `Paint: .sndFX()`, `MyLessons: MyLessons.js`, `Paint: newHTML()`, `OfficialCatalog: OfficialCatalog`, `Paint: .Scroll()`, `PaintUndo: PaintUndo`, `Paint: .colorPalette()`, `Library: .addThumbnails()`, `Samples: Samples`, `MissionsMenu: MissionsMenu.js`, `AssignmentNotice: AssignmentNotice.js`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Should `Project: Project` be split into smaller, more focused modules?**
  _Cohesion score 0.056338028169014086 - nodes in this community are weakly interconnected._
- **Why does `newHTML()` connect `Paint: newHTML()` to `Project: Project`, `Scripts: Block`, `Palette: gn()`, `Events: Events`, `ScriptsPane: Palette.js`, `SVGImage: Paint.js`, `BlockSpecs: Project.js`, `AssignmentBadge: AssignmentBadge`, `teacher: teacher.js`, `HintEngine: HintEngine.js`, `LiveWatch: LiveWatch.js`, `Library: Library`, `lib: lib.js`, `Record: Record`, `misc: AssignmentBadge.js`, `AssignmentAuthorBar: .open()`, `MyLessons: MyLessons.js`, `OfficialCatalog: OfficialCatalog`, `AssignmentAuthorBar: AssignmentAuthorBar.js`, `PaintUndo: PaintUndo`, `Paint: .colorPalette()`, `Library: .addThumbnails()`, `Samples: Samples`, `MissionsMenu: MissionsMenu.js`, `Library: .addAssetThumbChoose()`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `Path: Path` be split into smaller, more focused modules?**
  _Cohesion score 0.07039337474120083 - nodes in this community are weakly interconnected._
- **Why does `SVG2Canvas` connect `SVG2Canvas: SVG2Canvas` to `SVG2Canvas: .arrayToString()`, `SVGImage: Paint.js`, `BlockSpecs: Project.js`, `SVG2Canvas: .sum()`, `SVG2Canvas: .processXMLnode()`, `Path: .deleteDot()`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Scripts: Block` be split into smaller, more focused modules?**
  _Cohesion score 0.056535504296698326 - nodes in this community are weakly interconnected._
- **Should `Palette: gn()` be split into smaller, more focused modules?**
  _Cohesion score 0.0670762928827445 - nodes in this community are weakly interconnected._