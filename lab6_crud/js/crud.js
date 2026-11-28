
// Ключ, под которым будут храниться уровни сложности
const STORAGE_KEY = "tetrisDefensePresets";

// Получаем элементы HTML-страницы
const presetForm = document.querySelector("#presetForm");
const presetsTable = document.querySelector("#presetsTable");
const emptyMessage = document.querySelector("#emptyMessage");

// Стандартные уровни сложности
const defaultPresets = [
    {
        id: crypto.randomUUID(),
        name: "Лёгкий",
        fallSpeed: 60,
        spawnInterval: 4000,
        blockHealth: 1
    },
    {
        id: crypto.randomUUID(),
        name: "Средний",
        fallSpeed: 90,
        spawnInterval: 3000,
        blockHealth: 2
    },
    {
        id: crypto.randomUUID(),
        name: "Сложный",
        fallSpeed: 130,
        spawnInterval: 2000,
        blockHealth: 3
    }
];

// Загружаем уровни из LocalStorage
function loadPresets() {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (savedData) {
        try {
            return JSON.parse(savedData);
        } catch (error) {
            console.error("Ошибка чтения уровней:", error);
        }
    }

    // Если данных ещё нет, используем стандартные уровни
    savePresets(defaultPresets);
    return defaultPresets;
}

// Сохраняем массив уровней в LocalStorage
function savePresets(presets) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
}

// Текущий массив уровней сложности
let presets = loadPresets();

// Защита пользовательского текста от HTML-вставок
function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (symbol) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[symbol];
    });
}

// Отображаем уровни сложности в таблице
function renderTable(items) {
    presetsTable.innerHTML = items.map(preset => `
        <tr data-id="${preset.id}">
            <td>${escapeHtml(preset.name)}</td>
            <td>${preset.fallSpeed}</td>
            <td>${preset.spawnInterval}</td>
            <td>${preset.blockHealth}</td>
            <td>
                <button class="btn-edit" data-id="${preset.id}">
                    Редактировать
                </button>

                <button class="btn-delete" data-id="${preset.id}">
                    Удалить
                </button>
            </td>
        </tr>
    `).join("");

    // Показываем сообщение, если список пуст
    emptyMessage.style.display =
        items.length === 0 ? "block" : "none";
}

// Показываем сохранённые уровни при открытии страницы
renderTable(presets);

// Удаление уровня сложности
presetsTable.addEventListener("click", function (event) {

    // Проверяем, была ли нажата кнопка удаления
    if (event.target.classList.contains("btn-delete")) {

        // Получаем ID выбранного уровня
        const presetId = event.target.dataset.id;

        // Спрашиваем подтверждение удаления
        const confirmed = confirm(
            "Вы действительно хотите удалить этот уровень сложности?"
        );

        if (!confirmed) {
            return;
        }

        // Удаляем уровень из массива
        presets = presets.filter(preset => preset.id !== presetId);

        // Сохраняем обновлённый массив
        savePresets(presets);

        // Обновляем таблицу
        renderTable(presets);

        alert("Уровень сложности удалён!");
    }
});

// Создание нового уровня сложности
presetForm.addEventListener("submit", function (event) {

    // Отменяем стандартную отправку формы
    event.preventDefault();

    // Получаем значения из полей формы
    const name = document.querySelector("#presetName").value.trim();
    const fallSpeed = Number(document.querySelector("#fallSpeed").value);
    const spawnInterval = Number(document.querySelector("#spawnInterval").value);
    const blockHealth = Number(document.querySelector("#blockHealth").value);

    // Проверяем правильность введённых данных
    if (
        name === "" ||
        !Number.isFinite(fallSpeed) ||
        !Number.isFinite(spawnInterval) ||
        !Number.isFinite(blockHealth) ||
        fallSpeed <= 0 ||
        spawnInterval <= 0 ||
        blockHealth <= 0 ||
        !Number.isInteger(blockHealth)
    ) {
        alert("Пожалуйста, заполните все поля корректно!");
        return;
    }

    // Создаём новый объект уровня сложности
    const newPreset = {
        id: crypto.randomUUID(),
        name: name,
        fallSpeed: fallSpeed,
        spawnInterval: spawnInterval,
        blockHealth: blockHealth
    };

    // Добавляем уровень в общий массив
    presets.push(newPreset);

    // Сохраняем обновлённый массив в LocalStorage
    savePresets(presets);

    // Обновляем таблицу
    renderTable(presets);

    // Очищаем форму
    presetForm.reset();

    alert("Новый уровень сложности успешно добавлен!");
});