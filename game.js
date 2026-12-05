const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const bgMusic = document.getElementById("bgMusic");
const audioBtn = document.getElementById("audioBtn");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const fullscreenIcon = document.getElementById("fullscreenIcon");

const startScreen = document.getElementById("startScreen");
const chooseLeandroBtn = document.getElementById("chooseLeandro");
const chooseJoselineBtn = document.getElementById("chooseJoseline");

const hud = document.getElementById("hud");
const hudLeft = document.getElementById("hudLeft");
const sceneBadgeEl = document.getElementById("sceneBadge");
const missionStatusEl = document.getElementById("missionStatus");
const ramoBadgeEl = document.getElementById("ramoBadge");
const totoroBadgeEl = document.getElementById("totoroBadge");
const hudNoticeEl = document.getElementById("hudNotice");
const menuBtn = document.getElementById("menuBtn");

const prevSceneBtn = document.getElementById("prevSceneBtn");
const prevSceneLabelEl = document.getElementById("prevSceneLabel");
const nextSceneBtn = document.getElementById("nextSceneBtn");
const nextSceneLabelEl = document.getElementById("nextSceneLabel");

const touchControls = document.getElementById("touchControls");
const btnUp = document.getElementById("btnUp");
const btnDown = document.getElementById("btnDown");
const btnLeft = document.getElementById("btnLeft");
const btnRight = document.getElementById("btnRight");
const btnAction = document.getElementById("btnAction");

const dialogueBox = document.getElementById("dialogueBox");
const speakerNameEl = document.getElementById("speakerName");
const dialogueTextEl = document.getElementById("dialogueText");
const dialogueChoicesEl = document.getElementById("dialogueChoices");
const dialogueItemEl = document.getElementById("dialogueItem");
const nextBtn = document.getElementById("nextBtn");

const endingOverlay = document.getElementById("endingOverlay");
const endingSummaryEl = document.getElementById("endingSummary");
const replayBtn = document.getElementById("replayBtn");
const switchCharBtn = document.getElementById("switchCharBtn");

const assets = {};
const sources = {
    tren: "assets/Tren.png",
    puente: "assets/Puente.png",
    bg: "assets/Background.png",
    leandro: "assets/Leandro.png",
    joseline: "assets/Joseline.png",
    ramo: "assets/Ramo.png",
    totoro: "assets/Totoro.png",
    hollin: "assets/hollin.png",
};

const CHARACTER_META = {
    leandro: { name: "Leandro", baseFacing: 1 },
    joseline: { name: "Joseline", baseFacing: -1 },
};

const SCENES = [
    {
        id: "tren",
        badge: "1/3 · El Tren",
        bgKey: "tren",
        walkY: 635,
        charHeight: 220,
        minX: 220,
        maxX: 1060,
        minY: 565,
        maxY: 690,
        prev: null,
        next: { target: 1, label: "Puente", portalX: 1015, portalY: 630 },
        hollin: { x: 785, y: 625, height: 86 },
        totoro: null,
        ramo: { x: 410, y: 525, height: 64 },
        particleStyle: "golden",
    },
    {
        id: "puente",
        badge: "2/3 · El Puente",
        bgKey: "puente",
        walkY: 635,
        charHeight: 215,
        minX: 110,
        maxX: 1170,
        minY: 540,
        maxY: 696,
        prev: { target: 0, label: "Tren", portalX: 145, portalY: 625 },
        next: { target: 2, label: "Malecón", portalX: 1130, portalY: 625 },
        hollin: null,
        totoro: { x: 640, y: 610, height: 96 },
        ramo: null,
        particleStyle: "sakura",
    },
    {
        id: "malecon",
        badge: "3/3 · El Malecón",
        bgKey: "bg",
        walkY: 568,
        charHeight: 212,
        minX: 90,
        maxX: 1150,
        minY: 526,
        maxY: 615,
        prev: { target: 1, label: "Puente", portalX: 135, portalY: 572 },
        next: null,
        hollin: null,
        totoro: null,
        ramo: null,
        partnerX: 925,
        partnerY: 562,
        particleStyle: "sunset",
    },
];

function isDrawableReady(asset) {
    if (!asset) return false;
    if (typeof HTMLCanvasElement !== "undefined" && asset instanceof HTMLCanvasElement) {
        return asset.width > 0 && asset.height > 0;
    }
    return Boolean(asset.complete && asset.naturalWidth > 0 && asset.naturalHeight > 0);
}

