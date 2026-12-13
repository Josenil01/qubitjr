# Graph Report - src  (2026-12-13)

## Corpus Check
- 115 files · ~166,384 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2818 nodes · 8094 edges · 108 communities (58 shown, 50 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 276 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 66
- Community 69
- Community 71
- Community 72
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 93
- Community 94
- Community 95
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 103

## God Nodes (most connected - your core abstractions)
1. `gn()` - 360 edges
2. `newHTML()` - 142 edges
3. `ScratchJr` - 119 edges
4. `Paint` - 118 edges
5. `SVG2Canvas` - 84 edges
6. `PaintAction` - 72 edges
7. `Sprite` - 69 edges
8. `UI` - 69 edges
9. `iOS` - 68 edges
10. `setProps()` - 68 edges

## Surprising Connections (you probably didn't know these)
- `handleTouchStart()` --indirect_call--> `c()`  [INFERRED]
  src/app/src/editor/blocks/Menu.js → src/app/src/snap/snap.svg-min.js
- `render()` --indirect_call--> `token()`  [INFERRED]
  src/app/src/entry/player.js → src/app/src/editor/ui/AssignmentAuthorBar.autocapture.test.js
- `states()` --calls--> `expectedResultsFor()`  [EXTRACTED]
  src/app/src/editor/ui/hintRegressions.test.js → src/app/src/editor/ui/HintEngine.js
- `decide()` --calls--> `decideHintAction()`  [EXTRACTED]
  src/app/src/editor/ui/hintExpected.test.js → src/app/src/editor/ui/HintEngine.js
- `doNext()` --indirect_call--> `h()`  [INFERRED]
  src/app/src/editor/ui/Project.js → src/app/src/snap/snap.svg-min.js

## Import Cycles
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/engine/Prims.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/engine/Runtime.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/Grid.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/Library.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/Palette.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/Project.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/Record.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/ScriptsPane.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/UI.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/editor/ui/Undo.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ScratchJr.js -> src/app/src/painteditor/Paint.js -> src/app/src/editor/ScratchJr.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/Record.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/ScriptsPane.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/editor/ui/Palette.js -> src/app/src/editor/ui/Undo.js -> src/app/src/editor/ui/Palette.js`
- 2-file cycle: `src/app/src/iPad/IO.js -> src/app/src/iPad/iOS.js -> src/app/src/iPad/IO.js`
- 2-file cycle: `src/app/src/iPad/IO.js -> src/app/src/iPad/MediaLib.js -> src/app/src/iPad/IO.js`
- 2-file cycle: `src/app/src/editor/engine/Page.js -> src/app/src/editor/ui/Project.js -> src/app/src/editor/engine/Page.js`
- 2-file cycle: `src/app/src/editor/engine/Page.js -> src/app/src/editor/ui/Thumbs.js -> src/app/src/editor/engine/Page.js`
- 2-file cycle: `src/app/src/editor/engine/Sprite.js -> src/app/src/editor/ui/Project.js -> src/app/src/editor/engine/Sprite.js`
- 2-file cycle: `src/app/src/editor/ui/Project.js -> src/app/src/editor/ui/UI.js -> src/app/src/editor/ui/Project.js`

## Communities (108 total, 50 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.08
Nodes (40): actorshapes, costumes, fontcolors, fontsizes, getshapes, loadassets, sendshapes, speeds (+32 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (14): apiFetch(), AssignmentNotice, authHeader(), Events, Home, gotScrollsState(), cleanup(), onCancel() (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (3): Sprite, doNext(), nextStep()

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (22): BlockArg, costumeOptions(), drawCostumeChoice(), drawPlaceholder(), imageCache, loadIO(), menuGrid(), hasActorMenu() (+14 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (8): Project, doneProjectLoad(), doNext(), drawLoadedImage(), doNext(), getMD5(), saveDone(), savePNG()

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (8): UI, handleNamePress(), submitChange(), parentalGateClose(), indexGettingstarted(), indexGoSettings(), indexInfo(), indexMoreApps()

### Community 14 - "Community 14"
Cohesion: 0.07
Nodes (4): characterThumbSrc(), Library, clearEvents(), clickMe()

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (15): nextStep2(), homeMain(), homeStrings(), inappAbout(), inappBlocksGuide(), inappInterfaceGuide(), inappPaintEditorGuide(), indexFirstTime() (+7 more)

### Community 17 - "Community 17"
Cohesion: 0.10
Nodes (38): buildExpectedForHints(), buildIntroHint(), buildTranscript(), buildValidationIndex(), characterDescriptor(), characterKey(), CRIS_GENDER_FIXES, ensureFirstHintIsSceneMissing() (+30 more)

### Community 18 - "Community 18"
Cohesion: 0.17
Nodes (32): setCostumeRecord(), a(), b(), c(), d(), e(), f(), g() (+24 more)

### Community 20 - "Community 20"
Cohesion: 0.12
Nodes (21): hopList, Vector, maskCanvas, maskData, offscreen, targetOffscreen, cmdForClick, cmdForMouseDown (+13 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (12): slots, getGalleryRestriction(), showAssignmentToast(), GrabHud, ScriptsPane, Events, pinchcenter, isTablet (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (38): _addReleaseButton(), apiFetch(), authHeader(), _broadcastTeacherPreview(), _connectPresence(), _enableEditingMode(), _endSession(), _fatal() (+30 more)

### Community 23 - "Community 23"
Cohesion: 0.08
Nodes (9): decide(), detailedFor(), intro, ALERT_IDLE_MS, IDLE_BEFORE_HINT_MS, blockHint(), expectedHint(), intro (+1 more)

### Community 27 - "Community 27"
Cohesion: 0.11
Nodes (30): render(), actorLabelFor(), alertText(), alignmentInfo(), ALWAYS_PENDING_WHEN_TYPES, BLOCK_LABELS, blockLabel(), blockMatch() (+22 more)

### Community 29 - "Community 29"
Cohesion: 0.10
Nodes (4): renderImage(), SVGTools, fillWithColor(), getIdFor()

### Community 32 - "Community 32"
Cohesion: 0.09
Nodes (16): call(), findRoute(), mockDb, mockRes(), path, REQUIREMENTS, STUDENT_PROJECT_DONE, STUDENT_PROJECT_PENDING (+8 more)

### Community 33 - "Community 33"
Cohesion: 0.08
Nodes (16): ALL_PROJECTS, allScripts(), CARETS, decide(), expectedHintsFor(), FIXTURE_DIR, fixtures, headOf() (+8 more)

### Community 36 - "Community 36"
Cohesion: 0.16
Nodes (29): applyPageList(), hideLockOverlay(), isLockOverlayShown(), reserveFrameTopSpace(), resetMirroredUi(), resetMirrorState(), acceptControlRequest(), apiPost() (+21 more)

### Community 37 - "Community 37"
Cohesion: 0.08
Nodes (18): allowedOrigins, app, cors, corsOptions, envOrigins, express, helmet, JWT_USER_HEADER (+10 more)

### Community 38 - "Community 38"
Cohesion: 0.11
Nodes (15): apiFetch(), authHeader(), blockBlinkEls, dismissedHintIds, recordHintEvent(), wrongValueAlerted, allCharactersAtLimit(), isCharacterAtLimit() (+7 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (23): gettingStartedMain(), colorToRGBA(), css_vh(), css_vw(), CSSTransition(), ensureEditorFrames(), fitInRect(), getFit() (+15 more)

### Community 40 - "Community 40"
Cohesion: 0.10
Nodes (23): fs, getCharacterScale(), loadLegacyMd5s(), loadLibrary(), MEDIA_JSON_PATH, path, PT_LOCALIZATION_PATH, ALL_BLOCK_TYPES (+15 more)

### Community 42 - "Community 42"
Cohesion: 0.14
Nodes (24): identityMiddleware(), verifyStudentToken(), { createClient }, crypto, decodeJwtPayloadUnsafe(), getCachedStudentClaims(), getPresenceStatusFromClaims(), getSessionSecret() (+16 more)

### Community 43 - "Community 43"
Cohesion: 0.12
Nodes (6): Grab, GRAB_BLOCK_TYPES, notify(), setVisible(), slotIndexOfHolder(), slotIndexOfItem()

### Community 44 - "Community 44"
Cohesion: 0.12
Nodes (20): ALLOWED_EMOJIS, { createClient }, crypto, deliverActivityCallback(), express, processActivityDraft(), publicRouter, router (+12 more)

### Community 45 - "Community 45"
Cohesion: 0.15
Nodes (18): automaticChecks, ensureAssignmentCaptures(), saveAssignmentCaptures(), manifest, mocks, canvas(), CAPTURE_RENDERER_VERSION, captureActor() (+10 more)

### Community 47 - "Community 47"
Cohesion: 0.17
Nodes (17): authorize(), endpoint(), express, canonical(), captureManifest(), { createHash }, currentProjectVersion(), decodePNG() (+9 more)

### Community 48 - "Community 48"
Cohesion: 0.12
Nodes (3): Page, doNext(), nextStep()

### Community 49 - "Community 49"
Cohesion: 0.12
Nodes (3): isTouchTrigger(), Runtime, Thread

### Community 51 - "Community 51"
Cohesion: 0.11
Nodes (4): ZERO_MANIFEST, base, mockCreate, generateHints()

### Community 52 - "Community 52"
Cohesion: 0.15
Nodes (5): Undo, getDocumentHeight(), getDocumentWidth(), newDiv(), newHTML()

### Community 53 - "Community 53"
Cohesion: 0.12
Nodes (3): SnapElement, SnapPaper, SnapShim

### Community 54 - "Community 54"
Cohesion: 0.10
Nodes (11): BLOCK_CATEGORIES, { createClient }, crypto, express, PERIODS, router, api(), express (+3 more)

### Community 56 - "Community 56"
Cohesion: 0.17
Nodes (13): canEditAssignment(), { createClient }, express, findOwnedTemplateProject(), getTurmaAndNivel(), HINT_EVENT_TYPES, router, isMissingColumnError() (+5 more)

### Community 57 - "Community 57"
Cohesion: 0.20
Nodes (15): buildSystemPrompt(), describeLevelRules(), generateActivityPlan(), requestPlanFromLLM(), stripCodeFences(), COSTUME_VARIANTS, resolveLevelProfile(), validatePlan() (+7 more)

### Community 59 - "Community 59"
Cohesion: 0.12
Nodes (9): call(), findRoute(), fs, HINT_EVENT_TYPES, mockDb, mockRes(), path, ROUTES_SRC (+1 more)

### Community 60 - "Community 60"
Cohesion: 0.25
Nodes (13): getStagePlacements(), buildGhost(), ghostTransform(), isNearTarget(), liveSpritesOf(), matchStagePlacements(), reconcile(), removeAllGhosts() (+5 more)

### Community 61 - "Community 61"
Cohesion: 0.17
Nodes (15): ABOVE_LOCK_OVERLAY_Z_INDEX, applyHoverTarget(), applyStageState(), applyUiState(), buildMirrorPayload(), fakeTouchEvent(), _findHoverElement(), _lastSpriteIds (+7 more)

### Community 62 - "Community 62"
Cohesion: 0.18
Nodes (11): getOwnStudentId(), initLiveWatch(), holdit(), editorApiFetch(), editorMain(), doNext(), finishBoot(), patchIOForAssignmentEdit() (+3 more)

### Community 64 - "Community 64"
Cohesion: 0.23
Nodes (7): ALL_NIVEIS, apiFetch(), authHeader(), MyLessons, reposition(), NIVEL_LABELS, nivelLabel()

### Community 66 - "Community 66"
Cohesion: 0.17
Nodes (11): { createClient }, express, getAuthorizedSessionProject(), isExpired(), router, serializeSession(), sessionExpiresAt(), getClassroomRoster() (+3 more)

### Community 69 - "Community 69"
Cohesion: 0.38
Nodes (11): actorReady(), drawActorMenuItem(), drawActorThumb(), drawBumpChoice(), drawDropChoice(), drawGrabChoice(), drawIcon(), findActor() (+3 more)

### Community 72 - "Community 72"
Cohesion: 0.20
Nodes (9): retry(), send(), completionLeaveGuard(), setCompletionPending(), onVisibilityChange(), PollScheduler, scheduleInstantRecompute(), scheduleNext() (+1 more)

### Community 74 - "Community 74"
Cohesion: 0.24
Nodes (12): backendProdFiles(), directlyRequiredSharedMjs(), fs, isCode(), isTest(), path, preloadedSharedFiles(), resolveFrom() (+4 more)

### Community 75 - "Community 75"
Cohesion: 0.15
Nodes (6): { createClient }, express, express, { createClient }, getSupabase(), trackUserSeen()

### Community 76 - "Community 76"
Cohesion: 0.26
Nodes (7): resolveAssignmentFields(), resolveBaseFields(), resolveHintsUpdatedAt(), isMissingColumnError(), persistStagePlacements(), readStagePlacements(), PLACEMENTS

### Community 79 - "Community 79"
Cohesion: 0.27
Nodes (4): apiFetch(), authHeader(), OfficialCatalog, reposition()

### Community 81 - "Community 81"
Cohesion: 0.23
Nodes (9): buildMutationQuery(), buildSelectQuery(), countPages(), { createClient }, express, OWNER_TABLES, requireOwnerIdentity(), router (+1 more)

### Community 82 - "Community 82"
Cohesion: 0.18
Nodes (5): fs, mockCreate, path, rubyScripts(), teacherProject()

### Community 84 - "Community 84"
Cohesion: 0.27
Nodes (9): BASE_EVENTS(), findRoute(), fs, getDismissed(), mockDb, mockRes(), path, postHints() (+1 more)

### Community 85 - "Community 85"
Cohesion: 0.24
Nodes (7): renderList(), authHeader(), cachedHints, getAuthorId(), HINT_WHEN_LABELS, hintWhenLabel(), isAllowedReturnUrl()

### Community 86 - "Community 86"
Cohesion: 0.33
Nodes (7): apiFetch(), authHeader(), closeOverlay(), GenerateActivityModal, gotoEditor(), guessDefaultLevel(), MOCK_STUDENT_TOKENS

### Community 89 - "Community 89"
Cohesion: 0.33
Nodes (6): buildProject(), mockCreate, projectWithAllan(), projectWithoutRuby(), projectWithSetspeed(), twoSceneProject()

### Community 94 - "Community 94"
Cohesion: 0.33
Nodes (5): actorOptions(), MAX_MENU_ACTORS, actor(), domById, onStage()

### Community 95 - "Community 95"
Cohesion: 0.38
Nodes (6): mocks, token(), _renderReactions(), onCooldown(), render(), saveLastReacted()

### Community 98 - "Community 98"
Cohesion: 0.29
Nodes (3): Readable, Transform, Writable

### Community 101 - "Community 101"
Cohesion: 0.60
Nodes (4): installZoomGuard(), onKeydown(), onWheel(), ZOOM_KEYS

## Knowledge Gaps
- **50 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `gn()` connect `Community 15` to `Community 0`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 16`, `Community 20`, `Community 21`, `Community 22`, `Community 24`, `Community 25`, `Community 26`, `Community 28`, `Community 29`, `Community 30`, `Community 31`, `Community 34`, `Community 35`, `Community 38`, `Community 39`, `Community 41`, `Community 43`, `Community 46`, `Community 48`, `Community 50`, `Community 52`, `Community 58`, `Community 61`, `Community 64`, `Community 65`, `Community 67`, `Community 68`, `Community 69`, `Community 70`, `Community 71`, `Community 73`, `Community 79`, `Community 83`, `Community 87`, `Community 92`, `Community 94`, `Community 96`, `Community 97`, `Community 102`?**
  _High betweenness centrality (0.265) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0759493670886076 - nodes in this community are weakly interconnected._
- **Why does `newHTML()` connect `Community 52` to `Community 0`, `Community 3`, `Community 6`, `Community 7`, `Community 9`, `Community 11`, `Community 14`, `Community 15`, `Community 20`, `Community 21`, `Community 22`, `Community 26`, `Community 27`, `Community 28`, `Community 31`, `Community 34`, `Community 35`, `Community 36`, `Community 38`, `Community 39`, `Community 46`, `Community 48`, `Community 55`, `Community 63`, `Community 64`, `Community 79`, `Community 83`, `Community 85`, `Community 86`, `Community 87`, `Community 96`, `Community 102`, `Community 103`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.056692242114237 - nodes in this community are weakly interconnected._
- **Why does `ScratchJr` connect `Community 11` to `Community 0`, `Community 6`, `Community 7`, `Community 9`, `Community 12`, `Community 20`, `Community 21`, `Community 22`, `Community 24`, `Community 36`, `Community 38`, `Community 41`, `Community 45`, `Community 55`, `Community 61`, `Community 67`, `Community 70`, `Community 71`, `Community 83`, `Community 85`, `Community 90`, `Community 91`, `Community 103`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.0733099209833187 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.051923076923076926 - nodes in this community are weakly interconnected._