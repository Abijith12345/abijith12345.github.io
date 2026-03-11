const revealTargets = document.querySelectorAll('.reveal');
const skillChips = document.querySelectorAll('#skills-grid span');
const tiltCards = document.querySelectorAll('.tilt-card');
const slider = document.querySelector('#auto-slider');
const slides = document.querySelectorAll('.slide');
const dotsWrap = document.querySelector('#slider-dots');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      entry.target.classList.add('visible');

      if (entry.target.id === 'skills') {
        skillChips.forEach((chip, index) => {
          setTimeout(() => {
            chip.style.opacity = '1';
            chip.style.transform = 'translateY(0) scale(1)';
          }, 50 * index);
        });
      }

      revealObserver.unobserve(entry.target);
    });
  },
  {
    threshold: 0.2,
  }
);

revealTargets.forEach((target) => revealObserver.observe(target));

if (slider && slides.length && dotsWrap) {
  let activeIndex = 0;
  let sliderTimer;

  slides.forEach((_, index) => {
    const dot = document.createElement('button');
    dot.setAttribute('aria-label', `Show slide ${index + 1}`);
    dot.addEventListener('click', () => {
      setActiveSlide(index);
      restartTimer();
    });
    dotsWrap.appendChild(dot);
  });

  const dots = dotsWrap.querySelectorAll('button');

  function setActiveSlide(index) {
    activeIndex = index;
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle('is-active', slideIndex === activeIndex);
    });

    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle('active', dotIndex === activeIndex);
    });
  }

  function nextSlide() {
    const nextIndex = (activeIndex + 1) % slides.length;
    setActiveSlide(nextIndex);
  }

  function restartTimer() {
    if (reduceMotion) {
      return;
    }

    window.clearInterval(sliderTimer);
    sliderTimer = window.setInterval(nextSlide, 3400);
  }

  slider.addEventListener('mouseenter', () => {
    window.clearInterval(sliderTimer);
  });

  slider.addEventListener('mouseleave', () => {
    restartTimer();
  });

  setActiveSlide(0);
  restartTimer();
}

tiltCards.forEach((card) => {
  card.addEventListener('mousemove', (event) => {
    if (reduceMotion) {
      return;
    }

    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 8;
    const rotateX = ((0.5 - y / rect.height)) * 8;

    card.style.transform = `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
  });
});