function stripExteriorBackground(img) {
    try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return img;

        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const offCtx = off.getContext("2d");
        offCtx.drawImage(img, 0, 0);

        const imgData = offCtx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
        let bgSample = null;

        for (const idx of corners) {
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            if (a > 200) {
                const isNearWhite = r >= 228 && g >= 228 && b >= 228;
                const isNearBlack = r <= 28 && g <= 28 && b <= 28;
                if (isNearWhite || isNearBlack) {
                    bgSample = { r, g, b };
                    break;
                }
            }
        }

        if (!bgSample) {
            return off;
        }

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const matchesBg = (pixelIdx) => {
            const i = pixelIdx * 4;
            const a = data[i + 3];
            if (a === 0) return true;
            return (
                Math.abs(data[i] - bgSample.r) <= 32 &&
                Math.abs(data[i + 1] - bgSample.g) <= 32 &&
                Math.abs(data[i + 2] - bgSample.b) <= 32
            );
        };

        const tryEnqueue = (x, y) => {
            if (x < 0 || x >= w || y < 0 || y >= h) return;
            const p = y * w + x;
            if (visited[p]) return;
            if (matchesBg(p)) {
                visited[p] = 1;
                queue[tail++] = p;
            }
        };

        for (let x = 0; x < w; x++) {
            tryEnqueue(x, 0);
            tryEnqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
            tryEnqueue(0, y);
            tryEnqueue(w - 1, y);
        }

        while (head < tail) {
            const p = queue[head++];
            data[p * 4 + 3] = 0;
            const x = p % w;
            const y = (p - x) / w;
            tryEnqueue(x + 1, y);
            tryEnqueue(x - 1, y);
            tryEnqueue(x, y + 1);
            tryEnqueue(x, y - 1);
        }

        offCtx.putImageData(imgData, 0, 0);
        return off;
    } catch (err) {
        // En file:// getImageData puede lanzar SecurityError; devolvemos la imagen original
        return img;
    }
}

Object.entries(sources).forEach(([key, src]) => {
    const img = new Image();
    assets[key] = img;
    img.onload = () => {
        if (key === "hollin") {
            assets[key] = stripExteriorBackground(img);
        }
    };
    img.onerror = () => {
        console.error(`No se pudo cargar el recurso: ${src}`);
    };
    img.src = src;
    if (img.complete && img.naturalWidth > 0 && key === "hollin") {
        assets[key] = stripExteriorBackground(img);
    }
});

const keys = {};
const touchState = { left: false, right: false, up: false, down: false };
let noticeTimer = null;

const state = {
    started: false,
    highlightedChar: "leandro",
    player: "leandro",
    sceneIndex: 0,
    playerX: 280,
    playerY: 635,
    facing: 1,
    walkPhase: 0,
    hollinPhase: 0,
    isMoving: false,
    hasFlower: false,
    hasTotoro: false,
    accepted: false,
    musicMuted: false,
    activeDialogue: null,
    dialogueIndex: 0,
    transition: {
        active: false,
        phase: "out",
        alpha: 0,
        startedAt: 0,
        targetScene: 0,
        via: "next",
    },
    hollinTalked: false,
    petals: Array.from({ length: 26 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        speedX: -0.45 - Math.random() * 0.65,
        speedY: 0.35 + Math.random() * 0.75,
        size: 4 + Math.random() * 4,
    })),
};

if (bgMusic) {
    bgMusic.volume = 0.45;
}

function tryPlayMusic() {
    if (!bgMusic || state.musicMuted) return;
    if (bgMusic.paused) {
        const p = bgMusic.play();
        if (p && typeof p.catch === "function") {
            p.catch(() => {});
        }
    }
}

function toggleMusic() {
    if (!bgMusic) return;
    state.musicMuted = !state.musicMuted;
    bgMusic.muted = state.musicMuted;
    audioBtn.textContent = state.musicMuted ? "🔇" : "🔊";
    if (!state.musicMuted) {
        tryPlayMusic();
    }
}

function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function updateFullscreenButton() {
    if (!fullscreenBtn || !fullscreenIcon) return;
    const active = isFullscreenActive();
    fullscreenBtn.classList.toggle("is-active", active);
    fullscreenBtn.setAttribute("aria-pressed", active ? "true" : "false");
    fullscreenBtn.setAttribute("aria-label", active ? "Salir de pantalla completa" : "Pantalla completa");
    fullscreenBtn.title = active ? "Salir de pantalla completa" : "Pantalla completa";
    fullscreenIcon.innerHTML = active
        ? '<path d="M4 14h6v6" /><path d="M20 10h-6V4" /><path d="M14 10l7-7" /><path d="M3 21l7-7" />'
        : '<path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" />';
}

function showFullscreenFallbackNotice() {
    const isStandalone =
        (typeof window.navigator !== "undefined" && window.navigator.standalone === true) ||
        (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches);
    const msg = isStandalone
        ? "Ya estás en modo app; gira tu celular en horizontal para aprovechar toda la pantalla."
        : "Este navegador no permite pantalla completa: gira tu celular en horizontal o añádelo a tu pantalla de inicio.";
    showHudNotice(msg, 4800);
}

function toggleFullscreen() {
    try {
        if (isFullscreenActive()) {
            if (typeof document.exitFullscreen === "function") {
                const res = document.exitFullscreen();
                if (res && typeof res.catch === "function") {
                    res.catch(() => {});
                }
            } else if (typeof document.webkitExitFullscreen === "function") {
                document.webkitExitFullscreen();
            }
            return;
        }

        const root = document.documentElement;
        if (typeof root.requestFullscreen === "function" && document.fullscreenEnabled !== false) {
            const res = root.requestFullscreen();
            if (res && typeof res.catch === "function") {
                res.catch(() => showFullscreenFallbackNotice());
            }
        } else if (typeof root.webkitRequestFullscreen === "function" && document.webkitFullscreenEnabled !== false) {
            const res = root.webkitRequestFullscreen();
            if (res && typeof res.catch === "function") {
                res.catch(() => showFullscreenFallbackNotice());
            }
        } else {
            showFullscreenFallbackNotice();
        }
    } catch (err) {
        showFullscreenFallbackNotice();
    }
}

