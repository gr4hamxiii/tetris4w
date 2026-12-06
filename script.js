
// Canvas Setup
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

const holdCanvas = document.getElementById("hold");
const holdCtx = holdCanvas.getContext("2d");

const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

// Game Configuration
const COLS = 4;
const ROWS = 26;
const BLOCK_SIZE = 24;
const NEXT_COUNT = 5;
const PREVIEW_SIZE = 20;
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
const LINE_POINTS = [0, 100, 300, 500, 800];

// Game State
let currentPiece = null;
let gameRunning = false;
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
        hardDrop: "Space",
        hold: "KeyC",
        pause: "KeyP"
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

    document.getElementById("high-score").textContent =
        highScore.toLocaleString();

    document.getElementById("level").textContent =
        level;

    document.getElementById("lines").textContent =
        lines;
}

// Add Score
function addScore(points) {
    score += points;

    if (score > highScore) {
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


// Render Game
function render() {
    drawBoard();
    drawGhostPiece();
    drawPiece();

    drawEffects();

    drawHold();
    drawNextQueue();

    if (isGameOver) {
        drawGameOver();
    } else if (isPaused) {
        drawPaused();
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
    clearLines(spin);

    canHold = true;

    spawnPiece();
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

    // Reset combo if no lines are cleared
    if (cleared === 0) {
        combo = -1;

        if (spin) {
            showNotification(spin + "!", "#c084fc");
            playSound("spin");
        }

        return;
    }

    // Increase combo
    combo++;

    // Create line flash effects
    completedRows.forEach(row => {
        addLineFlash(row);
    });

    // Remove completed rows
    board = board.filter(
        row => !row.every(cell => cell !== 0)
    );

    // Restore board height
    while (board.length < ROWS) {
        board.unshift(Array(COLS).fill(0));
    }

    const notifications = [];
    let notificationColor = "#ffffff";

    const clearNames = [
        "",
        "SINGLE",
        "DOUBLE",
        "TRIPLE",
        "TETRIS"
    ];

    const clearColors = [
        "#ffffff",
        "#ffffff",
        "#22c55e",
        "#a855f7",
        "#00d9ff"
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

    // Combo notification and sound
    if (combo >= 1) {
        notifications.push(`${combo} COMBO!`);

        if (!spin) {
            notificationColor = "#facc15";
        }

        playComboSound(combo);
    }

    // Perfect clear detection
    if (isPerfectClear()) {
        notifications.push("PERFECT CLEAR!");

        notificationColor = "#62d8ed";

        playSound("perfectClear");
        shakeBoard();
    }

    if (cleared === 4) {
        shakeBoard();
    }

    // Calculate score
    const points = LINE_POINTS[cleared] * level;

    addScore(points);

    addFloatingScore(
        points,
        Math.max(30, completedRows[0] * BLOCK_SIZE)
    );

    lines += cleared;

    const previousLevel = level;

    updateLevel();
    updateStats();

    // Include level-up notification
    if (level !== previousLevel) {
        notifications.push(`LEVEL ${level}!`);
    }

    // Display all achievements together
    showNotification(
        notifications.join("\n"),
        notificationColor
    );
}



// Update Level and Falling Speed
function updateLevel() {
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

        pauseButton.textContent = "Resume";

    } else {

        pauseButton.textContent = "Pause";

        startGameLoop();
        updateLockDelay();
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

// Game Over
function gameOver() {
    resetInputs();
    resetLockState();
    playSound("gameOver");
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

    dropPiece(true);

    if (!gameRunning || isPaused) return;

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

        dropPiece(true);

    }, Math.max(5, SOFT_DROP_INTERVAL));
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
        </p>

        <p>
            ${formatKey(keys.hardDrop)}: Hard Drop |
            ${formatKey(keys.hold)}: Hold |
            ${formatKey(keys.pause)}: Pause
        </p>
    `;
}


// Keyboard Action Labels
const KEY_LABELS = {
    left: "Move Left",
    right: "Move Right",
    softDrop: "Soft Drop",
    rotateCW: "Rotate Clockwise",
    rotateCCW: "Rotate Counterclockwise",
    hardDrop: "Hard Drop",
    hold: "Hold Piece",
    pause: "Pause Game"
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
document.addEventListener("keydown", event => {

    // Settings Key Binding Mode
    if (settingsOpen) {

        if (event.code === "Escape") {
            event.preventDefault();

            if (listeningAction) {
                listeningAction = null;
                renderKeyBindings();
            } else {
                closeSettings();
            }

            return;
        }

        if (listeningAction) {
            event.preventDefault();

            if (event.repeat) return;

            const allowedKey =
                /^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|Control(Left|Right)|Shift(Left|Right)|Alt(Left|Right)|Tab|CapsLock|Enter|Backspace|Insert|Delete|Home|End|PageUp|PageDown|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Numpad[0-9]|NumpadAdd|NumpadSubtract|NumpadMultiply|NumpadDivide|NumpadDecimal|NumpadEnter)$/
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
        if (!Object.values(settings.keys).includes(event.code)) {
        return;
            }

            event.preventDefault();

            if (event.repeat) return;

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


// Start Game
function startGame() {
    piecesPlaced = 0;
    gameStartTime = performance.now();
    pauseStartTime = 0;
    totalPausedTime = 0;

    updatePPS();
    combo = -1;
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
    gameRunning = true;

    document.getElementById("start-btn").textContent =
        "Restart Game";

    document.getElementById("pause-btn").textContent =
        "Pause";

    fillNextQueue();

    updateStats();
    spawnPiece();
    startGameLoop();
    render();
    if (audioContext) {
    audioContext.resume()
        .then(() => playSound("start"))
        .catch(() => {});
}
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