const botCanvas = document.getElementById("bot-board");
const botCtx = botCanvas.getContext("2d");

const botHoldCanvas = document.getElementById("bot-hold");
const botHoldCtx = botHoldCanvas.getContext("2d");

const botNextCanvas = document.getElementById("bot-next");
const botNextCtx = botNextCanvas.getContext("2d");

// Canvas Setup
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

const holdCanvas = document.getElementById("hold");
const holdCtx = holdCanvas.getContext("2d");

const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

// VS Bot State



let botCurrentPiece = null;
let botHeldPiece = null;
let botNextQueue = [];

let botLines = 0;
let botCombo = -1;
let botPiecesPlaced = 0;

let playerAttack = 0;
let botAttack = 0;

let playerIncoming = 0;
let botIncoming = 0;
// Garbage System Configuration

const GARBAGE_COLOR = "#64748b";

const MAX_GARBAGE_PER_TURN = 8;

// Battle Attack Configuration

const LINE_ATTACK = [0, 0, 1, 2, 4];

const SPIN_ATTACK = [0, 2, 4, 6, 8];

const B2B_ATTACK_BONUS = 1;

const PERFECT_CLEAR_ATTACK = 6;

const MAX_COMBO_ATTACK = 5;

let playerWins = 0;
let botWins = 0;
let battleRound = 1;

// Battle Match Configuration

let selectedMatchFormat = 3;

let BATTLE_WINS_REQUIRED = 2;

const BATTLE_ROUND_DELAY = 3;

let battleMatchOver = false;

let battleRoundTimer = null;

let battleRoundWinner = null;
// Battle Records Configuration

const BATTLE_RECORDS_KEY =
    "tetris4w_battle_records";

let battleRecordSaved = false;

let battleRecords = loadBattleRecords();
// Bot Engine State

let botBag = [];
let botInterval = null;
let botGameOver = false;
let botBackToBack = -1;
let botCanHold = true;

// Bot Evaluation Weights

const BOT_WEIGHTS = {
    lines: 12,
    holes: -18,
    aggregateHeight: -0.6,
    bumpiness: -0.8,
    maxHeight: -1.5,
    combo: 4,
    perfectClear: 50,
    danger: -8
};

// Game Configuration
const COLS = 4;
const ROWS = 26;
const BLOCK_SIZE = 24;
const NEXT_COUNT = 5;
const PREVIEW_SIZE = 20;

let botBoard = Array.from(
    { length: ROWS },
    () => Array(COLS).fill(0)
);
// Movement Configuration
let DAS = 100;
let ARR = 20;
let SOFT_DROP_INTERVAL = 30;
// Lock Delay Configuration
let LOCK_DELAY = 500;
const MAX_LOCK_RESETS = 15;
// Visual Effects Configuration
let effectsEnabled = true;

const LINE_FLASH_DURATION = 180;
const HARD_DROP_DURATION = 200;
const FLOATING_SCORE_DURATION = 800;
// Audio Configuration
let soundEnabled = true;
let soundVolume = 0.25;
let audioContext = null;

canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

// Game Board
let board = Array.from(
    { length: ROWS },
    () => Array(COLS).fill(0)
);


// SRS Tetromino Shapes
const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],

    O: [
        [1, 1],
        [1, 1]
    ],

    T: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],

    S: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0]
    ],

    Z: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0]
    ],

    J: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],

    L: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0]
    ]
};


// SRS Kick Table for J, L, S, T, Z
const JLSTZ_KICKS = {
    "0>1": [[0,0], [-1,0], [-1,1], [0,-2], [-1,-2]],
    "1>0": [[0,0], [1,0], [1,-1], [0,2], [1,2]],

    "1>2": [[0,0], [1,0], [1,-1], [0,2], [1,2]],
    "2>1": [[0,0], [-1,0], [-1,1], [0,-2], [-1,-2]],

    "2>3": [[0,0], [1,0], [1,1], [0,-2], [1,-2]],
    "3>2": [[0,0], [-1,0], [-1,-1], [0,2], [-1,2]],

    "3>0": [[0,0], [-1,0], [-1,-1], [0,2], [-1,2]],
    "0>3": [[0,0], [1,0], [1,1], [0,-2], [1,-2]]
};

// SRS Kick Table for I Piece
const I_KICKS = {
    "0>1": [[0,0], [-2,0], [1,0], [-2,-1], [1,2]],
    "1>0": [[0,0], [2,0], [-1,0], [2,1], [-1,-2]],

    "1>2": [[0,0], [-1,0], [2,0], [-1,2], [2,-1]],
    "2>1": [[0,0], [1,0], [-2,0], [1,-2], [-2,1]],

    "2>3": [[0,0], [2,0], [-1,0], [2,1], [-1,-2]],
    "3>2": [[0,0], [-2,0], [1,0], [-2,-1], [1,2]],

    "3>0": [[0,0], [1,0], [-2,0], [1,-2], [-2,1]],
    "0>3": [[0,0], [-1,0], [2,0], [-1,2], [2,-1]]
};

// Custom 180-degree wall kicks

const ROTATION_180_KICKS = [
    [0, 0],
    [0, 1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [0, -1],
    [2, 0],
    [-2, 0],
    [0, 2]
];

// Tetromino Colors
const COLORS = {
    I: "#00d9ff",
    O: "#ffdc00",
    T: "#a855f7",
    S: "#22c55e",
    Z: "#ef4444",
    J: "#3b82f6",
    L: "#f97316"
};

// Scoring Configuration
// Advanced Scoring System

const LINE_POINTS = [0, 100, 300, 500, 800];

const SPIN_POINTS = [400, 800, 1200, 1600, 2000];

const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];

const COMBO_MULTIPLIER = 50;

const B2B_MULTIPLIER = 1.5;

let backToBack = -1;

// Game State
let currentPiece = null;
let gameRunning = false;
// Starting Countdown State

const START_COUNTDOWN_SECONDS = 3;

let countdownTimer = null;

let isCountingDown = false;

let countdownValue = 0;
let gameInterval = null;
let dropSpeed = 800;

let score = 0;
let highScore = 0;
let level = 1;
let lines = 0;

let piecesPlaced = 0;
let gameStartTime = 0;
let pauseStartTime = 0;
let totalPausedTime = 0;

let isGameOver = false;
let isPaused = false;

// Visual Effects State
let lineFlashes = [];
let hardDropEffects = [];
let floatingScores = [];
let animationFrame = null;

// Advanced Game State
let bag = [];
let nextQueue = [];
let heldPiece = null;
let canHold = true;
// Lock Delay State
let lockTimeout = null;
let lockResets = 0;
// Keyboard Movement State
let dasTimeout = null;
let arrInterval = null;
let softDropInterval = null;

let activeDirection = null;

let combo = -1;
let lastActionWasRotation = false;

let blitzBestScore = 0;
let blitzLastWarningSecond = null;

let comboBestRecord = 0;

try {

    comboBestRecord = Number(
        localStorage.getItem("tetris4wBestCombo")
    ) || 0;

} catch (error) {

    comboBestRecord = 0;

}

try {
    blitzBestScore = Number(
        localStorage.getItem("tetris4wBlitzBestScore")
    ) || 0;
} catch (error) {
    blitzBestScore = 0;
}

let sprintBestTime = 0;

try {
    sprintBestTime = Number(
        localStorage.getItem("tetris4wSprintBestTime")
    ) || 0;
} catch (error) {
    sprintBestTime = 0;
}

const SPIN_NAMES = {
    T: "T-SPIN",
    Z: "Z-SPIN",
    S: "S-SPIN",
    J: "J-SPIN",
    L: "L-SPIN",
    I: "I-SPIN"
};
// Default Game Settings
const DEFAULT_SETTINGS = {
    das: 100,
    arr: 20,
    softDrop: 30,
    lockDelay: 500,
    volume: 25,
    sound: true,
    ghost: true,
    ghostColor: true,
    effects: true,

    keys: {
        left: "ArrowLeft",
        right: "ArrowRight",
        softDrop: "ArrowDown",
        rotateCW: "ArrowUp",
        rotateCCW: "KeyZ",
        rotate180: "KeyA",
        hardDrop: "Space",
        hold: "KeyC",
        pause: "KeyP",
        restart: "KeyR",
        mainMenu: "Escape"
    }
};

let settings = JSON.parse(
    JSON.stringify(DEFAULT_SETTINGS)
);

let ghostEnabled = true;
let ghostColorEnabled = true;
let settingsOpen = false;
let resumeAfterSettings = false;
let listeningAction = null;
let draftKeys = {};

let currentMode = "marathon";

const GAME_MODES = {
    marathon: {
        name: "MARATHON",
        color: "#a78bfa",
        targetLines: null,
        timeLimit: null,
        fixedGravity: false,
        comboChallenge: false
    },

    sprint: {
        name: "100-LINE SPRINT",
        color: "#22d3ee",
        targetLines: 100,
        timeLimit: null,
        fixedGravity: true,
        comboChallenge: false
    },

    blitz: {
        name: "120-SECOND BLITZ",
        color: "#facc15",
        targetLines: null,
        timeLimit: 120,
        fixedGravity: false,
        comboChallenge: false
    },

    combo: {
        name: "COMBO CHALLENGE",
        color: "#fb923c",
        targetLines: null,
        timeLimit: null,
        fixedGravity: true,
        comboChallenge: true
    },

    bot: {
    name: "VS BOT",
    color: "#ef4444",
    targetLines: null,
    timeLimit: null,
    fixedGravity: true,
    comboChallenge: false
    }
};

// Bot Difficulty Configuration

const BOT_DIFFICULTIES = {

    easy: {
        name: "Easy",
        pps: 0.6,
        lookahead: 0,
        mistakeRate: 0.35,
        useHold: false,
        searchWidth: 1,
        attackWeight: 0.5,
        survivalWeight: 0.8,
        comboWeight: 0.5
    },

    normal: {
        name: "Normal",
        pps: 1.2,
        lookahead: 1,
        mistakeRate: 0.18,
        useHold: true,
        searchWidth: 2,
        attackWeight: 0.8,
        survivalWeight: 1.0,
        comboWeight: 0.8
    },

    hard: {
        name: "Hard",
        pps: 2,
        lookahead: 2,
        mistakeRate: 0.06,
        useHold: true,
        searchWidth: 3,
        attackWeight: 1.0,
        survivalWeight: 1.2,
        comboWeight: 1.2
    },

    expert: {
        name: "Expert",
        pps: 3,
        lookahead: 3,
        mistakeRate: 0.01,
        useHold: true,
        searchWidth: 3,
        attackWeight: 1.4,
        survivalWeight: 1.4,
        comboWeight: 1.5
    },

    master: {
        name: "Master",
        pps: 7,
        lookahead: 4,
        mistakeRate: 0,
        useHold: true,
        searchWidth: 2,
        attackWeight: 1.8,
        survivalWeight: 1.6,
        comboWeight: 2.0
    },

    impossible: {
        name: "Impossible",
        pps: 10,
        lookahead: 5,
        mistakeRate: 0,
        useHold: true,
        searchWidth: 2,
        attackWeight: 2.2,
        survivalWeight: 2.0,
        comboWeight: 2.5
    }
};

let selectedBotDifficulty = "normal";

// Match Format Selection

document.querySelectorAll(".format-btn")
    .forEach(button => {

        button.addEventListener("click", () => {

            selectedMatchFormat = Number(
                button.dataset.format
            );

            BATTLE_WINS_REQUIRED = Math.ceil(
                selectedMatchFormat / 2
            );

            document.querySelectorAll(".format-btn")
                .forEach(btn => {

                    btn.classList.toggle(
                        "selected",
                        btn === button
                    );
                });

            document.getElementById("match-format-info")
                .textContent =
                    `First to ${BATTLE_WINS_REQUIRED} ${
                        BATTLE_WINS_REQUIRED === 1
                            ? "win"
                            : "wins"
                    }`;

            document.getElementById("battle-format")
                .textContent =
                    `BEST OF ${selectedMatchFormat}`;
        });
    });
// Bot Lookahead Configuration

const BOT_LOOKAHEAD_DISCOUNT = 0.75;

const BOT_HOLD_PENALTY = 0.5;

const BOT_TOP_OUT_PENALTY = -10000;

let modeTimer = null;
let modeStartTime = 0;
let modeElapsedTime = 0;
let modeRemainingTime = 0;

let modeCompleted = false;
let modeEndReason = "";

let comboChallengeStarted = false;
let highestCombo = 0;


const pressedKeys = new Set();

// Load High Score
try {
    highScore = Number(
        localStorage.getItem("tetris4wHighScore")
    ) || 0;
} catch (error) {
    highScore = 0;
}


// Safe Audio Initialization
function initAudio() {
    if (!soundEnabled) return;

    try {
        if (!audioContext) {

            const AudioContextClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContextClass) return;

            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(() => {});
        }

    } catch (error) {
        console.warn("Audio is unavailable.", error);
    }
}

// Generate Sound
function playTone(
    frequency,
    duration = 0.1,
    type = "square",
    volume = 0.5,
    delay = 0
) {
    if (!soundEnabled || !audioContext || soundVolume <= 0) {
        return;
    }

    if (audioContext.state !== "running") return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const startTime =
        audioContext.currentTime + delay;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency,
        startTime
    );

    gain.gain.setValueAtTime(
        Math.max(0.0001, volume * soundVolume),
        startTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);

    oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
    };
}

// Game Sound Effects
function playSound(action) {
    if (!soundEnabled) return;

    switch (action) {

        case "move":
            playTone(180, 0.035, "triangle", 0.2);
            break;

        case "rotate":
            playTone(440, 0.06, "square", 0.2);
            break;

        case "softDrop":
            playTone(120, 0.025, "triangle", 0.1);
            break;

        case "hardDrop":
            playTone(90, 0.12, "triangle", 0.8);
            playTone(50, 0.15, "sine", 0.5);
            break;

        case "lock":
            playTone(140, 0.05, "triangle", 0.3);
            break;

        case "hold":
            playTone(350, 0.07, "sine", 0.5);
            playTone(550, 0.09, "sine", 0.4, 0.06);
            break;

        case "single":
            playTone(523, 0.12, "triangle", 0.5);
            break;

        case "double":
            playTone(523, 0.12, "triangle", 0.5);
            playTone(659, 0.15, "triangle", 0.5, 0.08);
            break;

        case "triple":
            [523, 659, 784].forEach((note, i) => {
                playTone(
                    note, 0.15, "triangle", 0.5, i * 0.07
                );
            });
            break;

        case "tetris":
            [523, 659, 784, 1047].forEach((note, i) => {
                playTone(
                    note, 0.2, "triangle", 0.6, i * 0.08
                );
            });
            break;

        case "levelUp":
            [392, 523, 659, 784, 1047].forEach((note, i) => {
                playTone(
                    note, 0.18, "triangle", 0.5, i * 0.09
                );
            });
            break;

        case "gameOver":
            [440, 349, 262, 130].forEach((note, i) => {
                playTone(
                    note, 0.25, "triangle", 0.6, i * 0.15
                );
            });
            break;

        case "start":
            [262, 392, 523].forEach((note, i) => {
                playTone(
                    note, 0.15, "triangle", 0.5, i * 0.1
                );
            });
            break;

        case "pause":
            playTone(300, 0.1, "sine", 0.4);
            break;

        case "resume":
            playTone(600, 0.1, "sine", 0.4);
            break;
        case "spin":

            playTone(440, 0.10, "triangle", 0.6);
            playTone(660, 0.12, "triangle", 0.5, 0.08);
            playTone(880, 0.18, "sine", 0.5, 0.16);

            break;

        case "perfectClear":

            playTone(523.25, 0.15, "triangle", 0.6);
            playTone(659.25, 0.15, "triangle", 0.6, 0.10);
            playTone(783.99, 0.15, "triangle", 0.6, 0.20);
            playTone(1046.50, 0.35, "triangle", 0.7, 0.30);

            break;
    }
}

