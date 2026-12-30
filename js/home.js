
    let heroStarted = false;
    window.startHero = async function() {
      if (heroStarted) return;
      heroStarted = true;
      // wait for the heading font so the typing positions are exact
      await Promise.race([document.fonts.load('900 1em Inter'), new Promise(r => setTimeout(r, 1200))]);
      // 1. Hero Animation
      const coreStage = document.getElementById('core-stage');
      const exploreStage = document.getElementById('explore-stage');
      const coreText = document.getElementById('core-text');
      document.getElementById('cursor-bar').classList.remove('waiting');
      const cursorBar = document.getElementById('cursor-bar');
      const chars = document.querySelectorAll('.core-char');
      const exploreWords = document.querySelectorAll('.explore-word');

      if (chars.length && typeof gsap !== 'undefined') {
        const measure = () => Array.from(chars).map(c => c.offsetLeft + c.offsetWidth);
        let charPositions = measure();
        let fullWidth = coreText.offsetWidth;

        window.addEventListener('resize', () => {
          if (!coreText.offsetWidth) return;
          charPositions = measure();
          fullWidth = coreText.offsetWidth;
        });

        const master = gsap.timeline({ repeat: -1, repeatDelay: 1.5 });    

        /* ── RESET STATE ── */
        master.set(chars, { opacity: 0 });
        master.set(cursorBar, { left: 0, width: 4, x: 0, backgroundColor: '#4f46e5', opacity: 1, scaleY: 1 });
        master.set('#core-clipper', { clipPath: 'inset(0 0 0 0)' });
        master.set(coreStage, { opacity: 1 });
        master.set(exploreStage, { opacity: 0 });
        master.set(exploreWords, { opacity: 0, y: 16 });

        /* ── 1. Cursor blinks 3 times ── */
        master.fromTo(cursorBar,
          { opacity: 1 },
          { opacity: 0, duration: 0.14, repeat: 5, yoyo: true, ease: 'steps(1)' }
        );

        /* ── 2. Typewriter: Mookbooks ── */
        chars.forEach((char, i) => {
          const pos = charPositions[i] || 0;
          master.to(char, { opacity: 1, duration: 0.07, ease: 'none' });
          master.to(cursorBar, { left: pos, duration: 0.07, ease: 'none' }, '<');
          
          if (i === 3) { master.to(cursorBar, { backgroundColor: '#0f172a', duration: 0.01 }, '<'); }
          if (i === 8) { master.to(cursorBar, { backgroundColor: '#f59e0b', duration: 0.01 }, '<'); }
        });

        /* ── 3. Pause 2.5s, gentle blink ── */
        master.to({}, { duration: 2.5 });
        master.to(cursorBar, { opacity: 0.35, duration: 0.25, yoyo: true, repeat: 5 }, '<');

        /* ── 4. Expand cursor into amber highlight block ── */
        master.to(cursorBar, { width: fullWidth, left: 0, backgroundColor: '#f59e0b', opacity: 1.95, duration: 0.5, ease: 'power3.out' });

        /* ── 5. Sweep right + erase CoreReads + reveal Explore ── */
        master.set(exploreStage, { opacity: 1 });

        master.to(cursorBar, { x: fullWidth + 60, width: 0, duration: 0.7, ease: 'power2.inOut' });
        master.to('#core-clipper', { clipPath: 'inset(0 0 0 100%)', duration: 0.7, ease: 'power2.inOut' }, '<');

        master.to(exploreWords, { opacity: 1, y: 0, duration: 0.6, stagger: { each: 0.07, from: 'start' }, ease: 'power3.out' }, '<0.15');

        /* ── 6. Hold explore ── */
        master.to({}, { duration: 2.5 });

        /* ── 7. Cursor block (brand-600) expands from right to left to cover text ── */
        master.set(cursorBar, {
          x: 0,
          left: fullWidth,
          width: 0,
          backgroundColor: '#4f46e5',
          opacity: 1,
          scaleY: 1.15  // <-- INCREASES HEIGHT BY 15% (change to 1.25 for even taller)
        });

        master.to(cursorBar, {
          left: 0,
          width: fullWidth,
          duration: 0.6,
          ease: 'power3.inOut'
        });

        /* ── 8. Erase explore text while covered ── */
        master.set(exploreStage, { opacity: 0 });
        master.set(exploreWords, { opacity: 0, y: 16 });

        /* ── 9. Sweep away to the left (shrink back to blinking cursor) ── */
        master.to(cursorBar, {
          width: 4,
          scaleY: 1, // <-- RESETS THE CURSOR BACK TO NORMAL HEIGHT
          duration: 0.6,
          ease: 'power3.inOut'
        });
        
        /* ── 10. Blink twice before looping ── */
        master.to(cursorBar, {
          opacity: 0,
          duration: 0.15,
          repeat: 3, // 3 repeats = 4 changes (out, in, out, in) = 2 full blinks
          yoyo: true,
          ease: 'steps(1)'
        });

        master.to({}, { duration: 0.1 }); // small buffer before the whole loop resets
      }

    };

    window.addEventListener('DOMContentLoaded', function() {
      // 2. Animated Quotes Component
      document.querySelectorAll('.animated-quotes-section').forEach(section => {
        const slides = section.querySelectorAll('.quote-slide');
        if(slides.length === 0) return;

        const tl = gsap.timeline({ repeat: -1 });
        
        slides.forEach((slide) => {
          tl.fromTo(slide, 
              { opacity: 0, y: 15 }, 
              { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }
            )
            .to({}, { duration: 3.5 })
            .to(slide, { opacity: 0, y: -10, duration: 0.6, ease: 'power2.in' });
        });
      });

      // 3. Universal Carousel Script
      document.querySelectorAll('.carousel-container').forEach(container => {
        const track = container.querySelector('.carousel-track');
        const leftBtn = container.querySelector('.scroll-left');
        const rightBtn = container.querySelector('.scroll-right');

        if (track && leftBtn && rightBtn) {
          leftBtn.addEventListener('click', (e) => {
            e.preventDefault();
            track.scrollBy({ left: -300, behavior: 'smooth' });
          });
          
          rightBtn.addEventListener('click', (e) => {
            e.preventDefault();
            track.scrollBy({ left: 300, behavior: 'smooth' });
          });
        }
      });
    });
  