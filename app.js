// HueGates website: gameplay video sound toggle, screenshot strip and small page effects.
(() => {
  'use strict';

  // Gameplay video: autoplays muted; one tap turns the game sound on or off.
  const vid = document.getElementById('gameplayVideo');
  const soundBtn = document.getElementById('soundBtn');
  if (vid && soundBtn) {
    soundBtn.addEventListener('click', () => {
      vid.muted = !vid.muted;
      if (!vid.muted) vid.play().catch(() => {});
      soundBtn.textContent = vid.muted ? 'Sound on' : 'Sound off';
      soundBtn.setAttribute('aria-pressed', String(!vid.muted));
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { vid.removeAttribute('autoplay'); vid.pause(); vid.controls = true; }
  }

  // Screenshot strip arrows
  const strip = document.getElementById('strip');
  const shotStep = () => (strip.querySelector('img')?.clientWidth || 240) + 18;
  document.getElementById('prevShot').addEventListener('click', () => strip.scrollBy({ left: -shotStep(), behavior: 'smooth' }));
  document.getElementById('nextShot').addEventListener('click', () => strip.scrollBy({ left: shotStep(), behavior: 'smooth' }));

  // Fade cards in as they scroll into view
  const cards = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    cards.forEach((c, k) => { c.style.transitionDelay = (k % 3) * 80 + 'ms'; io.observe(c); });
  } else cards.forEach((c) => c.classList.add('in'));
})();