function playComboSound(comboCount) {
    if (!soundEnabled || comboCount < 1) return;

    const pitch = Math.min(comboCount - 1, 24);

    const frequency =
        330 * Math.pow(2, pitch / 12);

    playTone(
        frequency,
        0.12,
        "triangle",
        0.6
    );

    playTone(
        frequency * 1.5,
        0.15,
        "sine",
        0.45,
        0.06
    );

    if (comboCount >= 5) {
        playTone(
            frequency * 2,
            0.18,
            "triangle",
            0.35,
            0.12
        );
    }

    if (comboCount >= 10) {
        playTone(
            frequency * 2.5,
            0.22,
            "sine",
            0.3,
            0.18
        );
    }
}

function updatePPS() {
    const ppsElement = document.getElementById("pps");

    if (!ppsElement) return;

    if (piecesPlaced === 0 || gameStartTime === 0) {
        ppsElement.textContent = "0.00";
        return;
    }

    const now = isPaused
        ? pauseStartTime
        : performance.now();

    const elapsedSeconds =
        (now - gameStartTime - totalPausedTime) / 1000;

    const pps = elapsedSeconds > 0
        ? piecesPlaced / elapsedSeconds
        : 0;

    ppsElement.textContent = pps.toFixed(2);
}

// Update Statistics
function updateStats() {

    document.getElementById("score").textContent =
        score.toLocaleString();

    const displayedHighScore =
        currentMode === "blitz"
            ? blitzBestScore
            : highScore;

    document.getElementById("high-score").textContent =
        displayedHighScore.toLocaleString();

    document.getElementById("level").textContent =
        level;

    document.getElementById("lines").textContent =
        lines;
}

// Add Score
function addScore(points) {
    score += points;

    if (currentMode === "marathon" && score > highScore) {
        highScore = score;

        try {
            localStorage.setItem(
                "tetris4wHighScore",
                highScore
            );
        } catch (error) {
            // Continue if storage is unavailable
        }
    }

    updateStats();
}

// 7-Bag Randomizer
function refillBag() {
    bag = Object.keys(SHAPES);

    for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [bag[i], bag[j]] = [bag[j], bag[i]];
    }
}

// Get Piece from Bag
function getRandomType() {
    if (bag.length === 0) {
        refillBag();
    }

    return bag.pop();
}
// Bot 7-Bag Randomizer

function refillBotBag() {

    botBag = Object.keys(SHAPES);

    for (let i = botBag.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [botBag[i], botBag[j]] =
            [botBag[j], botBag[i]];
    }
}


function getBotRandomType() {

    if (botBag.length === 0) {
        refillBotBag();
    }

    return botBag.pop();
}


function fillBotNextQueue() {

    while (botNextQueue.length < NEXT_COUNT) {

        botNextQueue.push(getBotRandomType());

    }
}

// Fill Next Piece Queue
function fillNextQueue() {
    while (nextQueue.length < NEXT_COUNT) {
        nextQueue.push(getRandomType());
    }
}


// Create Tetromino
function createPiece(type) {
    const shape = SHAPES[type].map(row => [...row]);

    return {
        type: type,
        shape: shape,
        color: COLORS[type],

        x: Math.floor(
            (COLS - shape[0].length) / 2
        ),

        y: 0,
        rotation: 0
    };
}


// Draw Individual Block
function drawBlock(x, y, color) {
    ctx.fillStyle = color;

    ctx.fillRect(
        x * BLOCK_SIZE + 1,
        y * BLOCK_SIZE + 1,
        BLOCK_SIZE - 2,
        BLOCK_SIZE - 2
    );
}

// Draw Game Board
function drawBoard() {
    ctx.fillStyle = "#080c14";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {

            const color = board[row][col]
                ? board[row][col]
                : "#171e2b";

            drawBlock(col, row, color);
        }
    }
}

function drawBotBlock(x, y, color) {

    botCtx.fillStyle = color;

    botCtx.fillRect(
        x * BLOCK_SIZE + 1,
        y * BLOCK_SIZE + 1,
        BLOCK_SIZE - 2,
        BLOCK_SIZE - 2
    );
}


function drawBotBoard() {

    botCtx.fillStyle = "#080c14";

    botCtx.fillRect(
        0,
        0,
        botCanvas.width,
        botCanvas.height
    );

    for (let row = 0; row < ROWS; row++) {

        for (let col = 0; col < COLS; col++) {

            drawBotBlock(
                col,
                row,
                botBoard[row][col] || "#171e2b"
            );

        }
    }
}


function drawBotPiece() {

    if (!botCurrentPiece) return;

    botCurrentPiece.shape.forEach((row, y) => {

        row.forEach((value, x) => {

            if (value) {

                drawBotBlock(
                    botCurrentPiece.x + x,
                    botCurrentPiece.y + y,
                    botCurrentPiece.color
                );

            }

        });

    });
}


function drawBotHold() {

    botHoldCtx.clearRect(
        0,
        0,
        botHoldCanvas.width,
        botHoldCanvas.height
    );

    drawPreviewPiece(
        botHoldCtx,
        botHeldPiece,
        botHoldCanvas.width,
        botHoldCanvas.height
    );
}


function drawBotNextQueue() {

    botNextCtx.clearRect(
        0,
        0,
        botNextCanvas.width,
        botNextCanvas.height
    );

    const slotHeight =
        botNextCanvas.height / NEXT_COUNT;

    botNextQueue.slice(0, NEXT_COUNT)
        .forEach((type, index) => {

            const offsetY = index * slotHeight;

            drawPreviewPiece(
                botNextCtx,
                type,
                botNextCanvas.width,
                slotHeight,
                offsetY
            );

            if (index < NEXT_COUNT - 1) {

                botNextCtx.fillStyle = "#293347";

                botNextCtx.fillRect(
                    8,
                    offsetY + slotHeight - 1,
                    botNextCanvas.width - 16,
                    1
                );

            }

        });
}


function renderBot() {

    if (currentMode !== "bot") return;

    drawBotBoard();
    drawBotPiece();
    drawBotHold();
    drawBotNextQueue();

    if (isCountingDown) {

        drawStartingCountdown(
            botCtx,
            botCanvas
        );
    }
}

// Create Garbage Indicator

function createGarbageIndicator(
    boardCanvas,
    indicatorId
) {

    if (!boardCanvas) return;

    if (
        document.getElementById(indicatorId)
    ) return;

    const wrapper =
        document.createElement("div");

    wrapper.className =
        "garbage-board-wrapper";

    boardCanvas.parentNode.insertBefore(
        wrapper,
        boardCanvas
    );

    wrapper.appendChild(boardCanvas);

    const indicator =
        document.createElement("div");

    indicator.id = indicatorId;

    indicator.className =
        "garbage-indicator";

indicator.hidden = currentMode !== "bot";

    indicator.innerHTML = `
        <div class="garbage-indicator-fill">

            <span class="garbage-indicator-count">
                0
            </span>

        </div>
    `;

    wrapper.appendChild(indicator);
}

// Update Garbage Indicator

function updateGarbageIndicator(
    indicatorId,
    incoming
) {

    const indicator =
        document.getElementById(indicatorId);

    if (!indicator) return;

    indicator.hidden =
        currentMode !== "bot";

    const fill = indicator.querySelector(
        ".garbage-indicator-fill"
    );

    const count = indicator.querySelector(
        ".garbage-indicator-count"
    );

    const percentage = Math.min(
        100,
        (Math.max(0, incoming) / ROWS) * 100
    );

    fill.style.height = `${percentage}%`;

    count.textContent = incoming;

    count.style.display =
        incoming > 0 ? "block" : "none";

    // Change color based on incoming garbage

    let color;

    if (incoming >= 12) {

        color = "#ef4444";

    } else if (incoming >= 6) {

        color = "#f97316";

    } else {

        color = "#eab308";
    }

    fill.style.background = color;

    count.style.color = color;

    // Display individual garbage segments

    fill.style.backgroundImage = `
        repeating-linear-gradient(
            to top,
            transparent 0,
            transparent calc(
                ${indicator.clientHeight / ROWS}px - 1px
            ),
            rgba(0, 0, 0, 0.35) calc(
                ${indicator.clientHeight / ROWS}px - 1px
            ),
            rgba(0, 0, 0, 0.35)
                ${indicator.clientHeight / ROWS}px
        )
    `;
}

function updateBattleStats() {

    if (currentMode !== "bot") return;

    const config =
        BOT_DIFFICULTIES[selectedBotDifficulty];

    document.getElementById("battle-difficulty")
        .textContent = `${config.name} BOT`;

    document.getElementById("battle-difficulty")
        .style.color = config.color;

    document.getElementById("battle-target-pps")
        .textContent = `${config.pps.toFixed(2)} PPS`;

    document.getElementById("player-wins")
        .textContent = playerWins;

    document.getElementById("bot-wins")
        .textContent = botWins;

const roundDisplay =
    document.getElementById("battle-round");

if (battleMatchOver) {

    roundDisplay.textContent =
        "MATCH COMPLETE";

} else if (battleRoundTimer === null) {

    roundDisplay.textContent =
        `ROUND ${battleRound}`;
}

    document.getElementById("player-battle-combo")
        .textContent = Math.max(0, combo);

    document.getElementById("bot-combo")
        .textContent = Math.max(0, botCombo);

    document.getElementById("bot-lines")
        .textContent = botLines;

    document.getElementById("player-attack")
        .textContent = playerAttack;

    document.getElementById("bot-attack")
        .textContent = botAttack;

    document.getElementById("player-incoming")
        .textContent = playerIncoming;

    document.getElementById("bot-incoming")
        .textContent = botIncoming;

    const elapsed = getActiveGameTime();

    const botPPS = elapsed > 0
        ? botPiecesPlaced / elapsed
        : 0;

    document.getElementById("bot-pps")
        .textContent = botPPS.toFixed(2);

            // Initialize garbage indicators

    createGarbageIndicator(
        canvas,
        "player-garbage-indicator"
    );

    createGarbageIndicator(
        botCanvas,
        "bot-garbage-indicator"
    );

    // Update incoming garbage indicators

    updateGarbageIndicator(
        "player-garbage-indicator",
        playerIncoming
    );

    updateGarbageIndicator(
        "bot-garbage-indicator",
        botIncoming
    );
}

// Draw Current Piece
function drawPiece() {
    if (!currentPiece) return;

    currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                drawBlock(
                    currentPiece.x + x,
                    currentPiece.y + y,
                    currentPiece.color
                );
            }
        });
    });
}

// Draw Ghost Piece
function drawGhostPiece() {
    if (!currentPiece || !ghostEnabled) return;

    let ghostY = currentPiece.y;

    while (
        isValidMove(
            currentPiece.shape,
            currentPiece.x,
            ghostY + 1
        )
    ) {
        ghostY++;
    }

    const ghostColor = ghostColorEnabled
        ? currentPiece.color
        : "#94a3b8";

    ctx.save();

    currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const drawX =
                    (currentPiece.x + x) * BLOCK_SIZE;

                const drawY =
                    (ghostY + y) * BLOCK_SIZE;

                // Ghost fill
                ctx.globalAlpha = 0.15;
                ctx.fillStyle = ghostColor;

                ctx.fillRect(
                    drawX + 2,
                    drawY + 2,
                    BLOCK_SIZE - 4,
                    BLOCK_SIZE - 4
                );

                // Ghost outline
                ctx.globalAlpha = 0.65;
                ctx.strokeStyle = ghostColor;
                ctx.lineWidth = 1.5;

                ctx.strokeRect(
                    drawX + 3,
                    drawY + 3,
                    BLOCK_SIZE - 6,
                    BLOCK_SIZE - 6
                );
            }
        });
    });

    ctx.restore();
}


// Draw Centered Preview Piece
function drawPreviewPiece(
    context,
    type,
    width,
    height,
    offsetY = 0
) {
    if (!type) return;

    const shape = SHAPES[type];
    const color = COLORS[type];

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                minX = Math.min(minX, x);
                minY = Math.min(minY, y);
                maxX = Math.max(maxX, x);
                maxY = Math.max(maxY, y);
            }
        });
    });

    const pieceWidth =
        (maxX - minX + 1) * PREVIEW_SIZE;

    const pieceHeight =
        (maxY - minY + 1) * PREVIEW_SIZE;

    const startX = (width - pieceWidth) / 2;

    const startY =
        offsetY + (height - pieceHeight) / 2;

    context.fillStyle = color;

    shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                context.fillRect(
                    startX + (x - minX) * PREVIEW_SIZE + 1,
                    startY + (y - minY) * PREVIEW_SIZE + 1,
                    PREVIEW_SIZE - 2,
                    PREVIEW_SIZE - 2
                );
            }
        });
    });
}


// Draw Hold Preview
function drawHold() {
    holdCtx.clearRect(
        0, 0,
        holdCanvas.width,
        holdCanvas.height
    );

    holdCtx.save();

    // Dim the piece if hold has already been used
    holdCtx.globalAlpha = canHold ? 1 : 0.35;

    drawPreviewPiece(
        holdCtx,
        heldPiece,
        holdCanvas.width,
        holdCanvas.height
    );

    holdCtx.restore();
}

// Draw Next Five Pieces
function drawNextQueue() {
    nextCtx.clearRect(
        0, 0,
        nextCanvas.width,
        nextCanvas.height
    );

    const slotHeight =
        nextCanvas.height / NEXT_COUNT;

    nextQueue.slice(0, NEXT_COUNT).forEach(
        (type, index) => {

            const offsetY = index * slotHeight;

            drawPreviewPiece(
                nextCtx,
                type,
                nextCanvas.width,
                slotHeight,
                offsetY
            );

            // Divider Between Pieces
            if (index < NEXT_COUNT - 1) {
                nextCtx.fillStyle = "#293347";

                nextCtx.fillRect(
                    8,
                    offsetY + slotHeight - 1,
                    nextCanvas.width - 16,
                    1
                );
            }
        }
    );
}


