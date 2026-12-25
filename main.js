(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll reveals via AOS; fall back to visible content if AOS is blocked or motion is reduced.
  if (reduceMotion || !window.AOS) {
    root.classList.add('no-aos');
  } else {
    window.AOS.init({
      duration: 600,
      easing: 'ease-out-cubic',
      once: true,
      offset: 70
    });
    window.addEventListener('load', () => window.AOS.refresh());
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Smooth in-page jumps via JS; CSS scroll-behavior: smooth breaks ScrollTrigger.refresh().
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = link.getAttribute('href');
    if (hash === '#main') return;
    const target = hash === '#top' ? null : document.querySelector(hash);
    if (hash !== '#top' && !target) return;
    event.preventDefault();
    const behavior = reduceMotion ? 'auto' : 'smooth';
    if (target) {
      const pinned = hash === '#projects' && target.classList.contains('is-pinned');
      const padding = pinned ? 0 : parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - padding + (pinned ? 1 : 0), behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
    history.pushState(null, '', hash);
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  // Subtle parallax accents for hero and section headings.
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero-grid', {
      yPercent: 18,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    gsap.to('.hero-portrait', {
      y: -70,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    gsap.utils.toArray('.section-head .kicker, .section-head h2').forEach((el) => {
      gsap.to(el, {
        y: -26,
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('.section-head'),
          start: 'top bottom',
          end: 'top 45%',
          scrub: true
        }
      });
    });
  });

  // Pinned horizontal projects track on desktop; everything else keeps the vertical layout.
  mm.add('(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)', () => {
    const section = document.querySelector('.projects');
    const pin = section.querySelector('.projects-pin');
    const track = section.querySelector('.projects-track');
    if (!pin || !track) return;

    section.classList.add('is-pinned');
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: () => '+=' + distance(),
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => section.style.setProperty('--progress', self.progress.toFixed(4))
      }
    });

    // Keyboard focus on a clipped card scrolls the pinned track to bring it into view.
    // The track is clipped (not a scroll container), so the browser cannot reveal it on its own.
    let keyboardFocus = false;
    const onKeyDown = (event) => {
      if (event.key === 'Tab') keyboardFocus = true;
    };
    const onPointerDown = () => {
      keyboardFocus = false;
    };
    const onFocus = (event) => {
      if (!keyboardFocus) return;
      const card = event.target.closest('.project-card');
      const st = tween.scrollTrigger;
      if (!card || !st) return;
      const rect = card.getBoundingClientRect();
      if (rect.left >= 0 && rect.right <= window.innerWidth) return;
      const total = distance();
      if (!total) return;
      const shift = (rect.left + rect.width / 2 - window.innerWidth / 2) / total;
      const progress = gsap.utils.clamp(0, 1, st.progress + shift);
      window.scrollTo({
        top: st.start + progress * (st.end - st.start) + (progress > 0 && progress < 1 ? 1 : 0),
        behavior: 'instant'
      });
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    track.addEventListener('focusin', onFocus);

    ScrollTrigger.refresh();

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      track.removeEventListener('focusin', onFocus);
      section.classList.remove('is-pinned');
      section.style.removeProperty('--progress');
      window.requestAnimationFrame(() => ScrollTrigger.refresh());
    };
  });
})();
