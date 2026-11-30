
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const pauseButton = document.getElementById("pauseButton");
const restartButton = document.getElementById("restartButton");

// Кнопки мобильного управления
const moveLeftButton = document.getElementById("moveLeftButton");
const moveRightButton = document.getElementById("moveRightButton");
const fireButton = document.getElementById("fireButton");

// Ключи LocalStorage
const PRESETS_STORAGE_KEY = "tetrisDefensePresets";
const ACTIVE_PRESET_KEY = "tetrisDefenseActivePresetId";

// Настройки сложности по умолчанию
const DEFAULT_SETTINGS = {
    fallSpeed: 120,
    spawnInterval: 3000,
    blockHealth: 1
};

// Параметры постепенного усложнения
const DIFFICULTY_STEP_TIME = 30;
const FALL_SPEED_INCREASE = 0.10;
const SPAWN_INTERVAL_DECREASE = 0.10;
const MAX_FALL_SPEED_MULTIPLIER = 2.5;
const MIN_SPAWN_INTERVAL = 500;

// Текущие настройки игры
let gameSettings = { ...DEFAULT_SETTINGS };

// Размеры игрового поля
const CELL_SIZE = 30;
const GRID_WIDTH = 10;
const GRID_HEIGHT = 20;

// Игровое поле
const grid = Array.from(
    { length: GRID_HEIGHT },
    () => Array(GRID_WIDTH).fill(null)
);

// Пушка
const cannon = {
    x: 130,
    y: 564,
    width: 40,
    height: 16,
    speed: 260
};

// Состояние клавиш
const keys = {
    a: false,
    d: false
};

// Мобильное управление
let touchDirection = null;
let activeControlPointerId = null;

// Игровые объекты
const bullets = [];
const currentShapes = [];

// Состояние игры
let score = 0;
let destroyedBlocks = 0;
let gameOver = false;
let paused = false;
let lastTime = 0;

// Таймеры
let spawnElapsed = 0;
let gameElapsed = 0;
let ambientUpdateElapsed = 0;

// Фигуры
const shapes = [
    {
        name: "O",
        cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
        color: "#ff96c8"
    },
    {
        name: "I",
        cells: [[0, 0], [1, 0], [2, 0], [3, 0]],
        color: "#b464ff"
    },
    {
        name: "T",
        cells: [[0, 0], [1, 0], [2, 0], [1, 1]],
        color: "#50b4ff"
    },
    {
        name: "L",
        cells: [[0, 0], [0, 1], [0, 2], [1, 2]],
        color: "#dc8cff"
    },
    {
        name: "Square",
        cells: [[0, 0], [1, 0], [0, 1], [1, 1]],
        color: "#ffdc50"
    }
];

// Передача состояния игры в HUD
function updateGameStatus(status) {
    console.log("Передача состояния в HUD:", status);
    console.log("Объект HUD:", window.updateGameHUD);

    if (window.updateGameHUD) {
        window.updateGameHUD.setGameStatus(status);
    } else {
        console.error("Объект HUD не найден!");
    }
}

// Загрузка выбранного уровня сложности
function loadGameSettings() {
    try {
        const savedPresets = localStorage.getItem(PRESETS_STORAGE_KEY);
        const activePresetId = localStorage.getItem(ACTIVE_PRESET_KEY);

        if (!savedPresets || !activePresetId) {
            gameSettings = { ...DEFAULT_SETTINGS };
            return;
        }

        const presets = JSON.parse(savedPresets);

        if (!Array.isArray(presets)) {
            gameSettings = { ...DEFAULT_SETTINGS };
            return;
        }

        const activePreset = presets.find(
            preset => String(preset.id) === String(activePresetId)
        );

        if (!activePreset) {
            gameSettings = { ...DEFAULT_SETTINGS };
            return;
        }

        const fallSpeed = Number(activePreset.fallSpeed);
        const spawnInterval = Number(activePreset.spawnInterval);
        const blockHealth = Number(activePreset.blockHealth);

        if (
            !Number.isFinite(fallSpeed) ||
            !Number.isFinite(spawnInterval) ||
            !Number.isInteger(blockHealth) ||
            fallSpeed <= 0 ||
            spawnInterval <= 0 ||
            blockHealth <= 0
        ) {
            gameSettings = { ...DEFAULT_SETTINGS };
            return;
        }

        gameSettings = {
            fallSpeed,
            spawnInterval,
            blockHealth
        };

        console.log("Загружен уровень сложности:", activePreset.name);
        console.log("Начальные настройки:", gameSettings);

    } catch (error) {
        console.error("Ошибка загрузки настроек:", error);
        gameSettings = { ...DEFAULT_SETTINGS };
    }
}

