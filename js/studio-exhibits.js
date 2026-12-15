import { drawSection } from './studio-section.js';
// All illustrations and events here are synthetic. No external records are loaded.
const t = (en, zh) => window.SitePreferences?.language === 'zh' ? zh : en;
const titles = {
  pathology: ['Pathology', '病理切片'],
  spatial: ['Spatial transcriptomics', '空间转录组'],
  ehr: ['Electronic health record', '电子健康记录'],
  archive: ['Specimen archive', '样本档案柜'],
  library: ['Research notebooks', '研究手记'],
};
const names = Object.keys(titles);
const link = kind => `<button class="ex-link" data-exhibit="${kind}">${t(...titles[kind])} <span aria-hidden="true">↗</span></button>`;
function tissueImage() {
  const image = document.createElement('canvas');
  image.width = 1440; image.height = 900;
  drawSection(image.getContext('2d'));
  return image;
}

function microscope(panel, spatial, field, tissue) {
  const channels = [t('Pattern A', '模式 A'), t('Pattern B', '模式 B'), t('Tissue only', '仅看切片')];
  const help = t('Drag or use the arrow keys to pan when zoomed in.', '放大后拖动或使用方向键平移。');
  panel.innerHTML = `
    <div class="ex-lens">
      <canvas width="1440" height="900" tabindex="0" role="img"
        aria-label="${t('Simulated H&E slide with pink fibres and violet nuclei.', '模拟 H&E 染色切片，浅粉色纤维与淡紫色细胞核。')} ${help}"></canvas>
      <span class="ex-id">H&amp;E · 01</span>
      ${spatial ? `<span class="ex-key">${t('Low', '低')}<i></i>${t('High', '高')}</span>` : ''}
    </div>
    <div class="ex-controls">
      ${spatial ? `<div class="ex-channels">${channels.map((name, i) => `<button data-channel="${i}">${name}</button>`).join('')}</div>` : ''}
      <div class="ex-zoom">
        <button data-step="-1" aria-label="${t('Zoom out', '缩小')}">−</button>
        <button data-step="0" aria-label="${t('Reset view', '重置视图')}"></button>
        <button data-step="1" aria-label="${t('Zoom in', '放大')}">+</button>
      </div>
    </div>
    <p>${spatial ? t('Color indicates simulated expression. Compare both patterns on the same tissue section.', '色带表示模拟表达量。切换模式，对比同一切片上的空间分布。') : help}</p>
    ${link(spatial ? 'pathology' : 'spatial')}`;
  const canvas = panel.querySelector('canvas'), ctx = canvas.getContext('2d');
  const key = panel.querySelector('.ex-key');
  const levels = [1, 1.5, 2, 3, 4];
  const steps = panel.querySelectorAll('[data-step]');
  const overlay = document.createElement('canvas');
  function paintField() {
    overlay.width = 1440; overlay.height = 900;
    drawSection(overlay.getContext('2d'),field.channel);
  }
  function draw() {
    const z = levels[field.level];
    field.x = Math.max(0, Math.min(720 - 720 / z, field.x));
    field.y = Math.max(0, Math.min(450 - 450 / z, field.y));
    ctx.setTransform(z, 0, 0, z, -field.x * 2 * z, -field.y * 2 * z);
    ctx.fillStyle = spatial && field.channel !== 2 ? '#182346' : '#f6f7fc';
    ctx.fillRect(0, 0, tissue.width, tissue.height);
    ctx.drawImage(tissue, 0, 0);
    if (spatial && field.channel !== 2) ctx.drawImage(overlay, 0, 0);
    canvas.classList.toggle('ex-pannable', z > 1);
    steps[0].disabled = field.level === 0;
    steps[1].textContent = z + '×';
    steps[2].disabled = field.level === levels.length - 1;
  }
  function changeChannel(index) {
    field.channel = index;
    for (const button of panel.querySelectorAll('[data-channel]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.channel) === index));
    }
    key.hidden = index === 2;
    if (index !== 2) paintField();
    draw();
  }
  for (const button of panel.querySelectorAll('[data-channel]')) button.onclick = () => changeChannel(Number(button.dataset.channel));
  for (const button of steps) button.onclick = () => {
    const step = Number(button.dataset.step), before = levels[field.level];
    field.level = step ? field.level + step : 0;
    const delta = (1 / before - 1 / levels[field.level]) / 2;
    field.x += delta * 720;
    field.y += delta * 450;
    draw();
  };
  canvas.onkeydown = event => {
    const direction = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
    if (!direction || !field.level) return;
    event.preventDefault();
    field.x += direction[0] * 40 / levels[field.level];
    field.y += direction[1] * 40 / levels[field.level];
    draw();
  };
  let origin;
  canvas.onpointerdown = event => {
    if (!field.level || !event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    origin = { x: event.clientX, y: event.clientY, left: field.x, top: field.y };
  };
  canvas.onpointermove = event => {
    if (!origin || !event.isPrimary || !canvas.hasPointerCapture(event.pointerId)) return;
    const ratio = 720 / canvas.clientWidth / levels[field.level];
    field.x = origin.left - (event.clientX - origin.x) * ratio;
    field.y = origin.top - (event.clientY - origin.y) * ratio;
    draw();
  };
  canvas.onlostpointercapture = () => { origin = null; };
  if (spatial) changeChannel(field.channel);
  else draw();
}

function collection(panel, kind) {
  const items = {
    ehr: [
      [t('Day 01', '第 01 天'), t('First visit', '首次就诊'), t('A short note opens this fictional record. Which parts of a story survive when we turn it into structured data?', '这段虚构病历从一则简短记录开始。把故事转成结构化数据时，哪些信息会被保留下来？')],
      [t('Day 04', '第 04 天'), t('Slide scan', '切片扫描'), t('A slide adds a spatial view to the sequence. Explore its fibres at different magnifications.', '一张切片为时间序列增加了空间维度。放大图像，观察组织的纤维纹理。'), 'pathology'],
      [t('Day 09', '第 09 天'), t('Spatial map', '空间图谱'), t('Compare two simulated expression patterns over the same field of view.', '在同一视野中比较两种模拟表达模式。'), 'spatial'],
      [t('Day 24', '第 24 天'), t('Follow-up', '随访'), t('The next note arrives fifteen days later. How should a model represent the gap between observations?', '相隔十五天后，下一则记录才出现。模型应当如何表示观测之间的空白？'), 'library'],
    ],
    archive: [
      ['01', t('Slide drawer', '玻片抽屉'), t('The drawer holds an illustrated glass slide. Open its digital twin to look at the tissue up close.', '抽屉里是一张模拟玻片。打开它的数字图像，近距离观察组织结构。'), 'pathology'],
      ['02', t('Cold storage', '低温样本柜'), t('This compartment represents frozen specimens. The spatial map is a separate digital layer. Try matching it to the slide.', '这里的冷柜代表低温保存的样本。空间图谱是独立的数字图层，试着把它与切片对应起来。'), 'spatial'],
    ],
    library: [
      ['I', t('Form', '形态'), t('At low magnification you can see the tissue outline. Zoom in to see individual fibres. What would a model need to remember as we zoom out?', '远看是组织轮廓，放大后能看到细小的纤维。视野改变时，模型需要记住哪些细节？'), 'pathology'],
      ['II', t('Space', '空间'), t('Keep the tissue still and change the overlay. Where do the bright regions move? Which boundaries stay put?', '固定切片，切换叠加的图层。哪些亮区移动了？哪些边界仍在原处？'), 'spatial'],
      ['III', t('Time', '时间'), t('Images have coordinates. A record also has a clock. Can one model hold both the places and the pauses in a story?', '图像有坐标，病历还有时间。一个模型能否同时记住故事发生的位置和其中的停顿？'), 'ehr'],
    ],
  }[kind];
  const drawings = {
    library: ['M10 50Q20 5 60 30T90 50T40 65T10 50Z M26 51Q40 28 62 48T26 51Z', 'M50 8L91 31V72L50 93L9 72V31ZM9 31L50 54L91 31M50 54V93M50 8V31L91 53M50 31L9 53', 'M8 50H27L34 33L45 77L56 18L66 58L72 50H94M15 72Q52 113 87 72M15 28Q52 -13 87 28'],
    archive: ['M10 12H90V88H10ZM10 37H90M10 63H90M42 23H58M42 50H58M42 76H58', 'M50 8V92M14 29L86 71M14 71L86 29M39 14L50 25L61 14M39 86L50 75L61 86M14 42L28 37L25 23M75 77L72 63L86 58M25 77L28 63L14 58M86 42L72 37L75 23'],
    ehr: ['M10 15H90V85H10ZM24 33H47M24 49H75M24 65H70', 'M50 10L90 60L50 90L10 40ZM23 56L50 75M35 27L75 72', 'M25 25h1M50 25h1M75 25h1M25 50h1M50 50h1M75 50h1M25 75h1M50 75h1M75 75h1', 'M18 38A35 35 0 1 1 18 65M15 17L18 38L40 32M50 25V50L70 64'],
  }[kind];
  panel.innerHTML = `
    <div class="ex-rack ex-${kind}">
      ${items.map(([id, title], index) => `
        <button data-item="${index}" aria-controls="ex-page">
          <small>${id}</small>
          <svg aria-hidden="true" viewBox="0 0 100 100" stroke="currentColor" stroke-width="${kind === 'ehr' && index === 2 ? 9 : 2.4}" fill="none" stroke-linecap="round"><path d="${drawings[index]}"/></svg>
          <span>${title}</span>
        </button>`).join('')}
    </div>
    <div id="ex-page" aria-live="polite"></div>`;
  const buttons = panel.querySelectorAll('[data-item]');
  function select(i) {
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === i)));
    const [, title, body, next] = items[i];
    panel.querySelector('#ex-page').innerHTML = `<h3>${title}</h3><p>${body}</p>${next ? link(next) : ''}`;
  }
  buttons.forEach((button, index) => { button.onclick = () => select(index); });
  select(0);
}