function showHudNotice(message, durationMs = 3400) {
    hudNoticeEl.textContent = message;
    hudNoticeEl.classList.remove("hidden");
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
        hudNoticeEl.classList.add("hidden");
    }, durationMs);
}

function currentScene() {
    return SCENES[state.sceneIndex];
}

function getPartnerKey() {
    return state.player === "leandro" ? "joseline" : "leandro";
}

function clearMovementInputs() {
    touchState.left = false;
    touchState.right = false;
    touchState.up = false;
    touchState.down = false;
}

function updateCharacterSelectionUI() {
    chooseLeandroBtn.classList.toggle("selected", state.highlightedChar === "leandro");
    chooseJoselineBtn.classList.toggle("selected", state.highlightedChar === "joseline");
}

function updateMissionText() {
    totoroBadgeEl.classList.toggle("hidden", !state.hasTotoro);

    if (state.accepted) {
        missionStatusEl.textContent = "Misión cumplida: ¡Joseline aceptó ser enamorada de Leandro! ♡";
        ramoBadgeEl.classList.add("hidden");
        return;
    }

    if (state.player === "leandro") {
        ramoBadgeEl.classList.toggle("hidden", !state.hasFlower);
        if (!state.hasFlower) {
            missionStatusEl.textContent =
                state.sceneIndex === 0
                    ? "Misión: Toma el ramo en el asiento del tren"
                    : "Misión: Regresa al Tren (1/3) por el ramo";
        } else if (state.sceneIndex < 2) {
            missionStatusEl.textContent = state.hasTotoro
                ? "Misión: Lleva el ramo y a Totoro al Malecón"
                : "Misión: Lleva el ramo hacia el Malecón";
        } else {
            missionStatusEl.textContent = "Misión: Acércate a Joseline y dale el ramo";
        }
    } else {
        ramoBadgeEl.classList.add("hidden");
        if (state.sceneIndex === 0) {
            missionStatusEl.textContent = "Misión: Baja del tren hacia el puente rojo";
        } else if (state.sceneIndex === 1) {
            missionStatusEl.textContent = state.hasTotoro
                ? "Misión: Cruza con Totoro rumbo al Malecón"
                : "Misión: Cruza el puente rumbo al Malecón";
        } else {
            missionStatusEl.textContent = "Misión: Acércate a Leandro frente al mar";
        }
    }
}

function updateSceneUI() {
    const scene = currentScene();
    sceneBadgeEl.textContent = scene.badge;

    const canControl = state.started && !state.activeDialogue && endingOverlay.classList.contains("hidden");
    touchControls.classList.toggle("hidden", !canControl);

    if (scene.prev && canControl) {
        prevSceneLabelEl.textContent = scene.prev.label;
        prevSceneBtn.classList.remove("hidden");
    } else {
        prevSceneBtn.classList.add("hidden");
    }

    if (scene.next && canControl) {
        nextSceneLabelEl.textContent = scene.next.label;
        nextSceneBtn.classList.remove("hidden");
    } else {
        nextSceneBtn.classList.add("hidden");
    }

    updateMissionText();
}

function resetRun(characterKey) {
    const firstScene = SCENES[0];
    state.player = characterKey;
    state.highlightedChar = characterKey;
    state.sceneIndex = 0;
    state.playerX = firstScene.minX + 60;
    state.playerY = firstScene.walkY;
    state.facing = 1;
    state.walkPhase = 0;
    state.isMoving = false;
    state.hasFlower = false;
    state.hasTotoro = false;
    state.accepted = false;
    state.activeDialogue = null;
    state.dialogueIndex = 0;
    state.hollinTalked = false;
    state.transition.active = false;
    state.transition.alpha = 0;
    state.transition.startedAt = 0;
    hudNoticeEl.classList.add("hidden");
    clearMovementInputs();
}

function startGame(characterKey) {
    resetRun(characterKey);
    state.started = true;
    startScreen.classList.add("hidden");
    endingOverlay.classList.add("hidden");
    dialogueBox.classList.add("hidden");
    hud.classList.remove("hidden");
    hudLeft.classList.remove("hidden");
    menuBtn.classList.remove("hidden");
    touchControls.classList.remove("hidden");
    tryPlayMusic();
    updateSceneUI();
}

function showStartScreen() {
    state.started = false;
    state.activeDialogue = null;
    state.transition.active = false;
    state.transition.alpha = 0;
    state.transition.startedAt = 0;
    clearMovementInputs();
    dialogueBox.classList.add("hidden");
    endingOverlay.classList.add("hidden");
    hudLeft.classList.add("hidden");
    menuBtn.classList.add("hidden");
    ramoBadgeEl.classList.add("hidden");
    totoroBadgeEl.classList.add("hidden");
    hudNoticeEl.classList.add("hidden");
    touchControls.classList.add("hidden");
    prevSceneBtn.classList.add("hidden");
    nextSceneBtn.classList.add("hidden");
    updateCharacterSelectionUI();
    startScreen.classList.remove("hidden");
}

function applySceneArrival(targetIndex, via) {
    state.sceneIndex = targetIndex;
    const nextScene = currentScene();
    if (via === "next") {
        state.playerX = nextScene.minX + 60;
        state.playerY = nextScene.walkY;
        state.facing = 1;
    } else {
        state.playerX = nextScene.maxX - 80;
        state.playerY = nextScene.walkY;
        state.facing = -1;
    }
    updateSceneUI();
}