// Получение текущей скорости падения
function getCurrentFallSpeed() {
    const difficultyLevel = Math.floor(
        gameElapsed / DIFFICULTY_STEP_TIME
    );

    const multiplier = Math.min(
        Math.pow(1 + FALL_SPEED_INCREASE, difficultyLevel),
        MAX_FALL_SPEED_MULTIPLIER
    );

    return gameSettings.fallSpeed * multiplier;
}

// Получение текущего интервала появления фигур
function getCurrentSpawnInterval() {
    const difficultyLevel = Math.floor(
        gameElapsed / DIFFICULTY_STEP_TIME
    );

    const interval = gameSettings.spawnInterval *
        Math.pow(1 - SPAWN_INTERVAL_DECREASE, difficultyLevel);

    return Math.max(interval, MIN_SPAWN_INTERVAL);
}

// Плавное изменение фонового освещения
function interpolateColor(start, end, amount) {
    const startValues = start.match(/\w\w/g).map(
        value => parseInt(value, 16)
    );

    const endValues = end.match(/\w\w/g).map(
        value => parseInt(value, 16)
    );

    const channels = startValues.map((startValue, index) =>
        Math.round(
            startValue + (endValues[index] - startValue) * amount
        )
    );

    return `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
}

function updateAmbientLighting() {
    // Полный переход от синего к красному примерно за 4 минуты
    const progress = Math.min(gameElapsed / 240, 1);

    let color;

    if (progress <= 0.5) {
        color = interpolateColor(
            "#4f9dff",
            "#a45bff",
            progress * 2
        );
    } else {
        color = interpolateColor(
            "#a45bff",
            "#ff5364",
            (progress - 0.5) * 2
        );
    }

    document.body.style.setProperty("--ambient-color", color);
}

// Создание новой фигуры
function createShape() {
    const template = shapes[
        Math.floor(Math.random() * shapes.length)
    ];

    const cells = template.cells.map(cell => [...cell]);

    const shapeWidth = Math.max(
        ...cells.map(cell => cell[0])
    ) + 1;

    const shape = {
        name: template.name,
        cells: cells,
        color: template.color,
        x: 0,
        y: 0,

        cellHealth: cells.map(
            () => gameSettings.blockHealth
        )
    };

    const possiblePositions = Array.from(
        { length: GRID_WIDTH - shapeWidth + 1 },
        (_, index) => index
    ).sort(() => Math.random() - 0.5);

    for (const position of possiblePositions) {
        shape.x = position;

        if (canPlaceShape(shape, 0)) {
            currentShapes.push(shape);
            return;
        }
    }

    gameOver = true;
    updateGameStatus("Игра окончена");

    console.log("GAME OVER: нет места для новой фигуры.");
}

// Проверка столкновений двух прямоугольников
function intersects(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

// Проверка возможности размещения фигуры
function canPlaceShape(shape, newY, ignoredShape = null) {
    for (const [cellX, cellY] of shape.cells) {
        const column = shape.x + cellX;

        const row = Math.floor(
            (newY + cellY * CELL_SIZE) / CELL_SIZE
        );

        if (column < 0 || column >= GRID_WIDTH) {
            return false;
        }

        if (row < 0 || row >= GRID_HEIGHT) {
            return false;
        }

        if (grid[row][column] !== null) {
            return false;
        }
    }

    for (const otherShape of currentShapes) {
        if (otherShape === ignoredShape) {
            continue;
        }

        for (const [cellX, cellY] of shape.cells) {
            const cellRect = {
                x: (shape.x + cellX) * CELL_SIZE,
                y: newY + cellY * CELL_SIZE,
                width: CELL_SIZE,
                height: CELL_SIZE
            };

            for (const [otherX, otherY] of otherShape.cells) {
                const otherRect = {
                    x: (otherShape.x + otherX) * CELL_SIZE,
                    y: otherShape.y + otherY * CELL_SIZE,
                    width: CELL_SIZE,
                    height: CELL_SIZE
                };

                if (intersects(cellRect, otherRect)) {
                    return false;
                }
            }
        }
    }

    return true;
}

// Удаление фигуры из массива падающих фигур
function removeShape(shape) {
    const index = currentShapes.indexOf(shape);

    if (index !== -1) {
        currentShapes.splice(index, 1);
    }
}

// Закрепление фигуры на поле
function lockShape(shape) {
    if (!currentShapes.includes(shape)) {
        return;
    }

    let lockY = Math.floor(shape.y / CELL_SIZE) * CELL_SIZE;

    while (
        lockY >= 0 &&
        !canPlaceShape(shape, lockY, shape)
    ) {
        lockY -= CELL_SIZE;
    }

    if (lockY < 0) {
        gameOver = true;
        updateGameStatus("Игра окончена");
        return;
    }

    for (const [cellX, cellY] of shape.cells) {
        const column = shape.x + cellX;
        const row = Math.floor(lockY / CELL_SIZE) + cellY;

        if (
            row >= 0 && row < GRID_HEIGHT &&
            column >= 0 && column < GRID_WIDTH
        ) {
            grid[row][column] = shape.color;
        }
    }

    removeShape(shape);

    clearFullLines();
}

// Удаление заполненных линий
function clearFullLines() {
    let cleared = 0;

    for (let row = GRID_HEIGHT - 1; row >= 0; row--) {
        if (grid[row].every(cell => cell !== null)) {
            grid.splice(row, 1);
            grid.unshift(Array(GRID_WIDTH).fill(null));

            cleared++;
            row++;
        }
    }

    if (cleared > 0) {
        score += cleared * 100;
        updateScore();
    }
}

// Обновление счёта и статистики HUD
function updateScore() {
    if (window.updateGameHUD) {
        window.updateGameHUD.setScore(score);
        window.updateGameHUD.setDestroyedBlocks(destroyedBlocks);
    } else if (scoreElement) {
        scoreElement.textContent = score;
    }
}

// Движение пушки
function updateCannon(deltaTime) {
    if (keys.a || touchDirection === "left") {
        cannon.x -= cannon.speed * deltaTime;
    }

    if (keys.d || touchDirection === "right") {
        cannon.x += cannon.speed * deltaTime;
    }

    cannon.x = Math.max(
        0,
        Math.min(canvas.width - cannon.width, cannon.x)
    );
}

// Создание пули
function shoot() {
    if (gameOver || paused) return;

    bullets.push({
        x: cannon.x + cannon.width / 2 - 3,
        y: cannon.y - 12,
        width: 6,
        height: 12,
        speed: 450
    });
}

// Обновление пуль
function updateBullets(deltaTime) {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];

        bullet.y -= bullet.speed * deltaTime;

        let bulletHit = false;

        for (let s = currentShapes.length - 1; s >= 0; s--) {
            const shape = currentShapes[s];

            for (let j = shape.cells.length - 1; j >= 0; j--) {
                const [cellX, cellY] = shape.cells[j];

                const cellRect = {
                    x: (shape.x + cellX) * CELL_SIZE,
                    y: shape.y + cellY * CELL_SIZE,
                    width: CELL_SIZE,
                    height: CELL_SIZE
                };

                if (intersects(bullet, cellRect)) {
                    shape.cellHealth[j]--;

                    if (shape.cellHealth[j] <= 0) {
                        destroyCell(shape, j);
                    }

                    bulletHit = true;
                    break;
                }
            }

            if (bulletHit) {
                break;
            }
        }

        if (
            bulletHit ||
            bullet.y + bullet.height < 0
        ) {
            bullets.splice(i, 1);
        }
    }
}

// Разрушение кубика падающей фигуры
function destroyCell(shape, index) {
    if (!currentShapes.includes(shape)) {
        return;
    }

    shape.cells.splice(index, 1);
    shape.cellHealth.splice(index, 1);

    destroyedBlocks++;
    score += 10;

    updateScore();

    if (shape.cells.length === 0) {
        removeShape(shape);
    }
}

// Обновление падающих фигур
function updateShapes(deltaTime) {
    const sortedShapes = [...currentShapes].sort(
        (a, b) => b.y - a.y
    );

    const fallSpeed = getCurrentFallSpeed();

    for (const shape of sortedShapes) {
        if (!currentShapes.includes(shape)) {
            continue;
        }

        const nextY = shape.y + fallSpeed * deltaTime;

        if (canPlaceShape(shape, nextY, shape)) {
            shape.y = nextY;
        } else {
            lockShape(shape);
        }

        if (gameOver) {
            return;
        }
    }
}

// Таймер появления новых фигур
function updateSpawn(deltaTime) {
    spawnElapsed += deltaTime * 1000;

    const currentInterval = getCurrentSpawnInterval();

    while (
        spawnElapsed >= currentInterval &&
        !gameOver
    ) {
        spawnElapsed -= currentInterval;
        createShape();
    }
}

// Отрисовка сетки
function drawGrid() {
    ctx.strokeStyle = "#29364d";
    ctx.lineWidth = 1;

    for (let column = 0; column <= GRID_WIDTH; column++) {
        ctx.beginPath();
        ctx.moveTo(column * CELL_SIZE, 0);
        ctx.lineTo(column * CELL_SIZE, canvas.height);
        ctx.stroke();
    }

    for (let row = 0; row <= GRID_HEIGHT; row++) {
        ctx.beginPath();
        ctx.moveTo(0, row * CELL_SIZE);
        ctx.lineTo(canvas.width, row * CELL_SIZE);
        ctx.stroke();
    }
}

// Отрисовка закреплённых кубиков
function drawLockedBlocks() {
    for (let row = 0; row < GRID_HEIGHT; row++) {
        for (let column = 0; column < GRID_WIDTH; column++) {
            if (grid[row][column] !== null) {
                ctx.fillStyle = grid[row][column];

                ctx.fillRect(
                    column * CELL_SIZE + 1,
                    row * CELL_SIZE + 1,
                    CELL_SIZE - 2,
                    CELL_SIZE - 2
                );
            }
        }
    }
}

// Отрисовка падающих фигур
function drawShapes() {
    for (const shape of currentShapes) {
        for (let i = 0; i < shape.cells.length; i++) {
            const [cellX, cellY] = shape.cells[i];

            const x = (shape.x + cellX) * CELL_SIZE;
            const y = shape.y + cellY * CELL_SIZE;

            ctx.fillStyle = shape.color;

            ctx.fillRect(
                x + 1,
                y + 1,
                CELL_SIZE - 2,
                CELL_SIZE - 2
            );

            if (shape.cellHealth[i] > 1) {
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 12px Arial";
                ctx.textAlign = "center";

                ctx.fillText(
                    shape.cellHealth[i],
                    x + CELL_SIZE / 2,
                    y + CELL_SIZE / 2 + 4
                );
            }
        }
    }
}

// Отрисовка пушки
function drawCannon() {
    ctx.fillStyle = "#80cfff";

    ctx.fillRect(
        cannon.x,
        cannon.y,
        cannon.width,
        cannon.height
    );

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
        cannon.x + 16,
        cannon.y - 12,
        8,
        12
    );
}

// Отрисовка пуль
function drawBullets() {
    ctx.fillStyle = "#ffffff";

    for (const bullet of bullets) {
        ctx.fillRect(
            bullet.x,
            bullet.y,
            bullet.width,
            bullet.height
        );
    }
}

// Сообщение о паузе
function drawPause() {
    if (!paused) return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#80cfff";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "ПАУЗА",
        canvas.width / 2,
        canvas.height / 2
    );
}

// Сообщение о завершении игры
function drawGameOver() {
    if (!gameOver) return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ff7777";
    ctx.font = "bold 28px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "GAME OVER",
        canvas.width / 2,
        canvas.height / 2
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "14px Arial";

    ctx.fillText(
        "Нажми «Начать заново»",
        canvas.width / 2,
        canvas.height / 2 + 35
    );
}

// Отрисовка всей игры
function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawGrid();
    drawLockedBlocks();
    drawShapes();
    drawCannon();
    drawBullets();

    drawPause();
    drawGameOver();
}

// Переключение паузы
function togglePause() {
    if (gameOver) return;

    paused = !paused;

    // Останавливаем мобильное движение при паузе
    touchDirection = null;
    activeControlPointerId = null;

    pauseButton.textContent = paused
        ? "Продолжить"
        : "Пауза";

    updateGameStatus(
        paused ? "Пауза" : "Игра идёт"
    );

    lastTime = 0;
}

// Перезапуск игры
function restartGame() {
    loadGameSettings();

    for (let row = 0; row < GRID_HEIGHT; row++) {
        grid[row].fill(null);
    }

    bullets.length = 0;
    currentShapes.length = 0;

    cannon.x = 130;

    score = 0;
    destroyedBlocks = 0;

    gameOver = false;
    paused = false;

    keys.a = false;
    keys.d = false;

    touchDirection = null;
    activeControlPointerId = null;

    spawnElapsed = 0;
    gameElapsed = 0;
    ambientUpdateElapsed = 0;
    lastTime = 0;

    updateAmbientLighting();

    updateScore();
    updateGameStatus("Игра идёт");

    pauseButton.textContent = "Пауза";

    createShape();
}

// Игровой цикл
function gameLoop(timestamp) {
    const deltaTime = lastTime === 0
        ? 0
        : Math.min((timestamp - lastTime) / 1000, 0.05);

    lastTime = timestamp;

    if (!gameOver && !paused) {
        gameElapsed += deltaTime;

        // Обновляем цвет освещения каждые полсекунды
        ambientUpdateElapsed += deltaTime;

        if (ambientUpdateElapsed >= 0.5) {
            ambientUpdateElapsed = 0;
            updateAmbientLighting();
        }

        updateCannon(deltaTime);
        updateBullets(deltaTime);
        updateSpawn(deltaTime);
        updateShapes(deltaTime);
    }

    drawGame();

    requestAnimationFrame(gameLoop);
}

// Управление клавиатурой
document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (key === "a") keys.a = true;
    if (key === "d") keys.d = true;

    if (event.code === "Space") {
        event.preventDefault();

        if (!event.repeat) {
            shoot();
        }
    }

    if (key === "p" && !event.repeat) {
        togglePause();
    }

    if (key === "r" && gameOver) {
        restartGame();
    }
});

// Отпускание клавиш
document.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();

    if (key === "a") keys.a = false;
    if (key === "d") keys.d = false;
});

// Подключение кнопки движения
function bindMovementButton(button, direction) {
    if (!button) return;

    button.style.touchAction = "none";

    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();

        if (gameOver || paused) return;

        if (activeControlPointerId !== null) return;

        activeControlPointerId = event.pointerId;
        touchDirection = direction;

        button.setPointerCapture(event.pointerId);
    });

    function stopMovement(event) {
        if (event.pointerId !== activeControlPointerId) {
            return;
        }

        touchDirection = null;
        activeControlPointerId = null;
    }

    button.addEventListener("pointerup", stopMovement);
    button.addEventListener("pointercancel", stopMovement);
    button.addEventListener("lostpointercapture", stopMovement);
}

// Подключаем кнопки движения
bindMovementButton(moveLeftButton, "left");
bindMovementButton(moveRightButton, "right");

// Подключаем кнопку стрельбы
if (fireButton) {
    fireButton.style.touchAction = "none";

    fireButton.addEventListener("pointerdown", (event) => {
        event.preventDefault();

        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        shoot();
    });
}

// На игровом поле оставляем стрельбу мышью
canvas.addEventListener("click", (event) => {
    shoot();
});

// Останавливаем движение при потере фокуса окна
window.addEventListener("blur", () => {
    touchDirection = null;
    activeControlPointerId = null;

    keys.a = false;
    keys.d = false;
});

// Кнопки управления игрой
pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", restartGame);

// Загрузка настроек сложности
loadGameSettings();

// Устанавливаем начальный цвет освещения
updateAmbientLighting();

// Первая фигура появляется сразу
createShape();

// Начальная статистика HUD
updateScore();
updateGameStatus("Игра идёт");

// Запуск игры
requestAnimationFrame(gameLoop);