// Show Game Notification
function showNotification(message, color = "#ffffff") {
    if (!effectsEnabled) return;

    const notification = document.getElementById(
        "game-notification"
    );

    if (!notification) return;

    notification.textContent = message;
    notification.style.color = color;
    notification.style.whiteSpace = "pre-line";
    notification.style.textAlign = "center";

    notification.classList.remove("notification-active");

    void notification.offsetWidth;

    notification.classList.add("notification-active");
}

// Screen Shake
function shakeBoard() {
    if (!effectsEnabled) return;

    const gameBoard = document.getElementById("game-board");

    gameBoard.classList.remove("screen-shake");

    void gameBoard.offsetWidth;

    gameBoard.classList.add("screen-shake");
}

// Create Line Flash
function addLineFlash(row) {
    if (!effectsEnabled) return;

    lineFlashes.push({
        row: row,
        start: performance.now()
    });
    startAnimationLoop();
}

// Create Hard Drop Trail
function addHardDropEffect(piece, startY, endY) {
    if (!effectsEnabled || startY === endY) return;

    hardDropEffects.push({
        shape: piece.shape.map(row => [...row]),
        x: piece.x,
        startY: startY,
        endY: endY,
        color: piece.color,
        start: performance.now()
    });
    startAnimationLoop();
}

// Create Floating Score
function addFloatingScore(points, y) {
    // Floating score disabled
}

// Draw Visual Effects
function drawEffects() {
    if (!effectsEnabled) return;

    const now = performance.now();

    ctx.save();

    // Line Flash Effects
    lineFlashes = lineFlashes.filter(effect => {
        const progress =
            (now - effect.start) / LINE_FLASH_DURATION;

        if (progress >= 1) return false;

        ctx.globalAlpha = (1 - progress) * 0.9;
        ctx.fillStyle = "#ffffff";

        ctx.fillRect(
            0,
            effect.row * BLOCK_SIZE,
            canvas.width,
            BLOCK_SIZE
        );

        return true;
    });

    // Hard Drop Trail Effects
    hardDropEffects = hardDropEffects.filter(effect => {
        const progress =
            (now - effect.start) / HARD_DROP_DURATION;

        if (progress >= 1) return false;

        ctx.globalAlpha = (1 - progress) * 0.25;
        ctx.fillStyle = effect.color;

        effect.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (!value) return;

                ctx.fillRect(
                    (effect.x + x) * BLOCK_SIZE + 3,
                    (effect.startY + y) * BLOCK_SIZE,
                    BLOCK_SIZE - 6,
                    (effect.endY - effect.startY) * BLOCK_SIZE
                );
            });
        });

        return true;
    });

    // Floating Score Effects
    floatingScores = floatingScores.filter(effect => {
        const progress =
            (now - effect.start) / FLOATING_SCORE_DURATION;

        if (progress >= 1) return false;

        ctx.globalAlpha = 1 - progress;
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 15px Arial";
        ctx.textAlign = "center";

        ctx.shadowColor = "#62d8ed";
        ctx.shadowBlur = 8;

        ctx.fillText(
            effect.text,
            effect.x,
            effect.y - progress * 40
        );

        return true;
    });

    ctx.restore();
}

// Optimized Animation Loop
function startAnimationLoop() {
    if (animationFrame !== null) return;

    function animate() {
        animationFrame = null;

        render();

        if (
            effectsEnabled &&
            (
                lineFlashes.length > 0 ||
                hardDropEffects.length > 0 ||
                floatingScores.length > 0
            )
        ) {
            animationFrame = requestAnimationFrame(animate);
        }
    }

    animationFrame = requestAnimationFrame(animate);
}

// Reset Visual Effects
function resetEffects() {
    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }
    lineFlashes = [];
    hardDropEffects = [];
    floatingScores = [];

    const notification = document.getElementById(
        "game-notification"
    );

    notification.classList.remove("notification-active");
    notification.textContent = "";

    document.getElementById("game-board")
        .classList.remove("screen-shake");
}


// Draw Starting Countdown

function drawStartingCountdown(
    targetCtx,
    targetCanvas
) {

    if (!isCountingDown) return;

    targetCtx.save();

    targetCtx.fillStyle =
        "rgba(0, 0, 0, 0.45)";

    targetCtx.fillRect(
        0,
        0,
        targetCanvas.width,
        targetCanvas.height
    );

    targetCtx.font = "bold 48px Arial";

    targetCtx.fillStyle = "#ffffff";

    targetCtx.textAlign = "center";

    targetCtx.textBaseline = "middle";

    targetCtx.shadowColor = "#22d3ee";

    targetCtx.shadowBlur = 15;

    targetCtx.fillText(
        countdownValue,
        targetCanvas.width / 2,
        targetCanvas.height / 2
    );

    targetCtx.restore();
}

// Render Game
function render() {
    drawBoard();
    drawGhostPiece();
    drawPiece();

    drawEffects();

    drawHold();
    drawNextQueue();

    if (isCountingDown) {

    drawStartingCountdown(ctx, canvas);
}

    if (modeCompleted) {

        drawModeComplete();

    } else if (isGameOver) {

        drawGameOver();

    } else if (isPaused) {

        drawPaused();

    }  if (currentMode === "bot") {

            renderBot();

            updateBattleStats();
        }
}


// Collision Detection
function isValidMove(shape, offsetX, offsetY) {
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {

            if (shape[y][x]) {
                const newX = offsetX + x;
                const newY = offsetY + y;

                if (
                    newX < 0 ||
                    newX >= COLS ||
                    newY < 0 ||
                    newY >= ROWS
                ) {
                    return false;
                }

                if (board[newY][newX] !== 0) {
                    return false;
                }
            }
        }
    }

    return true;
}

// Bot Collision Detection

function isValidBotMove(
    shape,
    offsetX,
    offsetY,
    targetBoard = botBoard
) {

    for (let y = 0; y < shape.length; y++) {

        for (let x = 0; x < shape[y].length; x++) {

            if (!shape[y][x]) continue;

            const newX = offsetX + x;
            const newY = offsetY + y;

            if (
                newX < 0 ||
                newX >= COLS ||
                newY < 0 ||
                newY >= ROWS
            ) {
                return false;
            }

            if (targetBoard[newY][newX] !== 0) {
                return false;
            }
        }
    }

    return true;
}

// Spawn Bot Piece

function spawnBotPiece() {

    if (botGameOver) return;

    fillBotNextQueue();

    const type = botNextQueue.shift();

    botCurrentPiece = createPiece(type);

    fillBotNextQueue();

    botCanHold = true;

    if (!isValidBotMove(
        botCurrentPiece.shape,
        botCurrentPiece.x,
        botCurrentPiece.y
    )) {

        endBotGame();

        return;
    }
}

// Bot Hold System

function holdBotPiece() {

    if (
        !botCurrentPiece ||
        !botCanHold ||
        botGameOver ||
        !gameRunning ||
        isPaused
    ) return false;

    const currentType = botCurrentPiece.type;

    const nextType =
        botHeldPiece || botNextQueue[0];

    if (!nextType) return false;

    const replacement = createPiece(nextType);

    if (!isValidBotMove(
        replacement.shape,
        replacement.x,
        replacement.y,
        botBoard
    )) return false;

    if (!botHeldPiece) {

        botNextQueue.shift();

        fillBotNextQueue();
    }

    botHeldPiece = currentType;

    botCurrentPiece = replacement;

    botCanHold = false;

    renderBot();

    return true;
}

// Calculate Garbage Attack

function calculateAttack(
    cleared,
    spin,
    comboCount,
    b2bCount,
    perfectClear
) {

    if (cleared <= 0) return 0;

    let attack = spin
        ? SPIN_ATTACK[cleared] || 0
        : LINE_ATTACK[cleared] || 0;

    // Combo attack bonus

    const comboBonus = Math.min(
        MAX_COMBO_ATTACK,
        Math.floor(
            Math.max(0, comboCount) / 2
        )
    );

    attack += comboBonus;

    // Back-to-back attack bonus

    if (
        b2bCount >= 1 &&
        (cleared === 4 || spin)
    ) {

        attack += B2B_ATTACK_BONUS;
    }

    // Perfect clear attack bonus

    if (perfectClear) {

        attack += PERFECT_CLEAR_ATTACK;
    }

    return attack;
}

// Send Attack and Cancel Incoming Garbage

function sendBattleAttack(attacker, amount) {

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        isGameOver ||
        botGameOver ||
        !Number.isInteger(amount) ||
        amount <= 0
    ) return;

    let cancelled = 0;

    if (attacker === "player") {

        // Cancel player's incoming garbage

        cancelled = Math.min(
            playerIncoming,
            amount
        );

        playerIncoming -= cancelled;

        amount -= cancelled;

        // Send remaining attack to bot

        if (amount > 0) {

            playerAttack += amount;

            queueGarbage("bot", amount);
        }

    } else if (attacker === "bot") {

        // Cancel bot's incoming garbage

        cancelled = Math.min(
            botIncoming,
            amount
        );

        botIncoming -= cancelled;

        amount -= cancelled;

        // Send remaining attack to player

        if (amount > 0) {

            botAttack += amount;

            queueGarbage("player", amount);
        }

    } else {

        return;
    }

    updateBattleStats();
}

// Generate Garbage Lines
function generateGarbageLines(amount) {

    const garbageLines = [];

    const holeColumn = Math.floor(
        Math.random() * COLS
    );

    for (let i = 0; i < amount; i++) {

        const row = Array(COLS).fill(
            GARBAGE_COLOR
        );

        row[holeColumn] = 0;

        garbageLines.push(row);
    }

    return garbageLines;
}

// Insert Garbage Into Board

function insertGarbage(targetBoard, amount) {

    if (
        !Number.isInteger(amount) ||
        amount <= 0
    ) return true;

    if (amount > ROWS) return false;

    // Check for garbage overflow

    for (let i = 0; i < amount; i++) {

        if (
            targetBoard[i].some(
                cell => cell !== 0
            )
        ) {

            return false;
        }
    }

    const garbageLines =
        generateGarbageLines(amount);

    // Remove rows from the top

    targetBoard.splice(0, amount);

    // Add garbage rows at the bottom

    targetBoard.push(...garbageLines);

    return true;
}

// Queue Incoming Garbage

function queueGarbage(target, amount) {

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        isGameOver ||
        !Number.isInteger(amount) ||
        amount <= 0
    ) return;

    if (target === "player") {

        playerIncoming += amount;

    } else if (target === "bot") {

        botIncoming += amount;

    } else {

        return;
    }

    updateBattleStats();
}

// Process Player Incoming Garbage

function processPlayerGarbage() {

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        playerIncoming <= 0
    ) return true;

    const amount = Math.min(
        playerIncoming,
        MAX_GARBAGE_PER_TURN
    );

    playerIncoming -= amount;

    const success = insertGarbage(
        board,
        amount
    );

    updateBattleStats();

    if (!success) {

        gameOver();

        return false;
    }

    return true;
}


// Process Bot Incoming Garbage

function processBotGarbage() {

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        botIncoming <= 0
    ) return true;

    const amount = Math.min(
        botIncoming,
        MAX_GARBAGE_PER_TURN
    );

    botIncoming -= amount;

    const success = insertGarbage(
        botBoard,
        amount
    );

    updateBattleStats();

    if (!success) {

        endBotGame();

        return false;
    }

    return true;
}

// Bot Line Clearing
function clearBotLines() {

    let cleared = 0;

    botBoard = botBoard.filter(row => {

        if (row.every(cell => cell !== 0)) {

            cleared++;

            return false;
        }

        return true;
    });

    while (botBoard.length < ROWS) {

        botBoard.unshift(
            Array(COLS).fill(0)
        );
    }

    if (cleared > 0) {

        botLines += cleared;

        botCombo++;

        if (cleared === 4) {

            botBackToBack++;

        } else {

            botBackToBack = -1;
        }

    } else {

        botCombo = -1;
    }

    // Generate bot battle attack

    if (
        currentMode === "bot" &&
        cleared > 0
    ) {

        const perfectClear = botBoard.every(
            row => row.every(
                cell => cell === 0
            )
        );

        const attack = calculateAttack(
            cleared,
            null,
            botCombo,
            botBackToBack,
            perfectClear
        );

        sendBattleAttack(
            "bot",
            attack
        );
    }

    return cleared;
}

// Lock Bot Piece

function lockBotPiece() {

    if (
        !botCurrentPiece ||
        botGameOver ||
        !gameRunning ||
        isPaused
    ) return;

    botCurrentPiece.shape.forEach((row, y) => {

        row.forEach((value, x) => {

            if (value) {

                botBoard[
                    botCurrentPiece.y + y
                ][
                    botCurrentPiece.x + x
                ] = botCurrentPiece.color;

            }

        });

    });

    botPiecesPlaced++;

    const cleared = clearBotLines();

    // Garbage rises only when no lines are cleared

    if (cleared === 0) {

        if (!processBotGarbage()) {

            return;
        }
    }

    spawnBotPiece();

    renderBot();

    updateBattleStats();
}


// Simulate Bot Placement

function simulateBotPlacement(
    shape,
    offsetX,
    offsetY,
    sourceBoard = botBoard
) {

    let simulatedBoard =
        sourceBoard.map(row => [...row]);

    shape.forEach((row, y) => {

        row.forEach((value, x) => {

            if (value) {

                simulatedBoard[offsetY + y]
                    [offsetX + x] = 1;
            }
        });
    });

    let cleared = 0;

    simulatedBoard = simulatedBoard.filter(row => {

        if (row.every(cell => cell !== 0)) {

            cleared++;

            return false;
        }

        return true;
    });

    while (simulatedBoard.length < ROWS) {

        simulatedBoard.unshift(
            Array(COLS).fill(0)
        );
    }

    return {
        board: simulatedBoard,
        cleared: cleared
    };
}

// Analyze Bot Board

function analyzeBotBoard(targetBoard) {

    const heights = Array(COLS).fill(0);

    let holes = 0;
    let aggregateHeight = 0;
    let bumpiness = 0;

    for (let col = 0; col < COLS; col++) {

        let blockFound = false;

        for (let row = 0; row < ROWS; row++) {

            if (targetBoard[row][col] !== 0) {

                if (!blockFound) {

                    heights[col] = ROWS - row;

                    blockFound = true;
                }

            } else if (blockFound) {

                holes++;
            }
        }

        aggregateHeight += heights[col];
    }

    for (let col = 0; col < COLS - 1; col++) {

        bumpiness += Math.abs(
            heights[col] - heights[col + 1]
        );
    }

    const maxHeight = Math.max(...heights);

    const perfectClear = targetBoard.every(
        row => row.every(cell => cell === 0)
    );

    const danger = Math.max(
        0,
        maxHeight - (ROWS - 8)
    );

    return {
        heights,
        holes,
        aggregateHeight,
        bumpiness,
        maxHeight,
        perfectClear,
        danger
    };
}