function finishSceneTransition() {
    state.transition.active = false;
    state.transition.alpha = 0;
    updateSceneUI();
}

function goToScene(targetIndex, via = "next") {
    if (!state.started || state.activeDialogue || state.transition.active) return;
    if (targetIndex < 0 || targetIndex >= SCENES.length || targetIndex === state.sceneIndex) return;

    state.transition = {
        active: true,
        phase: "out",
        alpha: 0,
        startedAt: performance.now(),
        targetScene: targetIndex,
        via,
    };
    clearMovementInputs();
}

function openDialogue(lines, onFinish = null) {
    state.activeDialogue = { lines, onFinish };
    state.dialogueIndex = 0;
    clearMovementInputs();
    touchControls.classList.add("hidden");
    prevSceneBtn.classList.add("hidden");
    nextSceneBtn.classList.add("hidden");
    renderDialogueStep();
    dialogueBox.classList.remove("hidden");
}

function closeDialogue() {
    dialogueBox.classList.add("hidden");
    state.activeDialogue = null;
    if (state.started && endingOverlay.classList.contains("hidden")) {
        touchControls.classList.remove("hidden");
    }
    updateSceneUI();
}

function renderDialogueStep() {
    const step = state.activeDialogue.lines[state.dialogueIndex];
    speakerNameEl.textContent = step.speaker;
    dialogueTextEl.textContent = step.text;
    dialogueChoicesEl.innerHTML = "";

    const itemSrc = step.itemSrc || (step.showFlower ? "assets/Ramo.png" : "");
    if (itemSrc) {
        dialogueItemEl.src = itemSrc;
        dialogueItemEl.classList.remove("hidden");
    } else {
        dialogueItemEl.classList.add("hidden");
    }

    if (step.choices && step.choices.length > 0) {
        nextBtn.classList.add("hidden");
        step.choices.forEach((choice) => {
            const btn = document.createElement("button");
            btn.className = "btn";
            btn.type = "button";
            btn.textContent = choice.label;
            btn.onclick = () => {
                closeDialogue();
                choice.action();
            };
            dialogueChoicesEl.appendChild(btn);
        });
    } else {
        nextBtn.classList.remove("hidden");
    }
}

function advanceDialogue() {
    if (!state.activeDialogue) return;
    state.dialogueIndex++;
    if (state.dialogueIndex < state.activeDialogue.lines.length) {
        renderDialogueStep();
    } else {
        const finishCb = state.activeDialogue.onFinish;
        closeDialogue();
        if (finishCb) finishCb();
    }
}

function triggerHollinDialogue() {
    const isLeandro = state.player === "leandro";
    const lines = state.hollinTalked
        ? [
              {
                  speaker: "Bolitas de hollín",
                  text: "¡Pii-pii! ♪ (Siguen saltando con sus estrellitas de colores para darte buena suerte).",
                  itemSrc: "assets/hollin.png",
              },
          ]
        : isLeandro
        ? [
              {
                  speaker: "Bolitas de hollín",
                  text: "¡Pii-pii! ♪ (Las bolitas de hollín no dejan de brincar felices junto a tus zapatillas).",
                  itemSrc: "assets/hollin.png",
              },
              {
                  speaker: "Leandro",
                  text: "Qué ternura... parecen salidas de El viaje de Chihiro. ¡Deséenme suerte con el ramo para Joseline!",
                  itemSrc: "assets/hollin.png",
              },
          ]
        : [
              {
                  speaker: "Bolitas de hollín",
                  text: "¡Pii-pii! ♪ (Las bolitas de hollín saltan sin parar cargando sus dulces de estrella).",
                  itemSrc: "assets/hollin.png",
              },
              {
                  speaker: "Joseline",
                  text: "Aww, qué lindas. Con ustedes alegrando el tren siento que este viaje será mágico.",
                  itemSrc: "assets/hollin.png",
              },
          ];

    state.hollinTalked = true;
    openDialogue(lines);
}

function triggerTotoroPickup() {
    const isLeandro = state.player === "leandro";
    const lines = isLeandro
        ? [
              {
                  speaker: "Totoro",
                  text: "Mmm... este puente rojo recuerda al de El viaje de Chihiro. ¿Puedo acompañarte hasta el malecón?",
                  itemSrc: "assets/Totoro.png",
              },
              {
                  speaker: "Leandro",
                  text: "¡Claro, Totoro! Sube conmigo, nos darás suerte con Joseline.",
                  itemSrc: "assets/Totoro.png",
              },
          ]
        : [
              {
                  speaker: "Totoro",
                  text: "El viento del puente rojo trae buenos deseos. ¿Me llevas contigo hacia el mar?",
                  itemSrc: "assets/Totoro.png",
              },
              {
                  speaker: "Joseline",
                  text: "¡Ven conmigo, Totoro! Me encanta llevar un compañero tan tierno.",
                  itemSrc: "assets/Totoro.png",
              },
          ];

    openDialogue(lines, () => {
        state.hasTotoro = true;
        updateSceneUI();
        showHudNotice("¡Recogiste a Totoro! Ahora te acompaña ♡");
    });
}

function triggerRamoPickup() {
    openDialogue(
        [
            {
                speaker: "Leandro",
                text: "Aquí está el ramo... lirios, rosas y un lazo rojo. Imposible llegar sin él.",
                showFlower: true,
            },
        ],
        () => {
            state.hasFlower = true;
            updateSceneUI();
            showHudNotice("Recogiste el ramo de flores ♡");
        }
    );
}

