  // Follow Jellyfin Web navigation without rewriting movie titles or its web files.
  let brandingEnabled = false;
  let headObserver;
  let addedIcon;
  let previousTitle;
  let brandedTitle;
  const previousIcons = new Map();
  function updateBrandHead() {
    if (!brandingEnabled || !document.head) return;
    const current = document.title;
    if (current !== brandedTitle) {
      previousTitle = current;
      brandedTitle = current
        .replace(/^Jellyfin(?: Web)?(?=$|\s+[-|·–—]\s+)/i, 'Maarfin')
        .replace(/(\s+[-|·–—]\s+)Jellyfin(?: Web)?$/i, '$1Maarfin');
      if (current !== brandedTitle) document.title = brandedTitle;
    }
    const icons = document.head.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"],link[rel="apple-touch-icon-precomposed"]');
    if (!document.head.querySelector('link[rel~="icon"]')) {
      addedIcon = document.createElement('link');
      addedIcon.rel = 'icon';
      addedIcon.type = 'image/png';
      addedIcon.href = brandIcon;
      document.head.appendChild(addedIcon);
    }
    for (const link of icons) {
      if (link === addedIcon || link.getAttribute('href') === brandIcon) continue;
      previousIcons.set(link, [link.getAttribute('href'), link.getAttribute('type'), link.getAttribute('sizes')]);
      link.type = 'image/png';
      link.sizes = '64x64';
      link.href = brandIcon;
    }
  }
  function setMaarfinBrand(enabled) {
    const style = document.getElementById('maarfin-injector-theme');
    if (style) style.disabled = !enabled;
    if (brandingEnabled === enabled) return;
    brandingEnabled = enabled;
    if (enabled) {
      headObserver = new MutationObserver(updateBrandHead);
      headObserver.observe(document.head, { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['href','rel'] });
      updateBrandHead();
    } else {
      headObserver?.disconnect();
      if (document.title === brandedTitle && previousTitle !== undefined) document.title = previousTitle;
      brandedTitle = undefined;
      addedIcon?.remove();
      for (const [link, values] of previousIcons) {
        if (link.getAttribute('href') !== brandIcon) continue;
        ['href','type','sizes'].forEach((key, index) => {
          if (values[index] === null) link.removeAttribute(key);
          else link.setAttribute(key, values[index]);
        });
      }
      previousIcons.clear();
    }
  }
  if (typeof window !== 'undefined' && !window.__maarfinMembership) {
    if (document.head) setMaarfinBrand(true);
    else document.addEventListener('DOMContentLoaded', () => setMaarfinBrand(true), { once:true });
  }
