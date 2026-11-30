
alert("Файл crud.js успешно запущен!");

// Ключ, под которым будут храниться уровни сложности
const STORAGE_KEY = "tetrisDefensePresets";

// Ключ для хранения выбранного уровня сложности
const ACTIVE_PRESET_KEY = "tetrisDefenseActivePresetId";

// Получаем элементы HTML-страницы
const presetForm = document.querySelector("#presetForm");
const presetsTable = document.querySelector("#presetsTable");
const emptyMessage = document.querySelector("#emptyMessage");

// Получаем элементы фильтра
const speedFilter = document.querySelector("#speedFilter");
const resetFilter = document.querySelector("#resetFilter");

// Создание уникального идентификатора уровня
function generateId() {
    if (
        globalThis.crypto &&
        typeof globalThis.crypto.randomUUID === "function"
    ) {
        return globalThis.crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).substring(2);
}

// Стандартные уровни сложности
const defaultPresets = [
    {
        id: generateId(),
        name: "Лёгкий",
        fallSpeed: 60,
        spawnInterval: 4000,
        blockHealth: 1
    },
    {
        id: generateId(),
        name: "Средний",
        fallSpeed: 90,
        spawnInterval: 3000,
        blockHealth: 2
    },
    {
        id: generateId(),
        name: "Сложный",
        fallSpeed: 130,
        spawnInterval: 2000,
        blockHealth: 3
    }
];

// Загружаем уровни из LocalStorage
function loadPresets() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData) {
            const parsedData = JSON.parse(savedData);

            if (Array.isArray(parsedData)) {
                return parsedData;
            }
        }

        // Если сохранённых данных нет, создаём стандартные уровни
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(defaultPresets)
        );

        return defaultPresets;

    } catch (error) {
        console.error("Ошибка загрузки уровней:", error);

        alert("Не удалось загрузить уровни сложности: " + error.message);

        return defaultPresets;
    }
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
                <button class="btn-use" data-id="${preset.id}">
                    ${localStorage.getItem(ACTIVE_PRESET_KEY) === preset.id
            ? "Выбрано"
            : "Использовать в игре"}
                </button>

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

// Фильтрация уровней по скорости падения
function filterPresets() {

    // Получаем значение минимальной скорости
    const minSpeed = Number(speedFilter.value);

    // Если поле пустое, показываем все уровни
    if (speedFilter.value === "") {
        renderTable(presets);
        return;
    }

    // Оставляем уровни с нужной скоростью
    const filteredPresets = presets.filter(preset =>
        preset.fallSpeed >= minSpeed
    );

    // Отображаем результат
    renderTable(filteredPresets);
}

// Запускаем фильтр при изменении значения
speedFilter.addEventListener("input", filterPresets);

// Сбрасываем фильтр
resetFilter.addEventListener("click", function () {
    speedFilter.value = "";
    renderTable(presets);
});

// Переключение строки в режим редактирования
function editPreset(presetId) {

    const preset = presets.find(item => item.id === presetId);

    if (!preset) {
        return;
    }

    const row = presetsTable.querySelector(`tr[data-id="${presetId}"]`);

    row.innerHTML = `
        <td>
            <input type="text" class="edit-name"
                value="${escapeHtml(preset.name)}" required>
        </td>

        <td>
            <input type="number" class="edit-speed"
                value="${preset.fallSpeed}" min="1" required>
        </td>

        <td>
            <input type="number" class="edit-interval"
                value="${preset.spawnInterval}" min="1" required>
        </td>

        <td>
            <input type="number" class="edit-health"
                value="${preset.blockHealth}" min="1" step="1" required>
        </td>

        <td>
            <button class="btn-save" data-id="${presetId}">
                Сохранить
            </button>

            <button class="btn-cancel" data-id="${presetId}">
                Отмена
            </button>
        </td>
    `;
}

// Сохранение изменений уровня
function updatePreset(presetId, row) {

    const name = row.querySelector(".edit-name").value.trim();
    const fallSpeed = Number(row.querySelector(".edit-speed").value);
    const spawnInterval = Number(row.querySelector(".edit-interval").value);
    const blockHealth = Number(row.querySelector(".edit-health").value);

    // Проверяем правильность данных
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

    // Обновляем нужный уровень
    presets = presets.map(preset => {

        if (preset.id === presetId) {
            return {
                ...preset,
                name: name,
                fallSpeed: fallSpeed,
                spawnInterval: spawnInterval,
                blockHealth: blockHealth
            };
        }

        return preset;
    });

    // Сохраняем изменения
    savePresets(presets);

    // Обновляем таблицу с учётом фильтра
    filterPresets();

    alert("Изменения успешно сохранены!");
}

// Обработчик нажатий на кнопки таблицы
// Используется делегирование событий
presetsTable.addEventListener("click", function (event) {

    const button = event.target.closest("button");

    if (!button || !presetsTable.contains(button)) {
        return;
    }

    const presetId = button.dataset.id;

    // Выбор уровня сложности для игры
    if (button.classList.contains("btn-use")) {

        localStorage.setItem(ACTIVE_PRESET_KEY, presetId);

        // Обновляем таблицу, чтобы показать выбранный уровень
        filterPresets();

        alert("Уровень сложности выбран для игры!");
        return;
    }

    // Редактирование уровня
    if (button.classList.contains("btn-edit")) {
        editPreset(presetId);
        return;
    }

    // Сохранение изменений
    if (button.classList.contains("btn-save")) {
        const row = button.closest("tr");
        updatePreset(presetId, row);
        return;
    }

    // Отмена редактирования
    if (button.classList.contains("btn-cancel")) {
        filterPresets();
        return;
    }

    // Удаление уровня
    if (button.classList.contains("btn-delete")) {

        const confirmed = confirm(
            "Вы действительно хотите удалить этот уровень сложности?"
        );

        if (!confirmed) {
            return;
        }

        presets = presets.filter(preset => preset.id !== presetId);

        savePresets(presets);

        // Если удалили выбранный уровень, сбрасываем выбор
        if (localStorage.getItem(ACTIVE_PRESET_KEY) === presetId) {
            localStorage.removeItem(ACTIVE_PRESET_KEY);
        }

        // Обновляем таблицу с учётом фильтра
        filterPresets();

        alert("Уровень сложности удалён!");
    }
});

// Создание нового уровня сложности
presetForm.addEventListener("submit", function (event) {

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
        id: generateId(),
        name: name,
        fallSpeed: fallSpeed,
        spawnInterval: spawnInterval,
        blockHealth: blockHealth
    };

    presets.push(newPreset);

    savePresets(presets);

    // Обновляем таблицу с учётом фильтра
    filterPresets();

    presetForm.reset();

    alert("Новый уровень сложности успешно добавлен!");
});

// Показываем сохранённые уровни при открытии страницы
renderTable(presets);