// Evaluate Bot Placement

function evaluateBotPlacement(
    targetBoard,
    cleared,
    currentCombo = botCombo
) {

    const analysis = analyzeBotBoard(targetBoard);

    const nextCombo = cleared > 0
        ? currentCombo + 1
        : -1;

    let evaluation = 0;

    evaluation += cleared *
        BOT_WEIGHTS.lines;

    evaluation += analysis.holes *
        BOT_WEIGHTS.holes;

    evaluation += analysis.aggregateHeight *
        BOT_WEIGHTS.aggregateHeight;

    evaluation += analysis.bumpiness *
        BOT_WEIGHTS.bumpiness;

    evaluation += analysis.maxHeight *
        BOT_WEIGHTS.maxHeight;

    evaluation += analysis.danger *
        BOT_WEIGHTS.danger;

    if (cleared > 0) {

        evaluation += Math.max(0, nextCombo) *
            BOT_WEIGHTS.combo;
    }

    if (analysis.perfectClear && cleared > 0) {

        evaluation += BOT_WEIGHTS.perfectClear;
    }

    return evaluation;
}

// Generate Reachable Bot Placements

function getBotPlacements(
    piece,
    targetBoard = botBoard
) {

    if (!piece) return [];

    if (!isValidBotMove(
        piece.shape,
        piece.x,
        piece.y,
        targetBoard
    )) return [];

    const placements = [];
    const visited = new Set();
    const placementKeys = new Set();

    const queue = [{
        ...piece,
        shape: piece.shape.map(row => [...row])
    }];

    let queueIndex = 0;

    while (queueIndex < queue.length) {

        const state = queue[queueIndex++];

        const stateKey =
            `${state.x},${state.y},${state.rotation}`;

        if (visited.has(stateKey)) continue;

        visited.add(stateKey);

        // Calculate hard drop position

        let dropY = state.y;

        while (isValidBotMove(
            state.shape,
            state.x,
            dropY + 1,
            targetBoard
        )) {

            dropY++;
        }

        const placementKey =
            `${state.x},${dropY},${state.rotation}`;

        if (!placementKeys.has(placementKey)) {

            placementKeys.add(placementKey);

            placements.push({
                x: state.x,
                y: dropY,
                shape: state.shape.map(
                    row => [...row]
                ),
                rotation: state.rotation
            });
        }

        // Evaluate horizontal movement

        for (const direction of [-1, 1]) {

            const newX = state.x + direction;

            if (isValidBotMove(
                state.shape,
                newX,
                state.y,
                targetBoard
            )) {

                queue.push({
                    ...state,
                    x: newX
                });
            }
        }

        // Evaluate clockwise and
        // counterclockwise rotations

        if (state.type !== "O") {

            for (const direction of [1, -1]) {

                const rotated = rotateBotPiece(
                    state,
                    direction,
                    targetBoard
                );

                if (rotated) {

                    queue.push(rotated);
                }
            }
        }

        // Evaluate downward movement

        if (isValidBotMove(
            state.shape,
            state.x,
            state.y + 1,
            targetBoard
        )) {

            queue.push({
                ...state,
                y: state.y + 1
            });
        }
    }

    return placements;
}

// Rotate Bot Piece

function rotateBotPiece(
    piece,
    direction = 1,
    targetBoard = botBoard
) {

    if (!piece || piece.type === "O") {
        return null;
    }

    const oldRotation = piece.rotation;

    const newRotation =
        (oldRotation + direction + 4) % 4;

    let rotated;

    if (direction === 1) {

        // Clockwise rotation

        rotated = piece.shape[0].map(
            (_, index) =>
                piece.shape.map(
                    row => row[index]
                ).reverse()
        );

    } else {

        // Counterclockwise rotation

        rotated = piece.shape[0].map(
            (_, index) =>
                piece.shape.map(
                    row => row[index]
                )
        ).reverse();
    }

    const kickTable =
        piece.type === "I"
            ? I_KICKS
            : JLSTZ_KICKS;

    const kickKey =
        `${oldRotation}>${newRotation}`;

    const kicks = kickTable[kickKey];

    for (const [kickX, kickY] of kicks) {

        const newX = piece.x + kickX;
        const newY = piece.y - kickY;

        if (isValidBotMove(
            rotated,
            newX,
            newY,
            targetBoard
        )) {

            return {
                ...piece,
                shape: rotated,
                x: newX,
                y: newY,
                rotation: newRotation
            };
        }
    }

    return null;
}

// Adaptive Bot Strategy

function evaluateBotStrategy(
    targetBoard,
    cleared,
    currentCombo
) {

    const config =
        BOT_DIFFICULTIES[selectedBotDifficulty];

    let highestStack = 0;

    for (let y = 0; y < ROWS; y++) {

        if (
            targetBoard[y].some(
                cell => cell !== 0
            )
        ) {

            highestStack = ROWS - y;

            break;
        }
    }

    const dangerLevel =
        highestStack / ROWS;

    let evaluation = 0;

    // Estimate potential garbage attack

    const nextCombo = cleared > 0
        ? currentCombo + 1
        : -1;

    const perfectClear = targetBoard.every(
        row => row.every(cell => cell === 0)
    );

    const estimatedAttack = calculateAttack(
        cleared,
        null,
        nextCombo,
        0,
        perfectClear
    );

    evaluation +=
        estimatedAttack *
        config.attackWeight *
        5;

    // Reward maintaining combos

    if (cleared > 0) {

        evaluation +=
            Math.max(0, nextCombo) *
            config.comboWeight *
            2;

    } else if (currentCombo >= 0) {

        evaluation -=
            (currentCombo + 1) *
            config.comboWeight *
            2;
    }

    // Penalize dangerous stack heights

    evaluation -=
        Math.pow(dangerLevel, 3) *
        config.survivalWeight *
        100;

    // Emergency survival priority

    if (dangerLevel >= 0.7) {

        evaluation -=
            (dangerLevel - 0.7) *
            config.survivalWeight *
            200;

        evaluation +=
            cleared *
            config.survivalWeight *
            10;
    }

    return evaluation;
}

// Evaluate Bot Candidates

function evaluateBotCandidates(
    piece,
    targetBoard,
    currentCombo
) {

    const placements = getBotPlacements(
        piece,
        targetBoard
    );

    return placements.map(placement => {

        const simulation = simulateBotPlacement(
            placement.shape,
            placement.x,
            placement.y,
            targetBoard
        );

const baseEvaluation = evaluateBotPlacement(
    simulation.board,
    simulation.cleared,
    currentCombo
);

const strategyEvaluation = evaluateBotStrategy(
    simulation.board,
    simulation.cleared,
    currentCombo
);

const evaluation =
    baseEvaluation + strategyEvaluation;

        return {
            ...placement,

            board: simulation.board,

            cleared: simulation.cleared,

            evaluation,

            nextCombo:
                simulation.cleared > 0
                    ? currentCombo + 1
                    : -1
        };

    }).sort(
        (a, b) => b.evaluation - a.evaluation
    );
}


// Evaluate Future Bot Placements

function evaluateBotLookahead(
    targetBoard,
    queue,
    depth,
    currentCombo
) {

    if (
        depth <= 0 ||
        queue.length === 0
    ) return 0;

    let boardState = targetBoard;

    let comboState = currentCombo;

    let totalEvaluation = 0;

    const steps = Math.min(
        depth,
        queue.length
    );

    for (let i = 0; i < steps; i++) {

        const piece = createPiece(queue[i]);

        const candidates = evaluateBotCandidates(
            piece,
            boardState,
            comboState
        );

        if (candidates.length === 0) {

            return totalEvaluation +
                BOT_TOP_OUT_PENALTY;
        }

        const best = candidates[0];

        totalEvaluation +=
            best.evaluation *
            Math.pow(BOT_LOOKAHEAD_DISCOUNT, i);

        boardState = best.board;

        comboState = best.nextCombo;
    }

    return totalEvaluation;
}

// Intelligent Bot Placement
function chooseBotPlacement() {

    if (!botCurrentPiece) return null;

    const config =
        BOT_DIFFICULTIES[selectedBotDifficulty];

    const candidates = [];

    // Evaluate current piece

    const currentPlacements =
        evaluateBotCandidates(
            botCurrentPiece,
            botBoard,
            botCombo
        );

    currentPlacements.forEach(placement => {

        candidates.push({
            ...placement,
            useHold: false,
            futureQueue: [...botNextQueue]
        });
    });
// Evaluate holding the current piece

if (botCanHold && config.useHold) {

        const holdType =
            botHeldPiece || botNextQueue[0];

        if (holdType) {

            const holdPiece = createPiece(holdType);

            const holdPlacements =
                evaluateBotCandidates(
                    holdPiece,
                    botBoard,
                    botCombo
                );

            const futureQueue = botHeldPiece
                ? [...botNextQueue]
                : botNextQueue.slice(1);

            holdPlacements.forEach(placement => {

                candidates.push({
                    ...placement,

                    evaluation:
                        placement.evaluation -
                        BOT_HOLD_PENALTY,

                    useHold: true,

                    futureQueue
                });
            });
        }
    }

    if (candidates.length === 0) return null;

    candidates.sort(
        (a, b) => b.evaluation - a.evaluation
    );

    // Difficulty-based mistakes

// Difficulty-based mistakes

if (
    candidates.length > 1 &&
    Math.random() < config.mistakeRate
) {

    const mistakeRange = {
        easy: 12,
        normal: 8,
        hard: 4,
        expert: 2,
        master: 1,
        impossible: 1
    };

    const alternatives = candidates.slice(
        1,
        1 + mistakeRange[selectedBotDifficulty]
    );

    const index = Math.floor(
        Math.random() * alternatives.length
    );

    return alternatives[index];
}

    // Select promising candidates

const shortlisted = [
    ...candidates.filter(
        candidate => !candidate.useHold
    ).slice(0, config.searchWidth),

    ...candidates.filter(
        candidate => candidate.useHold
    ).slice(0, config.searchWidth)
];

    // Evaluate upcoming pieces

    for (const candidate of shortlisted) {

        const futureEvaluation =
            evaluateBotLookahead(
                candidate.board,
                candidate.futureQueue,
                config.lookahead,
                candidate.nextCombo
            );

        candidate.finalEvaluation =
            candidate.evaluation +
            futureEvaluation *
            BOT_LOOKAHEAD_DISCOUNT;
    }

    shortlisted.sort(
        (a, b) =>
            b.finalEvaluation -
            a.finalEvaluation
    );

    return shortlisted[0];
}


// Execute Intelligent Bot Turn

function executeBotTurn() {

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        isPaused ||
        botGameOver ||
        !botCurrentPiece
    ) return;

    const placement = chooseBotPlacement();

    if (!placement) {

        endBotGame();

        return;
    }

    // Execute hold decision

    if (placement.useHold) {

        if (!holdBotPiece()) {

            endBotGame();

            return;
        }
    }

    // Execute selected placement

    botCurrentPiece.x = placement.x;
    botCurrentPiece.y = placement.y;

    botCurrentPiece.shape = placement.shape.map(
        row => [...row]
    );

    botCurrentPiece.rotation = placement.rotation;

    lockBotPiece();
}

// Start Bot Game Loop

function startBotLoop() {

    stopBotLoop();

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        isPaused ||
        botGameOver
    ) return;

    const config =
        BOT_DIFFICULTIES[selectedBotDifficulty];

    const interval = 1000 / config.pps;

    botInterval = setInterval(
        executeBotTurn,
        interval
    );
}

// Reset Bot Engine

function resetBotEngine() {

    stopBotLoop();

    botBoard = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(0)
    );

    botBag = [];
    botNextQueue = [];

    botCurrentPiece = null;
    botHeldPiece = null;

    botCanHold = true;
    botGameOver = false;

    botLines = 0;
    botCombo = -1;
    botBackToBack = -1;

    botPiecesPlaced = 0;

    playerAttack = 0;
    botAttack = 0;

    playerIncoming = 0;
    botIncoming = 0;

    document.getElementById("bot-notification")
        .textContent = "";
}

// Bot Game Over

function endBotGame() {

    botGameOver = true;

    endBattleRound("player");
}

// Create Default Battle Records

function createBattleRecords() {

    const records = {};

    const difficulties = [
        "easy",
        "normal",
        "hard",
        "expert",
        "master",
        "impossible"
    ];

    difficulties.forEach(difficulty => {

        records[difficulty] = {

            matches: 0,

            wins: 0,

            losses: 0,

            roundsWon: 0,

            roundsLost: 0

        };
    });

    return records;
}


// Load Battle Records

function loadBattleRecords() {

    const defaults = createBattleRecords();

    try {

        const saved = JSON.parse(
            localStorage.getItem(
                BATTLE_RECORDS_KEY
            )
        );

        if (!saved) return defaults;

        for (const difficulty of Object.keys(defaults)) {

            for (const field of Object.keys(
                defaults[difficulty]
            )) {

                const value =
                    saved[difficulty]?.[field];

                if (
                    Number.isSafeInteger(value) &&
                    value >= 0
                ) {

                    defaults[difficulty][field] =
                        value;
                }
            }
        }

        return defaults;

    } catch (error) {

        console.warn(
            "Unable to load battle records:",
            error
        );

        return defaults;
    }
}


// Save Battle Records

function saveBattleRecords() {

    try {

        localStorage.setItem(
            BATTLE_RECORDS_KEY,
            JSON.stringify(battleRecords)
        );

        return true;

    } catch (error) {

        console.warn(
            "Unable to save battle records:",
            error
        );

        return false;
    }
}

// Record Completed Battle Match

function recordBattleMatch(winner) {

    if (
        currentMode !== "bot" ||
        !battleMatchOver ||
        battleRecordSaved ||
        !["player", "bot"].includes(winner)
    ) return;

    const record =
        battleRecords[selectedBotDifficulty];

    if (!record) return;

    battleRecordSaved = true;

    record.matches++;

    if (winner === "player") {

        record.wins++;

    } else {

        record.losses++;
    }

    record.roundsWon += playerWins;

    record.roundsLost += botWins;

    saveBattleRecords();

    renderBattleRecords();
}

// Calculate Battle Win Rate

function calculateWinRate(wins, matches) {

    if (matches === 0) return "0%";

    return (
        (wins / matches) * 100
    ).toFixed(1) + "%";
}

// Render Battle Records

