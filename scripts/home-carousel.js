(() => {
  const carousel = document.querySelector('[data-category-carousel]');
  if (!carousel) return;

  const track = carousel.querySelector('.hero-carousel-track');
  const slides = [...track.children];
  const controls = carousel.querySelector('.hero-carousel-controls');
  const dots = [...controls.querySelectorAll('.hero-carousel-dot')];
  const toggle = controls.querySelector('.hero-carousel-toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 20000;
  let current = 0;
  let paused = motion.matches;
  let hovered = false;
  let moving = false;
  let timer;
  let transitionTimer;

  // A hidden copy lets the last slide move left into the first without reversing.
  const loopSlide = slides[0].cloneNode(true);
  loopSlide.setAttribute('aria-hidden', 'true');
  loopSlide.inert = true;
  track.append(loopSlide);

  function updateControls() {
    toggle.setAttribute('aria-label', paused ? 'Play category slideshow' : 'Pause category slideshow');
    toggle.title = paused ? 'Play slideshow' : 'Pause slideshow';
    toggle.querySelector('[data-play-icon]').toggleAttribute('hidden', !paused);
    toggle.querySelector('[data-pause-icon]').toggleAttribute('hidden', paused);
    track.setAttribute('aria-live', paused ? 'polite' : 'off');
    dots.forEach((dot, index) => dot.setAttribute('aria-pressed', String(index === current)));
  }

  function schedule() {
    clearTimeout(timer);
    if (!paused && !hovered && !document.hidden && !moving) {
      timer = setTimeout(() => show(current + 1), interval);
    }
  }

  function finishTransition() {
    if (!moving) return;
    clearTimeout(transitionTimer);
    if (current === 0) {
      track.classList.add('is-resetting');
      track.style.transform = 'translateX(0)';
      // Commit the invisible reset before allowing the next animated transition.
      void track.offsetWidth;
      track.classList.remove('is-resetting');
    }
    moving = false;
    schedule();
  }

  function show(position) {
    if (moving) return;
    clearTimeout(timer);
    const next = position % slides.length;
    if (next === current) { schedule(); return; }
    moving = true;
    current = next;
    slides.forEach((slide, index) => {
      const active = index === current;
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    track.style.transform = `translateX(-${position * 100}%)`;
    updateControls();
    if (motion.matches) finishTransition();
    else transitionTimer = setTimeout(finishTransition, 850);
  }

  track.addEventListener('transitionend', event => {
    if (event.target === track && event.propertyName === 'transform') finishTransition();
  });
  dots.forEach((dot, index) => dot.addEventListener('click', () => {
    paused = true;
    // A second deliberate selection should always respond, even mid-animation.
    finishTransition();
    show(index);
    updateControls();
    schedule();
  }));
  toggle.addEventListener('click', () => {
    paused = !paused;
    updateControls();
    schedule();
  });
  carousel.addEventListener('mouseenter', () => { hovered = true; schedule(); });
  carousel.addEventListener('mouseleave', () => { hovered = false; schedule(); });
  carousel.addEventListener('focusin', event => {
    // Keep a focused link in place until the visitor explicitly restarts playback.
    if (toggle.contains(event.target)) return;
    paused = true;
    updateControls();
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => {
    paused = true;
    finishTransition();
    updateControls();
    schedule();
  });

  // Load later category pictures after the initial page, ready for each transition.
  function prepareImages() {
    slides.slice(1).forEach(slide => {
      const img = slide.querySelector('img');
      img.fetchPriority = 'low';
      img.loading = 'eager';
    });
  }
  if (document.readyState === 'complete') prepareImages();
  else window.addEventListener('load', prepareImages, {once: true});

  controls.hidden = false;
  updateControls();
  schedule();
})();
