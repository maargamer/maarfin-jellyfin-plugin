  // Home spotlight: a rotating banner of recently added movies and series above the home rows.
  const heroStyle = node('style');
  heroStyle.id = 'maarfin-hero-style';
  heroStyle.textContent = `
.mf-hero{position:relative;overflow:hidden;margin:0 0 1.4em;height:540px;display:flex;align-items:flex-end;
  color:#f8fafc;isolation:isolate;border-bottom:1px solid #ffffff10}
.mf-hero-slide{position:absolute;inset:0;background:center 20%/cover no-repeat;opacity:0;transform:scale(1.04);
  transition:opacity .9s ease,transform 7s ease;z-index:-2}
.mf-hero-slide.is-active{opacity:1;transform:scale(1)}
.mf-hero::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,#07071af2 0%,#07071acc 32%,#07071a33 62%,transparent 80%),
    linear-gradient(0deg,#07071a 0%,#07071a99 22%,transparent 55%),
    radial-gradient(ellipse 50% 60% at 0 100%,#7c3aed40,transparent 70%)}
.mf-hero-body{position:relative;max-height:100%;overflow-y:auto;scrollbar-width:thin;max-width:min(640px,92vw);padding:0 3.3% clamp(28px,5vh,56px);box-sizing:border-box}
.mf-hero-kicker{display:inline-flex;align-items:center;gap:8px;font:700 12px/1 "Plus Jakarta Sans",system-ui;letter-spacing:.14em;
  text-transform:uppercase;color:#c4b5fd;margin-bottom:14px}
.mf-hero-kicker::before{content:"";width:22px;height:3px;border-radius:3px;background:var(--maarfin-brand,linear-gradient(90deg,#2563eb,#7c3aed,#ec4899))}
.mf-hero-logo{display:block;max-width:min(420px,70vw);max-height:130px;object-fit:contain;object-position:left bottom;margin-bottom:14px;
  filter:drop-shadow(0 6px 22px #000c)}
.mf-hero-title{overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin:0 0 10px;font:800 clamp(28px,4.6vw,56px)/1.05 "Plus Jakarta Sans",system-ui;letter-spacing:-.03em;text-shadow:0 4px 24px #000a}
.mf-hero-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:14px;color:#d6d9ef;margin-bottom:12px}
.mf-hero-meta b{padding:1px 7px;border:1px solid #ffffff55;border-radius:5px;font-size:12px;font-weight:700}
.mf-hero-meta .mf-star{color:#fbbf24}
.mf-hero-overview{margin:0 0 20px;font-size:15px;line-height:1.55;color:#e4e6f5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;
  text-shadow:0 2px 12px #000c}
.mf-hero-actions{display:flex;flex-wrap:wrap;gap:10px}
.mf-hero-actions a{display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:12px;font:700 15px "Plus Jakarta Sans",system-ui;
  text-decoration:none;transition:transform .15s ease,filter .15s ease,background .15s ease}
.mf-hero-actions a:hover{transform:translateY(-1px);filter:brightness(1.1)}
.mf-hero-actions a:focus-visible{outline:2px solid #c4b5fd;outline-offset:3px}
.mf-hero-play{background:var(--maarfin-brand,linear-gradient(120deg,#2563eb,#7c3aed,#ec4899));color:#fff;box-shadow:0 12px 30px -12px #7c3aed}
.mf-hero-play::before{content:"";border-style:solid;border-width:7px 0 7px 11px;border-color:transparent transparent transparent currentColor}
.mf-hero-more{background:#ffffff1f;color:#fff;border:1px solid #ffffff33;backdrop-filter:blur(10px)}
.mf-hero-dots{position:absolute;right:3.3%;bottom:clamp(28px,5vh,56px);display:flex;gap:8px}
.mf-hero-dots button{width:10px;height:10px;padding:0;border-radius:10px;border:0;background:#ffffff59;cursor:pointer;transition:width .3s ease,background .3s ease}
.mf-hero-dots button[aria-current="true"]{width:28px;background:var(--maarfin-brand,linear-gradient(90deg,#7c3aed,#ec4899))}
.mf-hero-dots button:focus-visible{outline:2px solid #c4b5fd;outline-offset:2px}
@media(max-width:620px){
  .mf-hero{height:500px}
  .mf-hero::before{background:linear-gradient(0deg,#07071a 0%,#07071ae6 34%,#07071a40 70%,transparent 100%)}
  .mf-hero-body{padding:0 5% 52px}
  .mf-hero-overview{-webkit-line-clamp:2;font-size:14px}
  .mf-hero-dots{left:5%;right:auto;bottom:20px}
}
@media(prefers-reduced-motion:reduce){.mf-hero-slide{transition:none;transform:none}}
`;
  heroStyle.textContent += `.mf-hero-body{padding-bottom:92px;max-width:min(670px,96vw)}
.mf-hero-actions button,.mf-hero-tools button{cursor:pointer;color:#fff;background:#14152bc9;border:1px solid #ffffff36;border-radius:12px;padding:12px 18px;font:650 15px system-ui}
.mf-hero-tools{display:flex;align-items:center;gap:8px;position:absolute;bottom:22px;left:3.3%;right:3.3%}
.mf-hero-tools button{padding:0;width:38px;height:38px;font-size:21px;border-radius:50%}
.mf-hero-tools button:last-child{font-size:14px}
.mf-hero-tools .mf-hero-dots{position:static;margin-inline:8px;align-items:center;gap:4px}
.mf-hero-tools .mf-hero-dots button{width:20px;height:32px;background:transparent;border:none;border-radius:0;display:grid;place-items:center}
.mf-hero-tools .mf-hero-dots button::after{content:"";width:9px;height:9px;border-radius:10px;background:#ffffff6b}
.mf-hero-tools .mf-hero-dots button[aria-current=true]::after{width:20px;background:#fff}
.mf-hero button:focus-visible{outline:3px solid #c4b5fd;outline-offset:3px}
.mf-hero button:hover{border-color:#c4b5fd;filter:brightness(1.25)}
.mf-watch{display:flex;align-items:center;gap:10px;font:600 13px system-ui;color:#d8d6ff;margin-bottom:14px}
.mf-watch progress{height:6px;width:130px;border:0;border-radius:8px;overflow:hidden;accent-color:#ad8aff}
.mf-watch progress::-webkit-progress-bar{background:#ffffff30}
.mf-watch progress::-webkit-progress-value{background:var(--maarfin-brand,#ad8aff)}
@media(max-width:620px){
 .mf-hero-body{padding:36px 5% 78px}
 .mf-hero-tools{left:5%;gap:5px;bottom:16px}
 .mf-hero-tools .mf-hero-dots{margin-inline:2px;gap:2px}
 .mf-hero-actions :is(a,button){padding:11px 13px;font-size:14px}
}
@media(prefers-reduced-motion:no-preference){
 .mf-hero-kicker,.mf-hero-title,.mf-hero-overview,.mf-hero-logo{animation:mfSpotIn .38s ease-out backwards}
 @keyframes mfSpotIn{from{opacity:0;translate:0 6px}to{opacity:1;translate:0 0}}
}`;
  heroStyle.textContent += `.mf-hero{box-sizing:border-box;padding-top:24px}
.mf-hero-tools{width:fit-content;background:#07091a99;border-radius:32px;padding:3px;backdrop-filter:blur(12px)}
.mf-hero-tools>button{background:transparent;border:0}
.mf-hero-tools>button:hover{background:#ffffff20}
@media(max-width:620px){.mf-hero-tools{max-width:92%;overflow:auto}}`;
  let heroPaused=false;
  let heroItems = null, heroOwner = '', heroLoaded = 0, heroLoading = false, heroTimer = 0;
  const heroMotion = () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function onHome() {
    const hash = location.hash || '#/home';
    return /^#\/home(\.html)?(\?|$)/.test(hash) && !/[?&]tab=[1-9]/.test(hash);
  }
  async function loadHero() {
    const api = window.ApiClient;
    const key = owner;
    heroLoading = true;
    try {
      const result = await api.getJSON(api.getUrl('Items', { UserId: api.getCurrentUserId(), Recursive: true,
        IncludeItemTypes: 'Movie,Series', SortBy: 'DateCreated', SortOrder: 'Descending', ImageTypes: 'Backdrop',
        Limit: 8, EnableUserData: true, Fields: 'Overview,Genres', EnableImageTypes: 'Backdrop,Logo', EnableTotalRecordCount: false }));
      if (key !== identity()) return;
      heroItems = (result.Items || result.items || []).filter(item => (field(item, 'BackdropImageTags') || []).length).slice(0, 6);
      heroOwner = key;
      heroLoaded = Date.now();
    } catch { heroItems = heroItems || []; heroLoaded = Date.now(); }
    finally { heroLoading = false; }
  }
  function heroMeta(item) {
    const meta = node('div');
    meta.className = 'mf-hero-meta';
    const year = field(item, 'ProductionYear');
    const rating = field(item, 'OfficialRating');
    const score = field(item, 'CommunityRating');
    const ticks = field(item, 'RunTimeTicks');
    if (score) { const s = node('span', '★ ' + Number(score).toFixed(1)); s.className = 'mf-star'; meta.append(s); }
    if (year) meta.append(node('span', String(year)));
    if (rating) meta.append(node('b', rating));
    if (ticks && field(item, 'Type') === 'Movie') {
      const minutes = Math.round(ticks / 6e8);
      meta.append(node('span', minutes >= 60 ? Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min' : minutes + ' min'));
    }
    if (field(item, 'Type') === 'Series') meta.append(node('span', 'Series'));
    const genres = (field(item, 'Genres') || []).slice(0, 3).join(' · ');
    if (genres) meta.append(node('span', genres));
    return meta;
  }
  function renderHero(container) {
    const api = window.ApiClient;
    const items = heroItems.slice(0, 6);
    const hero = node('section');
    hero.className = 'mf-hero';
    hero.setAttribute('aria-roledescription', 'carousel');
    hero.setAttribute('aria-label', 'Spotlight');
    const slides = items.map(item => {
      const slide = node('div');
      slide.className = 'mf-hero-slide';
      const tag = field(item, 'BackdropImageTags')[0];
      slide.style.backgroundImage = 'url("' + api.getUrl('Items/' + field(item, 'Id') + '/Images/Backdrop/0', { tag, maxWidth: 1920, quality: 85 }) + '")';
      hero.append(slide);
      return slide;
    });
    const body = node('div');
    body.className = 'mf-hero-body';
    body.setAttribute('aria-live', 'polite');
    hero.append(body);
    const dots = node('div');
    dots.className = 'mf-hero-dots';
    let index = 0;
    const show = next => {
      index = (next + items.length) % items.length;
      const item = items[index];
      slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
      [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
      const details = '#/details?id=' + encodeURIComponent(field(item, 'Id')) + '&serverId=' + encodeURIComponent(api.serverId?.() || '');
      const kicker = node('div', field(item, 'Type') === 'Series' ? 'New series' : 'New on Maarfin');
      kicker.className = 'mf-hero-kicker';
      body.replaceChildren(kicker);
      const logoTag = field(field(item, 'ImageTags') || {}, 'Logo');
      const title = node('h2', field(item, 'Name'));
      title.className = 'mf-hero-title';
      if (logoTag) {
        const logo = node('img');
        logo.className = 'mf-hero-logo';
        logo.alt = field(item, 'Name');
        logo.src = api.getUrl('Items/' + field(item, 'Id') + '/Images/Logo', { tag: logoTag, maxWidth: 840 });
        logo.onerror = () => logo.replaceWith(title);
        body.append(logo);
      } else body.append(title);
      body.append(heroMeta(item));
      const overview = field(item, 'Overview');
      if (overview) { const p = node('p', overview); p.className = 'mf-hero-overview'; body.append(p); }
      const actions = node('div');
      actions.className = 'mf-hero-actions';
      const data = field(item,'UserData') || {};
      const duration = Number(field(item,'RunTimeTicks'));
      const position = Number(field(data,'PlaybackPositionTicks'));
      const percent = Math.min(100, Math.max(0,Number(field(data,'PlayedPercentage')) || (duration ? position / duration * 100 : 0) || 0));
      const watched = field(data,'Played');
      if (watched || percent > 0) {
        const status = node('div',watched ? '✓ Watched' : Math.round(percent)+'% watched');
        status.className='mf-watch';
        if (!watched) {
          const bar=node('progress');
          bar.max=100; bar.value=percent;
          bar.setAttribute('aria-label','Watch progress');
          status.prepend(bar);
        }
        body.append(status);
      }
      const more = node('a',field(item,'Type')==='Series'?'View episodes':'More info');
      more.className='mf-hero-play';
      more.href=details;
      actions.append(more);
      if(items.length>1){
        const random=node('button','⤨  Surprise me');
        random.type='button';
        random.onclick=()=>{
          show(index+1+Math.floor(Math.random()*(items.length-1)));
          body.querySelector('button')?.focus({preventScroll:true});
          restart();
        };
        actions.append(random);
      }
      body.append(actions);
    };
    let stopped=heroPaused;
    if(items.length>1){
      const tools=node('div');
      tools.className='mf-hero-tools';
      function control(text,label,click){
        const btn=node('button',text);
        btn.type='button';
        btn.setAttribute('aria-label',label);
        btn.title=label;
        btn.onclick=click;
        tools.append(btn);
        return btn;
      }
      control('‹','Previous title',()=>{show(index-1);restart();});
      items.forEach((item,i)=>{
        const dot=node('button');
        dot.type='button';
        dot.setAttribute('aria-label','Show '+field(item,'Name'));
        dot.onclick=()=>{show(i);restart();};
        dots.append(dot);
      });
      tools.append(dots);
      control('›','Next title',()=>{show(index+1);restart();});
      if(heroMotion()){
        const toggle=control(stopped?'▶':'Ⅱ',stopped?'Resume rotation':'Pause rotation',()=>{
          stopped=!stopped; heroPaused=stopped;
          toggle.textContent=stopped?'▶':'Ⅱ';
          toggle.title=stopped?'Resume rotation':'Pause rotation';
          toggle.setAttribute('aria-label',toggle.title);
          restart();
        });
      }
      hero.append(tools);
    }
    const restart = () => {
      clearInterval(heroTimer);
      if (!stopped && items.length > 1 && heroMotion()) heroTimer = setInterval(() => {
        if (!hero.isConnected) return clearInterval(heroTimer);
        if (!hero.matches(':hover') && !body.contains(document.activeElement) && !document.hidden && heroMotion()) show(index + 1);
      }, 8000);
    };
    show(0);
    restart();
    container.prepend(hero);
  }
  function mountHomeHero() {
    const homeTab = document.querySelector('#indexPage #homeTab');
    const existing = document.querySelector('.mf-hero');
    const wanted = brandingEnabled && homeTab && onHome() && owner && owner === identity();
    if (!wanted) { existing?.remove(); clearInterval(heroTimer); return; }
    if (!heroStyle.isConnected) document.head.append(heroStyle);
    if (heroOwner !== owner) { heroPaused=false; existing?.remove(); heroItems = null; heroOwner = ''; }
    if ((!heroItems || Date.now() - heroLoaded > 10 * 60000) && !heroLoading) {
      loadHero().then(() => { document.querySelector('.mf-hero')?.remove(); mountHomeHero(); });
      if (!heroItems) return;
    }
    if (!heroItems?.length || homeTab.querySelector('.mf-hero')) return;
    existing?.remove();
    renderHero(homeTab);
  }