function renderBattleRecords() {

    const tbody = document.getElementById(
        "battle-records-body"
    );

    if (!tbody) return;

    let totalMatches = 0;

    let totalWins = 0;

    let totalLosses = 0;

    tbody.innerHTML = "";

    for (
        const [difficulty, record]
        of Object.entries(battleRecords)
    ) {

        totalMatches += record.matches;

        totalWins += record.wins;

        totalLosses += record.losses;

        const name =
            difficulty.charAt(0).toUpperCase() +
            difficulty.slice(1);

        const row =
            document.createElement("tr");

        row.innerHTML = `

            <td class="record-${difficulty}">
                ${name}
            </td>

            <td>
                ${record.matches}
            </td>

            <td class="record-win">
                ${record.wins}
            </td>

            <td class="record-loss">
                ${record.losses}
            </td>

            <td>
                ${record.roundsWon} /
                ${record.roundsLost}
            </td>

            <td>
                ${calculateWinRate(
                    record.wins,
                    record.matches
                )}
            </td>

        `;

        tbody.appendChild(row);
    }

    document.getElementById("records-matches")
        .textContent = totalMatches;

    document.getElementById("records-wins")
        .textContent = totalWins;

    document.getElementById("records-losses")
        .textContent = totalLosses;

    document.getElementById("records-win-rate")
        .textContent = calculateWinRate(
            totalWins,
            totalMatches
        );
}

// Open Battle Records

function openBattleRecords() {

    renderBattleRecords();

    const modal = document.getElementById(
        "battle-records-modal"
    );

    if (!modal.open) {

        modal.showModal();
    }
}


// Close Battle Records

function closeBattleRecords() {

    document.getElementById(
        "battle-records-modal"
    ).close();
}


// Reset Battle Records

function resetBattleRecords() {

    const confirmed = confirm(
        "Are you sure you want to reset " +
        "all battle records?"
    );

    if (!confirmed) return;

    battleRecords = createBattleRecords();

    saveBattleRecords();

    renderBattleRecords();
}

// Cancel Round Countdown
function cancelBattleRoundTimer() {

    clearInterval(battleRoundTimer);

    battleRoundTimer = null;
}


// Start Next Battle Round

function scheduleNextBattleRound() {

    cancelBattleRoundTimer();

    let remaining = BATTLE_ROUND_DELAY;

    const roundDisplay =
        document.getElementById("battle-round");

    roundDisplay.textContent =
        `NEXT ROUND IN ${remaining}`;

    battleRoundTimer = setInterval(() => {

        if (
            currentMode !== "bot" ||
            battleMatchOver ||
            !isGameOver
        ) {

            cancelBattleRoundTimer();

            return;
        }

        remaining--;

        if (remaining <= 0) {

            cancelBattleRoundTimer();

            battleRound++;

            startGame(true);

            return;
        }

        roundDisplay.textContent =
            `NEXT ROUND IN ${remaining}`;

    }, 1000);
}

// Temporary Battle Round Ending

function endBattleRound(winner) {

    if (
        currentMode !== "bot" ||
        !gameRunning ||
        battleMatchOver
    ) return;

    updatePPS();

    gameRunning = false;
    isPaused = false;
    isGameOver = true;

    battleRoundWinner = winner;

    resetInputs();
    resetLockState();

    stopBotLoop();
    stopModeTimer();

    clearInterval(gameInterval);

    gameInterval = null;

    currentPiece = null;
    botCurrentPiece = null;

    const playerWon = winner === "player";

    // Update round wins

    if (playerWon) {

        playerWins++;

    } else {

        botWins++;
    }

    // Check match completion

    battleMatchOver =
        playerWins >= BATTLE_WINS_REQUIRED ||
        botWins >= BATTLE_WINS_REQUIRED;

    document.getElementById("start-btn")
        .textContent = battleMatchOver
            ? "Play Again"
            : "Restart Match";

    document.getElementById("pause-btn")
        .textContent = "Pause";

    updateBattleStats();

    render();
    renderBot();

    // Display round or match result

    const message = battleMatchOver
        ? (
            playerWon
                ? "MATCH WON!"
                : "MATCH LOST!"
        )
        : (
            playerWon
                ? "ROUND WON!"
                : "ROUND LOST!"
        );

    showNotification(
        message,
        playerWon ? "#22c55e" : "#ef4444"
    );

    document.getElementById("bot-notification")
        .textContent = playerWon
            ? "DEFEATED"
            : "WINNER";

    playSound(
        playerWon
            ? "perfectClear"
            : "gameOver"
    );

    // End match or continue to next round

    if (battleMatchOver) {

        recordBattleMatch(winner);

        document.getElementById("battle-round")
            .textContent = "MATCH COMPLETE";

    } else {

        scheduleNextBattleRound();
    }
}


// Stop Bot Game Loop

function stopBotLoop() {

    clearInterval(botInterval);

    botInterval = null;
}

// Move Piece Left or Right
function movePiece(direction) {
    if (!gameRunning || isPaused || !currentPiece) return;

    const wasGrounded = isGrounded();
    const newX = currentPiece.x + direction;

    if (
        isValidMove(
            currentPiece.shape,
            newX,
            currentPiece.y
        )
    ) {
        currentPiece.x = newX;

        lastActionWasRotation = false;

        playSound("move");

        updateLockDelay(wasGrounded);
    }

    render();
}




// SRS Piece Rotation
function rotatePiece(direction = 1) {
    if (
        !gameRunning ||
        isPaused ||
        !currentPiece
    ) return;

    // O piece remains unchanged
    if (currentPiece.type === "O") return;

    const wasGrounded = isGrounded();

    const oldRotation = currentPiece.rotation;

    const newRotation =
        (oldRotation + direction + 4) % 4;

    let rotated;

    if (direction === 1) {

        // Clockwise Rotation
        rotated = currentPiece.shape[0].map(
            (_, index) =>
                currentPiece.shape.map(
                    row => row[index]
                ).reverse()
        );

    } else {

        // Counterclockwise Rotation
        rotated = currentPiece.shape[0].map(
            (_, index) =>
                currentPiece.shape.map(
                    row => row[index]
                )
        ).reverse();
    }

    const kickTable =
        currentPiece.type === "I"
            ? I_KICKS
            : JLSTZ_KICKS;

    const kickKey =
        `${oldRotation}>${newRotation}`;

    const kicks = kickTable[kickKey];

    for (const [kickX, kickY] of kicks) {

        const newX =
            currentPiece.x + kickX;

        const newY =
            currentPiece.y - kickY;

        if (
            isValidMove(
                rotated,
                newX,
                newY
            )
        ) {
            currentPiece.shape = rotated;
            currentPiece.x = newX;
            currentPiece.y = newY;
            currentPiece.rotation = newRotation;
            lastActionWasRotation = true;
            playSound("rotate");

            updateLockDelay(wasGrounded);

            break;
        }
    }

    render();
}

function rotate180() {

    if (
        !gameRunning ||
        isPaused ||
        !currentPiece ||
        settingsOpen
    ) {
        return;
    }

    // O-piece does not need rotation

    if (currentPiece.type === "O") {
        return;
    }

    const wasGrounded = isGrounded();

    // Rotate the matrix by 180 degrees

    const rotatedShape = currentPiece.shape
        .slice()
        .reverse()
        .map(row => row.slice().reverse());

    const newRotation =
        (currentPiece.rotation + 2) % 4;

    // Test wall kicks

    for (const [kickX, kickY] of ROTATION_180_KICKS) {

        const newX = currentPiece.x + kickX;
        const newY = currentPiece.y - kickY;

        if (
            isValidMove(
                rotatedShape,
                newX,
                newY
            )
        ) {

            currentPiece.shape = rotatedShape;

            currentPiece.x = newX;
            currentPiece.y = newY;

            currentPiece.rotation = newRotation;

            lastActionWasRotation = true;

            playSound("rotate");

            updateLockDelay(wasGrounded);

            break;
        }
    }

    render();
}


// Hold Current Piece
function holdCurrentPiece() {
    if (
        !gameRunning ||
        isPaused ||
        !currentPiece ||
        !canHold
    ) return;

    resetLockState();

    const currentType = currentPiece.type;

    if (heldPiece === null) {

        heldPiece = currentType;
        spawnPiece();

    } else {

        const previousHold = heldPiece;

        heldPiece = currentType;
        currentPiece = createPiece(previousHold);

        if (
            !isValidMove(
                currentPiece.shape,
                currentPiece.x,
                currentPiece.y
            )
        ) {
            gameOver();
            return;
        }

        updateLockDelay();
    }

    canHold = false;
    lastActionWasRotation = false;
    if (gameRunning) {
    playSound("hold");
    }
    render();
}

// Check if Current Piece is Grounded
function isGrounded() {
    if (!currentPiece) return false;

    return !isValidMove(
        currentPiece.shape,
        currentPiece.x,
        currentPiece.y + 1
    );
}

// Cancel Lock Timer
function cancelLockTimer() {
    clearTimeout(lockTimeout);
    lockTimeout = null;
}

// Reset Lock State for New Piece
function resetLockState() {
    cancelLockTimer();
    lockResets = 0;
}

// Start Lock Timer
function startLockTimer() {
    if (
        lockTimeout !== null ||
        !gameRunning ||
        isPaused ||
        !currentPiece ||
        !isGrounded()
    ) return;

    lockTimeout = setTimeout(() => {
        lockTimeout = null;

        if (
            gameRunning &&
            !isPaused &&
            currentPiece &&
            isGrounded()
        ) {
            lockPiece();
            render();
        }

    }, LOCK_DELAY);
}

// Update Lock Delay After Movement
function updateLockDelay(wasGrounded = false) {
    if (!currentPiece) return;

    if (!isGrounded()) {
        cancelLockTimer();
        return;
    }

    if (
        wasGrounded &&
        lockTimeout !== null &&
        lockResets < MAX_LOCK_RESETS
    ) {
        lockResets++;
        cancelLockTimer();
    }

    startLockTimer();
}

function detectSpin() {

    if (!currentPiece || !lastActionWasRotation) {
        return null;
    }

    const { type, shape, x, y } = currentPiece;

    if (type === "O") return null;

    // T-Spin: Three-corner detection
    if (type === "T") {

        const corners = [
            [x, y],
            [x + 2, y],
            [x, y + 2],
            [x + 2, y + 2]
        ];

        let blockedCorners = 0;

        for (const [cx, cy] of corners) {

            if (
                cx < 0 ||
                cx >= COLS ||
                cy < 0 ||
                cy >= ROWS ||
                board[cy][cx] !== 0
            ) {
                blockedCorners++;
            }
        }

        if (blockedCorners >= 3) {
            return "T-SPIN";
        }
    }

    // All-Spin: Immobility detection
    const blockedLeft = !isValidMove(shape, x - 1, y);
    const blockedRight = !isValidMove(shape, x + 1, y);
    const blockedUp = !isValidMove(shape, x, y - 1);
    const blockedDown = !isValidMove(shape, x, y + 1);

    if (
        blockedLeft &&
        blockedRight &&
        blockedUp &&
        blockedDown
    ) {
        return SPIN_NAMES[type] || null;
    }

    return null;
}
// Lock Piece into Board
function lockPiece() {
    if (!currentPiece) return;
    if (
        currentMode === "blitz" &&
        getActiveGameTime() >= GAME_MODES.blitz.timeLimit
    ) {

        finishGameMode("time-up");

        return;
    }
    resetLockState();

    // Detect spin before merging the piece
    const spin = detectSpin();

    playSound("lock");

    currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                board[currentPiece.y + y]
                     [currentPiece.x + x] =
                    currentPiece.color;
            }
        });
    });
    piecesPlaced++;

    updatePPS();

    const previousLines = lines;

    clearLines(spin);

    const clearedThisTurn =
        lines > previousLines;

    if (checkModeObjective()) {
        return;
    }

    // Garbage rises only when no lines are cleared

    if (
        currentMode === "bot" &&
        !clearedThisTurn
    ) {

        if (!processPlayerGarbage()) {

            return;
        }
    }

    canHold = true;

    spawnPiece();
}


function calculateClearScore(cleared, spin, perfectClear) {

    let basePoints = spin
        ? SPIN_POINTS[cleared]
        : LINE_POINTS[cleared];

    let comboBonus = 0;
    let b2bBonus = 0;
    let perfectClearBonus = 0;

    // Back-to-Back scoring

    const difficultClear =
        cleared > 0 && (cleared === 4 || Boolean(spin));

    if (difficultClear) {

        backToBack++;

        if (backToBack >= 1) {

            b2bBonus = basePoints * (B2B_MULTIPLIER - 1);

        }

    } else if (cleared > 0) {

        backToBack = -1;

    }

    // Combo scoring

    if (cleared > 0 && combo >= 1) {

        comboBonus = COMBO_MULTIPLIER * combo;

    }

    // Perfect Clear scoring

    if (perfectClear && cleared > 0) {

        perfectClearBonus = PERFECT_CLEAR_POINTS[cleared];

    }

    const totalPoints = Math.floor(
        (
            basePoints +
            comboBonus +
            b2bBonus +
            perfectClearBonus
        ) * level
    );

    return totalPoints;
}

// Clear Completed Lines
function clearLines(spin = null) {

    const completedRows = [];

    for (let row = 0; row < ROWS; row++) {

        if (board[row].every(cell => cell !== 0)) {

            completedRows.push(row);

        }
    }

    const cleared = completedRows.length;

    // No line clear

    if (cleared === 0) {

        combo = -1;

        if (spin) {

            const points = calculateClearScore(
                0,
                spin,
                false
            );

            addScore(points);

            showNotification(
                spin + "!",
                "#c084fc"
            );

            playSound("spin");
        }

        return;
    }

    // Increase combo

    combo++;

    // Line clear animation

    completedRows.forEach(row => addLineFlash(row));

    // Remove completed rows

    board = board.filter(
        row => !row.every(cell => cell !== 0)
    );

    while (board.length < ROWS) {

        board.unshift(Array(COLS).fill(0));

    }

    // Notifications

    const notifications = [];

    let notificationColor = "#ffffff";

    const clearNames = [
        "",
        "SINGLE",
        "DOUBLE",
        "TRIPLE",
        "TETRIS"
    ];

    // Spin notification

    if (spin) {

        notifications.push(
            `${spin} ${clearNames[cleared]}!`
        );

        notificationColor = "#c084fc";

        playSound("spin");

    } else {

        if (combo < 1) {

            playSound(
                clearNames[cleared].toLowerCase()
            );

        }
    }

    // Combo notification

    if (combo >= 1) {

        notifications.push(`${combo} COMBO!`);

        if (!spin) {

            notificationColor = "#facc15";

        }

        playComboSound(combo);
    }

    // Perfect Clear detection

    const perfectClear = isPerfectClear();

    // Calculate advanced score

    const points = calculateClearScore(
        cleared,
        spin,
        perfectClear
    );

        // Generate player battle attack

    if (currentMode === "bot") {

        const attack = calculateAttack(
            cleared,
            spin,
            combo,
            backToBack,
            perfectClear
        );

        sendBattleAttack(
            "player",
            attack
        );
    }

    // Back-to-Back notification

    if (
        backToBack >= 1 &&
        (cleared === 4 || spin)
    ) {

        notifications.push(
            `B2B x${backToBack}!`
        );

        if (!spin && combo < 1) {

            notificationColor = "#f97316";

        }
    }

    // Perfect Clear notification

    if (perfectClear) {

        notifications.push("PERFECT CLEAR!");

        notificationColor = "#62d8ed";

        playSound("perfectClear");

        shakeBoard();
    }

    if (cleared === 4) {

        shakeBoard();

    }

    // Award points

    addScore(points);

    // Update statistics

    lines += cleared;

    const previousLevel = level;

    updateLevel();

    updateStats();

    if (level !== previousLevel) {

        notifications.push(`LEVEL ${level}!`);

    }

    // Display notifications

    if (notifications.length > 0) {

        showNotification(
            notifications.join("\n"),
            notificationColor
        );

    }
}



