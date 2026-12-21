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
  launcher.style.cssText = 'background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;border:0;border-radius:20px;cursor:pointer;font:bold 14px "Plus Jakarta Sans",system-ui;box-shadow:0 6px 18px -6px #7c3aed;padding:7px 10px';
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
    if (!bridge || owner !== identity()) return;
    close();
    toast.remove();
    launcher.setAttribute('aria-expanded', 'true');
    document.body.append(hub);
    renderHub();
  }
  function renderHub() {
    revision++;
    clearTimeout(typing);
    const heading = node('strong', 'Maarfin');
    heading.style.fontSize = '19px';
    const exit = button('Close', clearHub);
    exit.style.float = 'right';
    hub.replaceChildren(exit, heading);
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
  function accountView(target = hub) {
    const info = bridge.account;
    if (!bridge.linked || !info) target.append(node('p', 'Sign in on the website to link your Jellyfin account.'));
    else {
      const when = value => value ? new Date(value).toLocaleDateString() : '';
      const rows = [['Username', info.username], ['Email', info.email],
        ['Plan', (bridge.plan || 'Member').replaceAll('_', ' ')], ['Status', info.status]];
      const remaining = Date.parse(bridge.expiry) - Date.now();
      if (bridge.expiry) rows.push(['Expires', when(bridge.expiry) +
        (remaining > 0 ? ' (' + Math.ceil(remaining / day) + ' days left)' : '')]);
      if (info.paymentStatus && info.paymentStatus !== 'not_required') rows.push(['Payment', info.paymentStatus]);
      rows.push(['Member since', when(info.since)]);
      if (usage) {
        const used = (count, limit) => (count ?? 0) + (limit > 0 ? ' of ' + limit : '');
        rows.push(['Streams', used(usage.playing, usage.streams)],
          ['Devices', used(usage.activeDevices, usage.devices)],
          ['Sessions', used(usage.activeSessions, usage.sessionLimit)]);
      }
      const list = node('dl');
      list.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:14px 0;padding:14px;border:1px solid #ffffff1f;border-radius:12px;background:#ffffff08';
      for (const [label, value] of rows) {
        if (!value) continue;
        const term = node('dt', label);
        term.style.color = '#a3a8c7';
        const text = node('dd', String(value).replaceAll('_', ' '));
        text.style.cssText = 'margin:0;font-weight:600;text-transform:' + (['Plan', 'Status', 'Payment'].includes(label) ? 'capitalize' : 'none');
        list.append(term, text);
      }
      const daysLeft = Math.ceil(remaining / day);
      if (remaining > 0 && daysLeft <= 7) {
        const bar = node('div');
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;padding:12px 14px;border-radius:12px;border:1px solid #f472b666;background:linear-gradient(120deg,#7c3aed33,#ec489933);font-weight:600';
        const renew = button('Renew now', () => visit('/member/upgrade'));
        renew.className = 'mf-renew';
        renew.style.cssText += ';margin:0;background:linear-gradient(135deg,#2563eb,#7c3aed,#ec4899);border:0';
        bar.append(node('span', daysLeft === 1 ? 'Your membership ends tomorrow.' :
          'Your membership ends in ' + daysLeft + ' days.'), renew);
        target.append(bar);
      }
      target.append(list);
      const stats = section(target, 'Watching');
      const devices = section(target, 'Signed-in devices');
      watchStats(stats);
      deviceList(devices);
    }
    for (const [label, path] of [['Dashboard',''],['Renew or upgrade','/upgrade'],['Billing','/billing'],
        ['Profile','/profile'],['Support','/support'],['Redeem code','/upgrade']])
      target.append(button(label, () => visit('/member' + path, label === 'Redeem code')));
    if (bridge.qr?.startsWith('data:image/png;base64,')) {
      const qr = node('details');
      const image = node('img');
      image.src = bridge.qr;
      image.alt = 'Scan to open the Maarfin renewal page';
      qr.append(node('summary', 'Renew on another device'), image);
      target.append(qr);
    }
  }
  function section(target, title) {
    const box = node('section');
    box.style.cssText = 'margin:0 0 14px;padding:14px;border:1px solid #ffffff1f;border-radius:12px;background:#ffffff08';
    const heading = node('strong', title);
    heading.style.cssText = 'display:block;margin-bottom:8px;font-size:15px';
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
  async function watchStats(box) {
    const alive = sectionGuard(box);
    const api = window.ApiClient;
    try {
      const result = await api.getJSON(api.getUrl('Items', { UserId: api.getCurrentUserId(), Recursive: true,
        IncludeItemTypes: 'Movie,Episode', Filters: 'IsPlayed', SortBy: 'DatePlayed', SortOrder: 'Descending',
        Limit: 50, Fields: 'UserData', EnableImages: false, EnableTotalRecordCount: false }));
      if (!alive()) return;
      const items = result.Items || result.items || [];
      const field = (item, name) => item[name] ?? item[name[0].toLowerCase() + name.slice(1)];
      const played = item => Date.parse(field(field(item, 'UserData') || {}, 'LastPlayedDate'));
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const month = items.filter(item => played(item) >= start.getTime());
      const hours = month.reduce((sum, item) => sum + (field(item, 'RunTimeTicks') || 0), 0) / 36e9;
      box.lastChild.remove();
      const summary = node('p', month.length ? (month.length >= items.length && items.length === 50 ? '50+' : month.length) +
        ' titles this month, about ' + Math.round(hours) + ' h' : 'Nothing finished this month yet.');
      summary.style.margin = '0 0 6px';
      box.append(summary);
      for (const item of items.slice(0, 5)) {
        const link = node('a');
        const series = field(item, 'SeriesName');
        link.textContent = (series ? series + ' - ' : '') + field(item, 'Name');
        link.href = '#/details?id=' + encodeURIComponent(field(item, 'Id')) + '&serverId=' + encodeURIComponent(api.serverId?.() || '');
        link.style.cssText = 'display:flex;justify-content:space-between;gap:10px;padding:6px 0;color:#edfafc;text-decoration:none;border-top:1px solid #ffffff14';
        const time = node('span', ago(field(field(item, 'UserData') || {}, 'LastPlayedDate')));
        time.style.cssText = 'color:#a3a8c7;white-space:nowrap';
        link.append(time);
        link.onclick = clearHub;
        box.append(link);
      }
    } catch { if (alive()) box.lastChild.textContent = 'Watch history unavailable.'; }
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
      target.dataset.mfSignature = signature;
      target.replaceChildren();
      target.style.cssText = 'max-width:560px;margin:0 auto;padding:24px 16px;color:#f4f4ff;font:15px/1.5 "Plus Jakarta Sans",system-ui';
      const heading = node('h2', 'My account');
      heading.style.margin = '0 0 4px';
      target.append(heading);
      if (!ready) target.append(node('p', 'Loading your Maarfin account...'));
      else if (!has('portal')) target.append(node('p', 'Account details are not available on this server.'));
      else accountView(target);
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
  document.addEventListener('keydown', e => { if (e.key === 'Escape') clearHub(); });
  document.addEventListener('pointerdown', e => {
    if (!hub.contains(e.target) && !launcher.contains(e.target)) clearHub();
  });
  function mountBridge(header) {
    if (!bridge) return;
    setMaarfinBrand(has('branding'));
    if (!header) return;
    if (has('portal') || has('search') || has('requests')) {
      launcher.textContent = has('portal') && bridge.plan ? bridge.plan.replaceAll('_', ' ') : 'M';
      if (launcher.parentNode !== header) header.prepend(launcher);
    } else { launcher.remove(); clearHub(); }
    if (!has('notifications')) { bell.remove(); close(); toast.remove(); }
  }
