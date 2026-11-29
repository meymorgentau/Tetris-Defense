
export function initWidget() {
    // Проверяем наличие игрового поля
    const canvas = document.querySelector("#gameCanvas");

    if (!canvas) {
        console.error("Игровое поле не найдено!");
        return;
    }

    // Подключаем игровой движок из лабораторной №5
    import("../../game.js")
        .then(() => {
            console.log("Игровой движок успешно подключён!");
        })
        .catch(error => {
            console.error("Ошибка подключения игры:", error);
        });
}