function showEnding() {
    const totoroMention = state.hasTotoro ? " con Totoro de testigo" : "";
    endingSummaryEl.textContent =
        state.player === "leandro"
            ? `Cruzaste el tren sobre el mar y el puente rojo${totoroMention} para entregar el ramo. Un nuevo comienzo juntos.`
            : `Seguiste el tren y el puente rojo${totoroMention} hasta encontrarte con Leandro frente al mar. Un nuevo comienzo juntos.`;
    endingOverlay.classList.remove("hidden");
    prevSceneBtn.classList.add("hidden");
    nextSceneBtn.classList.add("hidden");
    touchControls.classList.add("hidden");
}

function triggerProposal() {
    const isLeandro = state.player === "leandro";

    if (isLeandro && !state.hasFlower) {
        openDialogue([
            {
                speaker: "Joseline",
                text: "¡Leandro! Qué alegría verte aquí frente al mar...",
            },
            {
                speaker: "Leandro",
                text: "¡Espera! Dejé el ramo en el asiento del tren. Regreso en un momento por él.",
            },
        ]);
        return;
    }

    const introLines = isLeandro
        ? [
              {
                  speaker: "Joseline",
                  text: state.hasTotoro
                      ? "¡Hola, Leandro! Qué bonito está el atardecer... ¡y trajiste a Totoro contigo!"
                      : "¡Hola, Leandro! Qué bonito está el atardecer hoy aquí frente al mar.",
              },
              {
                  speaker: "Leandro",
                  text: "Joseline, recorrí el tren y el puente rojo pensando en ti. Quería darte este ramo y preguntarte algo...",
                  showFlower: true,
              },
          ]
        : [
              {
                  speaker: "Leandro",
                  text: state.hasTotoro
                      ? "¡Joseline! Al fin llegaste... ¡y qué adorable ese Totoro que traes contigo!"
                      : "¡Joseline! Al fin llegaste. Te estuve esperando aquí junto al mar.",
                  showFlower: true,
              },
              {
                  speaker: "Leandro",
                  text: "Traje este ramo para ti porque quería preguntarte algo con el corazón en la mano...",
                  showFlower: true,
              },
          ];

    const acceptAction = () => {
        state.hasFlower = false;
        state.accepted = true;
        updateSceneUI();
        openDialogue(
            [
                {
                    speaker: "Joseline",
                    text: isLeandro
                        ? "¡Sí, acepto! Me encanta el ramo y me hace muy feliz ser tu enamorada, Leandro."
                        : "¡Sí, acepto, Leandro! Qué hermoso ramo... nunca olvidaré este atardecer.",
                    showFlower: true,
                },
            ],
            () => {
                setTimeout(showEnding, 550);
            }
        );
    };

    const laterAction = () => {
        openDialogue([
            {
                speaker: isLeandro ? "Joseline" : "Leandro",
                text: "Jeje, el mar y el atardecer no tienen prisa. Háblame cuando estés lista.",
            },
        ]);
    };

    openDialogue([
        ...introLines,
        {
            speaker: "Leandro",
            text: "¿Quieres ser mi enamorada?",
            showFlower: true,
            choices: [
                { label: "¡Sí, acepto! ♡", action: acceptAction },
                { label: "Déjame pensarlo un segundo...", action: laterAction },
            ],
        },
    ]);
}

function isNear2D(targetX, targetY, rangeX, rangeY) {
    return Math.abs(state.playerX - targetX) < rangeX && Math.abs(state.playerY - targetY) < rangeY;
}

function getNearbyInteractable() {
    const scene = currentScene();

    if (
        scene.ramo &&
        state.player === "leandro" &&
        !state.hasFlower &&
        !state.accepted &&
        isNear2D(scene.ramo.x, scene.ramo.y, 105, 110)
    ) {
        return { type: "ramo", x: scene.ramo.x, topY: scene.ramo.y - scene.ramo.height - 16 };
    }

    if (scene.partnerX && isNear2D(scene.partnerX, scene.partnerY, 120, 90)) {
        return { type: "partner", x: scene.partnerX, topY: scene.partnerY - scene.charHeight - 16 };
    }

    if (scene.totoro && !state.hasTotoro && isNear2D(scene.totoro.x, scene.totoro.y, 105, 90)) {
        return { type: "totoro", x: scene.totoro.x, topY: scene.totoro.y - scene.totoro.height - 16 };
    }

    if (scene.hollin && isNear2D(scene.hollin.x, scene.hollin.y, 105, 90)) {
        return { type: "hollin", x: scene.hollin.x, topY: scene.hollin.y - scene.hollin.height - 28 };
    }

    if (scene.next && isNear2D(scene.next.portalX, scene.next.portalY, 95, 110)) {
        return { type: "next", x: scene.next.portalX, topY: scene.next.portalY - 82 };
    }

    if (scene.prev && isNear2D(scene.prev.portalX, scene.prev.portalY, 95, 110)) {
        return { type: "prev", x: scene.prev.portalX, topY: scene.prev.portalY - 82 };
    }

    return null;
}

