// KOTONOHA 2.0 · script classique, chargé de façon synchrone dans <head> : applique le dernier thème et la saison choisis avant le
// premier rendu, pour éviter un éclair clair la nuit ou un changement de couleurs. Les valeurs de référence restent celles du
// journal (theme.js). Sans choix enregistré : thème « selon l'heure » et saison « selon la date ».
(function () {
  var html = document.documentElement, d = new Date(), h = d.getHours(), m = d.getMonth() + 1;
  try {
    var p = localStorage.getItem('kotonoha2.theme') || 'heure';
    if (p === 'nuit' || (p === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) || (p === 'heure' && (h >= 19 || h < 7))) html.setAttribute('data-theme', 'nuit');
  } catch (e) { /* stockage local refusé : thème jour jusqu'à l'ouverture du journal */ }
  var s = 'auto';
  try { s = localStorage.getItem('kotonoha2.saison') || 'auto'; } catch (e) { /* stockage local refusé : saison selon la date */ }
  if (s === 'auto') s = m >= 3 && m <= 5 ? 'printemps' : m >= 6 && m <= 8 ? 'ete' : m >= 9 && m <= 11 ? 'automne' : 'hiver';
  if (s === 'automne' || s === 'ete' || s === 'printemps' || s === 'hiver') html.setAttribute('data-saison', s);
  // Ouverture animée (ouverture.js) : une fois par session d'onglet, sauf si désactivée dans les Réglages ou en navigation pilotée
  // (tests) ; « ?ouverture » dans l'adresse la force. Le mouvement réduit choisi dans les Réglages est repris dès maintenant.
  try {
    if (localStorage.getItem('kotonoha2.mouvement') === 'reduit') html.setAttribute('data-mouvement', 'reduit');
    var force = /[?&]ouverture(?:[=&]|$)/.test(location.search);
    if (force || (localStorage.getItem('kotonoha2.ouverture') !== 'non' && !sessionStorage.getItem('kotonoha2.ouverture-vue') && !navigator.webdriver)) {
      html.setAttribute('data-ouverture', 'attente');
      // filet de sécurité : si le module ne se charge pas, la page réapparaît
      setTimeout(function () { if (html.getAttribute('data-ouverture') === 'attente') html.removeAttribute('data-ouverture'); }, 6000);
    }
  } catch (e) { /* stockage refusé : pas d'ouverture */ }
})();
