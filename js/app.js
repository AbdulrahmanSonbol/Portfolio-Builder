(() => {
  const STORAGE_KEY = 'portfolio_builder_v1';

  const $ = (sel) => document.querySelector(sel);

  const el = {
    themeSelect: $('#themeSelect'),

    fullName: $('#fullName'),
    headline: $('#headline'),
    avatar: $('#avatar'),
    bio: $('#bio'),
    skills: $('#skills'),

    projectsList: $('#projectsList'),
    addProjectBtn: $('#addProjectBtn'),
    projectTemplate: $('#projectTemplate'),

    previewAvatar: $('#previewAvatar'),
    avatarFallback: $('#avatarFallback'),
    previewName: $('#previewName'),
    previewHeadline: $('#previewHeadline'),
    previewBio: $('#previewBio'),
    previewSkills: $('#previewSkills'),
    previewProjects: $('#previewProjects'),

    saveBtn: $('#saveBtn'),
    exportBtn: $('#exportBtn'),
    resetBtn: $('#resetBtn'),
    toast: $('#toast'),

    portfolioCard: $('#portfolioCard'),
    form: $('#profileForm'),
  };

  const defaultState = {
    theme: 'dark',
    fullName: '',
    headline: '',
    avatarDataUrl: '',
    bio: '',
    skills: [],
    projects: [
      { title: '', desc: '', url: '' }
    ]
  };

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        skills: Array.isArray(parsed.skills) ? parsed.skills : [],
        projects: Array.isArray(parsed.projects) && parsed.projects.length
          ? parsed.projects
          : structuredClone(defaultState.projects)
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      showToast('تم الحفظ', 'success');
    } catch (e) {
      showToast('تعذر الحفظ في المتصفح', 'error');
    }
  }

  function showToast(msg, type = '') {
    el.toast.textContent = msg;
    el.toast.classList.remove('success', 'error', 'show');
    if (type) el.toast.classList.add(type);
    requestAnimationFrame(() => el.toast.classList.add('show'));
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  function setTheme(theme) {
    const t = theme || 'dark';
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    if (el.themeSelect) el.themeSelect.value = t;
  }

  function normalizeSkills(input) {
    return input
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  function ensureProjectsUI() {
    el.projectsList.innerHTML = '';

    const tpl = el.projectTemplate;

    state.projects.forEach((p, idx) => {
      const node = tpl.content.firstElementChild.cloneNode(true);
      const titleEl = node.querySelector('.projectTitle');
      const descEl = node.querySelector('.projectDesc');
      const urlEl = node.querySelector('.projectUrl');
      const removeBtn = node.querySelector('.removeProjectBtn');

      titleEl.value = p.title || '';
      descEl.value = p.desc || '';
      urlEl.value = p.url || '';

      function update() {
        state.projects[idx] = {
          title: titleEl.value.trim(),
          desc: descEl.value,
          url: urlEl.value.trim()
        };
        renderPreview();
      }

      titleEl.addEventListener('input', update);
      descEl.addEventListener('input', update);
      urlEl.addEventListener('input', update);

      removeBtn.addEventListener('click', () => {
        state.projects.splice(idx, 1);
        if (!state.projects.length) state.projects.push({ title: '', desc: '', url: '' });
        renderProjectsList();
        renderPreview();
      });

      el.projectsList.appendChild(node);
    });
  }

  function renderProjectsList() {
    el.projectsList.innerHTML = '';
    ensureProjectsUI();
  }

  function renderPreview() {
    el.previewName.textContent = state.fullName || 'اسمك هنا';
    el.previewHeadline.textContent = state.headline || 'العنوان/المسمى';

    el.previewBio.textContent = state.bio || 'نبذة قصيرة عنك...';

    el.previewSkills.innerHTML = '';
    if (state.skills.length) {
      state.skills.forEach(s => {
        const tag = document.createElement('div');
        tag.className = 'tag';
        tag.textContent = s;
        el.previewSkills.appendChild(tag);
      });
    } else {
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.textContent = '—';
      el.previewSkills.appendChild(tag);
    }

    el.previewProjects.innerHTML = '';
    const projects = (state.projects || []).filter(p => p.title || p.desc || p.url);
    if (!projects.length) {
      const p = document.createElement('div');
      p.className = 'project';
      p.innerHTML = '<h4 class="project-title">—</h4><div class="project-desc">أضف مشروعًا لعرضه هنا.</div>';
      el.previewProjects.appendChild(p);
      return;
    }

    projects.forEach(p => {
      const div = document.createElement('div');
      div.className = 'project';

      const title = (p.title || '').trim();
      const desc = p.desc || '';
      const url = (p.url || '').trim();

      div.innerHTML = `
        <h4 class="project-title">${escapeHtml(title || 'مشروع')}</h4>
        <div class="project-desc">${escapeHtml(desc || '')}</div>
        ${url ? `<div class="project-url"><a href="${escapeAttr(url)}" target="_blank" rel="noopener">زيارة المشروع</a></div>` : ''}
      `;
      el.previewProjects.appendChild(div);
    });

    // Avatar
    if (state.avatarDataUrl) {
      el.previewAvatar.src = state.avatarDataUrl;
      el.avatarFallback.style.display = 'none';
    } else {
      el.previewAvatar.removeAttribute('src');
      el.avatarFallback.style.display = '';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '<')
      .replaceAll('>', '>')
      .replaceAll('"', '"')
      .replaceAll("'", '&#039;');
  }


  function escapeAttr(str) {
    // basic for href; we still set via string interpolation but escaping quotes
    return escapeHtml(str).replaceAll('`','');
  }

  function syncUIFromState() {
    setTheme(state.theme);

    el.fullName.value = state.fullName;
    el.headline.value = state.headline;
    el.bio.value = state.bio;
    el.skills.value = (state.skills || []).join(', ');

    // avatar cannot be set in file input; only preview.
    renderProjectsList();
    renderPreview();
  }

  function attachEvents() {
    el.themeSelect.addEventListener('change', (e) => {
      setTheme(e.target.value);
      renderPreview();
      saveState();
    });

    el.fullName.addEventListener('input', () => {
      state.fullName = el.fullName.value.trim();
      renderPreview();
    });

    el.headline.addEventListener('input', () => {
      state.headline = el.headline.value.trim();
      renderPreview();
    });

    el.bio.addEventListener('input', () => {
      state.bio = el.bio.value;
      renderPreview();
    });

    el.skills.addEventListener('input', () => {
      state.skills = normalizeSkills(el.skills.value);
      renderPreview();
    });

    el.addProjectBtn.addEventListener('click', () => {
      state.projects.push({ title: '', desc: '', url: '' });
      renderProjectsList();
      renderPreview();
    });

    el.avatar.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('الملف ليس صورة', 'error');
        return;
      }
      const dataUrl = await readFileAsDataURL(file);
      state.avatarDataUrl = dataUrl;
      renderPreview();
    });

    el.saveBtn.addEventListener('click', saveState);

    el.exportBtn.addEventListener('click', exportLiveSite);

    el.resetBtn.addEventListener('click', () => {
      if (!confirm('هل تريد مسح البيانات الحالية؟')) return;
      state = structuredClone(defaultState);
      localStorage.removeItem(STORAGE_KEY);
      // reset inputs
      el.fullName.value = '';
      el.headline.value = '';
      el.bio.value = '';
      el.skills.value = '';
      el.avatar.value = '';
      renderProjectsList();
      renderPreview();
      setTheme('dark');
      showToast('تمت إعادة الضبط', 'success');
    });

    // Auto-save debounce
    el.form.addEventListener('input', debounce(() => saveState(), 500));
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      window.clearTimeout(t);
      t = window.setTimeout(() => fn(...args), ms);
    };
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function exportLiveSite() {
    try {
      // Create a complete standalone HTML by embedding the state JSON.
      const liveHtml = buildLiveIndexHtml(state);

      const blob = new Blob([liveHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'index-live.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      showToast('تم تصدير index-live.html', 'success');
    } catch {
      showToast('فشل التصدير. جرّب مرة أخرى', 'error');
    }
  }

  function buildLiveIndexHtml(currentState) {
    const json = JSON.stringify(currentState).replaceAll('</script>', '<\/script>');

    // Reuse minimal inline styles to keep live page standalone.
    // We also keep direction RTL.
    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Portfolio</title>
  <style>${LIVE_CSS}</style>
  <script>
    window.__PORTFOLIO_BUILDER_STATE__ = ${json};
  </script>
</head>
<body>
  <header class="topbar">
    <div class="brand">Portfolio</div>
  </header>

  <main class="wrap">
    <div class="card">
      <div class="hero">
        <div class="avatar-wrap">
          <img id="liveAvatar" class="avatar" alt="صورة" src="" />
          <div class="avatar-fallback" id="liveAvatarFallback">—</div>
        </div>
        <div class="hero-text">
          <h1 id="liveName" class="name"></h1>
          <p id="liveHeadline" class="headline"></p>
        </div>
      </div>

      <div class="bio" id="liveBio"></div>

      <section class="block">
        <h3>المهارات</h3>
        <div class="tags" id="liveSkills"></div>
      </section>

      <section class="block">
        <h3>المشاريع</h3>
        <div class="projects" id="liveProjects"></div>
      </section>

      <div class="footer-note">تم إنشاء البورتفوليو باستخدام Portfolio Builder</div>
    </div>
  </main>

  <script>
    (function(){
      const state = window.__PORTFOLIO_BUILDER_STATE__ || {};
      document.documentElement.setAttribute('data-theme', state.theme || 'dark');

      const esc = (s) => String(s)
        .replaceAll('&','&amp;')
        .replaceAll('<','<')
        .replaceAll('>','>')
        .replaceAll('"','"')
        .replaceAll("'", '&#039;');

      const $ = (id) => document.getElementById(id);

      const name = $("liveName");
      const headline = $("liveHeadline");
      const bio = $("liveBio");
      const skills = $("liveSkills");
      const projects = $("liveProjects");
      const avatar = $("liveAvatar");
      const avatarFallback = $("liveAvatarFallback");

      name.textContent = state.fullName || 'اسمك here';
      headline.textContent = state.headline || 'العنوان/المسمى';
      bio.textContent = state.bio || 'نبذة قصيرة عنك...';

      skills.innerHTML = '';
      (state.skills || []).forEach(s => {
        const t = document.createElement('div');
        t.className = 'tag';
        t.textContent = s;
        skills.appendChild(t);
      });
      if (!(state.skills || []).length){
        const t = document.createElement('div');
        t.className = 'tag';
        t.textContent = '—';
        skills.appendChild(t);
      }

      const list = (state.projects || []).filter(p => p && (p.title || p.desc || p.url));
      projects.innerHTML = '';
      if (!list.length){
        const div = document.createElement('div');
        div.className = 'project';
        div.innerHTML = '<h4 class="project-title">—</h4><div class="project-desc">أضف مشروعًا لعرضه هنا.</div>';
        projects.appendChild(div);
      } else {
        list.forEach(p => {
          const div = document.createElement('div');
          div.className = 'project';
          const url = (p.url || '').trim();

          const title = esc((p.title || 'مشروع').trim());
          const desc = esc(p.desc || '');

          let linkHtml = '';
          if (url) {
            const safeUrl = esc(url);
            linkHtml = '<div class="project-url"><a href="' + safeUrl + '" target="_blank" rel="noopener">زيارة المشروع</a></div>';
          }

          div.innerHTML = '<h4 class="project-title">' + title + '</h4>' +
                           '<div class="project-desc">' + desc + '</div>' +
                           linkHtml;

          projects.appendChild(div);
        });
      }


      if (state.avatarDataUrl){
        avatar.src = state.avatarDataUrl;
        avatarFallback.style.display = 'none';
      }
    })();
  </script>
</body>
</html>`;
  }

  const LIVE_CSS = `
    :root{--bg:#0b1020;--card:rgba(255,255,255,.06);--text:rgba(255,255,255,.92);--muted:rgba(255,255,255,.7);--border:rgba(255,255,255,.12);--shadow:0 18px 50px rgba(0,0,0,.35);--accent:#7c5cff;--ghost:rgba(255,255,255,.05);--input:rgba(255,255,255,.07);--focus:rgba(124,92,255,.35);}
    html[data-theme="light"]{--bg:#f6f7fb;--card:rgba(0,0,0,.03);--text:rgba(0,0,0,.86);--muted:rgba(0,0,0,.62);--border:rgba(0,0,0,.12);--shadow:0 18px 50px rgba(0,0,0,.12);--accent:#5b4bff;--ghost:rgba(0,0,0,.05);--input:rgba(0,0,0,.04);--focus:rgba(91,75,255,.25);}
    html[data-theme="simple"]{--bg:#ffffff;--card:#ffffff;--text:#111827;--muted:#4b5563;--border:#e5e7eb;--shadow:0 14px 40px rgba(17,24,39,.08);--accent:#111827;--ghost:#f9fafb;--input:#f3f4f6;--focus:rgba(17,24,39,.18);}
    *{box-sizing:border-box;} body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial,"Noto Sans Arabic",sans-serif;background:radial-gradient(1000px 600px at 20% 0%, rgba(124,92,255,.22), transparent 55%),radial-gradient(900px 500px at 85% 10%, rgba(34,197,94,.16), transparent 50%),var(--bg);color:var(--text);} 
    .topbar{backdrop-filter:blur(10px);background:rgba(0,0,0,.18);border-bottom:1px solid var(--border);padding:14px 18px;display:flex;justify-content:space-between;align-items:center;}
    html[data-theme="light"] .topbar,html[data-theme="simple"] .topbar{background:rgba(255,255,255,.6);} 
    .brand{font-weight:800;}
    .wrap{max-width:920px;margin:18px auto;padding:0 16px 40px;}
    .card{border:1px solid var(--border);background:var(--card);border-radius:18px;padding:16px;box-shadow:var(--shadow);} 
    .hero{display:flex;gap:14px;align-items:center;} 
    @media(max-width:700px){.hero{align-items:flex-start;}} 
    .avatar-wrap{position:relative;width:90px;height:90px;flex:0 0 auto;} 
    .avatar{width:100%;height:100%;object-fit:cover;border-radius:22px;border:1px solid var(--border);background:rgba(255,255,255,.06);} 
    .avatar-fallback{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--muted);border-radius:22px;border:1px dashed var(--border);} 
    .hero-text{flex:1 1 auto;} 
    .name{margin:0;font-size:28px;line-height:1.2;} .headline{margin:6px 0 0;color:var(--muted);font-weight:700;} 
    .bio{margin-top:12px;padding:12px;border-radius:14px;border:1px solid var(--border);background:rgba(255,255,255,.05);line-height:1.8;} 
    .block{margin-top:14px;} .block h3{margin:0 0 10px;font-size:16px;color:var(--muted);} 
    .tags{display:flex;flex-wrap:wrap;gap:8px;} 
    .tag{border:1px solid var(--border);background:rgba(255,255,255,.06);padding:8px 10px;border-radius:999px;font-size:13px;font-weight:700;} 
    .projects{display:grid;gap:10px;} 
    .project{border:1px solid var(--border);background:rgba(255,255,255,.05);padding:12px;border-radius:14px;} 
    .project-title{margin:0;font-size:16px;} .project-desc{margin:8px 0 0;color:var(--muted);line-height:1.7;white-space:pre-wrap;} 
    .project-url{margin-top:10px;} .project-url a{color:var(--accent);text-decoration:none;font-weight:800;} .project-url a:hover{text-decoration:underline;} 
    .footer-note{margin-top:16px;color:var(--muted);font-size:12px;} 
  `;

  function start() {
    syncUIFromState();
    attachEvents();
    renderPreview();
  }

  start();
})();

