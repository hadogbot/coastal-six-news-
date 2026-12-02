// Reads the JSON files in data/ and renders whichever page is open.
// The weekly update job only edits data/*.json; nothing here needs to change.

const HOME_NEWS_COUNT = 10;
const STATUS_TEXT = { done: '已完成', current: '進行中', upcoming: '未開始' };
const TYPE_TEXT = { site: '官網', fb: 'FB', ig: 'IG' };

// Today's date in Taiwan, as YYYY-MM-DD, so expiry works the same for everyone.
const TODAY = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' });

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ext = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;
const $ = id => document.getElementById(id);

async function load(name) {
  const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}

const isExpired = card => Boolean(card.expires) && card.expires < TODAY;
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '');

function renderTimeline(timeline) {
  $('timeline').innerHTML = timeline.items.map(t => `
    <li class="${esc(t.status)}">
      <div class="t-title">${t.status === 'current' ? '<span class="here">現在在這裡</span>' : ''}${esc(t.title)}</div>
      <div class="t-meta">${esc(t.date_text)} · ${STATUS_TEXT[t.status] || ''}</div>
    </li>`).join('');
}

function cardHtml(card) {
  return `<a class="card" href="${esc(card.url)}" target="_blank" rel="noopener">
    <div class="card-title">${esc(card.title)}</div>
    <div class="card-meta"><span class="card-date">${esc(card.date_text)}</span><span class="card-go">前往官網 →</span></div>
  </a>`;
}

function newsHtml(n) {
  const sources = (n.sources || []).map(s => ext(s.url, esc(s.name))).join('、');
  return `<li>
    <p class="n-title">${esc(n.title)}${n.needs_check ? '<span class="tag-check">待查證</span>' : ''}</p>
    <p class="n-summary">${esc(n.summary)}</p>
    <div class="n-meta">${esc(n.date)} · 來源：${sources}</div>
  </li>`;
}

function renderLinks(links) {
  const groups = [['site', '相關網站'], ['local', '地方社團與廟宇']];
  $('links').innerHTML = groups.map(([key, label]) => {
    const items = links.items.filter(l => l.group === key);
    if (!items.length) return '';
    return `<div class="links-group"><h3>${label}</h3><ul class="links">${items.map(l =>
      `<li><span class="badge">${TYPE_TEXT[l.type] || ''}</span>${ext(l.url, esc(l.name))}</li>`).join('')}</ul></div>`;
  }).join('');
}

async function home() {
  const [timeline, news, official, links] = await Promise.all(['timeline', 'news', 'official_links', 'related_links'].map(load));
  renderTimeline(timeline);
  const cards = official.items.filter(c => !isExpired(c));
  $('cards').innerHTML = cards.length ? cards.map(cardHtml).join('') : '<p class="empty">目前沒有需要注意的官方訊息。</p>';
  const latest = [...news.items].sort(byDateDesc).slice(0, HOME_NEWS_COUNT);
  $('news').innerHTML = latest.length ? latest.map(newsHtml).join('') : '<li class="empty">目前沒有消息。</li>';
  renderLinks(links);
}

async function archive() {
  const [news, official] = await Promise.all(['news', 'official_links'].map(load));
  const oldNews = [...news.items].sort(byDateDesc).slice(HOME_NEWS_COUNT)
    .map(n => ({ date: n.date, text: `${n.title} ${n.summary}`, html: newsHtml(n) }));
  const expired = official.items.filter(isExpired)
    .map(c => ({ date: c.expires, text: c.title, html: `<li><p class="n-title">${ext(c.url, esc(c.title))}</p><div class="n-meta">官方訊息 · ${esc(c.date_text)}（已到期）</div></li>` }));
  const all = [...oldNews, ...expired].sort(byDateDesc);

  const draw = query => {
    const q = query.trim().toLowerCase();
    const shown = q ? all.filter(e => e.text.toLowerCase().includes(q)) : all;
    if (!shown.length) {
      $('archive').innerHTML = `<p class="empty">${q ? '找不到符合的紀錄。' : '目前還沒有過往紀錄。'}</p>`;
      return;
    }
    const months = {};
    shown.forEach(e => { (months[e.date.slice(0, 7)] ||= []).push(e.html); });
    $('archive').innerHTML = Object.entries(months).map(([m, items]) => {
      const [y, mo] = m.split('-');
      return `<div class="month"><h3>${y} 年 ${Number(mo)} 月</h3><ul class="news">${items.join('')}</ul></div>`;
    }).join('');
  };
  $('search').addEventListener('input', e => draw(e.target.value));
  draw('');
}

async function main() {
  const page = document.body.dataset.page;
  try {
    const meta = await load('meta');
    $('updated').textContent = meta.updated;
    if (page === 'home') await home();
    if (page === 'archive') await archive();
  } catch (err) {
    console.error(err);
    const main = document.querySelector('main');
    main.insertAdjacentHTML('beforeend', '<p class="notice">資料暫時載入失敗，請稍後再試。</p>');
  }
}

main();
