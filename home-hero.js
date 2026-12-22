  // Home spotlight: a rotating banner of recently added movies and series above the home rows.
  const heroStyle = node('style');
  heroStyle.id = 'maarfin-hero-style';
  heroStyle.textContent = `
.mf-hero{position:relative;isolation:isolate;box-sizing:border-box;overflow:hidden;height:540px;margin:0 0 1.4em;background:#070719;color:white;border-bottom:1px solid #ffffff12;font-family:"Plus Jakarta Sans",system-ui}
.mf-hero-slide,.mf-hero::before{position:absolute;inset:0;z-index:-2}
.mf-hero-slide{background:center 45%/cover no-repeat;opacity:0;transition:opacity .8s ease}
.mf-hero-slide.is-active{opacity:1}
.mf-hero::before{content:"";z-index:-1;background:linear-gradient(90deg,#070719 0%,#070719ea 20%,#0707198a 43%,transparent 73%),linear-gradient(0deg,#070719 0%,#07071980 27%,transparent 60%)}
.mf-hero-body{position:absolute;left:3.25%;bottom:48px;width:min(760px,68%);max-height:calc(100% - 66px);overflow:auto;scrollbar-width:thin}
.mf-hero-kicker{display:flex;align-items:center;gap:11px;font-size:15px;line-height:20px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:#c4b5fd}
.mf-hero-kicker:before{content:"";width:30px;height:4px;border-radius:4px;background:linear-gradient(105deg,#2558fc,#793bf0,#ed419b)}
.mf-hero-brand{height:205px;display:flex;align-items:center}
.mf-hero-logo{width:min(450px,96%);height:160px;object-fit:contain;object-position:left center;filter:drop-shadow(0 4px 10px #0005)}
.mf-hero-title{font:900 clamp(40px,4.7vw,80px)/1.04 system-ui;letter-spacing:-.04em;margin:0;overflow-wrap:anywhere}
.mf-hero-title,.mf-hero-overview{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.mf-hero-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;font-size:18px;color:#d4d6e7}
.mf-hero-meta b{padding:2px 9px;border:1px solid #ffffff57;border-radius:6px;font-size:.88em}
.mf-hero-meta .mf-star{color:#ffc300}
.mf-hero-overview{font-size:20px;line-height:1.55;min-height:3.1em;color:#e2e3ef;margin:16px 0 27px;text-shadow:0 2px 6px #0008}
.mf-hero-actions{display:flex;gap:13px;flex-wrap:wrap;padding:3px 3px 5px}
.mf-hero-actions .mf-action{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:0 29px;height:61px;font:800 19px system-ui;color:white;text-decoration:none;background:#ffffff20;border:1px solid #ffffff38;border-radius:17px;cursor:pointer}
.mf-hero-actions .mf-hero-play{background:linear-gradient(115deg,#245ef0,#743def 52%,#ed469b);border:none}
.mf-hero-play:before{content:"";border-left:14px solid white;border-block:9px solid transparent}
.mf-hero-tools,.mf-hero-dots{display:flex;align-items:center}
.mf-hero-tools{position:absolute;right:2.3%;bottom:36px}
.mf-hero-tools button{cursor:pointer;display:grid;place-items:center;border:0;background:transparent;color:white;padding:0 6px;height:40px;min-width:25px}
.mf-hero-dots button:after{content:"";width:13px;height:13px;background:#ffffff61;border-radius:20px;transition:width .25s}
.mf-hero-dots button[aria-current=true]:after{width:38px;background:linear-gradient(110deg,#2659fe,#ec409b)}
.mf-hero-tools>button{opacity:0}
.mf-hero-tools:is(:hover,:focus-within)>button,.mf-hero-tools>button[aria-pressed=true]{opacity:1}
.mf-hero :is(button,a):focus-visible{outline:2px solid white;outline-offset:-2px}
.mf-hero :is(button,a):hover{filter:brightness(1.25)}
@media(max-width:900px){
.mf-hero-body{width:92%;bottom:67px;max-height:calc(100% - 85px);left:4%}
.mf-hero-tools{bottom:12px}
.mf-hero-brand{height:165px}
.mf-hero-meta{font-size:15px;gap:6px 10px}
.mf-hero-overview{font-size:17px}
.mf-hero::before{background:linear-gradient(90deg,#070719bb,transparent),linear-gradient(0deg,#070719 0%,#070719ac 48%,transparent)}
}
@media(max-width:620px){
.mf-hero{height:500px}
.mf-hero-brand{height:133px}
.mf-hero-logo{width:78%;height:110px}
.mf-hero-kicker{font-size:12px}
.mf-hero-overview{font-size:15px;margin:12px 0 16px}
.mf-hero-meta{font-size:13px}
.mf-hero-actions{gap:8px}
.mf-hero-actions .mf-action{height:48px;font-size:15px;padding:0 12px;border-radius:13px}
.mf-hero-tools{right:50%;transform:translateX(50%)}
}
@media(hover:none){.mf-hero-tools>button{opacity:1}}
@media(prefers-reduced-motion:reduce){.mf-hero-slide,.mf-hero-dots button:after{transition:none}}
`;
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
    const genres = (field(item, 'Genres') || []).slice(0, 2).join(' · ');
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
      const brand = node('div');
      brand.className = 'mf-hero-brand';
      body.append(brand);
      const logoTag = field(field(item, 'ImageTags') || {}, 'Logo');
      const title = node('h2', field(item, 'Name'));
      title.className = 'mf-hero-title';
      if (logoTag) {
        const logo = node('img');
        logo.className = 'mf-hero-logo';
        logo.alt = field(item, 'Name');
        logo.src = api.getUrl('Items/' + field(item, 'Id') + '/Images/Logo', { tag: logoTag, maxWidth: 840 });
        logo.onerror = () => logo.replaceWith(title);
        brand.append(logo);
      } else brand.append(title);
      body.append(heroMeta(item));
      const overview = field(item, 'Overview');
      const p = node('p', overview || '');
      p.className = 'mf-hero-overview';
      body.append(p);
      const actions = node('div');
      actions.className = 'mf-hero-actions';
      // Jellyfin delegates play and resume commands through its items container.
      const native = document.createElement('div', { is: 'emby-itemscontainer' });
      native.setAttribute('is', 'emby-itemscontainer');
      const play = node('button', 'Watch now');
      play.type = 'button';
      play.className = 'mf-action mf-hero-play itemAction';
      Object.assign(play.dataset, {
        action: 'play', id: field(item, 'Id'), serverid: field(item, 'ServerId') || api.serverId?.() || '',
        type: field(item, 'Type'), isfolder: String(field(item, 'Type') === 'Series'),
        mediatype: field(item, 'MediaType') || 'Video',
        positionticks: String(field(field(item, 'UserData') || {}, 'PlaybackPositionTicks') || 0)
      });
      play.onclick = () => {
        if (typeof native.refreshItems !== 'function') location.hash = details;
      };
      native.append(play);
      const more = node('a', 'More info');
      more.className = 'mf-action';
      more.href = details;
      actions.append(native, more);
      body.append(actions);
      body.scrollTop = 0;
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
      items.forEach((item,i)=>{
        const dot=node('button');
        dot.type='button';
        dot.setAttribute('aria-label','Show '+field(item,'Name'));
        dot.onclick=()=>{show(i);restart();};
        dots.append(dot);
      });
      if(heroMotion()){
        const toggle=control(stopped?'▶':'Ⅱ',stopped?'Resume rotation':'Pause rotation',()=>{
          stopped=!stopped; heroPaused=stopped;
          toggle.textContent=stopped?'▶':'Ⅱ';
          toggle.title=stopped?'Resume rotation':'Pause rotation';
          toggle.setAttribute('aria-label',toggle.title);
          toggle.setAttribute('aria-pressed',String(stopped));
          restart();
        });
      }
      tools.append(dots);
      hero.append(tools);
      hero.addEventListener('keydown', e => {
        if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        show(index + (e.key === 'ArrowRight' ? 1 : -1));
        dots.children[index].focus({preventScroll:true});
        restart();
      });
      let touch;
      hero.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
      hero.addEventListener('touchend', e => {
        if (!touch) return;
        const dx = e.changedTouches[0].clientX - touch.clientX;
        const dy = e.changedTouches[0].clientY - touch.clientY;
        touch = null;
        if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) {
          show(index + (dx < 0 ? 1 : -1));
          restart();
        }
      }, {passive:true});
    }
    const restart = () => {
      clearInterval(heroTimer);
      if (!stopped && items.length > 1 && heroMotion()) heroTimer = setInterval(() => {
        if (!hero.isConnected) return clearInterval(heroTimer);
        if (!hero.matches(':hover') && !hero.contains(document.activeElement) && !document.hidden && heroMotion()) show(index + 1);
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
