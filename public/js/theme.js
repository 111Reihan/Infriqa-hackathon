// Runs before first paint (loaded without defer) so there is no flash of the wrong theme.
(function () {
  var t = null;
  try { t = localStorage.getItem('orbit.theme'); } catch (e) {}
  if (t !== 'light') t = 'dark'; // dark by default so the app matches the opening scene; light only when the student chooses it
  document.documentElement.dataset.theme = t;
})();
