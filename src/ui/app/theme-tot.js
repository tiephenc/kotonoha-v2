// KOTONOHA 2.0 · script classique, chargé de façon synchrone dans <head> : applique le dernier thème choisi avant le
// premier rendu, pour éviter un éclair clair la nuit. La valeur de référence reste celle du journal (theme.js).
(function () {
  try {
    var p = localStorage.getItem('kotonoha2.theme'), h = new Date().getHours();
    if (p === 'nuit' || (p === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) || (p === 'heure' && (h >= 19 || h < 7))) document.documentElement.setAttribute('data-theme', 'nuit');
  } catch (e) { /* stockage local refusé : thème jour jusqu'à l'ouverture du journal */ }
})();
