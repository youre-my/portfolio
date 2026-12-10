const $ = s => document.querySelector(s);

function imageFallback(img) {
  const replace = () => {
    if (!img.isConnected) return;

    const span = document.createElement('span');
    span.className = 'placeholder';
    span.textContent = img.dataset.placeholder || img.alt;
    img.replaceWith(span);
  };

  img.addEventListener('error', replace, { once: true });

  if (img.complete && !img.naturalWidth) replace();
}

function photo(p) {
  const figure = document.createElement('figure');
  figure.className = 'photo';

  const img = document.createElement('img');
  img.src = 'assets/images/' + p.image;
  img.alt = p.title + ' 활동 자료';
  img.dataset.placeholder = p.image + ' 삽입';

  figure.append(img);
  return figure;
}

function renderProjects() {
  const grid = $('#projects');
  grid.replaceChildren();

  projects.forEach(p => {
    const b = document.createElement('button');
    b.className = 'project';

    const f = photo(p);
    b.append(f);

    const tag = document.createElement('small');
    tag.textContent = p.category;

    const h = document.createElement('h3');
    h.textContent = p.title + ' ↗';

    // 아직 채우지 않은 '[...]' 값은 카드에 표시하지 않음
    const org = document.createElement('span');
    org.textContent = [p.org, p.role].filter(v => v && !v.startsWith('[')).join(' · ');

    b.append(tag, h, org);
    b.addEventListener('click', () => openProject(p));
    grid.append(b);
    imageFallback(f.querySelector('img'));
  });
}

const dialog = $('#detail');
let previousFocus;

// 태그 이름, 클래스, 글자를 받아 요소를 만드는 도우미
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// 블록 제목(섹션 라벨 스타일)과 내용을 묶은 상세 페이지 블록
function detailBlock(label, ...children) {
  const section = el('section', 'detail-block');
  section.append(el('p', 'eyebrow', label), ...children);
  return section;
}

// "굵은 키워드: 설명" 형식의 목록
function itemList(items) {
  const list = el('ul', 'detail-items');
  items.forEach(([keyword, desc]) => {
    const li = el('li');
    li.append(el('strong', '', keyword), ': ' + desc);
    list.append(li);
  });
  return list;
}

// 활용 도구: 테두리 있는 작은 이름표 목록
function toolList(tools) {
  const list = el('ul', 'chips');
  tools.forEach(t => list.append(el('li', '', t)));
  return list;
}

// 상세 페이지 템플릿: 제목 → 정보 줄 → 배경 → 역할과 수행 내용 → (성과) → (활용 도구) → 갤러리 → 배운 점
function openProject(p) {
  previousFocus = document.activeElement;
  const body = $('#detail-body');
  body.replaceChildren();

  const h = el('h2', 'detail-title', p.title);
  h.id = 'detail-title';

  const info = el('dl', 'detail-info');
  [
    ['기간', p.period],
    ['소속', p.org],
    ['역할', p.role]
  ].forEach(([label, value]) => {
    const item = el('div');
    item.append(el('dt', '', label), el('dd', '', value));
    info.append(item);
  });

  // 소주제가 하나뿐이면 3단 대신 한 단으로
  const tasks = el('div', p.tasks.length > 1 ? 'detail-tasks' : 'detail-tasks single');
  p.tasks.forEach((group, i) => {
    const col = el('div', 'detail-task');
    if (group.title) {
      const title = el('h3');
      title.append(el('span', 'detail-task-num', String(i + 1).padStart(2, '0')), group.title);
      col.append(title);
    }
    col.append(itemList(group.items));
    tasks.append(col);
  });

  // 이미지는 3칸 고정. 파일이 없거나 비어 있으면 빈 칸으로 둠
  const gallery = el('div', 'detail-gallery');
  for (let i = 0; i < 3; i++) {
    const slot = el('figure', 'detail-slot');
    const file = (p.gallery || [])[i];
    if (file) {
      const img = el('img');
      img.src = 'assets/images/' + file;
      img.alt = p.title + ' 이미지 ' + (i + 1);
      img.dataset.placeholder = file + ' 삽입';
      slot.append(img);
      imageFallback(img);
    } else {
      slot.append(el('span', 'placeholder', '이미지 추가 예정'));
    }
    gallery.append(slot);
  }

  body.append(
    h,
    info,
    detailBlock('프로젝트 배경', el('p', 'detail-text', p.background)),
    detailBlock('역할과 수행 내용', tasks),
    ...(p.results ? [detailBlock('성과', itemList(p.results))] : []),
    ...(p.tools ? [detailBlock('활용 도구', toolList(p.tools))] : []),
    detailBlock('이미지', gallery),
    detailBlock('배운 점', el('blockquote', 'detail-lesson', p.lesson))
  );

  dialog.showModal();
  body.scrollTop = 0;
  dialog.scrollTop = 0;
}

$('#close').onclick = () => dialog.close();

dialog.addEventListener('click', e => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    ) {
      dialog.close();
    }
  }
});

dialog.addEventListener('close', () => previousFocus?.focus());

renderProjects();
document.querySelectorAll('img').forEach(imageFallback);

const menu = $('#menu');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  $('#links').classList.remove('open');
}

menu.onclick = () => {
  const open = $('#links').classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
};

$('#links').querySelectorAll('a').forEach(a => (a.onclick = closeMenu));

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    entries =>
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('reveal');
          observer.unobserve(e.target);
        }
      }),
    { threshold: 0.12 }
  );
  document.querySelectorAll('.section').forEach(s => observer.observe(s));
}
