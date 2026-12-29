// Підключення функціоналу "Чертоги Фрілансера"
import { menuClose } from "./functions.js";

// Підкладка меню, що рухається за курсором
// data-animate - контейнер, data-animate-item - пункт, data-animate-indicator - підкладка
document.querySelectorAll('[data-animate]').forEach(container => {
	const indicator = container.querySelector('[data-animate-indicator]');
	if (!indicator) return;
	container.querySelectorAll('[data-animate-item]').forEach(item => {
		item.addEventListener('mouseenter', () => {
			const itemRect = item.getBoundingClientRect();
			const containerRect = container.getBoundingClientRect();
			// Перша поява - одразу на місці, без руху від попереднього пункту
			const isHidden = !indicator.classList.contains('_active');
			if (isHidden) indicator.style.transition = 'none';
			indicator.style.width = `${itemRect.width}px`;
			indicator.style.height = `${itemRect.height}px`;
			indicator.style.transform = `translate(${itemRect.left - containerRect.left}px, ${itemRect.top - containerRect.top}px)`;
			if (isHidden) {
				indicator.offsetWidth;
				indicator.style.transition = '';
			}
			indicator.classList.add('_active');
		});
	});
	container.addEventListener('mouseleave', () => indicator.classList.remove('_active'));
});

// Закриваємо мобільне меню після переходу за пунктом або по Escape
const isMenuOpen = () => document.documentElement.classList.contains('menu-open');
document.addEventListener('click', e => {
	if (isMenuOpen() && e.target.closest('.menu__link')) menuClose();
});
document.addEventListener('keydown', e => {
	if (isMenuOpen() && e.key === 'Escape') menuClose();
});

// Стан бургера для скрінрідерів
const burger = document.querySelector('.icon-menu');
if (burger) {
	const updateBurger = () => burger.setAttribute('aria-expanded', isMenuOpen());
	new MutationObserver(updateBurger).observe(document.documentElement, { attributeFilter: ['class'] });
	updateBurger();
}

// Відео у кейсах: спершу видно заставку, ролик стартує після завантаження сторінки,
// щоб не гальмувати шрифти й картинки. Якщо в системі вимкнені анімації, лишається заставка
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
	const playVideos = () => document.querySelectorAll('video[data-autoplay]').forEach(video => {
		video.play().catch(() => { });
	});
	// Секунда після load: блок уже проявився, відео не змагається з ним за канал
	const start = () => setTimeout(playVideos, 1000);
	if (document.readyState === 'complete') start();
	else window.addEventListener('load', start);
}

// Висота тексту кейсу для sticky: потрібна, коли текст вищий за екран (див. .case__content)
const contentObserver = new ResizeObserver(entries => entries.forEach(({ target }) => {
	target.style.setProperty('--contentHeight', `${target.offsetHeight}px`);
}));
document.querySelectorAll('.case__content').forEach(item => contentObserver.observe(item));

// Дизайн-системи: перемикач Light / Dark окремо в кожній картці
document.querySelectorAll('[data-system]').forEach(system => {
	const buttons = system.querySelectorAll('[data-system-theme]');
	buttons.forEach(button => button.addEventListener('click', () => {
		system.dataset.theme = button.dataset.systemTheme;
		buttons.forEach(item => item.setAttribute('aria-pressed', item === button));
	}));
	// Картинки другої теми вантажимо заздалегідь, щойно до картки дійшли, щоб перемикання було миттєвим
	const load = () => system.querySelectorAll('img[loading="lazy"]').forEach(image => image.loading = 'eager');
	['pointerenter', 'focusin'].forEach(name => system.addEventListener(name, load, { once: true }));
});
