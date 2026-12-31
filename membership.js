  // The server decides expiry after applying the membership grace period.
  if (typeof window === 'undefined' || window.__maarfinMembership) return;
  window.__maarfinMembership = true;
  const day = 86400000;
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  let owner = '', last = 0, pending = false;
  function identity() {
    const api = window.ApiClient;
    const user = api?.getCurrentUserId?.();
    return user ? api.getUrl('Maarfin/Usage') + ':' + user : '';
  }
  // Website member menu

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
      profileName = ''; profileRefresh = 0; face.textContent = 'M'; labelProfile();
      last = 0;
    }
    mountHomeHero();
    mountDetails();
    if (!key || document.hidden) return;
    const header = document.querySelector('.headerRight');
    mountBridge(header);
    mountAccountTabs();
    if (pending || Date.now() - last < (bridge?.expired ? 10000 : 60000)) return;
    pending = true;
    last = Date.now();
    try {
      const overview = await callBridge('Member/overview');
      if (key !== owner || key !== identity() || !overview?.features) return;
      if (bridge && JSON.stringify(bridge.features) !== JSON.stringify(overview.features)) clearHub();
      bridge = overview;
      scheduleRenewal();
      if (bridge.linked === true && bridge.expired === true) {
        showRenewal();
        return;
      }
      if (renewal.open) {
        clearRenewal();
        location.reload();
        return;
      }
      mountBridge(header);
      mountAccountTabs();
      // Keep usage figures in the account details, without generating alerts.
      if (has('portal') && bridge.linked) {
        const api = window.ApiClient;
        const stats = await api.getJSON(api.getUrl('Maarfin/Usage'));
        if (key === owner && key === identity()) usage = stats;
      }
    } catch {
      // A network failure is never proof of expiry or renewal.
    } finally { pending = false; }
  }
  window.addEventListener('hashchange', poll);
  document.addEventListener('visibilitychange', poll);
  setInterval(poll, 3000);
  poll();
