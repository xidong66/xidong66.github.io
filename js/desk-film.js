import { travelPlaces } from './travel-data.js';

// Visit each destination once before drawing another frame from the same album.
const roll = travelPlaces.flatMap(place => place.photos.map((photo, order) => ({ place, photo, order })))
  .sort((a, b) => a.order - b.order);
const number = n => String(n).padStart(2, '0');
const text = (en, zh) => window.SitePreferences?.language === 'zh' ? zh : en;

export function initFilm(dialog, openPlace) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  dialog.innerHTML = `
    <button type="button" class="film-close">×</button>
    <div class="film-camera">
      <span class="film-lens" aria-hidden="true"></span>
      <div class="film-brand" aria-hidden="true">Instant<i></i></div>
      <button type="button" class="film-shutter" autofocus></button>
      <div class="film-slot" aria-hidden="true"></div>
    </div>
    <div class="film-tray"><div class="film-stack"></div></div>
    <div class="film-bar">
      <button type="button" class="film-prev">←</button>
      <div><output aria-live="polite"></output><p></p></div>
      <button type="button" class="film-next">→</button>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  const camera = find('.film-shutter'), stack = find('.film-stack');
  let index = 0, drag = null;

  function localize() {
    const label = (element, value) => element.setAttribute('aria-label', value);
    label(dialog, text('Instant camera', '拍立得相机'));
    label(find('.film-close'), text('Close', '关闭'));
    label(camera, text('Press the shutter for the next photo', '按下快门，拍下一张'));
    label(find('.film-prev'), text('Previous photo', '上一张照片'));
    label(find('.film-next'), text('Next photo', '下一张照片'));
    find('.film-bar p').textContent = text('Press the shutter or swipe a print', '按下快门，或左右滑动相纸');
    for (const card of stack.children) {
      const { place } = roll[card.dataset.frame];
      const name = text(...place.names);
      card.querySelector('.film-place span').textContent = name;
      card.querySelector('.film-failure').textContent = text('Photo unavailable', '照片暂时无法载入');
      label(card.querySelector('.film-place'), text(`Find ${name} on the globe`, `在地球仪上查看${name}`));
      label(card.querySelector('.film-photo'), text(`${name} · Next photo`, `${name} · 下一张照片`));
    }
    const place = roll[index].place;
    find('output').textContent = `${number(index + 1)} / ${number(roll.length)}   ·   ${text(...place.names)}`;
  }

  function print(step = 0, throwDirection = 0) {
    if (!dialog.open || !roll.length) return;
    const previous = stack.lastElementChild;
    if (previous) {
      if (previous.contains(document.activeElement)) camera.focus({ preventScroll: true });
      previous.inert = true;
      previous.classList.remove('film-fresh');
      if (throwDirection && !reduced.matches) {
        const from = getComputedStyle(previous).transform;
        previous.animate([{ transform: from }, {
          transform: `translateX(${throwDirection * 155}%) rotate(${throwDirection * 24}deg)`, opacity: 0
        }], { duration: 310, easing: 'ease-out', fill: 'forwards' }).onfinish = () => previous.remove();
      }
    }
    drag = null;
    index = (index + step + roll.length) % roll.length;
    const { place, photo } = roll[index];
    const card = document.createElement('div');
    card.className = 'film-print film-fresh';
    card.dataset.frame = index;
    card.innerHTML = `
      <button type="button" class="film-photo">
        <span hidden class="film-failure"></span><img draggable="false" alt="" decoding="async"/>
      </button>
      <button type="button" class="film-place">
        <span></span>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.4">
          <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12H22"/>
        </svg>
      </button>`;
    const picture = card.querySelector('.film-photo'), image = picture.querySelector('img');
    image.onload = () => image.classList.add('film-exposed');
    image.onerror = () => { picture.querySelector('.film-failure').hidden = false; };
    image.src = new URL(`../${photo.path}`, import.meta.url).href;
    card.querySelector('.film-place').onclick = () => openPlace(place.id);
    card.onanimationend = event => {
      if (event.target === card) card.classList.remove('film-fresh');
    };
    let moved = false;
    picture.onclick = event => {
      if (!moved || event.detail === 0) print(1);
    };
    picture.onpointerdown = event => {
      if (event.button !== 0 || !event.isPrimary || drag) return;
      moved = false;
      drag = { id: event.pointerId, x: event.clientX, dx: 0 };
      picture.setPointerCapture(event.pointerId);
    };
    picture.onpointermove = event => {
      if (drag?.id !== event.pointerId) return;
      drag.dx = event.clientX - drag.x;
      if (!moved && Math.abs(drag.dx) < 6) return;
      moved = true;
      card.classList.remove('film-fresh');
      card.classList.add('film-dragging');
      card.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx * .055}deg)`;
    };
    picture.onpointerup = event => {
      if (drag?.id === event.pointerId && Math.abs(drag.dx) > card.offsetWidth * .22) {
        const direction = Math.sign(drag.dx);
        print(-direction, direction);
      }
    };
    picture.onlostpointercapture = event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      card.classList.remove('film-dragging');
      card.style.removeProperty('transform');
    };
    stack.append(card);
    while (stack.childElementCount > 3) stack.firstElementChild.remove();
    localize();
  }

  find('.film-close').onclick = () => dialog.close();
  find('.film-prev').onclick = () => print(-1);
  find('.film-next').onclick = camera.onclick = () => print(1);
  dialog.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) print(event.key === 'ArrowLeft' ? -1 : 1);
  });
  function update() {
    if (dialog.open) {
      if (!stack.children.length) print();
    } else {
      drag = null;
      stack.replaceChildren();
    }
  }
  if ('ontoggle' in dialog) dialog.addEventListener('toggle', update);
  else new MutationObserver(update).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  window.addEventListener('xw:languagechange', localize);
  localize();
}
