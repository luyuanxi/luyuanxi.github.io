const root = document.documentElement;
const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const localized = (en, zh) => root.lang === 'en' ? en : zh;
const theme = find('#theme');
const navLinks = all('nav a');
const papers = all('article');
const filters = all('[data-filter]');

function save(key, value) {
  try { localStorage.setItem('jw-' + key, value); } catch { /* Private browsing */ }
}

function updateLabels() {
  const label = (selector, text) => find(selector).setAttribute('aria-label', text);
  label('#theme', localized('Dark mode', '深色模式'));
  label('#lang', localized('切换至中文', 'Switch to English'));
  label('nav', localized('Sections', '章节导航'));
  label('.filters', localized('Filter publications', '筛选论文'));
  label('dialog form button', localized('Close', '关闭'));
  theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  document.title = localized('Jinjian Wang 汪金剑 | HKUST', '汪金剑 Jinjian Wang | 香港科技大学');
}
find('#lang').addEventListener('click', () => {
  root.lang = localized('zh-CN', 'en');
  save('lang', localized('en', 'zh'));
  updateLabels();
  highlightSection();
});
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save('theme', root.dataset.theme);
  updateLabels();
});
updateLabels();

// Follow the section at the top of the reading area, including the short last section.
function highlightSection() {
  const edge = find('header').offsetHeight + 55;
  const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const current = atEnd ? navLinks.at(-1) :
    navLinks.filter(link => find(link.hash).getBoundingClientRect().top <= edge).at(-1) || navLinks[0];
  for (const link of navLinks) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlightSection, {passive:true});
window.addEventListener('resize', highlightSection);
window.addEventListener('load', highlightSection);

function filterPapers(which) {
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === which));
  for (const paper of papers) paper.hidden = which === 'first' && !paper.hasAttribute('data-first');
  highlightSection();
}
for (const button of filters) button.addEventListener('click', () => filterPapers(button.dataset.filter));

// Reveal filtered entries before the browser follows a news link, even for a repeated click.
for (const link of all('.news a[href^="#"]')) {
  link.addEventListener('click', () => {
    if (find(link.hash).hidden) filterPapers('all');
  });
}
function navigate() {
  if (location.hash === '#about') window.scrollTo(0,0);
  const paper = papers.find(item => '#' + item.id === location.hash);
  if (paper && paper.hidden) {
    filterPapers('all');
    paper.scrollIntoView();
  }
}
for (const link of all('a[href="#about"]')) {
  link.addEventListener('click', event => {
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    window.scrollTo(0,0);
  });
}
window.addEventListener('hashchange', navigate);
navigate();

const dialog = find('dialog');
const citation = find('dialog pre');
const download = find('#download');
const copyLabel = find('#copy-citation span');
for (const paper of papers) {
  paper.querySelector('.cite').addEventListener('click', () => {
    citation.textContent = paper.querySelector('template').content.textContent.trim();
    copyLabel.textContent = localized('Copy BibTeX', '复制引用');
    download.href = URL.createObjectURL(new Blob([citation.textContent + '\n'], {type:'application/x-bibtex'}));
    download.download = paper.id + '.bib';
    dialog.showModal();
    citation.scrollTop = 0;
  });
}
dialog.addEventListener('close', () => URL.revokeObjectURL(download.href));
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
find('#copy-citation').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citation.textContent);
    copyLabel.textContent = localized('Copied', '已复制');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(citation);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyLabel.textContent = localized('Selected · ⌘/Ctrl+C', '已选中 · ⌘/Ctrl+C');
  }
});