// Update Level and Falling Speed
function updateLevel() {
    if (GAME_MODES[currentMode].fixedGravity) {
    return;
    }
    const newLevel = Math.floor(lines / 10) + 1;

    if (newLevel !== level) {
        level = newLevel;
        playSound("levelUp");
        showNotification(`LEVEL ${level}!`, "#ffdc00");
        dropSpeed = Math.max(
            100,
            Math.round(800 * Math.pow(0.8, level - 1))
        );

        startGameLoop();
    }


}

// Automatic Falling
function startGameLoop() {
    clearInterval(gameInterval);

    if (gameRunning && !isPaused) {
        gameInterval = setInterval(() => {
            dropPiece(false);
        }, dropSpeed);
    }
}

// Spawn Next Piece
function spawnPiece() {
    lastActionWasRotation = false;
    resetLockState();

    fillNextQueue();

    const type = nextQueue.shift();

    currentPiece = createPiece(type);

    fillNextQueue();

    if (
        !isValidMove(
            currentPiece.shape,
            currentPiece.x,
            currentPiece.y
        )
    ) {
        gameOver();
        return;
    }

    updateLockDelay();
}


// Soft Drop and Automatic Drop
function dropPiece(manual = false) {
    if (!gameRunning || isPaused || !currentPiece) return;

    if (
        isValidMove(
            currentPiece.shape,
            currentPiece.x,
            currentPiece.y + 1
        )
    ) {
        currentPiece.y++;
        lastActionWasRotation = false;
        if (manual) {
            addScore(1);
            playSound("softDrop");
        }

        updateLockDelay();

    } else {
        startLockTimer();
    }

    render();
}



// Hard Drop
function hardDrop() {
    if (!gameRunning || isPaused || !currentPiece) return;

    const startY = currentPiece.y;

    let distance = 0;

    while (
        isValidMove(
            currentPiece.shape,
            currentPiece.x,
            currentPiece.y + 1
        )
    ) {
        currentPiece.y++;
        distance++;
    }

    const endY = currentPiece.y;
    const points = distance * 2;

    addHardDropEffect(
        currentPiece,
        startY,
        endY
    );

    addScore(points);

    addFloatingScore(
        points,
        Math.max(30, endY * BLOCK_SIZE)
    );

    shakeBoard();

    playSound("hardDrop");
    if (distance > 0) {
        lastActionWasRotation = false;
    }


    lockPiece();
    render();
}



// Pause and Resume
function togglePause() {
    if (!gameRunning || isGameOver) return;

    resetInputs();

    isPaused = !isPaused;
    if (isPaused) {
        pauseStartTime = performance.now();
    } else {
        totalPausedTime +=
            performance.now() - pauseStartTime;

        pauseStartTime = 0;
    }
    playSound(isPaused ? "pause" : "resume");

    const pauseButton =
        document.getElementById("pause-btn");

if (isPaused) {

    clearInterval(gameInterval);

    cancelLockTimer();

    stopBotLoop();

    pauseButton.textContent = "Resume";

} else {

    pauseButton.textContent = "Pause";

    startGameLoop();

    updateLockDelay();

    if (currentMode === "bot") {

        startBotLoop();
    }
}

    render();
}

// Draw Paused Overlay
function drawPaused() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "PAUSED",
        canvas.width / 2,
        canvas.height / 2
    );
}

function saveSprintBestTime() {

    if (currentMode !== "sprint") return false;

    if (lines < GAME_MODES.sprint.targetLines) {
        return false;
    }

    if (modeElapsedTime <= 0) return false;

    if (
        sprintBestTime === 0 ||
        modeElapsedTime < sprintBestTime
    ) {

        sprintBestTime = modeElapsedTime;

        try {
            localStorage.setItem(
                "tetris4wSprintBestTime",
                sprintBestTime.toString()
            );
        } catch (error) {
            console.warn("Unable to save Sprint record.");
        }

        return true;
    }

    return false;
}

function saveBlitzBestScore() {

    if (currentMode !== "blitz") return false;

    if (score <= blitzBestScore) return false;

    blitzBestScore = score;

    try {

        localStorage.setItem(
            "tetris4wBlitzBestScore",
            blitzBestScore.toString()
        );

    } catch (error) {

        console.warn("Unable to save Blitz record.");

    }

    updateStats();

    return true;
}

function saveComboBestRecord() {

    if (currentMode !== "combo") {
        return false;
    }

    if (highestCombo <= comboBestRecord) {
        return false;
    }

    comboBestRecord = highestCombo;

    try {

        localStorage.setItem(
            "tetris4wBestCombo",
            comboBestRecord.toString()
        );

    } catch (error) {

        console.warn("Unable to save Combo record.");

    }

    return true;
}

function finishGameMode(reason = "completed") {

    if (!gameRunning || modeCompleted) return;

    modeElapsedTime = getActiveGameTime();

    if (currentMode === "blitz" && reason === "time-up") {

        modeElapsedTime = GAME_MODES.blitz.timeLimit;

        modeRemainingTime = 0;
    }

    updatePPS();

    modeCompleted = true;
    modeEndReason = reason;

    gameRunning = false;
    isPaused = false;

    resetInputs();
    resetLockState();
    stopModeTimer();

    clearInterval(gameInterval);
    gameInterval = null;

    currentPiece = null;

    if (currentMode === "sprint") {

        const newRecord = saveSprintBestTime();

        updateSprintDisplay();

        if (newRecord) {
            showNotification("NEW BEST TIME!", "#facc15");
        }
    }

    if (currentMode === "blitz") {

        const newRecord = saveBlitzBestScore();

        updateBlitzDisplay();

        if (newRecord) {
            showNotification("NEW BEST SCORE!", "#facc15");
        }
    }

    if (currentMode === "combo") {

    combo = highestCombo;

    const newRecord = saveComboBestRecord();

    updateComboDisplay();

    if (newRecord) {

        showNotification(
            "NEW BEST COMBO!",
            "#facc15"
        );

    }
}

    document.getElementById("start-btn").textContent =
        "Restart";

    document.getElementById("pause-btn").textContent =
        "Pause";

    render();

    playSound("perfectClear");
}

function checkComboChallenge() {

    if (currentMode !== "combo") {
        return false;
    }

    // A piece successfully cleared a line.

    if (combo >= 0) {

        if (!comboChallengeStarted) {

            comboChallengeStarted = true;

            showNotification(
                "COMBO START!",
                "#fb923c"
            );
        }

        highestCombo = Math.max(
            highestCombo,
            combo
        );

        updateComboDisplay();

        return false;
    }

    // A piece failed to clear a line
    // after the challenge started.

    if (comboChallengeStarted && combo === -1) {

        combo = highestCombo;

        finishGameMode("combo-broken");

        return true;
    }

    // Preparation stage.

    updateComboDisplay();

    return false;
}

function checkModeObjective() {

    const config = GAME_MODES[currentMode];

    // Sprint objective

    if (
        config.targetLines !== null &&
        lines >= config.targetLines
    ) {

        finishGameMode("target-reached");

        return true;
    }

    // Combo Challenge objective

    if (currentMode === "combo") {

        if (checkComboChallenge()) {
            return true;
        }

    }

    return false;
}

// Game Over
function gameOver() {
    if (currentMode === "bot" && gameRunning) {

    endBattleRound("bot");

    return;
}   
    resetInputs();
    resetLockState();
    playSound("gameOver");
    if (
        (currentMode === "blitz" ||
        currentMode === "combo") &&
        gameRunning
    ) {

        finishGameMode("top-out");

        return;
    }

    updateModeTimer();
    stopModeTimer();
    gameRunning = false;
    isGameOver = true;
    isPaused = false;
    currentPiece = null;

    clearInterval(gameInterval);

    document.getElementById("start-btn").textContent =
        "Play Again";

    document.getElementById("pause-btn").textContent =
        "Pause";

    updateStats();
    render();
}

// Draw Game Over Overlay
function drawGameOver() {
    if (currentMode === "bot") {

    ctx.save();

    ctx.fillStyle = "rgba(0, 0, 0, 0.85)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    const playerWon =
    battleRoundWinner === "player";
    ctx.fillStyle = playerWon
        ? "#22c55e"
        : "#ef4444";

    ctx.font = "bold 20px Arial";

    ctx.textAlign = "center";

ctx.fillText(
    battleMatchOver ? "MATCH" : "ROUND",
    canvas.width / 2,
    canvas.height / 2 - 15
);

ctx.fillText(
    playerWon ? "WON!" : "LOST!",
    canvas.width / 2,
    canvas.height / 2 + 10
);

    ctx.restore();

    return;
}
    ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "GAME",
        canvas.width / 2,
        canvas.height / 2 - 15
    );

    ctx.fillText(
        "OVER",
        canvas.width / 2,
        canvas.height / 2 + 10
    );
}

function drawModeComplete() {

    ctx.save();

    ctx.fillStyle = "rgba(0, 0, 0, 0.85)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.textAlign = "center";

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    ctx.font = "bold 15px Arial";

    if (currentMode === "sprint") {

        ctx.fillStyle = "#22d3ee";

        ctx.fillText("SPRINT", centerX, centerY - 45);
        ctx.fillText("COMPLETE!", centerX, centerY - 25);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px Arial";

        ctx.fillText(
            formatGameTime(modeElapsedTime),
            centerX,
            centerY + 5
        );

        ctx.fillStyle = "#94a3b8";
        ctx.font = "11px Arial";

        ctx.fillText(
            "100 LINES",
            centerX,
            centerY + 30
        );
    }

    if (currentMode === "blitz") {

        ctx.fillStyle = "#facc15";

        ctx.fillText(
            "BLITZ",
            centerX,
            centerY - 60
        );

        ctx.fillText(
            modeEndReason === "top-out"
                ? "GAME OVER"
                : "TIME'S UP!",
            centerX,
            centerY - 40
        );

        ctx.fillStyle = "#94a3b8";
        ctx.font = "11px Arial";

        ctx.fillText(
            "FINAL SCORE",
            centerX,
            centerY - 5
        );

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 16px Arial";

        ctx.fillText(
            score.toLocaleString(),
            centerX,
            centerY + 15,
            canvas.width - 8
        );

        ctx.fillStyle = "#facc15";
        ctx.font = "11px Arial";

        ctx.fillText(
            "BEST SCORE",
            centerX,
            centerY + 45
        );

        ctx.font = "bold 14px Arial";

        ctx.fillText(
            blitzBestScore.toLocaleString(),
            centerX,
            centerY + 65,
            canvas.width - 8
        );
    }

    if (currentMode === "combo") {

    ctx.fillStyle = "#fb923c";
    ctx.font = "bold 15px Arial";

    ctx.fillText(
        "COMBO",
        centerX,
        centerY - 65
    );

    ctx.fillText(
        modeEndReason === "top-out"
            ? "GAME OVER"
            : "BROKEN!",
        centerX,
        centerY - 45
    );

    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px Arial";

    ctx.fillText(
        "FINAL COMBO",
        centerX,
        centerY - 10
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px Arial";

    ctx.fillText(
        highestCombo.toString(),
        centerX,
        centerY + 20,
        canvas.width - 8
    );

    ctx.fillStyle = "#facc15";
    ctx.font = "11px Arial";

    ctx.fillText(
        "BEST COMBO",
        centerX,
        centerY + 50
    );

    ctx.font = "bold 18px Arial";

    ctx.fillText(
        comboBestRecord.toString(),
        centerX,
        centerY + 75,
        canvas.width - 8
    );
}
    ctx.restore();
}


// Stop Horizontal Movement
function stopHorizontalMovement() {
    clearTimeout(dasTimeout);
    clearInterval(arrInterval);

    dasTimeout = null;
    arrInterval = null;
    activeDirection = null;
}

// Start Horizontal Movement
function startHorizontalMovement(direction) {
    stopHorizontalMovement();

    if (!gameRunning || isPaused) return;

    activeDirection = direction;

    // Move immediately
    movePiece(direction);

    // Wait for DAS
    dasTimeout = setTimeout(() => {

        if (!gameRunning || isPaused) return;

        // Instant movement when ARR is zero
        if (ARR === 0) {
            while (
                currentPiece &&
                isValidMove(
                    currentPiece.shape,
                    currentPiece.x + direction,
                    currentPiece.y
                )
            ) {
                movePiece(direction);
            }

            return;
        }

        movePiece(direction);

        // Repeat movement using ARR
        arrInterval = setInterval(() => {
            movePiece(direction);
        }, ARR);

    }, DAS);
}


// Start Continuous Soft Drop
function startSoftDrop() {

    stopSoftDrop();

    if (!gameRunning || isPaused || !currentPiece) {
        return;
    }

    // Instant soft drop at 0ms
    if (SOFT_DROP_INTERVAL === 0) {

        while (
            currentPiece &&
            isValidMove(
                currentPiece.shape,
                currentPiece.x,
                currentPiece.y + 1
            )
        ) {
            dropPiece(true);
        }

        startLockTimer();

    } else {

        dropPiece(true);

    }

    softDropInterval = setInterval(() => {

        if (
            !gameRunning ||
            isPaused ||
            !currentPiece ||
            settingsOpen
        ) {
            stopSoftDrop();
            return;
        }

        if (SOFT_DROP_INTERVAL === 0) {

            while (
                currentPiece &&
                isValidMove(
                    currentPiece.shape,
                    currentPiece.x,
                    currentPiece.y + 1
                )
            ) {
                dropPiece(true);
            }

            startLockTimer();

        } else {

            dropPiece(true);

        }

    }, Math.max(0, SOFT_DROP_INTERVAL));
}

// Stop Soft Drop
function stopSoftDrop() {
    clearInterval(softDropInterval);
    softDropInterval = null;
}

// Reset All Keyboard Inputs
function resetInputs() {
    stopHorizontalMovement();
    stopSoftDrop();
    pressedKeys.clear();
}


// Load Saved Settings
function loadSettings() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("tetris4wSettings")
        );

        if (saved) {
            settings = {
                ...DEFAULT_SETTINGS,
                ...saved,

                keys: {
                    ...DEFAULT_SETTINGS.keys,
                    ...saved.keys
                }
            };
        }
    } catch (error) {
        settings = JSON.parse(
            JSON.stringify(DEFAULT_SETTINGS)
        );
    }

    applySettings();
}

