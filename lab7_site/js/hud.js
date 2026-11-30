
export function initHUD() {
    // Получаем элементы статистики
    const scoreElement = document.querySelector("#score");
    const destroyedBlocksElement = document.querySelector("#destroyedBlocks");
    const gameStatusElement = document.querySelector("#gameStatus");

    // Начальные значения статистики
    let score = 0;
    let destroyedBlocks = 0;
    let gameStatus = "Игра идёт";

    // Обновляем отображение статистики
    function updateHUD() {
        scoreElement.textContent = score;
        destroyedBlocksElement.textContent = destroyedBlocks;
        gameStatusElement.textContent = gameStatus;

        // Удаляем предыдущие классы состояния
        gameStatusElement.classList.remove(
            "status-playing",
            "status-paused",
            "status-gameover"
        );

        // Назначаем оформление в зависимости от состояния
        if (gameStatus === "Игра идёт") {
            gameStatusElement.classList.add("status-playing");
        } else if (gameStatus === "Пауза") {
            gameStatusElement.classList.add("status-paused");
        } else if (gameStatus === "Игра окончена") {
            gameStatusElement.classList.add("status-gameover");
        }
    }

    // Изменяем счёт
    function setScore(value) {
        score = value;
        updateHUD();
    }

    // Изменяем количество уничтоженных блоков
    function setDestroyedBlocks(value) {
        destroyedBlocks = value;
        updateHUD();
    }

    // Изменяем состояние игры
    function setGameStatus(value) {
        gameStatus = value;
        updateHUD();
    }

    // Делаем функции доступными для игрового модуля
    window.updateGameHUD = {
        setScore,
        setDestroyedBlocks,
        setGameStatus
    };

    updateHUD();
}
