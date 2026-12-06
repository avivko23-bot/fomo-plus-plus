/* Pre-invite gate: code unlock + 3-week countdown. Client-side only (marketing gate, not security). */
(function () {
  var gate = document.getElementById('fomo-gate');
  if (!gate) return;

  // Already unlocked on this device? Reveal the site and stop.
  try { if (localStorage.getItem('fomo_access') === '1') { gate.remove(); return; } } catch (e) {}

  var CODE = 'WELCOMEFOMO+';                 // the pre-invite code that grants access
  var WEEKS3 = 21 * 24 * 60 * 60 * 1000;     // 3 weeks

  // Countdown target: 3 weeks from this visitor's first view, kept stable across reloads.
  var KEY = 'fomo_release', target = 0;
  try { target = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) {}
  if (!target) { target = Date.now() + WEEKS3; try { localStorage.setItem(KEY, String(target)); } catch (e) {} }

  var d = gate.querySelector('[data-d]'), h = gate.querySelector('[data-h]'),
      m = gate.querySelector('[data-m]'), s = gate.querySelector('[data-s]');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var left = Math.max(0, target - Date.now());
    d.textContent = pad(Math.floor(left / 864e5));
    h.textContent = pad(Math.floor(left / 36e5) % 24);
    m.textContent = pad(Math.floor(left / 6e4) % 60);
    s.textContent = pad(Math.floor(left / 1e3) % 60);
  }
  tick();
  var iv = setInterval(tick, 1000);

  var form = gate.querySelector('.g-form'),
      input = document.getElementById('g-input'),
      err = gate.querySelector('.g-err'),
      card = gate.querySelector('.g-card');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if ((input.value || '').trim().toUpperCase() === CODE) {
      try { localStorage.setItem('fomo_access', '1'); } catch (e) {}
      clearInterval(iv);
      gate.classList.add('g-open-out');
      setTimeout(function () { gate.remove(); }, 480);
    } else {
      err.hidden = false;
      card.classList.remove('g-shake'); void card.offsetWidth; card.classList.add('g-shake');
      input.focus(); input.select();
    }
  });
  try { input.focus(); } catch (e) {}
})();