// Save Settings to Local Storage
function persistSettings() {
    try {
        localStorage.setItem(
            "tetris4wSettings",
            JSON.stringify(settings)
        );
    } catch (error) {
        console.warn("Unable to save settings.");
    }
}

// Apply Game Settings
function applySettings() {
    DAS = settings.das;
    ARR = settings.arr;
    SOFT_DROP_INTERVAL = settings.softDrop;
    LOCK_DELAY = settings.lockDelay;

    soundVolume = settings.volume / 100;
    soundEnabled = settings.sound;
    ghostEnabled = settings.ghost;
    ghostColorEnabled = settings.ghostColor;
    effectsEnabled = settings.effects;

    if (!effectsEnabled) {
        resetEffects();
    }

    const soundButton =
        document.getElementById("sound-btn");

    soundButton.textContent = soundEnabled
        ? "Sound: ON"
        : "Sound: OFF";

    soundButton.classList.toggle(
        "muted",
        !soundEnabled
    );

    updateControlsDisplay();
}

// Format Keyboard Key Names

function formatKey(code) {

    const keyNames = {

        // Arrow Keys
        ArrowLeft: "←",
        ArrowRight: "→",
        ArrowUp: "↑",
        ArrowDown: "↓",

        // Modifier Keys
        ControlLeft: "Left Ctrl",
        ControlRight: "Right Ctrl",
        ShiftLeft: "Left Shift",
        ShiftRight: "Right Shift",
        AltLeft: "Left Alt",
        AltRight: "Right Alt",

        // Special Keys
        Space: "Space",
        Tab: "Tab",
        CapsLock: "Caps Lock",
        Enter: "Enter",
        Backspace: "Backspace",
        Escape: "ESC",

        // Navigation Keys
        Insert: "Insert",
        Delete: "Delete",
        Home: "Home",
        End: "End",
        PageUp: "Page Up",
        PageDown: "Page Down",

        // Punctuation and Symbols
        Backquote: "`",
        Minus: "-",
        Equal: "=",
        BracketLeft: "[",
        BracketRight: "]",
        Backslash: "\\",
        Semicolon: ";",
        Quote: "'",
        Comma: ",",
        Period: ".",
        Slash: "/",

        // Numpad Keys
        NumpadAdd: "Num +",
        NumpadSubtract: "Num -",
        NumpadMultiply: "Num *",
        NumpadDivide: "Num /",
        NumpadDecimal: "Num .",
        NumpadEnter: "Num Enter"

    };

    if (keyNames[code]) {
        return keyNames[code];
    }

    if (code.startsWith("Key")) {
        return code.replace("Key", "");
    }

    if (code.startsWith("Digit")) {
        return code.replace("Digit", "");
    }

    if (/^Numpad[0-9]$/.test(code)) {
        return code.replace("Numpad", "Num ");
    }

    return code;
}


// Display Current Keyboard Controls
function updateControlsDisplay() {
    const keys = settings.keys;

    document.querySelector(".controls").innerHTML = `
        <p>
            ${formatKey(keys.left)} /
            ${formatKey(keys.right)}: Move |
            ${formatKey(keys.softDrop)}: Soft Drop
        </p>

        <p>
            ${formatKey(keys.rotateCW)}: Rotate CW |
            ${formatKey(keys.rotateCCW)}: Rotate CCW
            ${formatKey(settings.keys.rotate180)}: Rotate 180°
        </p>

        <p>
            ${formatKey(keys.hardDrop)}: Hard Drop |
            ${formatKey(keys.hold)}: Hold |
            ${formatKey(keys.pause)}: Pause
        </p>
        <p>${formatKey(settings.keys.restart)}: Restart</p>
        <p>${formatKey(settings.keys.mainMenu)}: Main Menu</p>
    `;
}


// Keyboard Action Labels
const KEY_LABELS = {
    left: "Move Left",
    right: "Move Right",
    softDrop: "Soft Drop",
    rotateCW: "Rotate Clockwise",
    rotateCCW: "Rotate Counterclockwise",
    rotate180: "Rotate 180°",
    hardDrop: "Hard Drop",
    hold: "Hold Piece",
    pause: "Pause Game",
    restart: "Restart",
    mainMenu: "Main Menu"
};

// Slider Configuration
const SETTING_SLIDERS = [
    ["das-setting", "das-value", "das", " ms"],
    ["arr-setting", "arr-value", "arr", " ms"],
    ["soft-drop-setting", "soft-drop-value",
        "softDrop", " ms"],
    ["lock-delay-setting", "lock-delay-value",
        "lockDelay", " ms"],
    ["volume-setting", "volume-value", "volume", "%"]
];

// Populate Settings Form
function populateSettingsForm(source = settings) {
    SETTING_SLIDERS.forEach(
        ([inputId, valueId, key, unit]) => {

            document.getElementById(inputId).value =
                source[key];

            document.getElementById(valueId).textContent =
                source[key] + unit;
        }
    );

    document.getElementById("sound-setting").checked =
        source.sound;

    document.getElementById("ghost-setting").checked =
        source.ghost;
    document.getElementById("ghost-color-setting").checked =
    source.ghostColor;

    document.getElementById("effects-setting").checked =
        source.effects;

    draftKeys = { ...source.keys };

    listeningAction = null;

    renderKeyBindings();
}

// Render Key Binding Buttons
function renderKeyBindings() {
    const container =
        document.getElementById("key-bindings");

    container.innerHTML = "";

    Object.entries(KEY_LABELS).forEach(
        ([action, label]) => {

            const row = document.createElement("div");
            row.className = "key-binding";

            const text = document.createElement("span");
            text.textContent = label;

            const button = document.createElement("button");

            button.textContent =
                listeningAction === action
                    ? "Press a key..."
                    : formatKey(draftKeys[action]);

            if (listeningAction === action) {
                button.classList.add("listening");
            }

            button.addEventListener("click", () => {
                listeningAction = action;

                document.getElementById(
                    "binding-message"
                ).textContent = "";

                renderKeyBindings();
            });

            row.appendChild(text);
            row.appendChild(button);
            container.appendChild(row);
        }
    );
}

// Open Settings
function openSettings() {
    if (settingsOpen) return;

    resetInputs();

    resumeAfterSettings =
        gameRunning && !isPaused;

    if (resumeAfterSettings) {
        togglePause();
    }

    settingsOpen = true;

    populateSettingsForm();

    document.getElementById(
        "binding-message"
    ).textContent = "";

    document.getElementById(
        "settings-modal"
    ).hidden = false;
}

// Close Settings
function closeSettings() {
    if (!settingsOpen) return;

    settingsOpen = false;
    listeningAction = null;

    document.getElementById(
        "settings-modal"
    ).hidden = true;

    resetInputs();

    if (resumeAfterSettings && gameRunning && isPaused) {
        togglePause();
    }

    resumeAfterSettings = false;
}

// Save Settings Form
function saveSettingsForm() {
    SETTING_SLIDERS.forEach(
        ([inputId, valueId, key]) => {

            settings[key] = Number(
                document.getElementById(inputId).value
            );
        }
    );

    settings.sound =
        document.getElementById("sound-setting").checked;

    settings.ghost =
        document.getElementById("ghost-setting").checked;
    settings.ghostColor =
    document.getElementById("ghost-color-setting").checked;

    settings.effects =
        document.getElementById("effects-setting").checked;

    settings.keys = { ...draftKeys };

    applySettings();
    persistSettings();

    if (soundEnabled) {
        initAudio();
    }

    closeSettings();
    render();
}


// Keyboard Press Controls
document.addEventListener("keydown", (event) => {

    if (
    document.getElementById(
        "battle-records-modal"
    )?.open
) {

    return;
}
    // Settings Key Binding Mode
        if (settingsOpen) {

            if (event.code === "Escape" && !listeningAction) {

                event.preventDefault();

                closeSettings();

                return;
            }   

        if (listeningAction) {
            event.preventDefault();

            if (event.repeat) return;

            const allowedKey =
                /^(Escape|Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|Control(Left|Right)|Shift(Left|Right)|Alt(Left|Right)|Tab|CapsLock|Enter|Backspace|Insert|Delete|Home|End|PageUp|PageDown|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Numpad[0-9]|NumpadAdd|NumpadSubtract|NumpadMultiply|NumpadDivide|NumpadDecimal|NumpadEnter)$/
                    .test(event.code);

            if (!allowedKey) {
                document.getElementById(
                    "binding-message"
                ).textContent = "Please choose a supported key.";

                return;
            }

            const duplicate = Object.entries(draftKeys)
                .some(([action, code]) =>
                    action !== listeningAction &&
                    code === event.code
                );

            if (duplicate) {
                document.getElementById(
                    "binding-message"
                ).textContent = "This key is already assigned.";

                return;
            }

            draftKeys[listeningAction] = event.code;

            listeningAction = null;

            document.getElementById(
                "binding-message"
            ).textContent = "";

            renderKeyBindings();
        }

        return;
    }

// Main Menu keybind

        if (event.code === settings.keys.mainMenu) {

            if (settingsOpen) return;

            event.preventDefault();

            if (event.repeat) return;

            if (!document.getElementById("bot-menu").hidden) {

                closeBotMenu();

                return;
            }

            if (document.getElementById("game-screen").hidden) {
                return;
            }

            returnToMenu();

            return;
        }


        if (!Object.values(settings.keys).includes(event.code)) {
        return;
            }

            event.preventDefault();

            if (event.repeat) return;
    
    // Restart keybind

    if (event.code === settings.keys.restart) {

        if (settingsOpen) return;

        if (document.getElementById("game-screen").hidden) {
            return;
        }

        event.preventDefault();

        if (event.repeat) return;

        startGame();

        return;
    }
    if (!gameRunning) return;

    const keys = settings.keys;

    if (!Object.values(keys).includes(event.code)) {
        return;
    }

    event.preventDefault();

    if (event.repeat) return;

    if (event.code === keys.pause) {
        togglePause();
        return;
    }

    if (isPaused) return;

    pressedKeys.add(event.code);

    switch (event.code) {

        case keys.left:
            startHorizontalMovement(-1);
            break;

        case keys.right:
            startHorizontalMovement(1);
            break;

        case keys.softDrop:
            startSoftDrop();
            break;

        case keys.rotateCW:
            rotatePiece(1);
            break;

        case keys.rotateCCW:
            rotatePiece(-1);
            break;

        case settings.keys.rotate180:
            rotate180();
            break;

        case keys.hardDrop:
            hardDrop();
            break;

        case keys.hold:
            holdCurrentPiece();
            break;
    }
});

// Keyboard Release Controls
document.addEventListener("keyup", event => {

    pressedKeys.delete(event.code);

    const keys = settings.keys;

    if (settingsOpen) return;

    if (
        event.code === keys.left &&
        activeDirection === -1
    ) {
        stopHorizontalMovement();

        if (pressedKeys.has(keys.right)) {
            startHorizontalMovement(1);
        }
    }

    if (
        event.code === keys.right &&
        activeDirection === 1
    ) {
        stopHorizontalMovement();

        if (pressedKeys.has(keys.left)) {
            startHorizontalMovement(-1);
        }
    }

    if (event.code === keys.softDrop) {
        stopSoftDrop();
    }
});


// Prevent Stuck Keyboard Inputs
window.addEventListener("blur", resetInputs);

function resetModeState() {

    stopModeTimer();

    modeStartTime = 0;
    modeElapsedTime = 0;

    modeRemainingTime =
        GAME_MODES[currentMode].timeLimit || 0;

    modeCompleted = false;
    modeEndReason = "";

    comboChallengeStarted = false;
    highestCombo = 0;
    blitzLastWarningSecond = null;
}

function getActiveGameTime() {

    if (gameStartTime === 0) return 0;

    const now = isPaused
        ? pauseStartTime
        : performance.now();

    return Math.max(
        0,
        (now - gameStartTime - totalPausedTime) / 1000
    );
}

function updateModeTimer() {

    if (!gameRunning || isPaused || modeCompleted) {
        return;
    }

    modeElapsedTime = getActiveGameTime();

    const config = GAME_MODES[currentMode];

    if (config.timeLimit !== null) {

        modeRemainingTime = Math.max(
            0,
            config.timeLimit - modeElapsedTime
        );
    }

    if (currentMode === "sprint") {

        updateSprintDisplay();

    }

    if (currentMode === "blitz") {

        updateBlitzDisplay();

        if (modeRemainingTime <= 0) {

            modeElapsedTime = config.timeLimit;

            finishGameMode("time-up");

            return;
        }

        const seconds = Math.ceil(modeRemainingTime);

        if (
            seconds <= 10 &&
            seconds !== blitzLastWarningSecond
        ) {

            blitzLastWarningSecond = seconds;

            playTone(
                seconds <= 3 ? 880 : 440,
                0.08,
                "sine",
                0.4
            );
        }
    }
}

function startModeTimer() {

    stopModeTimer();

    modeTimer = setInterval(() => {

        updateModeTimer();

    }, 20);
}

function stopModeTimer() {

    clearInterval(modeTimer);

    modeTimer = null;
}

function formatGameTime(seconds) {

    const totalCentiseconds = Math.floor(
        Math.max(0, seconds) * 100
    );

    const minutes = Math.floor(
        totalCentiseconds / 6000
    );

    const remainingSeconds = Math.floor(
        (totalCentiseconds % 6000) / 100
    );

    const centiseconds = totalCentiseconds % 100;

    return (
        String(minutes).padStart(2, "0") + ":" +
        String(remainingSeconds).padStart(2, "0") + "." +
        String(centiseconds).padStart(2, "0")
    );
}

function updateSprintDisplay() {

    if (currentMode !== "sprint") return;

    const target = GAME_MODES.sprint.targetLines;

    const completedLines = Math.min(lines, target);

    const progress = (completedLines / target) * 100;

    document.getElementById("sprint-time").textContent =
        formatGameTime(modeElapsedTime);

    document.getElementById("sprint-lines").textContent =
        `${completedLines}/${target}`;

    document.getElementById("sprint-percentage").textContent =
        `${Math.floor(progress)}%`;

    document.getElementById("sprint-progress-fill").style.width =
        `${progress}%`;
    
    const bestTimeElement = document.getElementById("sprint-best-time");

    if (bestTimeElement) {
        bestTimeElement.textContent =
            sprintBestTime > 0
                ? formatGameTime(sprintBestTime)
                : "--:--.--";
    }
}

function updateBlitzDisplay() {

    if (currentMode !== "blitz") return;

    const timeLimit = GAME_MODES.blitz.timeLimit;

    const remaining = Math.max(0, modeRemainingTime);

    const progress = Math.min(
        100,
        (remaining / timeLimit) * 100
    );

    const timer = document.getElementById("blitz-time");

    const progressFill = document.getElementById(
        "blitz-progress-fill"
    );

    timer.textContent = formatGameTime(remaining);

    document.getElementById("blitz-percentage").textContent =
        `${Math.ceil(progress)}%`;

    progressFill.style.width = `${progress}%`;

    const warning = remaining <= 10;

    timer.classList.toggle("time-warning", warning);

    progressFill.classList.toggle("time-warning", warning);
}

