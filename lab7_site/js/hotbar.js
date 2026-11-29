
const PRESETS_STORAGE_KEY = "tetrisDefensePresets";
const ACTIVE_PRESET_KEY = "tetrisDefenseActivePresetId";

// Получаем сохранённые настройки из ЛР6
function getPresets() {
    try {
        const savedPresets = localStorage.getItem(PRESETS_STORAGE_KEY);

        if (!savedPresets) {
            return [];
        }

        const presets = JSON.parse(savedPresets);

        return Array.isArray(presets) ? presets : [];
    } catch (error) {
        console.error("Ошибка загрузки настроек:", error);
        return [];
    }
}

// Получаем идентификатор активной настройки
function getActivePresetId() {
    return localStorage.getItem(ACTIVE_PRESET_KEY);
}

// Сохраняем выбранную настройку
function setActivePresetId(id) {
    localStorage.setItem(ACTIVE_PRESET_KEY, id);
}

// Отображаем карточки настроек
function renderHotbar() {
    const hotbar = document.querySelector("#hotbar");

    if (!hotbar) {
        return;
    }

    const presets = getPresets();
    const activeId = getActivePresetId();

    hotbar.innerHTML = "";

    if (presets.length === 0) {
        hotbar.innerHTML = "<p>Сохранённых настроек пока нет.</p>";
        return;
    }

    presets.forEach(preset => {
        const card = document.createElement("div");

        card.className = "hotbar-card";

        if (String(preset.id) === String(activeId)) {
            card.classList.add("active");
        }

        card.innerHTML = `
            <strong>${escapeHtml(preset.name)}</strong>
            <span>Скорость: ${escapeHtml(preset.fallSpeed)}</span><br>
            <span>Появление: ${escapeHtml(preset.spawnInterval)}</span><br>
            <span>Прочность: ${escapeHtml(preset.blockHealth)}</span>
        `;

        card.addEventListener("click", () => {
            setActivePresetId(preset.id);
            renderHotbar();
        });

        hotbar.appendChild(card);
    });
}

// Защита текста от вставки HTML-кода
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// Запуск панели быстрого доступа
export function initHotbar() {
    renderHotbar();

    // Обновляем карточки при изменении настроек в другой вкладке
    window.addEventListener("storage", event => {
        if (
            event.key === PRESETS_STORAGE_KEY ||
            event.key === ACTIVE_PRESET_KEY
        ) {
            renderHotbar();
        }
    });
}