function interact() {
    tryPlayMusic();

    if (!state.started) {
        startGame(state.highlightedChar);
        return;
    }

    if (state.transition.active) return;

    if (state.activeDialogue) {
        const step = state.activeDialogue.lines[state.dialogueIndex];
        if (!step.choices) advanceDialogue();
        return;
    }

    if (!endingOverlay.classList.contains("hidden")) return;

    const near = getNearbyInteractable();
    if (!near) return;

    if (near.type === "ramo") {
        triggerRamoPickup();
    } else if (near.type === "totoro") {
        triggerTotoroPickup();
    } else if (near.type === "hollin") {
        triggerHollinDialogue();
    } else if (near.type === "partner") {
        if (state.accepted) {
            showEnding();
        } else {
            triggerProposal();
        }
    } else if (near.type === "next") {
        goToScene(currentScene().next.target, "next");
    } else if (near.type === "prev") {
        goToScene(currentScene().prev.target, "prev");
    }
}

// Eventos pantalla inicial y HUD
chooseLeandroBtn.addEventListener("click", () => startGame("leandro"));
chooseJoselineBtn.addEventListener("click", () => startGame("joseline"));
audioBtn.addEventListener("click", toggleMusic);
fullscreenBtn.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
updateFullscreenButton();

prevSceneBtn.addEventListener("click", () => {
    tryPlayMusic();
    const scene = currentScene();
    if (scene.prev) goToScene(scene.prev.target, "prev");
});

nextSceneBtn.addEventListener("click", () => {
    tryPlayMusic();
    const scene = currentScene();
    if (scene.next) goToScene(scene.next.target, "next");
});

menuBtn.addEventListener("click", showStartScreen);
replayBtn.addEventListener("click", () => startGame(state.player));
switchCharBtn.addEventListener("click", showStartScreen);

// Controles táctiles y ratón
function bindHoldButton(btn, dir) {
    const start = (e) => {
        e.preventDefault();
        tryPlayMusic();
        touchState[dir] = true;
    };
    const end = (e) => {
        e.preventDefault();
        touchState[dir] = false;
    };
    btn.addEventListener("touchstart", start, { passive: false });
    btn.addEventListener("touchend", end);
    btn.addEventListener("touchcancel", end);
    btn.addEventListener("mousedown", start);
    btn.addEventListener("mouseup", end);
    btn.addEventListener("mouseleave", end);
}

bindHoldButton(btnUp, "up");
bindHoldButton(btnDown, "down");
bindHoldButton(btnLeft, "left");
bindHoldButton(btnRight, "right");
btnAction.addEventListener("click", interact);
nextBtn.addEventListener("click", advanceDialogue);

// Tap directo sobre objetos/portales cercanos en el canvas
canvas.addEventListener("click", (e) => {
    tryPlayMusic();
    if (!state.started || state.activeDialogue || state.transition.active) return;
    if (!endingOverlay.classList.contains("hidden")) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const scene = currentScene();

    if (scene.next && Math.abs(clickX - scene.next.portalX) < 85 && Math.abs(state.playerX - scene.next.portalX) < 165) {
        goToScene(scene.next.target, "next");
        return;
    }
    if (scene.prev && Math.abs(clickX - scene.prev.portalX) < 85 && Math.abs(state.playerX - scene.prev.portalX) < 165) {
        goToScene(scene.prev.target, "prev");
        return;
    }

    const near = getNearbyInteractable();
    if (near && Math.abs(clickX - near.x) < 105) {
        interact();
    }
});

// Controles de teclado en PC
window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    keys[key] = true;

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        e.preventDefault();
    }

    if (!state.started) {
        if (key === "arrowleft" || key === "a") {
            state.highlightedChar = "leandro";
            updateCharacterSelectionUI();
        } else if (key === "arrowright" || key === "d") {
            state.highlightedChar = "joseline";
            updateCharacterSelectionUI();
        } else if (key === "enter" || key === " ") {
            startGame(state.highlightedChar);
        }
        return;
    }

    if (key === " " || key === "e" || key === "enter") {
        interact();
    }
});

window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    Object.keys(keys).forEach((k) => {
        keys[k] = false;
    });
    clearMovementInputs();
});

