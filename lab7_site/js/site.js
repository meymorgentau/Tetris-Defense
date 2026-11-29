
import { initHotbar } from "./hotbar.js";
import { initHUD } from "./hud.js";
import { initWidget } from "./widget-integration.js";

// Получаем кнопку мобильного меню
const menuToggle = document.querySelector("#menuToggle");

// Получаем навигационную панель
const navigation = document.querySelector("#navigation");

// Открываем и закрываем мобильное меню
menuToggle.addEventListener("click", () => {
    navigation.classList.toggle("open");
});

// Закрываем меню после перехода по ссылке
navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("open");
    });
});

// Инициализируем дополнительные модули сайта
initHotbar();
initHUD();
initWidget();