export function initExhibits(dialog) {
  const field = { level: 0, x: 0, y: 0, channel: 0 };
  let tissue;
  function openExhibit(kind) {
    const index = names.indexOf(kind);
    if (index < 0) return;
    dialog.dataset.exhibit = kind;
    dialog.setAttribute('aria-labelledby', 'ex-title');
    dialog.innerHTML = `
      <header class="ex-head">
        <div><small>${t('RESEARCH STUDIO', '研究工作台')}　/　0${index + 1}</small>
        <h2 id="ex-title" tabindex="-1">${t(...titles[kind])}</h2></div>
        <button class="close-button" aria-label="${t('Close', '关闭')}">×</button>
      </header>
      <div class="ex-content"></div>
      <footer class="ex-foot">${t('Illustrative simulation · No patient data', '模拟展示 · 不含患者数据')}
        <span>${names.map((name, i) => `<button aria-label="${t(...titles[name])}" data-exhibit="${name}" aria-current="${i === index}">0${i + 1}</button>`).join('')}</span>
      </footer>`;
    const panel = dialog.querySelector('.ex-content');
    if (kind === 'pathology' || kind === 'spatial') {
      tissue ??= tissueImage();
      microscope(panel, kind === 'spatial', field, tissue);
    } else collection(panel, kind);
    dialog.querySelector('.close-button').onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('h2').focus({ preventScroll: true });
  }
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button[data-exhibit]');
    if (button) openExhibit(button.dataset.exhibit);
  });
  window.addEventListener('xw:languagechange', () => {
    if (dialog.open) openExhibit(dialog.dataset.exhibit);
  });
  return openExhibit;
}
