  let bridge = null;
  let usage = null;
  let loginUrl = '';
  let retryLogin = 0;
  async function loginRenewal() {
    const forms = document.querySelectorAll('#loginPage .manualLoginForm, #loginPage .visualLoginForm');
    const api = window.ApiClient;
    if (!forms.length || !api?.getUrl) return;
    if (!loginUrl && Date.now() > retryLogin) {
      retryLogin = Date.now() + 60000;
      try {
        const info = await api.getJSON(api.getUrl('Maarfin/Bridge/Renewal'));
        const url = new URL(info.url || info.Url);
        if (['https:', 'http:'].includes(url.protocol)) loginUrl = url.href;
      } catch { return; }
    }
    if (!loginUrl) return;
    for (const form of forms) {
      if (form.querySelector('.mfRenewLink')) continue;
      const link = node('a', 'Membership expired? Renew on Maarfin');
      link.className = 'mfRenewLink';
      link.href = loginUrl;
      link.style.cssText = 'display:block;text-align:center;padding:12px;color:#c4b5fd;font-weight:600';
      form.append(link);
    }
  }
  let revision = 0;
  let typing;
  const launcher = node('button');
  launcher.className = 'mf-member-badge';
  launcher.setAttribute('aria-label', 'Maarfin member menu');
  launcher.type = 'button';
  launcher.setAttribute('aria-expanded','false');
  launcher.style.cssText = 'position:relative;display:grid;place-items:center;flex:none;width:38px;height:38px;margin:0 7px;padding:2px;border:0;border-radius:50%;background:linear-gradient(130deg,#448aff,#9952ff,#f045ac);color:white;cursor:pointer';
  const face = node('span','M');
  face.style.cssText = 'display:grid;place-items:center;background:#292345;border-radius:50%;width:100%;height:100%;overflow:hidden;font:bold 13px system-ui';
  const counter = node('span');
  counter.hidden = true;
  counter.style.cssText = 'position:absolute;top:-5px;right:-6px;background:#dc2779;border:2px solid #13122c;border-radius:16px;min-width:17px;padding:0 2px;color:white;font:700 11px/17px system-ui';
  launcher.append(face,counter);
  let profileName = '', profileRefresh = 0;
  function showCount(count) {
    counter.hidden = !count;
    counter.textContent = count > 99 ? '99+' : String(count);
    launcher.setAttribute('aria-label',(profileName || 'Maarfin') + ' profile menu' + (count ? ', ' + count + ' unread notifications' : ''));
  }
  async function loadProfile() {
    if (Date.now() < profileRefresh) return;
    profileRefresh = Date.now() + 300000;
    const api = window.ApiClient, key = owner, id = api.getCurrentUserId();
    try {
      const user = await api.getJSON(api.getUrl('Users/' + id));
      if (key !== identity() || key !== owner) return;
      profileName = field(user,'Name') || 'Maarfin';
      const initials = profileName.trim().split(/\s+/).slice(0,2).map(part => Array.from(part)[0]).join('').toUpperCase();
      face.textContent = initials || 'M';
      showCount(Number(badge.textContent) || 0);
      const tag = field(user,'PrimaryImageTag');
      if (!tag) return;
      const photo = node('img');
      photo.alt = '';
      photo.style.cssText = 'width:100%;height:100%;object-fit:cover';
      photo.onload = () => {
        if (key === owner && key === identity()) face.replaceChildren(photo);
      };
      photo.src = api.getUrl('Users/' + id + '/Images/Primary',{tag,maxWidth:96,quality:90});
    } catch { if (owner === key) profileRefresh = Date.now() + 60000; }
  }
  function placeholder(label) {
    const loading = node('div');
    loading.setAttribute('role','status');
    loading.setAttribute('aria-label',label);
    loading.className = 'mf-loading';
    for (const width of ['85%','64%','75%']) {
      const line = node('div');
      line.style.width = width;
      loading.append(line);
    }
    return loading;
  }
  document.addEventListener('viewshow', event => {
    const page = event.target;
    if (!brandingEnabled || !page.matches?.('.libraryPage, #indexPage, #itemDetailPage') ||
        !page.animate || !heroMotion()) return;
    page.animate([{opacity:0.55},{opacity:1}],{duration:240,easing:'ease-out'});
  });
  const hub = node('section');
  hub.className = 'mf-web-panel';
  hub.style.cssText = panel.style.cssText;
  hub.setAttribute('aria-label', 'Maarfin account and search');
  const controls = 'background:#ffffff0d;border:1px solid #ffffff1f;border-radius:10px;color:white;font:600 14px "Plus Jakarta Sans",system-ui;margin:4px 5px 4px 0;padding:10px;cursor:pointer';
  const has = feature => bridge?.features?.includes(feature);
  async function callBridge(path, query = '') {
    const api = window.ApiClient;
    return api.ajax({ type: 'POST', url: api.getUrl('Maarfin/Bridge/' + path), dataType: 'json',
      contentType: 'application/json', data: JSON.stringify({ query }) });
  }
  function button(label, fn) {
    const btn = node('button', label);
    btn.style.cssText = controls;
    btn.onclick = fn;
    return btn;
  }
  async function visit(path, prepaid = false) {
    if (!bridge || owner !== identity() || !/^\/(member|blog)(\/[-a-z0-9]+)?$/.test(path)) return;
    const site = new URL(bridge.website);
    if (!['http:', 'https:'].includes(site.protocol)) return;
    if (prepaid) path += '?redeem=1';
    const key = owner;
    let destination = new URL(path, site);
    if (bridge.linked && has('portal') && path.startsWith('/member')) {
      try {
        const response = await callBridge('Ticket');
        const code = response.code || response.Code;
        if (/^[A-F0-9]{64}$/.test(code))
          destination = new URL('/sso?redirect=' + encodeURIComponent(path) + '#bridge=' + code, site);
      } catch { /* The website can still prompt for its normal login. */ }
    }
    if (identity() === key) location.assign(destination.href);
  }
  const renewal = node('dialog');
  renewal.id = 'mfRenewal';
  renewal.setAttribute('aria-labelledby', 'mfRenewTitle');
  renewal.style.cssText = 'background:radial-gradient(ellipse at 50% 0,#7c3aed33,transparent 65%),#0f0f2a;color:#f4f4ff;border:1px solid #a78bfa4d;border-radius:22px;width:min(440px,93vw);max-height:92vh;padding:clamp(16px,4vw,36px);text-align:center;box-sizing:border-box;font:16px/1.5 "Plus Jakarta Sans",system-ui;overflow:auto;box-shadow:0 0 0 200vmax #05051af2,0 30px 80px -20px #7c3aed';
  renewal.oncancel = event => event.preventDefault();
  function clearRenewal() {
    if (renewal.open) renewal.close();
    renewal.remove();
    renewal.replaceChildren();
  }
  function showRenewal() {
    document.querySelectorAll('video,audio').forEach(player => player.pause());
    if (renewal.open) return;
    clearHub();
    close();
    toast.remove();
    const logo = node('img');
    logo.src = wordmark;
    logo.alt = 'Maarfin';
    logo.width = 156;
    const title = node('h2', 'Your membership has expired');
    title.id = 'mfRenewTitle';
    const renew = button('Renew now', () => visit('/member/upgrade'));
    renew.className = 'mf-renew';
    renew.style.cssText += ';background:linear-gradient(135deg,#2563eb,#7c3aed,#ec4899);color:#fff;border:0;font-weight:700';
    renewal.append(logo, title, node('p', 'Your account and watch history are saved. Renew to continue watching.'),
      renew, button('Redeem code', () => visit('/member/upgrade', true)),
      button('Contact support', () => visit('/member/support')));
    if (bridge.qr?.startsWith('data:image/png;base64,')) {
      const qr = node('img');
      qr.src = bridge.qr;
      qr.alt = 'Scan to renew on your phone';
      qr.width = 148;
      qr.style.borderRadius = '12px';
      renewal.append(node('p', 'Scan to renew on your phone'), qr);
    }
    const actions = node('div');
    actions.append(button('Check renewal', () => { last = 0; poll(); }),
      button('Sign out', async () => { await window.ApiClient.logout(); location.reload(); }));
    renewal.append(actions);
    document.body.append(renewal);
    renewal.showModal();
  }
  let deadlineTimer;
  function scheduleRenewal() {
    clearTimeout(deadlineTimer);
    if (!bridge?.accessUntil) return;
    const remaining = Date.parse(bridge.accessUntil) - Date.now();
    if (remaining > 0 && remaining < 120000) {
      deadlineTimer = setTimeout(() => { last = 0; poll(); }, remaining + 100);
    }
  }
  function clearHub() {
    revision++;
    clearTimeout(typing);
    hub.remove();
    hub.replaceChildren();
    launcher.setAttribute('aria-expanded', 'false');
  }
  let hubTab = 'account';
  function openHub() {
    if (hub.isConnected) return clearHub();
    if (!owner || owner !== identity()) return;
    close();
    toast.remove();
    launcher.setAttribute('aria-expanded', 'true');
    document.body.append(hub);
    renderHub();
    hub.querySelector('button')?.focus({preventScroll:true});
  }
  function renderHub() {
    revision++;
    clearTimeout(typing);
    const heading = node('strong', profileName || 'My profile');
    heading.style.fontSize = '19px';
    const exit = button('Close', clearHub);
    exit.style.float = 'right';
    hub.replaceChildren(exit, heading);
    if (!bridge || has('notifications')) hub.append(bell);
    const tabs = [];
    if (has('portal')) tabs.push(['account', 'Account']);
    if (has('search') || has('requests')) tabs.push(['search', has('search') ? 'Search' : 'Request']);
    if (!tabs.some(([id]) => id === hubTab)) hubTab = tabs[0]?.[0];
    if (tabs.length > 1) {
      const bar = node('div');
      bar.setAttribute('role', 'tablist');
      bar.style.cssText = 'display:flex;gap:6px;margin:14px 0 4px;border-bottom:1px solid #ffffff1f';
      for (const [id, label] of tabs) {
        const tab = node('button', label);
        const active = id === hubTab;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(active));
        tab.style.cssText = 'background:none;border:0;border-bottom:2px solid ' + (active ? '#a78bfa' : 'transparent') +
          ';color:' + (active ? '#fff' : '#a3a8c7') + ';font:600 14px "Plus Jakarta Sans",system-ui;padding:8px 12px;cursor:pointer';
        tab.onclick = () => { if (hubTab !== id) { hubTab = id; renderHub(); } };
        bar.append(tab);
      }
      hub.append(bar);
    }
    if (hubTab === 'account') accountView();
    else if (hubTab === 'search') searchView();
  }
  const field = (item, name) => item?.[name] ?? item?.[name[0].toLowerCase() + name.slice(1)];
  const when = value => value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString() : '';
  const words = value => String(value || '').replaceAll('_', ' ');
  const muted = '#a3a8c7';
  function infoList(target, rows) {
    const list = node('dl');
    list.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0';
    for (const [label, value, capitalize] of rows) {
      if (value === '' || value == null) continue;
      const term = node('dt', label);
      term.style.color = muted;
      const text = node('dd', String(value));
      text.style.cssText = 'margin:0;font-weight:600;overflow-wrap:anywhere' + (capitalize ? ';text-transform:capitalize' : '');
      list.append(term, text);
    }
    target.append(list);
    return list;
  }
  const capital = value => words(value).replace(/^./, letter => letter.toUpperCase());
  function pill(text, color, keepCase = false) {
    const tag = node('span', keepCase ? text : capital(text));
    tag.style.cssText = 'display:inline-block;padding:2px 10px;border-radius:999px;font:700 12px/1.6 "Plus Jakarta Sans",system-ui;' +
      'background:' + color + '26;color:' + color + ';border:1px solid ' + color + '55';
    return tag;
  }
  function profileHeader(target, info, me) {
    const head = node('div');
    head.style.cssText = 'display:flex;align-items:center;gap:14px;margin:14px 0';
    const avatar = node('div', (info.username || '?').slice(0, 1).toUpperCase());
    avatar.setAttribute('aria-hidden', 'true');
    avatar.style.cssText = 'flex:none;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;' +
      'font:800 23px "Plus Jakarta Sans",system-ui;color:#fff;background:linear-gradient(135deg,#2563eb,#7c3aed,#ec4899) center/cover;' +
      'box-shadow:0 0 0 2px #ffffff26,0 8px 24px -8px #7c3aed';
    const text = node('div');
    text.style.minWidth = '0';
    const name = node('strong', info.username);
    name.style.cssText = 'display:block;font-size:19px;line-height:1.25;overflow-wrap:anywhere';
    const email = node('div', info.email);
    email.style.cssText = 'color:' + muted + ';font-size:13px;overflow-wrap:anywhere';
    const tags = node('div');
    tags.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';
    const tone = { active: '#34d399', expired: '#f472b6', inactive: '#fbbf24' }[info.status] || muted;
    tags.append(pill(words(bridge.plan || 'member'), '#a78bfa'), pill(info.status, tone));
    if (info.discord) tags.append(pill('Discord: ' + info.discord, '#60a5fa', true));
    text.append(name, email, tags);
    head.append(avatar, text);
    target.append(head);
    const alive = sectionGuard(head);
    const api = window.ApiClient;
    me.then(user => {
      const tag = field(user, 'PrimaryImageTag');
      if (!alive() || !tag) return;
      avatar.textContent = '';
      avatar.style.backgroundImage = 'url("' + api.getUrl('Users/' + api.getCurrentUserId() + '/Images/Primary', { tag, maxWidth: 116, quality: 90 }) + '")';
    }).catch(() => {});
  }
  function renewalBar(target) {
    const remaining = Date.parse(bridge.expiry) - Date.now();
    const daysLeft = Math.ceil(remaining / day);
    if (!(remaining > 0 && daysLeft <= 7)) return;
    const bar = node('div');
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0 0 14px;padding:12px 14px;border-radius:12px;border:1px solid #f472b666;background:linear-gradient(120deg,#7c3aed33,#ec489933);font-weight:600';
    const renew = button('Renew now', () => visit('/member/upgrade'));
    renew.className = 'mf-renew';
    renew.style.cssText += ';margin:0;background:linear-gradient(135deg,#2563eb,#7c3aed,#ec4899);border:0';
    bar.append(node('span', daysLeft === 1 ? 'Your membership ends within 24 hours.' : 'Your membership ends in ' + daysLeft + ' days.'), renew);
    target.append(bar);
  }
  function membershipProgress(target, info) {
    const end = Date.parse(bridge.expiry);
    const start = Date.parse(info.periodStart);
    if (!(end > start)) return;
    const total = Math.max(1, Math.round((end - start) / day));
    const left = Math.max(0, Math.ceil((end - Date.now()) / day));
    const done = Math.min(100, Math.max(0, (Date.now() - start) / (end - start) * 100));
    const wrap = node('div');
    wrap.style.cssText = 'margin:0 0 14px';
    const top = node('div');
    top.style.cssText = 'display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-bottom:6px';
    const title = node('span', 'Membership period');
    title.style.color = muted;
    top.append(title, node('strong', left + ' of ' + total + ' days left'));
    const track = node('div');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', 'Membership period used');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(Math.round(done)));
    track.style.cssText = 'height:8px;border-radius:8px;background:#ffffff1a;overflow:hidden';
    const fill = node('div');
    fill.style.cssText = 'height:100%;width:' + done.toFixed(1) + '%;border-radius:8px;background:' +
      (left <= 7 ? 'linear-gradient(90deg,#7c3aed,#ec4899)' : 'linear-gradient(90deg,#2563eb,#7c3aed)');
    track.append(fill);
    const dates = node('div');
    dates.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;color:' + muted + ';margin-top:4px';
    dates.append(node('span', when(start)), node('span', when(end)));
    wrap.append(top, track, dates);
    target.append(wrap);
  }
  function statTiles(target) {
    const grid = node('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 14px';
    const tile = label => {
      const box = node('div');
      box.style.cssText = 'padding:12px;border:1px solid #ffffff1f;border-radius:12px;background:linear-gradient(160deg,#ffffff0d,#ffffff05)';
      const value = node('strong');
      value.append(placeholder(label));
      value.style.cssText = 'display:block;color:#c4b5fd;overflow-wrap:anywhere;font-size:24px;line-height:1.2';
      const name = node('span', label);
      name.style.cssText = 'color:' + muted + ';font-size:12px';
      box.append(value, name);
      grid.append(box);
      return value;
    };
    const tiles = { movies: tile('Movies watched'), episodes: tile('Episodes watched'), hours: tile('Est. hours this month'), favorites: tile('Favorites') };
    target.append(grid);
    const alive = sectionGuard(grid);
    const api = window.ApiClient;
    const count = query => api.getJSON(api.getUrl('Items', { UserId: api.getCurrentUserId(), Recursive: true, Limit: 0,
      EnableTotalRecordCount: true, EnableImages: false, ...query })).then(result => field(result, 'TotalRecordCount') ?? 0);
    const show = (el, promise) => promise.then(n => { if (alive()) el.textContent = Number(n).toLocaleString(); })
      .catch(() => { if (alive()) el.textContent = '-'; });
    show(tiles.movies, count({ IncludeItemTypes: 'Movie', Filters: 'IsPlayed' }));
    show(tiles.episodes, count({ IncludeItemTypes: 'Episode', Filters: 'IsPlayed' }));
    show(tiles.favorites, count({ IncludeItemTypes: 'Movie,Series,Episode,MusicAlbum,Audio', Filters: 'IsFavorite' }));
    return tiles;
  }
  function membershipDetails(box, info) {
    const remaining = Date.parse(bridge.expiry) - Date.now();
    const login = when(info.lastLogin);
    infoList(box, [
      ['Plan', words(bridge.plan || 'member'), true],
      ['Status', info.status, true],
      ['Expires', bridge.expiry ? when(bridge.expiry) + (remaining > 0 ? ' (' + Math.ceil(remaining / day) + ' days left)' : '') : ''],
      ['Payment', info.paymentStatus && info.paymentStatus !== 'not_required' ? words(info.paymentStatus) : '', true],
      ['Member since', when(info.since)],
      ['Last sign-in', login ? login + (info.lastLoginPlatform ? ' on ' + (info.lastLoginPlatform === 'mobile' ? 'the app' : 'the website') : '') : ''],
    ]);
    const history = info.history || [];
    if (!history.length) return;
    const title = node('div', 'Recent changes');
    title.style.cssText = 'margin:12px 0 4px;color:' + muted + ';font-size:13px';
    box.append(title);
    for (const entry of history) {
      const row = node('div');
      row.style.cssText = 'display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid #ffffff14';
      const change = entry.from === entry.to ? capital(entry.to) + ' renewed' : capital(entry.from) + ' to ' + words(entry.to);
      const label = node('span', (entry.type === 'prepaid_redemption' ? 'Code redeemed: ' + change.replace(/^./, c => c.toLowerCase()) : change));
      const date = node('span', when(entry.at));
      date.style.cssText = 'color:' + muted + ';white-space:nowrap';
      row.append(label, date);
      box.append(row);
    }
  }
  async function accessDetails(box, me) {
    const alive = sectionGuard(box);
    const api = window.ApiClient;
    const used = (count, limit) => (count ?? 0) + (limit > 0 ? ' of ' + limit : '');
    const [user, views] = await Promise.all([me.catch(() => ({})),
      api.getJSON(api.getUrl('UserViews', { userId: api.getCurrentUserId() })).then(result => field(result, 'Items') || []).catch(() => null)]);
    if (!alive()) return;
    const policy = field(user, 'Policy') || {};
    const downloads = field(policy, 'EnableContentDownloading');
    const rating = field(policy, 'MaxParentalRating');
    const names = (views || []).map(view => field(view, 'Name')).filter(Boolean);
    box.lastChild.remove();
    infoList(box, [
      ['Streams', usage ? used(usage.playing, usage.streams) : ''],
      ['Devices', usage ? used(usage.activeDevices, usage.devices) : ''],
      ['Sessions', usage ? used(usage.activeSessions, field(policy, 'MaxActiveSessions') || usage.sessionLimit) : ''],
      ['Libraries', views ? names.length + (names.length ? ' (' + names.slice(0, 4).join(', ') + (names.length > 4 ? ', ...' : '') + ')' : '') : ''],
      ['Downloads', downloads === undefined ? '' : downloads ? 'Included' : 'Not included'],
      ['Parental limit', rating == null ? '' : 'Rating level ' + rating],
      ['Last Jellyfin sign-in', when(field(user, 'LastLoginDate'))],
    ]);
  }
  function referralDetails(box, info) {
    box.lastChild.remove();
    const code = node('div');
    code.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap';
    const value = node('code', info.referralCode);
    value.style.cssText = 'padding:6px 10px;border-radius:8px;background:#ffffff12;font:700 15px ui-monospace,monospace;letter-spacing:.08em';
    const copy = button('Copy code', async () => {
      try { await navigator.clipboard.writeText(info.referralCode); copy.textContent = 'Copied'; }
      catch { copy.textContent = 'Select and copy the code'; }
    });
    copy.style.margin = '0';
    code.append(value, copy);
    box.append(code);
    const joined = info.referrals === 1 ? '1 friend joined with your code.' : info.referrals + ' friends joined with your code.';
    box.append(node('p', joined + (info.referralBonusDays > 0 ? ' Each one adds ' + info.referralBonusDays + ' days to your membership.' : '')));
    box.append(button('Invite friends', () => visit('/member/referral')));
  }
  function supportDetails(box, info) {
    box.lastChild.remove();
    const open = info.openTickets || 0;
    box.append(node('p', open ? open + (open === 1 ? ' open support ticket.' : ' open support tickets.') : 'No open support tickets.'));
    for (const request of (bridge.requests || []).slice(0, 5)) {
      const row = node('div');
      row.style.cssText = 'display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid #ffffff14';
      const state = node('span', words(request.status));
      state.style.cssText = 'color:' + muted + ';text-transform:capitalize;white-space:nowrap';
      row.append(node('span', request.title), state);
      box.append(row);
    }
    box.append(button('Open support', () => visit('/member/support')));
  }
  function accountView(target = hub) {
    const info = bridge.linked && bridge.account;
    const card = node('div');
    card.style.cssText = 'background:linear-gradient(125deg,#31256599,#19244066);border:1px solid #aa99ff40;border-radius:18px;padding:0 16px 16px;margin:12px 0 16px;overflow-wrap:anywhere';
    target.append(card);
    let me;
    if (info) {
      const api = window.ApiClient;
      me = api.getJSON(api.getUrl('Users/' + api.getCurrentUserId()));
      me.catch(() => {});
      profileHeader(card, info, me);
      membershipProgress(card, info);
      renewalBar(card);
    } else {
      card.append(node('p', 'Sign in on the Maarfin website to link your Jellyfin account.'));
    }
    const actions = node('div');
    actions.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';
    const action = (label, path, primary = false) => {
      const btn = button(label, () => visit('/member' + path, label === 'Redeem code'));
      btn.style.cssText += ';margin:0;min-height:44px;overflow-wrap:anywhere';
      if (primary) btn.style.cssText += ';grid-column:1/-1;background:linear-gradient(110deg,#3456d1,#7139ce)';
      actions.append(btn);
    };
    action('Dashboard', '', true);
    action('Profile', '/profile');
    action('Billing', '/billing');
    action('Renew or upgrade', '/upgrade');
    action('Redeem code', '/upgrade');
    card.append(actions);
    if (bridge.qr?.startsWith('data:image/png;base64,')) {
      const qr = section(card, 'Renew on another device');
      const image = node('img');
      image.src = bridge.qr;
      image.alt = 'Scan to open the Maarfin renewal page';
      image.style.cssText = 'display:block;max-width:100%;margin:auto';
      qr.lastChild.replaceWith(image);
    }
    if (!info) return;
    const heading = node('h3', 'Viewing activity');
    heading.style.cssText = 'font-size:16px;margin:18px 0 10px';
    target.append(heading);
    const tiles = statTiles(target);
    watchStats(section(target, 'Recently watched'), tiles.hours);
    const membership = section(target, 'Membership');
    membership.lastChild.remove();
    membershipDetails(membership, info);
    accessDetails(section(target, 'Access'), me);
    const devices = section(target, 'Signed-in devices');
    devices.addEventListener('toggle', () => {
      if (devices.open && devices.isConnected) deviceList(devices);
    }, { once: true });
    if (info.referralCode) referralDetails(section(target, 'Referrals'), info);
    supportDetails(section(target, 'Support'), info);
  }
  function section(target, title) {
    const box = node('details');
    box.style.cssText = 'margin:10px 0;padding:0 14px 12px;border:1px solid #ffffff1f;border-radius:12px;background:#ffffff08;overflow-wrap:anywhere';
    const heading = node('summary', title);
    heading.style.cssText = 'padding:14px 0 2px;cursor:pointer;font-size:15px;font-weight:650;color:#edeaff';
    box.append(heading, node('p', 'Loading...'));
    target.append(box);
    return box;
  }
  function ago(value) {
    const minutes = Math.max(0, Math.round((Date.now() - Date.parse(value)) / 60000));
    if (!(minutes >= 0)) return '';
    if (minutes < 2) return 'active now';
    if (minutes < 60) return minutes + ' min ago';
    if (minutes < 1440) return Math.round(minutes / 60) + ' h ago';
    return Math.round(minutes / 1440) + ' days ago';
  }
  // Only fill a section while it is on screen for the user who opened it.
  function sectionGuard(box) {
    const key = owner;
    return () => box.isConnected && key === identity();
  }
  async function watchStats(box, hoursTile) {
    const alive = sectionGuard(box);
    const api = window.ApiClient;
    try {
      const result = await api.getJSON(api.getUrl('Items', { UserId: api.getCurrentUserId(), Recursive: true,
        IncludeItemTypes: 'Movie,Episode', Filters: 'IsPlayed', SortBy: 'DatePlayed', SortOrder: 'Descending',
        Limit: 50, Fields: 'UserData', EnableImages: false, EnableTotalRecordCount: false }));
      if (!alive()) return;
      const items = result.Items || result.items || [];
      const playedAt = item => field(field(item, 'UserData') || {}, 'LastPlayedDate');
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const month = items.filter(item => Date.parse(playedAt(item)) >= start.getTime());
      const hours = month.reduce((sum, item) => sum + (field(item, 'RunTimeTicks') || 0), 0) / 36e9;
      if (hoursTile?.isConnected) hoursTile.textContent = String(Math.round(hours));
      box.lastChild.remove();
      const summary = node('p', month.length ? (month.length === 50 ? '50+' : month.length) + ' titles finished this month.' : 'Nothing finished this month yet.');
      summary.style.margin = '0 0 6px';
      box.append(summary);
      for (const item of items.slice(0, 5)) {
        const link = node('a');
        const series = field(item, 'SeriesName');
        link.textContent = (series ? series + ' - ' : '') + field(item, 'Name');
        link.href = '#/details?id=' + encodeURIComponent(field(item, 'Id')) + '&serverId=' + encodeURIComponent(api.serverId?.() || '');
        link.style.cssText = 'display:flex;justify-content:space-between;gap:10px;padding:6px 0;color:#edfafc;text-decoration:none;border-top:1px solid #ffffff14';
        const time = node('span', ago(playedAt(item)));
        time.style.cssText = 'color:' + muted + ';white-space:nowrap';
        link.append(time);
        link.onclick = clearHub;
        box.append(link);
      }
    } catch {
      if (!alive()) return;
      box.lastChild.textContent = 'Watch history unavailable.';
      if (hoursTile?.isConnected) hoursTile.textContent = '-';
    }
  }
  async function deviceList(box) {
    const alive = sectionGuard(box);
    const api = window.ApiClient;
    const render = list => {
      box.replaceChildren(box.firstChild);
      for (const device of list) {
        const row = node('div');
        row.style.cssText = 'display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid #ffffff14';
        const label = node('span', (device.name || 'Unknown device') + (device.client ? ' · ' + device.client : ''));
        if (device.current) {
          const tag = node('b', ' This device');
          tag.style.color = '#c4b5fd';
          label.append(tag);
        }
        const state = node('span', device.playing ? 'Playing ' + device.playing : ago(device.lastActive));
        state.style.cssText = 'color:#a3a8c7;text-align:right';
        row.append(label, state);
        box.append(row);
      }
      const others = list.filter(device => !device.current).length;
      if (!others) return box.append(node('p', 'No other devices are signed in.'));
      const signOut = button('Sign out other devices', async () => {
        if (!confirm('Sign out every other device? They will need to sign in again.')) return;
        signOut.disabled = true;
        try {
          await api.ajax({ type: 'POST', url: api.getUrl('Maarfin/Account/SignOutOthers'), dataType: 'json' });
          if (!alive()) return;
          await load();
          if (alive()) box.append(node('p', 'Other devices signed out.'));
        } catch { if (alive()) { signOut.disabled = false; box.append(node('p', 'Could not sign out other devices.')); } }
      });
      signOut.style.marginTop = '10px';
      box.append(signOut);
    };
    const load = async () => {
      const list = await api.getJSON(api.getUrl('Maarfin/Account/Devices'));
      if (alive()) render(Array.isArray(list) ? list : []);
    };
    try { await load(); } catch { if (alive()) box.lastChild.textContent = 'Device list unavailable. Update the Maarfin plugin.'; }
  }
  // Custom Tabs: put <div data-maarfin-account></div> in a tab's HTML content and this fills it.
  // The tab added from the plugin page also calls window.maarfinAccountTabs() so it renders immediately.
  window.maarfinAccountTabs = () => mountAccountTabs();
  function mountAccountTabs() {
    const ready = bridge && owner === identity();
    const signature = JSON.stringify(ready ? [owner, bridge.features, bridge.plan, bridge.expiry, bridge.account, usage] : [owner]);
    for (const target of document.querySelectorAll('[data-maarfin-account]')) {
      if (target.dataset.mfSignature === signature) continue;
      const expanded = new Set(Array.from(target.querySelectorAll('details[open]'), el => el.firstChild.textContent));
      target.dataset.mfSignature = signature;
      target.replaceChildren();
      target.style.cssText = 'max-width:560px;margin:0 auto;padding:24px 16px;color:#f4f4ff;font:15px/1.5 "Plus Jakarta Sans",system-ui';
      const heading = node('h2', 'My account');
      heading.style.margin = '0 0 4px';
      target.append(heading);
      if (!ready) target.append(placeholder('Loading your Maarfin account'));
      else if (!has('portal')) target.append(node('p', 'Account details are not available on this server.'));
      else {
        accountView(target);
        for (const box of target.querySelectorAll('details')) {
          if (expanded.has(box.firstChild.textContent)) box.open = true;
        }
      }
    }
  }
  function searchView() {
    const field = node('input');
    field.type = 'search';
    field.maxLength = 120;
    field.placeholder = has('search') ? 'Find a movie or series' : 'Enter a title to request';
    field.setAttribute('aria-label', field.placeholder);
    field.style.cssText = controls + ';width:100%;margin-top:16px;box-sizing:border-box;cursor:text';
    const results = node('div');
    const feedback = node('div');
    feedback.setAttribute('role','status');
    const recent = node('div');
    const showHistory = () => {
      recent.replaceChildren();
      if (!has('history') || !bridge.history?.length) return;
      for (const term of bridge.history) recent.append(button(term, () => { field.value = term; field.oninput(); }));
      recent.append(button('Clear history', async () => {
        try {
          const key = owner;
          await callBridge('Member/history');
          if (key === identity() && bridge) { bridge.history = []; showHistory(); }
        } catch { feedback.textContent = 'Could not clear history.'; }
      }));
    };
    showHistory();
    hub.append(field, recent, feedback, results);
    async function lookup(q, run) {
      const api = window.ApiClient;
      const key = owner;
      const valid = () => run === revision && key === identity() && hub.isConnected;
      try {
        feedback.replaceChildren(placeholder('Searching your library'));
        const ids = await callBridge('Member/search', q).catch(() => []);
        if (!valid()) return;
        const params = { UserId: api.getCurrentUserId(), Recursive: true, Limit: 12, IncludeItemTypes: 'Movie,Series,Episode' };
        const items = await api.getJSON(api.getUrl('Items', { ...params, ...(ids.length ? { Ids: ids.join(',') } : { SearchTerm: q }) }));
        if (!valid()) return;
        const rows = items.Items || items.items || [];
        if (ids.length) rows.sort((a,b) => ids.indexOf(a.Id) - ids.indexOf(b.Id));
        feedback.textContent = rows.length ? '' : 'No matches in your library.';
        for (const item of rows) {
          const id = item.Id || item.id;
          const link = node('a');
          link.href = '#/details?id=' + encodeURIComponent(id) + '&serverId=' + encodeURIComponent(api.serverId?.() || '');
          link.style.cssText = 'display:flex;align-items:center;gap:12px;padding:8px;color:#edfafc;text-decoration:none;border-bottom:1px solid #ffffff14';
          const img = node('img');
          img.src = api.getUrl('Items/' + encodeURIComponent(id) + '/Images/Primary', { maxWidth: 96 });
          img.alt = '';
          img.width = 42;
          img.onerror = () => img.remove();
          link.append(img, node('span', item.Name || item.name));
          link.onclick = () => {
            if (has('history')) callBridge('Member/history', q).catch(() => {});
            clearHub();
          };
          results.append(link);
        }
      } catch { if (valid()) feedback.textContent = 'Search unavailable. Try Jellyfin search.'; }
    }
    field.oninput = () => {
      clearTimeout(typing);
      const q = field.value.trim();
      const run = ++revision;
      results.replaceChildren();
      feedback.textContent = '';
      if (has('search') && q.length >= 2) typing = setTimeout(() => lookup(q, run), 260);
    };
    if (has('requests') && bridge.linked) {
      const request = button('Request this title', async () => {
        const q = field.value.trim();
        if (q.length < 2) { feedback.textContent = 'Enter a title first.'; return; }
        request.disabled = true;
        try {
          await callBridge('Member/request', q);
          feedback.textContent = 'Request sent. Track it in Maarfin support.';
          last = 0;
        } catch { feedback.textContent = 'Request failed. Check your membership or open support.'; }
        finally { request.disabled = false; }
      });
      hub.append(request);
      for (const t of bridge.requests || []) hub.append(node('p', t.title + ' - ' + t.status.replaceAll('_', ' ')));
    }
  }
  launcher.onclick = openHub;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && hub.isConnected) { clearHub(); launcher.focus(); } });
  document.addEventListener('pointerdown', e => {
    if (!hub.contains(e.target) && !launcher.contains(e.target)) clearHub();
  });
  function mountBridge(header) {
    if (bridge) setMaarfinBrand(has('branding'));
    if (!header) return;
    if (!bridge || has('notifications') || has('portal') || has('search') || has('requests')) {
      loadProfile();
      if (launcher.parentNode !== header) header.prepend(launcher);
    } else { launcher.remove(); clearHub(); }
    if (bridge && !has('notifications')) { bell.remove(); close(); toast.remove(); showCount(0); badge.textContent = ''; }
  }
