(() => {
  'use strict';
  /* STATIONERY */
  const root = document.documentElement;
  const page = root.dataset.astraSite;
  const site = page === 'document' ? 'mk' : page;
  const home = 'https://lernicks.cn';
  const items = [
    ['main', '首页', home],
    ['note', '便签', 'https://note.lernicks.cn', '便签电报', '用代号或链接分享便签，可设置密码和阅后即焚。', '写便签'],
    ['tbl', '图床', 'https://tbl.lernicks.cn', '公共图床', '拖入或粘贴图片，获取直链、Markdown 和 HTML 代码。', '上传图片'],
    ['mk', '文档', 'https://mk.lernicks.cn', '混合文档', '用 Markdown 写作，插入公式和 HTML，预览后分享。', '新建文档']
  ];
  const logo = `<svg width="42" height="38" viewBox="0 0 44 40" aria-hidden="true">
    <circle cx="32" cy="9" r="6" fill="#ffb247"/>
    <path d="M2 29 16 5q2-3 4 0l5 9-6 10-3-4-5 9z" fill="#3d88df"/>
    <path d="m14 29 11-18q2-3 4 0l12 18H31l-4-7-4 7z" fill="#2254aa"/>
    <path d="M2 32q8-4 19-1t20 0q-8 8-20 5T2 32" fill="#21abbd"/>
  </svg>`;
  function icon(d) {
    return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  const arrow = icon('M4 12h16m-6-6 6 6-6 6');
  function add(parent, name, markup, tag='div') {
    const el = document.createElement(tag);
    el.className = 'lake-only ' + name;
    el.innerHTML = markup;
    parent.append(el);
    return el;
  }
  function writingTools(area) {
    if (!area) return;
    const row = add(page==='mk' ? document.querySelector('.mode-row') : area.parentNode, 'lake-toolbar', '');
    if (page==='document') area.before(row);
    row.setAttribute('role','group');
    row.setAttribute('aria-label','插入格式');
    const formats = [
      ['标题','H₂','## ','小标题',''],
      ['粗体','B','**','加粗文字','**'],
      ['链接',icon('M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7L11 5M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2'),'[','链接文字','](https://)'],
      ['行内代码',icon('m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16'),'`','code','`'],
      ['行内公式','<span class="lake-formula">ƒ</span>','$','x^2','$']
    ];
    for (const [name, symbol, prefix, placeholder, suffix] of formats) {
      const button = add(row,'lake-format',symbol,'button');
      button.type = 'button';
      button.title = name;
      button.setAttribute('aria-label',name);
      button.onclick = () => {
        const start = area.selectionStart, end = area.selectionEnd;
        const selected = area.value.slice(start,end) || placeholder;
        const before = (prefix==='## ' && start && area.value[start-1]!=='\n' ? '\n' : '') + prefix;
        const text = before + selected + suffix;
        area.focus();
        // Native editing preserves undo where supported.
        if (!document.execCommand?.('insertText',false,text)) {
          area.setRangeText(text,start,end,'end');
          area.dispatchEvent(new Event('input',{bubbles:true}));
        }
        area.setSelectionRange(start+before.length,start+before.length+selected.length);
      };
    }
  }
  function header(bar) {
    const brand = add(bar, 'lake-logo', logo + 'Lernicks', 'a');
    brand.href = home;
    const links = add(bar, 'lake-links', '');
    links.setAttribute('role', 'navigation');
    links.setAttribute('aria-label', '站点导航');
    for (const [id, name, href] of items) {
      const link = document.createElement('a');
      link.href = id === 'note' && site === 'note' ? '#/' : href;
      link.textContent = name;
      if (id === site) link.setAttribute('aria-current', 'page');
      links.append(link);
    }
    const tools = bar.querySelector('.top-actions,.astra-header-actions,nav:not(.folio-nav)');
    const feedback = page === 'main' && document.querySelector('#feedbackNav') ? '/feedback' :
      site === 'note' ? '#/feedback' : 'https://note.lernicks.cn/#/feedback';
    let link = add(tools, 'lake-help', icon('M21 11a9 8 0 0 1-9 8q-2 0-4-.7L3 20l1.5-4.5A9 8 0 1 1 21 11M8 10h8m-8 4h5')+'<span>问题反馈</span>', 'a');
    link.setAttribute('aria-label', '问题反馈');
    link.href = feedback;
    if (site === 'note') {
      const check = add(tools, 'lake-check', '查询便签', 'a');
      check.href = '#/check';
    }
    if (page === 'document') {
      const create = add(tools,'lake-check','＋ 新建文档','a');
      create.href = '/';
    }
  }
  function enhance() {
    if (root.dataset.design !== 'lake') return;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = '#f6f9fd';
    const bar = document.querySelector(page === 'note' ? '.topnav' : '.topbar');
    if (!bar || !bar.querySelector('.design-switch') || bar.querySelector('.lake-logo')) return;
    header(bar);
    const hero = document.querySelector('.hero');
    if (site === 'main' && hero) {
      add(hero, 'lake-title', '<h1>随手记录，轻松分享</h1><p>便签、图床和文档，打开就能用。</p>');
      const cards = document.querySelectorAll('.sites .card');
      items.slice(1).forEach(([key,, ,title,copy,action], i) => {
        const card = cards[i];
        if (!card) return;
        add(card,'lake-content',stationery(key) + `<h2>${title}</h2><p>${copy}</p><span>${action}${arrow}</span>`);
      });
      const foot = document.querySelector('.page > footer');
      if (foot) add(foot,'lake-foot','<span>© Lernicks</span><span>lernicks.cn</span>');
    } else if (page === 'note') {
      const wrap = document.querySelector('.home-wrap');
      if (wrap) add(wrap, 'lake-title', stationery('note') + '<h1>便签电报</h1>');
    } else if (page==='document' && document.body.classList.contains('edit-mode')) {
      writingTools(document.getElementById('editContent'));
    } else if (hero && (page === 'tbl' || page === 'mk')) {
      const title = page === 'tbl' ? '公共图床' : '新建文档';
      const desc = page === 'tbl' ? '上传图片，复制直链或嵌入代码。' : '用 Markdown、LaTeX 和 HTML 混合排版，预览后分享。';
      add(hero,'lake-title',stationery(site) + `<div><h1>${title}</h1><p>${desc}</p></div>`);
      if (page === 'tbl') {
        const empty = document.querySelector('#emptyState');
        const drop = add(empty, 'lake-drop', icon('M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4')+
          '<h3>拖入图片，或直接粘贴</h3><p>JPG、PNG、GIF、WebP · 单个文件最大 10 MB</p>');
        empty.prepend(drop);
      } else {
        writingTools(document.getElementById('contentInput'));
        const tips = document.querySelectorAll('.info .tip span');
        if (tips[0]) add(tips[0].parentNode,'lake-tip','行内公式用 $...$，独立公式用 $$...$$。可直接插入 HTML 标签。','span');
        if (tips[1]) add(tips[1].parentNode,'lake-tip','可导入 Markdown、TeX、TXT 或 HTML 文件，也可以直接粘贴正文。','span');
      }
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    enhance();
    if (page === 'note') new MutationObserver(enhance).observe(document.getElementById('app'), {childList:true, subtree:true});
  });
  window.addEventListener('lernicks-design-change', enhance);
})();
