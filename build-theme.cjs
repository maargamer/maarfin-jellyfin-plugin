const fs = require('node:fs');
const html = fs.readFileSync('dashboard.html','utf8');
const css = html.slice(html.indexOf('      const colorsByName'), html.indexOf('      function splitTheme'));
const script = `// Maarfin for Jellyfin JavaScript Injector. Choose midnight, lagoon or iris.
(() => {
  'use strict';
  const theme = 'midnight';
  const brandIcon = 'data:image/png;base64,${fs.readFileSync('assets/favicon.png').toString('base64')}';
  const wordmark = 'data:image/png;base64,${fs.readFileSync('assets/wordmark.png').toString('base64')}';
${css.replace(/^      /gm,'  ')}
  function apply() {
    const id = 'maarfin-injector-theme';
    const style = document.getElementById(id) || document.createElement('style');
    style.id = id;
    style.textContent = themeCss(theme);
    document.head.appendChild(style);
  }
  if (document.head) apply();
  else document.addEventListener('DOMContentLoaded', apply, { once: true });
${fs.readFileSync('branding.js', 'utf8')}
${fs.readFileSync('notifications.js', 'utf8').replace('  // Website member menu', () => fs.readFileSync('website-menu.js', 'utf8') + fs.readFileSync('home-hero.js', 'utf8') + '\n' + fs.readFileSync('media-details.js', 'utf8'))}
})();
`;
new Function(script);
fs.writeFileSync('assets/maarfin-theme.js', script);
