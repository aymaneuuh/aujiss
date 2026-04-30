const cursorGlow = document.querySelector('.cursor-glow');
const starfield = document.querySelector('.starfield');
const heroArt = document.querySelector('.hero-art');
const heroCover = document.querySelector('.hero-cover-frame');
const moon = document.querySelector('.moon');
const ambientButton = document.getElementById('ambientToggle');
const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');
const navLinks = document.querySelectorAll('.site-nav a');
const root = document.documentElement;

function createStarParticles() {
  if (!starfield) {
    return;
  }

  const starCount = 54;

  for (let index = 0; index < starCount; index += 1) {
    const star = document.createElement('span');
    const x = Math.random() * 100;
    const y = Math.random() * 100;
    const size = 1 + Math.random() * 2.8;
    const opacity = 0.28 + Math.random() * 0.62;
    const twinkle = 3.5 + Math.random() * 6;
    const drift = 10 + Math.random() * 18;
    const driftX = `${(Math.random() - 0.5) * 10}px`;
    const driftY = `${(Math.random() - 0.5) * 8}px`;

    star.className = `star-particle${size > 2.2 ? ' star-large' : ''}${Math.random() > 0.7 ? ' star-shine' : ''}`;
    star.style.setProperty('--x', `${x}%`);
    star.style.setProperty('--y', `${y}%`);
    star.style.setProperty('--size', `${size}px`);
    star.style.setProperty('--opacity', opacity.toFixed(2));
    star.style.setProperty('--twinkle', `${twinkle.toFixed(1)}s`);
    star.style.setProperty('--drift', `${drift.toFixed(1)}s`);
    star.style.setProperty('--drift-x', driftX);
    star.style.setProperty('--drift-y', driftY);
    star.style.setProperty('--delay', `${(-Math.random() * 7).toFixed(2)}s`);

    starfield.appendChild(star);
  }
}

createStarParticles();

let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let glowX = targetX;
let glowY = targetY;
let starBoost = 0;
let starBoostTarget = 0;
let previousPointerX = targetX;
let previousPointerY = targetY;

window.addEventListener('pointermove', (event) => {
  targetX = event.clientX;
  targetY = event.clientY;

  const pointerDistance = Math.hypot(event.clientX - previousPointerX, event.clientY - previousPointerY);
  previousPointerX = event.clientX;
  previousPointerY = event.clientY;
  starBoostTarget = Math.min(1, pointerDistance / 34);

  root.style.setProperty('--cursor-x', `${(event.clientX / window.innerWidth) * 100}%`);
  root.style.setProperty('--cursor-y', `${(event.clientY / window.innerHeight) * 100}%`);

  const xRatio = (event.clientX / window.innerWidth - 0.5) * 1.4;
  const yRatio = (event.clientY / window.innerHeight - 0.5) * 1.4;

  if (starfield) {
    starfield.style.transform = `translate(${xRatio * -10}px, ${yRatio * -8}px)`;
  }

  if (moon) {
    moon.style.setProperty('--moon-x', `${xRatio * 10}px`);
    moon.style.setProperty('--moon-y', `${yRatio * 6}px`);
  }

  if (heroCover && heroArt && moon) {
    const rect = heroCover.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    heroArt.classList.toggle('is-active', inside);

    if (inside) {
      const progressX = (event.clientX - rect.left) / rect.width;
      const progressY = (event.clientY - rect.top) / rect.height;
      const slideX = -54 - progressX * 32;
      const slideY = (0.5 - progressY) * 16;
      const tilt = -10 + progressX * 10;
      const scale = 1.02 + progressX * 0.05;

      moon.style.setProperty('--moon-x', `${slideX}px`);
      moon.style.setProperty('--moon-y', `${slideY}px`);
      moon.style.setProperty('--moon-tilt', `${tilt}deg`);
      moon.style.setProperty('--moon-scale', `${scale}`);
    }
  }
});

if (heroCover && heroArt && moon) {
  heroCover.addEventListener('pointerenter', () => {
    heroArt.classList.add('is-active');
  });

  heroCover.addEventListener('pointerleave', () => {
    heroArt.classList.remove('is-active');
    moon.style.setProperty('--moon-x', '0px');
    moon.style.setProperty('--moon-y', '0px');
    moon.style.setProperty('--moon-tilt', '0deg');
    moon.style.setProperty('--moon-scale', '1');
  });
}

function animateGlow() {
  glowX += (targetX - glowX) * 0.14;
  glowY += (targetY - glowY) * 0.14;
  starBoost += (starBoostTarget - starBoost) * 0.12;
  starBoostTarget *= 0.92;

  root.style.setProperty('--star-boost', String(Math.max(0, Math.min(1, starBoost))));

  if (cursorGlow) {
    cursorGlow.style.left = `${glowX}px`;
    cursorGlow.style.top = `${glowY}px`;
  }

  requestAnimationFrame(animateGlow);
}

animateGlow();

const revealElements = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  },
  {
    threshold: 0.2,
  }
);

revealElements.forEach((item) => revealObserver.observe(item));

if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const isOpen = siteNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

let ambientContext;
let ambientGain;
let ambientLfo;
let ambientOsc;
let noiseSource;
let isAmbientOn = false;

function createNoiseBuffer(audioContext) {
  const bufferSize = audioContext.sampleRate * 2;
  const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const output = noiseBuffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i += 1) {
    output[i] = (Math.random() * 2 - 1) * 0.25;
  }

  return noiseBuffer;
}

function startAmbient() {
  ambientContext = new (window.AudioContext || window.webkitAudioContext)();

  ambientGain = ambientContext.createGain();
  ambientGain.gain.value = 0.02;
  ambientGain.connect(ambientContext.destination);

  ambientOsc = ambientContext.createOscillator();
  ambientOsc.type = 'sine';
  ambientOsc.frequency.value = 86;

  ambientLfo = ambientContext.createOscillator();
  const lfoGain = ambientContext.createGain();
  ambientLfo.frequency.value = 0.09;
  lfoGain.gain.value = 6;

  ambientLfo.connect(lfoGain);
  lfoGain.connect(ambientOsc.frequency);

  noiseSource = ambientContext.createBufferSource();
  noiseSource.buffer = createNoiseBuffer(ambientContext);
  noiseSource.loop = true;

  const noiseFilter = ambientContext.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.value = 440;

  noiseSource.connect(noiseFilter);
  noiseFilter.connect(ambientGain);
  ambientOsc.connect(ambientGain);

  ambientOsc.start();
  ambientLfo.start();
  noiseSource.start();
}

function stopAmbient() {
  if (!ambientContext) {
    return;
  }

  ambientOsc.stop();
  ambientLfo.stop();
  noiseSource.stop();
  ambientContext.close();

  ambientContext = null;
  ambientGain = null;
  ambientLfo = null;
  ambientOsc = null;
  noiseSource = null;
}

if (ambientButton) {
  ambientButton.addEventListener('click', async () => {
    if (!isAmbientOn) {
      try {
        startAmbient();
        isAmbientOn = true;
        ambientButton.textContent = 'Ambient Off';
        ambientButton.setAttribute('aria-pressed', 'true');
      } catch (error) {
        console.error('Ambient sound failed to start.', error);
      }
      return;
    }

    stopAmbient();
    isAmbientOn = false;
    ambientButton.textContent = 'Ambient On';
    ambientButton.setAttribute('aria-pressed', 'false');
  });
}
