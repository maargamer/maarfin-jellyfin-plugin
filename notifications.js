  // Only the signed-in Jellyfin client requests this user's notifications.
  if (typeof window === 'undefined' || window.__maarfinBell) return;
  window.__maarfinBell = true;
  const day = 86400000;
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const bell = node('button');
  bell.type = 'button';
  bell.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;margin:18px 0 8px;padding:12px;border:1px solid #ffffff20;border-radius:12px;background:#ffffff0d;color:white;font:600 14px system-ui;cursor:pointer';
  bell.setAttribute('aria-label', 'Maarfin notifications');
  bell.setAttribute('aria-expanded', 'false');
  const icon = node('span');
  icon.className = 'material-icons notifications';
  const badge = node('span');
  badge.style.cssText = 'margin-left:auto;text-align:center;padding:0 4px;font:700 11px/18px system-ui;color:#fff;background:linear-gradient(135deg,#7c3aed,#ec4899);box-shadow:0 0 10px #ec489980;border-radius:20px;min-width:18px';
  icon.setAttribute('aria-hidden', 'true');
  bell.append(icon, node('span', 'Notifications'), badge);
  const panel = node('section');
  panel.className = 'mf-web-panel';
  panel.setAttribute('aria-label', 'Notifications');
  panel.style.cssText = 'position:fixed;top:calc(4.5rem + env(safe-area-inset-top));right:12px;width:min(365px,calc(100vw - 24px));max-height:70vh;overflow:auto;box-sizing:border-box;padding:18px;border:1px solid #a78bfa38;border-radius:18px;background:radial-gradient(ellipse at 0 0,#2563eb26,transparent 60%),#0f0f2a;color:#f4f4ff;box-shadow:0 20px 60px #000b,0 0 40px -20px #7c3aed;z-index:1100;font:14px/1.5 "Plus Jakarta Sans",system-ui;overflow-wrap:anywhere';
  const toast = node('button');
  // Website member menu
  toast.style.cssText = 'position:fixed;right:12px;bottom:5rem;max-width:calc(100vw - 24px);z-index:1100;border:1px solid #a78bfa66;background:linear-gradient(135deg,#1e1b4b,#3b0764);color:white;border-radius:14px;padding:14px;font:600 14px "Plus Jakarta Sans",system-ui;box-shadow:0 12px 30px -10px #7c3aed;cursor:pointer';
  toast.setAttribute('aria-live', 'polite');
  let owner = '', entries = [], read = new Set(), last = 0, pending = false, hideTimer;
  let error = '';
  function identity() {
    const api = window.ApiClient;
    const user = api?.getCurrentUserId?.();
    return user ? api.getUrl('Maarfin/Notifications') + ':' + user : '';
  }
  function close() {
    panel.remove();
    bell.setAttribute('aria-expanded', 'false');
  }
  let feedReady = false;
  let unreadOnly = false;
  function saveRead() {
    try { localStorage.setItem('mf.read:' + owner, JSON.stringify([...read].slice(-150))); } catch {}
    toast.remove();
    renderFeed();
  }
  function renderFeed() {
    const unread = entries.filter(n => !read.has(n.id));
    badge.textContent = unread.length || '';
    badge.hidden = !unread.length;
    showCount(unread.length);
    bell.setAttribute('aria-label','Notifications, ' + unread.length + ' unread');
    const active = panel.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    const heading = node('strong','Notifications');
    heading.style.fontSize = '19px';
    const back = button('Back', () => { close(); openHub(); bell.focus(); });
    back.style.float = 'right';
    back.dataset.focus = 'back';
    const filters = node('div');
    filters.style.cssText = 'display:flex;flex-wrap:wrap;margin:15px 0 6px';
    for (const only of [false,true]) {
      const tab = button(only ? 'Unread (' + unread.length + ')' : 'All', () => {
        unreadOnly = only;
        renderFeed();
      });
      tab.dataset.focus = String(only);
      tab.setAttribute('aria-pressed',String(unreadOnly === only));
      if (unreadOnly === only) tab.style.background = '#593bb3';
      filters.append(tab);
    }
    const mark = button('Mark all read', () => {
      entries.forEach(n => read.add(n.id));
      saveRead();
    });
    mark.dataset.focus = 'all';
    mark.disabled = !unread.length;
    mark.style.opacity = mark.disabled ? '.5' : '1';
    filters.append(mark);
    panel.replaceChildren(back,heading,filters);
    if (error) panel.append(node('p',error));
    const visible = unreadOnly ? unread : entries;
    if (!visible.length && !error) panel.append(!last || (pending && !entries.length && !feedReady)
      ? placeholder('Loading notifications') : node('p','You are all caught up.'));
    for (const n of visible) {
      const fresh = !read.has(n.id);
      const row = node('article');
      row.style.cssText = 'border-radius:13px;padding:12px;margin-top:8px;white-space:pre-wrap;background:' + (fresh ? '#7757de24' : '#ffffff07');
      const label = node('strong',n.title);
      label.style.color = fresh ? '#ddd4ff' : '#abaac0';
      if (fresh) {
        const dot = node('span');
        dot.style.cssText = 'display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:#ff62b1';
        label.prepend(dot);
      }
      const toggle = button(fresh ? 'Mark read' : 'Mark unread', () => {
        if (fresh) read.add(n.id); else read.delete(n.id);
        saveRead();
      });
      toggle.dataset.focus = 'notice-' + n.id;
      toggle.style.cssText = 'background:none;border:0;padding:8px 0 0;color:#cbbaff;cursor:pointer;font:600 13px system-ui';
      row.append(label,node('div',n.body),toggle);
      if (n.path && bridge?.website) row.append(button('Open on Maarfin', () => {
        read.add(n.id); saveRead(); visit(n.path);
      }));
      panel.append(row);
    }
    if (active) (Array.from(panel.querySelectorAll('button')).find(b => b.dataset.focus === active && !b.disabled) || filters.firstChild).focus({preventScroll:true});
  }
  function openFeed() {
    if (!owner || owner !== identity()) return;
    clearHub();
    toast.remove();
    unreadOnly = false;
    document.body.append(panel);
    bell.setAttribute('aria-expanded', 'true');
    renderFeed();
    panel.firstChild.focus({preventScroll:true});
  }
  bell.onclick = () => panel.isConnected ? close() : openFeed();
  toast.onclick = openFeed;
  document.addEventListener('pointerdown', e => {
    if (!panel.contains(e.target) && !bell.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.isConnected) { close(); launcher.focus(); } });
  function memberEntries(feed) {
    const list = (feed.notices || feed.Notices || []).map(n => ({
      id: n.id || n.Id, title: 'Maintenance | ' + (n.title || n.Title), body: n.body || n.Body,
      maintenanceAt: n.maintenanceAt || n.MaintenanceAt
    }));
    const expiry = feed.expiry || feed.Expiry;
    const remaining = Date.parse(expiry) - Date.now();
    const days = Math.ceil(remaining / day);
    if (expiry && days <= 7 && remaining > 0) {
      list.push({ id: 'renew-' + expiry + '-' + days, title: 'Membership reminder',
        body: 'Your membership expires ' + new Date(expiry).toLocaleString() + '.' });
    }
    function warn(type, used, limit) {
      if (limit > 0 && used >= limit) list.push({
        id: type + '-' + limit + '-' + Math.floor(Date.now() / day),
        title: type + ' limit reached', body: used + ' of ' + limit + ' in use. Close an unused session before starting another.'
      });
    }
    warn('Stream', feed.playing ?? feed.Playing, feed.streams ?? feed.Streams);
    warn('Device', feed.activeDevices ?? feed.ActiveDevices, feed.devices ?? feed.Devices);
    warn('Session', feed.activeSessions ?? feed.ActiveSessions, feed.sessionLimit ?? feed.SessionLimit);
    return list;
  }
  async function poll() {
    const key = identity();
    if (key !== owner) {
      owner = key;
      bridge = null;
      usage = null;
      clearTimeout(deadlineTimer);
      clearRenewal();
      clearHub();
      launcher.remove();
      profileName = ''; profileRefresh = 0; face.textContent = 'M'; showCount(0);
      feedReady = false; error = '';
      close(); bell.remove(); toast.remove();
      panel.replaceChildren();
      badge.textContent = '';
      badge.hidden = true;
      bell.setAttribute('aria-label', 'Maarfin notifications');
      entries = []; last = 0; error = '';
      try { read = new Set(JSON.parse(localStorage.getItem('mf.read:' + key) || '[]')); }
      catch { read = new Set(); }
    }
    mountHomeHero();
    mountDetails();
    if (!key && !document.hidden) loginRenewal();
    if (!key || document.hidden) return;
    const header = document.querySelector('.headerRight');

    mountBridge(header);
    mountAccountTabs();

    if (pending || Date.now() - last < (bridge?.expired ? 10000 : 60000)) return;
    const api = window.ApiClient;
    const user = api.getCurrentUserId();
    pending = true;
    last = Date.now();
    try {
      const [personal, library, overview] = await Promise.allSettled([
        api.getJSON(api.getUrl('Maarfin/Notifications')),
        api.getJSON(api.getUrl('Items', { UserId: user, Recursive: true, IncludeItemTypes: 'Movie,Episode',
          SortBy: 'DateCreated', SortOrder: 'Descending', Limit: 5, Fields: 'DateCreated', EnableImages: false })),
        callBridge('Member/overview')
      ]);
      if (key !== owner || key !== identity()) return;
      if (personal.status === 'fulfilled') usage = personal.value;
      if (overview.value?.features) {
        if (bridge && JSON.stringify(bridge.features) !== JSON.stringify(overview.value.features)) clearHub();
        bridge = overview.value;
        scheduleRenewal();
        if (bridge.expired) { showRenewal(); return; }
        if (renewal.open) {
          clearRenewal();
          location.reload();
          return;
        }
        mountBridge(header);
        mountAccountTabs();
        if (!has('notifications')) return;
      }
      if (bridge && !has('notifications')) return;
      const next = personal.status === 'fulfilled' ? memberEntries(personal.value) : [];
      for (const notice of next) {
        const minutes = Math.ceil((Date.parse(notice.maintenanceAt) - Date.now()) / 60000);
        if (minutes > 0) notice.body += '\nStarts in ' + Math.floor(minutes / 60) + ' h ' + minutes % 60 + ' min.';
      }
      if (bridge) next.push(...(bridge.updates || []));
      error = personal.status === 'rejected' ? 'Maarfin notices unavailable.' : '';
      if (library.status === 'rejected') error += ' Library updates unavailable.';
      for (const item of library.value?.Items || library.value?.items || []) {
        const added = Date.parse(item.DateCreated || item.dateCreated);
        if (!(added > Date.now() - 7 * day)) continue;
        const series = item.SeriesName || item.seriesName;
        next.push({ id: 'new-' + (item.Id || item.id), title: 'Recently added',
          body: (series ? series + ' - ' : '') + (item.Name || item.name) });
      }
      const fresh = next.find(n => !read.has(n.id) && !entries.some(old => old.id === n.id));
      entries = next;
      feedReady = true;
      renderFeed();
      if (fresh && !panel.isConnected && !document.hidden) {
        toast.textContent = fresh.title + ' | View notifications';
        document.body.append(toast);
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => toast.remove(), 6000);
      }
    } finally { pending = false; }
  }
  window.addEventListener('hashchange', poll);
  document.addEventListener('visibilitychange', poll);
  setInterval(poll, 3000);
  poll();