function updateComboDisplay() {

    if (currentMode !== "combo") return;

    document.getElementById("combo-count").textContent =
        Math.max(0, combo);

    document.getElementById("best-combo").textContent =
        comboBestRecord;

    const status = document.getElementById("combo-status");

    status.classList.remove(
        "combo-active",
        "combo-ended"
    );

    if (modeCompleted) {

        status.textContent = "ENDED";
        status.classList.add("combo-ended");

    } else if (comboChallengeStarted) {

        status.textContent = "ACTIVE";
        status.classList.add("combo-active");

    } else {

        status.textContent = "PREPARING";

    }
}

function updateModeDisplay() {

    const isSprint = currentMode === "sprint";
    const isBlitz = currentMode === "blitz";
    const isCombo = currentMode === "combo";
    const isBot = currentMode === "bot";

    const panels = {

        "score-panel":
            isSprint || isCombo || isBot,

        "high-score-panel":
            isSprint || isCombo || isBot,

        "level-panel":
            isSprint || isBlitz || isCombo || isBot,

        "sprint-stats": !isSprint,

        "sprint-progress-container": !isSprint,

        "blitz-stats": !isBlitz,

        "blitz-progress-container": !isBlitz,

        "combo-stats": !isCombo,

        "battle-header": !isBot,

        "bot-area": !isBot,

        "player-board-label": !isBot,

        "player-battle-stats": !isBot
    };

    Object.entries(panels).forEach(([id, hidden]) => {

        const element = document.getElementById(id);

        if (element) {
            element.hidden = hidden;
        }

    });

    document.getElementById("battle-layout")
        .classList.toggle("battle-active", isBot);

    const highScoreLabel =
        document.getElementById("high-score-label");

    if (highScoreLabel) {

        highScoreLabel.textContent = isBlitz
            ? "Best Score"
            : "High Score";
    }

    if (isSprint) {
        updateSprintDisplay();
    }

    if (isBlitz) {
        updateBlitzDisplay();
    }

    if (isCombo) {
        updateComboDisplay();
    }

    if (isBot) {
        updateBattleStats();
        renderBot();
    }

    updateStats();
}

// game mode select
function selectGameMode(mode) {
    if (mode === "bot") {

        openBotMenu();

        return;
    }

    if (!GAME_MODES[mode]) return;

    currentMode = mode;
    resetModeState();
    updateModeDisplay();

    document.getElementById("mode-menu").hidden = true;

    document.getElementById("game-screen").hidden = false;

    const modeName = document.getElementById(
        "current-mode-name"
    );

    modeName.textContent = GAME_MODES[mode].name;

    modeName.style.color = GAME_MODES[mode].color;

    render();
}

function openBotMenu() {

    document.getElementById("mode-menu").hidden = true;

    document.getElementById("game-screen").hidden = true;

    document.getElementById("bot-menu").hidden = false;

    updateBotDifficultyDisplay();
}

function openBattleScreen() {

    currentMode = "bot";

    resetModeState();

    playerWins = 0;
    botWins = 0;
    battleRound = 1;

    cancelBattleRoundTimer();

    battleMatchOver = false;
    battleRoundWinner = null;

    playerAttack = 0;
    botAttack = 0;

    playerIncoming = 0;
    botIncoming = 0;

    botLines = 0;
    botCombo = -1;
    botPiecesPlaced = 0;

    botBoard = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(0)
    );

    botCurrentPiece = null;
    botHeldPiece = null;
    botNextQueue = [];

    document.getElementById("mode-menu")
        .hidden = true;

    document.getElementById("bot-menu")
        .hidden = true;

    document.getElementById("game-screen")
        .hidden = false;

    const modeName =
        document.getElementById("current-mode-name");

    modeName.textContent = "VS BOT";
    modeName.style.color = "#ef4444";

    document.getElementById("start-btn")
        .textContent = "Start Battle";

    updateModeDisplay();

    render();
    renderBot();
    requestAnimationFrame(() => {

    createGarbageIndicator(
        canvas,
        "player-garbage-indicator"
    );

    createGarbageIndicator(
        botCanvas,
        "bot-garbage-indicator"
    );

    updateBattleStats();
});
}


function closeBotMenu() {

    document.getElementById("bot-menu").hidden = true;

    document.getElementById("mode-menu").hidden = false;
}


function selectBotDifficulty(difficulty) {

    if (!BOT_DIFFICULTIES[difficulty]) {
        return;
    }

    selectedBotDifficulty = difficulty;

    updateBotDifficultyDisplay();
}


function updateBotDifficultyDisplay() {

    const config =
        BOT_DIFFICULTIES[selectedBotDifficulty];

    document.querySelectorAll(".difficulty-card")
        .forEach(card => {

            card.classList.toggle(
                "selected",
                card.dataset.difficulty ===
                    selectedBotDifficulty
            );

        });

    const nameElement =
        document.getElementById("selected-bot-name");

    nameElement.textContent = config.name;

    nameElement.style.color = config.color;
}

// return to menu
function returnToMenu() {

    if (gameRunning && !isGameOver) {

        const confirmed = confirm(
            "Return to the main menu? Your current game will end."
        );

        if (!confirmed) return;
    }

cancelStartCountdown();

stopBotLoop();

cancelBattleRoundTimer();

battleMatchOver = false;
battleRoundWinner = null;

resetInputs();
resetLockState();
resetEffects();
resetModeState();

resetBotEngine();

    clearInterval(gameInterval);
    gameInterval = null;

    gameRunning = false;
    isPaused = false;
    isGameOver = false;

    currentPiece = null;

    board = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(0)
    );

    score = 0;
    level = 1;
    lines = 0;
    combo = -1;

    piecesPlaced = 0;
    gameStartTime = 0;
    pauseStartTime = 0;
    totalPausedTime = 0;

    lastActionWasRotation = false;

    heldPiece = null;
    nextQueue = [];
    bag = [];
    canHold = true;

    document.getElementById("start-btn").textContent =
        "Start";

    document.getElementById("pause-btn").textContent =
        "Pause";

    updateStats();
    updatePPS();
    render();

    document.getElementById("game-screen").hidden = true;

    document.getElementById("mode-menu").hidden = false;
        // Hide garbage indicators

    document.querySelectorAll(
        ".garbage-indicator"
    ).forEach(indicator => {

        indicator.hidden = true;
    });
}

// Cancel Starting Countdown

function cancelStartCountdown() {

    clearInterval(countdownTimer);

    countdownTimer = null;

    isCountingDown = false;

    countdownValue = 0;
}


// Start Game Countdown

function startGameCountdown() {

    cancelStartCountdown();

    isCountingDown = true;

    countdownValue = START_COUNTDOWN_SECONDS;

    gameRunning = false;

    render();

    playTone(440, 0.1, "sine", 0.5);

    countdownTimer = setInterval(() => {

        // Wait while settings or another tab is open

        if (settingsOpen || document.hidden) {
            return;
        }

        countdownValue--;

        if (countdownValue <= 0) {

            cancelStartCountdown();

            beginGameplay();

            return;
        }

        playTone(440, 0.1, "sine", 0.5);

        render();

    }, 1000);
}


// Begin Actual Gameplay

function beginGameplay() {

    gameRunning = true;

    gameStartTime = performance.now();

    modeStartTime = gameStartTime;

    pauseStartTime = 0;

    totalPausedTime = 0;

    startGameLoop();

    updateLockDelay();

    startModeTimer();

    if (currentMode === "bot") {

        startBotLoop();
    }

    playTone(880, 0.2, "sine", 0.6);

    showNotification("GO!", "#22c55e");

    render();
}

// Start Game
function startGame(continueBattle = false) {

cancelStartCountdown();

stopBotLoop();

cancelBattleRoundTimer();

gameRunning = false;

    if (currentMode === "bot") {

        resetBotEngine();

        // Reset match only when starting
        // or restarting the entire match

        if (continueBattle !== true) {

            playerWins = 0;
            botWins = 0;
            battleRound = 1;

            battleRecordSaved = false;
        }

        battleMatchOver = false;
        battleRoundWinner = null;
    }
    piecesPlaced = 0;
    gameStartTime = 0;
    pauseStartTime = 0;
    totalPausedTime = 0;

    resetModeState();
    updatePPS();
    combo = -1;
    backToBack = -1;
    lastActionWasRotation = false;
    initAudio();
    
    resetInputs();
    resetLockState();
    resetEffects();
    clearInterval(gameInterval);

    board = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(0)
    );

    score = 0;
    lines = 0;
    level = 1;
    dropSpeed = 800;

    // Reset Advanced Mechanics
    bag = [];
    nextQueue = [];
    heldPiece = null;
    canHold = true;

    isGameOver = false;
    isPaused = false;
    gameRunning = false;

    document.getElementById("start-btn").textContent =
        "Restart Game";

    document.getElementById("pause-btn").textContent =
        "Pause";

// Prepare the player's pieces

fillNextQueue();

updateStats();

updateModeDisplay();

spawnPiece();


// Prepare the bot's pieces

if (currentMode === "bot") {

    fillBotNextQueue();

    spawnBotPiece();

    document.getElementById("start-btn")
        .textContent = "Restart Match";
}


// Display all pieces before starting

render();


// Begin the countdown

startGameCountdown();
}

// Button Events
document
    .getElementById("start-btn")
    .addEventListener("click", startGame);

document
    .getElementById("pause-btn")
    .addEventListener("click", togglePause);


// Sound Toggle Button

const soundButton = document.getElementById("sound-btn");

soundButton.addEventListener("click", () => {

    settings.sound = !settings.sound;

    applySettings();
    persistSettings();

    if (soundEnabled) {
        initAudio();

        if (audioContext) {
            audioContext.resume()
                .then(() => playSound("resume"))
                .catch(() => {});
        }
    }
});


// Settings Button Events
document.getElementById("settings-btn")
    .addEventListener("click", openSettings);

document.getElementById("close-settings")
    .addEventListener("click", closeSettings);

document.getElementById("save-settings")
    .addEventListener("click", saveSettingsForm);

// Reset Default Settings
document.getElementById("reset-settings")
    .addEventListener("click", () => {

        populateSettingsForm(DEFAULT_SETTINGS);

        document.getElementById(
            "binding-message"
        ).textContent = "";
    });

// Live Slider Value Display
SETTING_SLIDERS.forEach(
    ([inputId, valueId, key, unit]) => {

        const input = document.getElementById(inputId);

        input.addEventListener("input", () => {

            document.getElementById(valueId).textContent =
                input.value + unit;
        });
    }
);

// Close When Clicking Outside
document.getElementById("settings-modal")
    .addEventListener("click", event => {

        if (event.target.id === "settings-modal") {
            closeSettings();
        }
    });


// =========================
// MOBILE TOUCH CONTROLS
// =========================

function canUseTouchControls() {
    return (
        gameRunning &&
        !isPaused &&
        !isGameOver &&
        !settingsOpen &&
        currentPiece !== null
    );
}

// Bind Repeating Touch Controls
function bindTouchHold(id, onPress, onRelease) {

    const button = document.getElementById(id);

    let activePointer = null;

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        if (!canUseTouchControls()) return;
        if (activePointer !== null) return;

        activePointer = event.pointerId;

        button.setPointerCapture(event.pointerId);

        button.classList.add("pressed");

        onPress();
    });

    function release(event) {

        if (activePointer !== event.pointerId) return;

        activePointer = null;

        button.classList.remove("pressed");

        onRelease();
    }

    button.addEventListener("pointerup", release);

    button.addEventListener("pointercancel", release);

    button.addEventListener(
        "lostpointercapture",
        release
    );
}

// Bind Single-Action Touch Controls
function bindTouchAction(id, action) {

    const button = document.getElementById(id);

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        if (!canUseTouchControls()) return;

        action();
    });
}

// Move Left
bindTouchHold(
    "touch-left",
    () => startHorizontalMovement(-1),
    () => {
        if (activeDirection === -1) {
            stopHorizontalMovement();
        }
    }
);

// Move Right
bindTouchHold(
    "touch-right",
    () => startHorizontalMovement(1),
    () => {
        if (activeDirection === 1) {
            stopHorizontalMovement();
        }
    }
);

// Soft Drop
bindTouchHold(
    "touch-down",
    startSoftDrop,
    stopSoftDrop
);

// Rotate Clockwise
bindTouchAction(
    "touch-cw",
    () => rotatePiece(1)
);

// Rotate Counterclockwise
bindTouchAction(
    "touch-ccw",
    () => rotatePiece(-1)
);

// Hold Piece
bindTouchAction(
    "touch-hold",
    holdCurrentPiece
);

// Hard Drop
bindTouchAction(
    "touch-hard-drop",
    hardDrop
);

// Prevent Long-Press Context Menu
document.querySelector(".mobile-controls")
    .addEventListener("contextmenu", event => {
        event.preventDefault();
    });

// Pause When Leaving the Website
document.addEventListener("visibilitychange", () => {

    if (document.hidden) {

        resetInputs();

        document.querySelectorAll(
            ".mobile-controls .pressed"
        ).forEach(button => {
            button.classList.remove("pressed");
        });

        if (gameRunning && !isPaused && !isGameOver) {
            togglePause();
        }
    }
});

function isPerfectClear() {

    return board.every(row =>
        row.every(cell => cell === 0)
    );
}

// Initialize Game
loadSettings();
updateStats();
render();
startAnimationLoop();

setInterval(() => {
    if (gameRunning && !isPaused) {
        updatePPS();
    }
}, 100);

// Game Mode Selection Buttons

document.querySelectorAll(".mode-card").forEach(button => {

    button.addEventListener("click", () => {

        selectGameMode(button.dataset.mode);

    });

});

// Return to Main Menu

document.getElementById("back-menu-btn")
    .addEventListener("click", returnToMenu);

    // Bot difficulty selection

document.querySelectorAll(".difficulty-card")
    .forEach(button => {

        button.addEventListener("click", () => {

            selectBotDifficulty(
                button.dataset.difficulty
            );

        });

    });


// Return to main menu
document.getElementById("bot-back-btn")
    .addEventListener("click", closeBotMenu);

// Start battle
document.getElementById("start-bot-btn")
    .addEventListener("click", openBattleScreen);

    // Battle Records Event Listeners

function initializeBattleRecordsUI() {

    document.getElementById(
        "battle-records-btn"
    ).addEventListener(
        "click",
        openBattleRecords
    );

    document.getElementById(
        "close-battle-records-btn"
    ).addEventListener(
        "click",
        closeBattleRecords
    );

    document.getElementById(
        "reset-battle-records-btn"
    ).addEventListener(
        "click",
        resetBattleRecords
    );

    renderBattleRecords();
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeBattleRecordsUI
    );

} else {

    initializeBattleRecordsUI();
}