function update() {
    state.hollinPhase += 0.14;

    // Transición suave basada en tiempo entre escenas (nunca queda bloqueada)
    if (state.transition.active) {
        const halfDuration = 160;
        const elapsed = performance.now() - state.transition.startedAt;
        if (state.transition.phase === "out") {
            state.transition.alpha = Math.min(1, elapsed / halfDuration);
            if (elapsed >= halfDuration) {
                applySceneArrival(state.transition.targetScene, state.transition.via);
                state.transition.phase = "in";
                state.transition.startedAt = performance.now();
                state.transition.alpha = 1;
            }
        } else {
            state.transition.alpha = Math.max(0, 1 - elapsed / halfDuration);
            if (elapsed >= halfDuration) {
                finishSceneTransition();
            }
        }
    }

    const scene = currentScene();

    state.isMoving = false;
    if (
        state.started &&
        !state.activeDialogue &&
        !state.transition.active &&
        endingOverlay.classList.contains("hidden")
    ) {
        const speedX = 4.5;
        const speedY = 3.2;

        if (keys["arrowright"] || keys["d"] || touchState.right) {
            state.playerX = Math.min(scene.maxX, state.playerX + speedX);
            state.facing = 1;
            state.isMoving = true;
        }
        if (keys["arrowleft"] || keys["a"] || touchState.left) {
            state.playerX = Math.max(scene.minX, state.playerX - speedX);
            state.facing = -1;
            state.isMoving = true;
        }
        if (keys["arrowup"] || keys["w"] || touchState.up) {
            state.playerY = Math.max(scene.minY, state.playerY - speedY);
            state.isMoving = true;
        }
        if (keys["arrowdown"] || keys["s"] || touchState.down) {
            state.playerY = Math.min(scene.maxY, state.playerY + speedY);
            state.isMoving = true;
        }
    }

    if (state.isMoving) {
        state.walkPhase += 0.22;
    } else {
        state.walkPhase = 0;
    }

    // Actualizar botón de acción y pulso en navegación
    const near = state.started ? getNearbyInteractable() : null;
    btnAction.style.opacity = near ? "1" : "0.52";
    if (!near) {
        btnAction.textContent = "Explorar";
    } else if (near.type === "ramo") {
        btnAction.textContent = "Tomar Ramo";
    } else if (near.type === "totoro") {
        btnAction.textContent = "Recoger Totoro";
    } else if (near.type === "hollin") {
        btnAction.textContent = "Ver Hollín";
    } else if (near.type === "partner") {
        btnAction.textContent = "Hablar ♡";
    } else if (near.type === "next" && scene.next) {
        btnAction.textContent = `Ir a ${scene.next.label} ▶`;
    } else if (near.type === "prev" && scene.prev) {
        btnAction.textContent = `◀ Volver a ${scene.prev.label}`;
    }

    nextSceneBtn.classList.toggle("pulse", Boolean(near && near.type === "next"));
    prevSceneBtn.classList.toggle("pulse", Boolean(near && near.type === "prev"));

    // Partículas ambientales
    state.petals.forEach((p) => {
        p.x += p.speedX + (state.accepted ? -0.45 : 0);
        p.y += p.speedY;
        if (p.y > canvas.height || p.x < -20) {
            p.x = Math.random() * (canvas.width + 140);
            p.y = -15;
        }
    });
}

