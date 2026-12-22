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
  function renderFeed() {
    const unread = entries.filter(n => !read.has(n.id));
    badge.textContent = unread.length || '';
    badge.hidden = !unread.length;
    bell.setAttribute('aria-label', 'Notifications, ' + unread.length + ' unread');
    const heading = node('strong', 'Notifications');
    heading.style.fontSize = '18px';
    const mark = node('button', 'Mark all read');
    mark.style.cssText = 'float:right;background:none;color:#c4b5fd;border:0;padding:5px;cursor:pointer';
    mark.disabled = !unread.length;
    mark.onclick = () => {
      entries.forEach(n => read.add(n.id));
      try { localStorage.setItem('mf.read:' + owner, JSON.stringify([...read].slice(-150))); } catch {}
      toast.remove();
      renderFeed();
    };
    panel.replaceChildren(mark, heading);
    if (error) panel.append(node('p', error));
    if (!entries.length && !error) panel.append(node('p', 'You are all caught up.'));
    for (const n of entries) {
      const row = node('div');
      row.style.cssText = 'border-top:1px solid #ffffff14;padding-top:12px;margin-top:12px;white-space:pre-wrap';
      const label = node('strong', n.title);
      label.style.color = read.has(n.id) ? '#a3a8c7' : '#c4b5fd';
      row.append(label, node('div', n.body));
      if (n.path) row.append(button('Open on Maarfin', () => visit(n.path)));
      panel.append(row);
    }
  }
  function openFeed() {
    if (!owner || owner !== identity()) return;
    clearHub();
    toast.remove();
    document.body.append(panel);
    bell.setAttribute('aria-expanded', 'true');
    renderFeed();
  }
  bell.onclick = () => panel.isConnected ? close() : openFeed();
  toast.onclick = openFeed;
  document.addEventListener('pointerdown', e => {
    if (!panel.contains(e.target) && !bell.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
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
      close(); bell.remove(); toast.remove();
      panel.replaceChildren();
      badge.textContent = '';
      badge.hidden = true;
      bell.setAttribute('aria-label', 'Maarfin notifications');
      entries = []; last = 0; error = '';
      try { read = new Set(JSON.parse(localStorage.getItem('mf.read:' + key) || '[]')); }
      catch { read = new Set(); }
    }
    mountDetails();
    if (!key && !document.hidden) loginRenewal();
    if (!key || document.hidden) return;
    const header = document.querySelector('.headerRight');

    mountBridge(header);
    mountAccountTabs();
    mountHomeHero();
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
