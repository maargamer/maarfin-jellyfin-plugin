  // Home spotlight: a rotating banner of recently added movies and series above the home rows.
  const heroStyle = node('style');
  heroStyle.id = 'maarfin-hero-style';
  heroStyle.textContent = `
.mf-hero{position:relative;isolation:isolate;box-sizing:border-box;overflow:hidden;height:380px;margin:0 0 12px;background:#070719;color:white;border-bottom:1px solid #ffffff12;font-family:"Plus Jakarta Sans",system-ui}
.mf-hero-slide,.mf-hero::before{position:absolute;inset:0;z-index:-2}
.mf-hero-slide{background:center 45%/cover no-repeat;opacity:0;transition:opacity .8s ease}
.mf-hero-slide.is-active{opacity:1}
.mf-hero::before{content:"";z-index:-1;background:linear-gradient(90deg,#070719 0%,#070719ea 20%,#0707198a 43%,transparent 73%),linear-gradient(0deg,#070719 0%,#07071980 27%,transparent 60%)}
.mf-hero-body{position:absolute;left:3.25%;bottom:32px;width:min(590px,62%);max-height:calc(100% - 50px);overflow:auto;scrollbar-width:thin}
.mf-hero-brand{display:flex;align-items:center;margin:15px 0}
.mf-hero-logo{width:auto;height:auto;max-width:min(310px,95%);max-height:94px;object-fit:contain;object-position:left center;filter:drop-shadow(0 4px 10px #0005)}
.mf-hero-title{font:850 clamp(28px,3.5vw,46px)/1.04 system-ui;letter-spacing:-.04em;margin:0;overflow-wrap:anywhere}
.mf-hero-title,.mf-hero-overview{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.mf-hero-meta{display:flex;align-items:center;flex-wrap:wrap;gap:5px 11px;font-size:14px;color:#d4d6e7}
.mf-hero-meta b{padding:2px 9px;border:1px solid #ffffff57;border-radius:6px;font-size:.88em}
.mf-hero-meta .mf-star{color:#ffc300}
.mf-hero-overview{font-size:16px;line-height:1.45;color:#e2e3ef;margin:10px 0 0;text-shadow:0 2px 6px #0008}
.mf-hero-actions{display:grid;grid-template-columns:max-content max-content;justify-content:start;align-items:center;gap:10px;margin-top:18px}

.mf-hero-actions .mf-action{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:0 19px;height:44px;font:700 15px system-ui;color:white;text-decoration:none;background:#ffffff20;border:1px solid #ffffff38;border-radius:12px;cursor:pointer}
.mf-hero-actions .mf-hero-play{background:linear-gradient(115deg,#245ef0,#743def 52%,#ed469b);border:none}
.mf-hero-play:before{content:"";border-left:10px solid white;border-block:6px solid transparent}
.mf-hero-tools,.mf-hero-dots{display:flex;align-items:center}
.mf-hero-tools{position:absolute;right:3%;bottom:30px}
.mf-hero-tools button{cursor:pointer;display:grid;place-items:center;border:0;background:transparent;color:white;padding:0 6px;height:40px;min-width:25px}
.mf-hero-dots button:after{content:"";width:9px;height:9px;background:#ffffff61;border-radius:20px;transition:width .25s}
.mf-hero-dots button[aria-current=true]:after{width:26px;background:linear-gradient(110deg,#2659fe,#ec409b)}
.mf-hero-tools>button{opacity:0}
.mf-hero-tools:is(:hover,:focus-within)>button,.mf-hero-tools>button[aria-pressed=true]{opacity:1}
.mf-hero :is(button,a):focus-visible{outline:2px solid white;outline-offset:-2px}
.mf-hero :is(button,a):hover{filter:brightness(1.25)}
@media(max-width:900px){
.mf-hero-body{width:min(92%,560px);bottom:54px;max-height:calc(100% - 66px);left:4%}
.mf-hero-tools{bottom:5px}
.mf-hero-brand{margin:12px 0}
.mf-hero-meta{font-size:14px;gap:5px 9px}
.mf-hero-overview{font-size:15px}
.mf-hero::before{background:linear-gradient(90deg,#070719bb,transparent),linear-gradient(0deg,#070719 0%,#070719ac 48%,transparent)}
}
@media(max-width:620px){
.mf-hero{height:350px}
.mf-hero-brand{margin:10px 0}
.mf-hero-logo{max-width:72%;max-height:72px}
.mf-hero-overview{font-size:14px;margin:8px 0 0}
.mf-hero-meta{font-size:13px}
.mf-hero-actions{gap:8px;margin-top:14px}
.mf-hero-actions .mf-action{height:44px;font-size:14px;padding:0 12px;border-radius:10px}
.mf-hero-tools{right:50%;transform:translateX(50%)}
}
@media(hover:none){.mf-hero-tools>button{opacity:1}}
/* Motion: the active backdrop slowly zooms and drifts, alternating direction; the text rises in on each slide. */
.mf-hero-slide{transform-origin:60% 40%;will-change:transform,opacity}
.mf-hero-slide.is-active{animation:mf-hero-drift 16s ease-out both}
.mf-hero-slide:nth-child(even).is-active{animation-name:mf-hero-drift-alt}
@keyframes mf-hero-drift{from{transform:scale(1.02) translate3d(0,0,0)}to{transform:scale(1.12) translate3d(-2%,-1.5%,0)}}
@keyframes mf-hero-drift-alt{from{transform:scale(1.12) translate3d(-2%,1%,0)}to{transform:scale(1.03) translate3d(1%,0,0)}}
.mf-hero-body>*{animation:mf-hero-rise .7s cubic-bezier(.2,.7,.2,1) both}
.mf-hero-body>:nth-child(2){animation-delay:.08s}
.mf-hero-body>:nth-child(3){animation-delay:.16s}
.mf-hero-body>:nth-child(4){animation-delay:.24s}
.mf-hero-body>:nth-child(n+5){animation-delay:.32s}
@keyframes mf-hero-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.mf-hero-dots button[aria-current=true]:after{animation:mf-hero-glow 2.4s ease-in-out infinite alternate}
@keyframes mf-hero-glow{from{box-shadow:0 0 0 #ec409b00}to{box-shadow:0 0 10px #ec409b99}}
@media(prefers-reduced-motion:reduce){.mf-hero-slide,.mf-hero-dots button:after{transition:none}.mf-hero-slide.is-active,.mf-hero-body>*,.mf-hero-dots button[aria-current=true]:after{animation:none}}
`;
  let heroPaused=false;
  let heroItems = null, heroOwner = '', heroLoaded = 0, heroLoading = false, heroTimer = 0;
  const heroMotion = () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function onHome() {
    const [path] = location.hash.slice(1).split('?');
    return /^(?:\/?(?:home|index)(?:\.html)?\/?)?$/i.test(path) || path === '/';
  }
  function heroArt(item) {
    const tags = field(item,'ImageTags');
    const backdrop = field(item,'BackdropImageTags')?.[0];
    if (backdrop) return ['Backdrop/0',backdrop];
    for (const kind of ['Thumb','Primary']) {
      const tag = field(tags,kind);
      if (tag) return [kind,tag];
    }
    return [];
  }
  async function loadHero() {
    const api = window.ApiClient;
    const key = owner;
    heroLoading = true;
    try {
      const params = {UserId:api.getCurrentUserId(), Recursive:true, IncludeItemTypes:'Movie,Series', Limit:36};
      const fetchItems = async query => {
        const result = await api.getJSON(api.getUrl('Items',query));
        return (result?.Items || result?.items || []).filter(item => field(item,'Id') && field(item,'Name'));
      };
      let rows = await fetchItems({...params,SortBy:'DateCreated',SortOrder:'Descending',
        EnableUserData:true,Fields:'Overview,Genres',EnableImages:true,ImageTypeLimit:1}).catch(() => []);
      if (key !== identity()) return;
      if (!rows.length) rows = await fetchItems(params);
      if (key !== identity() || key !== heroOwner) return;
      if (rows.length) {
        const rank = item => ({'Backdrop/0':0, Thumb:1, Primary:2}[heroArt(item)[0]] ?? 3);
        heroItems = rows.sort((a,b) => rank(a)-rank(b)).slice(0,6);
        heroLoaded = Date.now();
        document.querySelector('.mf-hero')?.remove();
      }
    } catch { console.warn('Maarfin spotlight unavailable. Retrying shortly.'); }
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
      const [kind,tag] = heroArt(item);
      if (tag) slide.style.backgroundImage = 'url("' + api.getUrl('Items/' + field(item, 'Id') + '/Images/' + kind, { tag, maxWidth: 1920, quality: 85 }) + '")';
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
      slides.forEach((slide, i) => {
        const on = i === index;
        // Keep the outgoing backdrop at its current zoom while it fades, instead of jumping back.
        if (!on && slide.classList.contains('is-active')) slide.style.transform = getComputedStyle(slide).transform;
        if (on) slide.style.transform = '';
        slide.classList.toggle('is-active', on);
      });
      [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
      const details = '#/details?id=' + encodeURIComponent(field(item, 'Id')) + '&serverId=' + encodeURIComponent(api.serverId?.() || '');
      body.replaceChildren();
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
      const play = node('button', 'Watch now');
      play.type = 'button';
      play.className = 'mf-action mf-hero-play';
      play.onclick = async () => {
        if (play.disabled) return;
        const key = identity();
        if (!key || key !== heroOwner) return;
        play.disabled = true;
        play.setAttribute('aria-busy','true');
        try {
          let target = item;
          if (field(item,'Type') === 'Series') {
            const id = field(item,'Id');
            const query = {UserId:api.getCurrentUserId(),Limit:1,EnableUserData:true};
            const first = async (path,params) => {
              const result = await api.getJSON(api.getUrl(path,params));
              return field(result,'Items')?.[0];
            };
            play.textContent = 'Loading...';
            target = await first('Shows/NextUp',{...query,SeriesId:id,EnableResumable:true}).catch(() => null);
            if (!target && play.isConnected && key === identity()) {
              target = await first('Shows/' + encodeURIComponent(id) + '/Episodes',query);
            }
          }
          if (!play.isConnected || key !== identity() || !onHome()) return;
          if (!field(target,'Id')) throw Error('No playable episode');
          // Jellyfin cancels a handled itemAction click. Only delegate again if it was ignored.
          const command = node('button');
          command.type = 'button';
          command.hidden = true;
          command.className = 'itemAction';
          Object.assign(command.dataset, {
            action:'play', id:field(target,'Id'), serverid:field(target,'ServerId') || api.serverId?.() || '',
            type:field(target,'Type') || 'Episode', isfolder:'false', mediatype:'Video',
            positionticks:String(field(field(target,'UserData'),'PlaybackPositionTicks') || 0)
          });
          const dispatch = host => {
            host.append(command);
            try {
              return !command.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
            } finally { command.remove(); }
          };
          const host = container.querySelector('[is="emby-itemscontainer"]');
          if (host && dispatch(host)) return;
          // Home pages without a native shelf still need Jellyfin's delegated click handler.
          const holder = node('div');
          holder.hidden = true;
          holder.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer"></div>';
          actions.append(holder);
          try {
            await new Promise(resolve => setTimeout(resolve,0));
            if (!play.isConnected || key !== identity() || !onHome()) return;
            if (!dispatch(holder.firstElementChild)) location.hash = details;
          } finally { holder.remove(); }
        } catch {
          if (play.isConnected && key === identity() && onHome()) location.hash = details;
        } finally {
          play.disabled = false;
          play.removeAttribute('aria-busy');
          play.textContent = 'Watch now';
        }
      };
      const more = node('a', 'More info');
      more.className = 'mf-action';
      more.href = details;
      actions.append(play, more);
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
        if (!hero.querySelector('.mf-hero-play:disabled') && !hero.matches(':hover') && !hero.contains(document.activeElement) && !document.hidden && heroMotion()) show(index + 1);
      }, 8000);
    };
    show(0);
    restart();
    container.prepend(hero);
  }
  let heroRetry = 0;
  function mountHomeHero() {
    const existing = document.querySelector('.mf-hero');
    if (heroOwner !== owner) {
      heroOwner = owner;
      heroPaused = false;
      heroItems = null;
      heroRetry = 0;
      existing?.remove();
      clearInterval(heroTimer);
    }
    const homeTab = Array.from(document.querySelectorAll('#homeTab, .homePage .pageTabContent[data-index="0"]'))
      .find(el => el.getClientRects().length && !el.closest('.hide,[hidden]'));
    if (!brandingEnabled || !homeTab || !onHome() || !owner || owner !== identity()) {
      existing?.remove();
      clearInterval(heroTimer);
      return;
    }
    if (!heroStyle.isConnected) document.head.append(heroStyle);
    if (!heroLoading && Date.now() >= heroRetry && (!heroItems || Date.now()-heroLoaded > 600000)) {
      heroRetry = Date.now()+30000;
      loadHero().then(mountHomeHero);
    }
    if (!heroItems?.length || homeTab.querySelector('.mf-hero')) return;
    existing?.remove();
    renderHero(homeTab);
  }
  document.addEventListener('viewshow', () => requestAnimationFrame(mountHomeHero));
