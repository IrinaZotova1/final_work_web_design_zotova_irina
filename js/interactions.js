const menu = document.getElementById('mobileMenu');
const menuToggle = document.getElementById('menuToggle');
const menuClose = document.getElementById('menuClose');
const menuSearch = document.getElementById('menuSearch');
const menuInput = menuSearch.querySelector('input');
const menuLinks = Array.from(menu.querySelectorAll('.menu-links a'));
const emptyMessage = menu.querySelector('.menu-empty');

function filterMenu() {
    const query = menuInput.value.trim().toLocaleLowerCase('ru');
    for (const link of menuLinks) {
        link.hidden = !link.textContent.toLocaleLowerCase('ru').includes(query);
    }
    emptyMessage.hidden = menuLinks.some(link => !link.hidden);
}

menuToggle.addEventListener('click', () => {
    menu.showModal();
    menuToggle.setAttribute('aria-expanded', 'true');
});
menuClose.addEventListener('click', () => menu.close());
menu.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    menu.close();
});
menu.addEventListener('close', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuInput.value = '';
    filterMenu();
});
menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.hash === '' && link.getAttribute('href') === '#') {
        event.preventDefault();
        return;
    }
    menu.close();
});
menuInput.addEventListener('input', filterMenu);
menuSearch.addEventListener('submit', event => {
    event.preventDefault();
    const result = menuLinks.find(link => !link.hidden && link.hash);
    if (result) result.click();
});
matchMedia('(max-width: 900px)').addEventListener('change', event => {
    if (!event.matches && menu.open) menu.close();
});

const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('animate-in');
        revealObserver.unobserve(entry.target);
    }
}, { threshold: .12 });

document.querySelectorAll('.visit-grid, .backstage-grid, .backstage-bottom-grid')
    .forEach(element => revealObserver.observe(element));

if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const photoObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('photo-entered');
            photoObserver.unobserve(entry.target);
        }
    }, { threshold: .3 });
    document.querySelectorAll('.backstage-image-wrap, .magic-image-wrap')
        .forEach(element => photoObserver.observe(element));
}