function drawShadow(centerX, footY, width, scale = 1) {
    ctx.save();
    ctx.fillStyle = "rgba(18, 12, 24, 0.34)";
    ctx.beginPath();
    ctx.ellipse(centerX, footY + 2, width * 0.34 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawSprite(img, centerX, footY, targetHeight, flipHorizontal = false, withShadow = true) {
    if (!isDrawableReady(img)) return;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const ratio = w / h;
    const drawHeight = targetHeight;
    const drawWidth = drawHeight * ratio;
    const drawX = centerX - drawWidth / 2;
    const drawY = footY - drawHeight;

    if (withShadow) {
        drawShadow(centerX, footY, drawWidth);
    }

    ctx.save();
    if (flipHorizontal) {
        ctx.translate(centerX, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -drawWidth / 2, drawY, drawWidth, drawHeight);
    } else {
        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    }
    ctx.restore();
}

function drawHollin(hollinCfg) {
    const img = assets.hollin;
    if (!isDrawableReady(img)) return;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const ratio = w / h;
    const baseHeight = hollinCfg.height;
    const baseWidth = baseHeight * ratio;

    const jump = Math.abs(Math.sin(state.hollinPhase));
    const jumpOffset = jump * 24;
    const squash = jump < 0.16 ? 1.07 : 1 - jump * 0.05;
    const stretch = jump < 0.16 ? 0.92 : 1 + jump * 0.06;

    const drawWidth = baseWidth * squash;
    const drawHeight = baseHeight * stretch;
    const drawX = hollinCfg.x - drawWidth / 2;
    const drawY = hollinCfg.y - jumpOffset - drawHeight;

    drawShadow(hollinCfg.x, hollinCfg.y, baseWidth, 1 - jump * 0.25);
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
}

function drawRoundedRect(x, y, width, height, radius) {
    if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, radius);
        return;
    }
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawPortalMarker(x, y, label, direction) {
    const pulse = Math.sin(Date.now() * 0.005) * 4;
    ctx.save();
    ctx.fillStyle = "rgba(255, 212, 153, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 34 + pulse * 0.6, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 212, 153, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "rgba(20, 16, 24, 0.84)";
    const pillW = 108;
    const pillH = 26;
    const pillX = x - pillW / 2;
    const pillY = y - 58 + pulse * 0.5;
    drawRoundedRect(pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.strokeStyle = "#f4be7a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#ffd499";
    ctx.font = "bold 13px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(direction === "next" ? `${label} ▶` : `◀ ${label}`, x, pillY + pillH / 2 + 1);
    ctx.restore();
}

function drawHeldFlower(ownerX, footY, ownerFacing, charHeight) {
    if (!isDrawableReady(assets.ramo)) return;
    const ramoH = 54;
    const ramoW = ramoH * ((assets.ramo.naturalWidth || assets.ramo.width) / (assets.ramo.naturalHeight || assets.ramo.height));
    const offsetX = ownerFacing === 1 ? 30 : -30 - ramoW;
    ctx.drawImage(assets.ramo, ownerX + offsetX, footY - charHeight * 0.54, ramoW, ramoH);
}

function drawCarriedTotoro(ownerX, footY, ownerFacing, charHeight) {
    if (!isDrawableReady(assets.totoro)) return;
    const totoroH = 48;
    const totoroW = totoroH * ((assets.totoro.naturalWidth || assets.totoro.width) / (assets.totoro.naturalHeight || assets.totoro.height));
    const offsetX = ownerFacing === 1 ? -26 - totoroW * 0.6 : 26 - totoroW * 0.4;
    ctx.drawImage(assets.totoro, ownerX + offsetX, footY - charHeight * 0.72, totoroW, totoroH);
}

function draw() {
    const scene = currentScene();

    ctx.fillStyle = "#1c1622";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const bgImg = assets[scene.bgKey];
    if (isDrawableReady(bgImg)) {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
    }

    // Marcadores de portal dentro del escenario
    if (state.started) {
        if (scene.prev) {
            drawPortalMarker(scene.prev.portalX, scene.prev.portalY, scene.prev.label, "prev");
        }
        if (scene.next) {
            drawPortalMarker(scene.next.portalX, scene.next.portalY, scene.next.label, "next");
        }
    }

    // Lista de entidades ordenadas por profundidad (Y)
    const drawables = [];

    if (scene.ramo && state.player === "leandro" && !state.hasFlower && !state.accepted) {
        drawables.push({
            sortY: scene.ramo.y,
            render: () => {
                const floatY = Math.sin(Date.now() * 0.004) * 3;
                drawSprite(assets.ramo, scene.ramo.x, scene.ramo.y + floatY, scene.ramo.height, false, false);
            },
        });
    }

    if (scene.hollin) {
        drawables.push({
            sortY: scene.hollin.y,
            render: () => drawHollin(scene.hollin),
        });
    }

    if (scene.totoro && !state.hasTotoro) {
        drawables.push({
            sortY: scene.totoro.y,
            render: () => drawSprite(assets.totoro, scene.totoro.x, scene.totoro.y, scene.totoro.height, false, true),
        });
    }

    if (scene.partnerX) {
        drawables.push({
            sortY: scene.partnerY,
            render: () => {
                const partnerKey = getPartnerKey();
                const partnerMeta = CHARACTER_META[partnerKey];
                const partnerFacing = -1;
                const flipPartner = partnerFacing !== partnerMeta.baseFacing;
                drawSprite(assets[partnerKey], scene.partnerX, scene.partnerY, scene.charHeight, flipPartner, true);

                if (state.player === "joseline" && !state.accepted) {
                    drawHeldFlower(scene.partnerX, scene.partnerY, partnerFacing, scene.charHeight);
                }

                if (state.accepted && state.player === "leandro") {
                    drawHeldFlower(scene.partnerX, scene.partnerY, partnerFacing, scene.charHeight);
                }
            },
        });
    }

    if (state.started) {
        drawables.push({
            sortY: state.playerY,
            render: () => {
                const playerMeta = CHARACTER_META[state.player];
                const flipPlayer = state.facing !== playerMeta.baseFacing;
                const bobY = state.isMoving ? Math.abs(Math.sin(state.walkPhase)) * 4 : 0;

                if (state.hasTotoro) {
                    drawCarriedTotoro(state.playerX, state.playerY - bobY, state.facing, scene.charHeight);
                }

                drawSprite(assets[state.player], state.playerX, state.playerY - bobY, scene.charHeight, flipPlayer, true);

                if (state.player === "leandro" && state.hasFlower && !state.accepted) {
                    drawHeldFlower(state.playerX, state.playerY - bobY, state.facing, scene.charHeight);
                }

                if (state.accepted && state.player === "joseline") {
                    drawHeldFlower(state.playerX, state.playerY - bobY, state.facing, scene.charHeight);
                }
            },
        });
    }

    drawables.sort((a, b) => a.sortY - b.sortY);
    drawables.forEach((item) => item.render());

    if (state.accepted && scene.partnerX) {
        ctx.save();
        ctx.fillStyle = "#ff8fb1";
        ctx.font = "bold 24px Courier New";
        ctx.textAlign = "center";
        ctx.fillText(
            "♡",
            (state.playerX + scene.partnerX) / 2,
            Math.min(state.playerY, scene.partnerY) - scene.charHeight - 22
        );
        ctx.restore();
    }

    // Indicador de interacción cercano
    if (state.started) {
        const near = getNearbyInteractable();
        if (near && !state.activeDialogue && !state.transition.active) {
            const bounce = Math.sin(Date.now() * 0.008) * 4;
            ctx.save();
            ctx.fillStyle = "#ffd499";
            ctx.font = "bold 20px Courier New";
            ctx.textAlign = "center";
            ctx.fillText("▼", near.x, near.topY + bounce);
            ctx.restore();
        }
    }

    // Partículas Ghibli
    state.petals.forEach((p) => {
        if (state.accepted || scene.particleStyle === "sakura") {
            ctx.fillStyle = "rgba(255, 182, 203, 0.8)";
        } else if (scene.particleStyle === "golden") {
            ctx.fillStyle = "rgba(255, 224, 150, 0.55)";
        } else {
            ctx.fillStyle = "rgba(255, 218, 165, 0.62)";
        }
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size * 0.7));
    });

    // Cortina de transición entre escenas
    if (state.transition.active && state.transition.alpha > 0.005) {
        ctx.save();
        ctx.fillStyle = `rgba(18, 13, 22, ${state.transition.alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
    }
}

function loop() {
    requestAnimationFrame(loop);
    try {
        update();
        draw();
    } catch (err) {
        console.error("Error en el bucle del juego:", err);
        if (state.transition.active) {
            finishSceneTransition();
        }
    }
}

requestAnimationFrame(loop);
