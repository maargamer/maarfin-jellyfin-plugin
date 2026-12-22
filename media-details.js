  // Enhance the active Jellyfin details view without replacing native controls.
  const detailStyle = node('style');
  detailStyle.textContent = `
.mf-details{margin:12px 0 18px;padding:16px;border:1px solid #baaaff36;border-radius:18px;background:linear-gradient(112deg,#3026668c,#101226a8);color:#faf9ff;font:500 14px/1.45 system-ui}
.mf-details .mf-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mf-details .mf-row+.mf-row{margin-top:12px}
.mf-details strong{font-size:16px;margin-right:auto}
.mf-details span{padding:3px 9px;border-radius:7px;background:#ffffff10;color:#e3defc;font-size:13px}
.mf-details progress{display:block;width:100%;height:6px;border:0;border-radius:8px;overflow:hidden;background:#ffffff24;accent-color:#b597ff;margin:10px 0}
.mf-details progress::-webkit-progress-bar{background:transparent}
.mf-details progress::-webkit-progress-value{background:linear-gradient(90deg,#3267ff,#9249f8,#ed469b)}
.mf-details button{background:#ffffff08;color:inherit;border:1px solid #ffffff30;border-radius:22px;padding:9px 15px;cursor:pointer;font:600 14px system-ui}
.mf-details button:is(:hover,:focus-visible){background:#6543c8;border-color:#c4b5fd}
.mf-details:has(.mf-row:empty:only-child),.mf-details .mf-row:empty{display:none}
`;
  let detailState;
  function detailPage() {
    return Array.from(document.querySelectorAll('#itemDetailPage .detailSectionContent'))
      .find(el => el.getClientRects().length)?.closest('#itemDetailPage');
  }
  function detailLinks(page, links) {
    for (const [id,label] of [['childrenCollapsible','Seasons'],['castCollapsible','Cast'],
      ['scenesCollapsible','Scenes'],['similarCollapsible','More like this']]) {
      const section = page.querySelector('#' + id);
      const existing = links.querySelector('[data-section="' + id + '"]');
      if ((id === 'childrenCollapsible' && links.dataset.type !== 'Series') || !section?.getClientRects().length || section.classList.contains('hide')) {
        existing?.remove();
        continue;
      }
      if (existing) continue;
      const jump = node('button',label);
      jump.type = 'button';
      jump.dataset.section = id;
      jump.onclick = () => {
        const target = page.querySelector('#' + id);
        if (!target) return;
        target.scrollIntoView({block:'center',behavior:heroMotion() ? 'smooth' : 'auto'});
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({preventScroll:true});
      };
      links.append(jump);
    }
  }
  function renderDetails(state,item) {
    const {box,page} = state;
    const type = field(item,'Type');
    if (!['Movie','Series','Episode'].includes(type)) return;
    const user = field(item,'UserData') || {};
    const row = node('div');
    row.className = 'mf-row';
    const chip = text => row.append(node('span',text));
    const series = type === 'Series';
    const duration = Number(field(item,'RunTimeTicks'));
    const played = field(user,'Played');
    const position = played ? 0 : Number(field(user,'PlaybackPositionTicks')) || 0;
    const percent = played ? 100 : Math.min(100,Math.max(0,Number(field(user,'PlayedPercentage')) ||
      (!series && duration > 0 ? position / duration * 100 : 0)));
    if (series) {
      const count = field(item,'ChildCount');
      const left = field(user,'UnplayedItemCount');
      row.append(node('strong',played ? 'Series completed' : 'Series overview'));
      if (count) chip(count + (count === 1 ? ' season' : ' seasons'));
      if (left > 0) chip(left + (left === 1 ? ' episode left' : ' episodes left'));
      if (field(item,'Status')) chip(field(item,'Status'));
    } else {
      if (duration > position) {
        const ms = (duration - position) / 10000;
        const minutes = Math.ceil(ms / 60000);
        const length = (minutes >= 60 ? Math.floor(minutes / 60) + 'h' : '') + (minutes % 60 ? (minutes >= 60 ? ' ' : '') + minutes % 60 + 'm' : '');
        row.append(node('strong', played ? 'Watched' : length + (position ? ' remaining' : ' runtime')));
        const end = node('span');
        state.updateTime = () => {
          end.textContent = (played ? 'Replay ends ' : 'Finish by ') +
            new Date(Date.now()+ms).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
        };
        state.updateTime();
        row.append(end);
      }
      const streams = field(item,'MediaStreams') || [];
      const video = streams.find(s => field(s,'Type') === 'Video');
      const width = video && field(video,'Width');
      if (width) chip(width >= 3800 ? '4K' : width >= 1900 ? 'Full HD' : width >= 1280 ? 'HD' : width + ' px');
      if (video && field(video,'VideoRange') === 'HDR') chip('HDR');
      const audio = streams.find(s => field(s,'Type') === 'Audio' && field(s,'IsDefault'));
      if (audio && field(audio,'ChannelLayout')) chip(field(audio,'ChannelLayout'));
      if (streams.some(s => field(s,'Type') === 'Subtitle')) chip('Subtitles');
    }
    if (row.children.length) box.append(row);
    if (percent > 0 && !played) {
      const progress = node('progress');
      progress.max = 100;
      progress.value = percent;
      progress.setAttribute('aria-label','Watch progress');
      box.append(progress);
    }
    state.links = node('div');
    state.links.className = 'mf-row';
    state.links.dataset.type = type;
    box.append(state.links);
    detailLinks(page,state.links);
    page.querySelector('.detailSectionContent').prepend(box);
  }
  function mountDetails() {
    const [route,query] = location.hash.split('?');
    const id = /^#\/details(?:\.html)?\/?$/.test(route) && new URLSearchParams(query).get('id');
    const page = id && brandingEnabled && owner && owner === identity() && detailPage();
    if (detailState && (detailState.page !== page || detailState.id !== id || detailState.owner !== owner)) {
      detailState.box.remove();
      detailState = null;
    }
    if (!page) return;
    if (detailState) {
      detailState.updateTime?.();
      if (detailState.links) detailLinks(page,detailState.links);
      if (!detailState.retry || Date.now() < detailState.retry) return;
    }
    if (!detailStyle.isConnected) document.head.append(detailStyle);
    const box = node('div');
    box.className = 'mf-details';
    const state = detailState = {page,id,owner,box};
    const api = window.ApiClient;
    api.getItem(api.getCurrentUserId(),id).then(item => {
      if (detailState === state && identity() === state.owner && page.isConnected) renderDetails(state,item);
    }).catch(() => { state.retry = Date.now()+60000; });
  }
