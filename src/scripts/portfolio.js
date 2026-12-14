import './plates.js';
import { projects } from '../data/projects.js';
import { animate } from 'motion/mini';
import './ink.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const hero = document.getElementById('hero');
/* =====================================================
   THEME TOGGLE & PERSISTENCE
===================================================== */
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const SUN_PATH = '<path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7z"/>';
const MOON_PATH = '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>';

function updateThemeIcon() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeIcon.innerHTML = isDark ? SUN_PATH : MOON_PATH;
}
updateThemeIcon();

themeToggle.addEventListener('click', () => {
  const html = document.documentElement;
  const isDark = html.dataset.theme === 'dark';
  html.dataset.theme = isDark ? 'light' : 'dark';
  try { localStorage.setItem('portfolio-theme', isDark ? 'light' : 'dark'); } catch(e) {}
  updateThemeIcon();
});

/* =====================================================
   NAVIGATION DIALOG
===================================================== */
const navTrigger = document.getElementById('navTrigger');
const navDialog = document.getElementById('navigation-panel');
const navClose = document.getElementById('navClose');

navTrigger.addEventListener('click', () => navDialog.showModal());
navClose.addEventListener('click', () => navDialog.close());
navDialog.addEventListener('click', (e) => {
  if (e.target === navDialog) navDialog.close();
});
navDialog.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => navDialog.close());
});

/* =====================================================
   SCROLL REVEAL (IntersectionObserver)
===================================================== */
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('sc-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

if (!reducedMotion.matches) {
  document.documentElement.classList.add('motion-ready');
  document.querySelectorAll('.sc-flow-item').forEach(element => observer.observe(element));
}

/* Scroll-linked portrait handoff */
const heroPortrait = hero.querySelector('.hero-portrait-link');
const portraitLanding = document.getElementById('portraitLanding');
const portraitFlight = document.getElementById('portraitFlight');
const portraitTurn = portraitFlight.firstElementChild;
const etching = hero.querySelector('.hero-etching');
const aboutSection = hero.closest('section');
let portraitPath;
let portraitFrame = 0;

function measurePortraitFlight() {
  const scroll = window.scrollY;
  const viewport = window.innerHeight;
  const first = heroPortrait.getBoundingClientRect();
  const last = portraitLanding.getBoundingClientRect();
  const origin = { left: first.left, top: first.top + scroll, width: first.width, height: first.height };
  const destination = { left: last.left, top: last.top + scroll, width: last.width, height: last.height };
  const start = Math.max(24, Math.min(origin.top - viewport * .32, destination.top - viewport * .86));
  const end = Math.max(start + 160, destination.top - viewport * .47);
  portraitPath = { origin, destination, start, end, arc: Math.min(84, viewport * .12) };
  portraitFlight.style.width = origin.width + 'px';
  portraitFlight.style.height = origin.height + 'px';
  // Crop the reverse side to the landing frame before the flip, including on phones.
  portraitFlight.style.setProperty('--back-width', destination.width + 'px');
  portraitFlight.style.setProperty('--back-height', destination.height + 'px');
  portraitFlight.style.setProperty('--back-x', origin.width / destination.width);
  portraitFlight.style.setProperty('--back-y', origin.height / destination.height);
  queuePortraitUpdate();
}

function updatePortraitFlight() {
  portraitFrame = 0;
  if (reducedMotion.matches) {
    delete aboutSection.dataset.portraitFlight;
    return;
  }

  const scroll = window.scrollY;
  const { origin, destination, start, end, arc } = portraitPath;
  const progress = (scroll - start) / (end - start);
  const phase = progress <= 0 ? 'hero' : progress >= 1 ? 'landed' : 'flying';
  if (aboutSection.dataset.portraitFlight !== phase) aboutSection.dataset.portraitFlight = phase;
  if (phase !== 'flying') return;
  etching.style.transform = `translate3d(0,${(progress - .5) * 17}%,0) rotate(${(progress - .5) * 12}deg)`;

  const travel = progress * progress * (3 - 2 * progress);
  const mix = (from, to) => from + (to - from) * travel;
  const lift = Math.sin(Math.PI * progress) * arc;
  const rotation = Math.max(0, Math.min(1, (progress - .18) / .74)) * 180;
  // Change aspect ratio edge-on so neither photograph stretches during the jump.
  const heightScale = 1 + (destination.height / origin.height - 1) * (1 - (1 - progress) ** 2.4);
  const aspect = rotation < 90 ? origin.width / origin.height : destination.width / destination.height;
  const widthScale = heightScale * origin.height * aspect / origin.width;
  const x = mix(origin.left + origin.width / 2, destination.left + destination.width / 2) - origin.width * widthScale / 2;
  const y = mix(origin.top + origin.height / 2, destination.top + destination.height / 2) - origin.height * heightScale / 2 - scroll - lift;
  portraitFlight.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + widthScale + ',' + heightScale + ')';
  portraitTurn.style.transform = `rotateZ(${-4 * Math.sin(Math.PI * progress)}deg) rotateY(${rotation}deg)`;
}

function queuePortraitUpdate() {
  if (!portraitFrame) portraitFrame = requestAnimationFrame(updatePortraitFlight);
}

window.addEventListener('scroll', queuePortraitUpdate, { passive: true });
window.addEventListener('resize', measurePortraitFlight);
reducedMotion.addEventListener('change', queuePortraitUpdate);
const portraitLayout = new ResizeObserver(measurePortraitFlight);
portraitLayout.observe(aboutSection);
portraitLayout.observe(portraitLanding);
measurePortraitFlight();

const navLinks = [...document.querySelectorAll('.header-nav a')];
const sectionObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const link = navLinks.find(a => a.hash === '#' + entry.target.id);
    if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-25% 0px -74% 0px' });
navLinks.forEach(link => sectionObserver.observe(document.querySelector(link.hash)));

const workDeck = document.getElementById('foldersGrid');
const workEntries = [...workDeck.querySelectorAll('.work-entry')];
const workSlides = [...workDeck.querySelectorAll('.work-slide')];
const plates = [...workDeck.querySelectorAll('.work-media')];
const workMode = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
let workVisible = false;
let workFrame = 0;
let activeWork = 0;

function selectWork(index) {
  if (activeWork === index) return;
  workSlides[activeWork].classList.remove('is-current');
  workSlides[activeWork].inert = true;
  workSlides[index].classList.add('is-current');
  workSlides[index].inert = false;
  activeWork = index;
}

function updateWork() {
  workFrame = 0;
  const focus = window.innerHeight * .56;
  const index = workEntries.reduce((current, entry, i) =>
    entry.getBoundingClientRect().top <= focus ? i : current, 0);
  selectWork(index);
}

function queueWorkUpdate() {
  if (workMode.matches && workVisible && !workFrame) {
    workFrame = requestAnimationFrame(updateWork);
  }
}

function setWorkMode() {
  // Move the original drawings so SVG references and controls stay unique.
  for (const [index, plate] of plates.entries()) {
    const host = workMode.matches ? workSlides[index] : workEntries[index];
    if (plate.parentElement !== host) host.append(plate);
  }
  workDeck.classList.toggle('has-gallery', workMode.matches);
  queueWorkUpdate();
}

new IntersectionObserver(([entry]) => {
  workVisible = entry.isIntersecting;
  queueWorkUpdate();
}).observe(workDeck);
workMode.addEventListener('change', setWorkMode);
window.addEventListener('scroll', queueWorkUpdate, { passive: true });
window.addEventListener('resize', queueWorkUpdate);
setWorkMode();
workDeck.classList.add('is-ready');

let currentOpenProject = null;
let panelAnimation;
const panel = document.getElementById('project-details-panel');
const container = document.getElementById('projectStudies');
const panelClose = document.getElementById('panelClose');
const panelTitle = document.getElementById('project-panel-title');
const panelCategory = document.getElementById('project-panel-category');
const folderGrid = panel.parentElement;

function positionProjectPanel() {
  const selected = folderGrid.querySelector('[aria-expanded="true"]');
  if (!workMode.matches && selected) {
    const anchor = selected.closest('.work-entry');
    if (anchor.nextElementSibling !== panel) anchor.after(panel);
  } else if (folderGrid.lastElementChild !== panel) {
    folderGrid.append(panel);
  }
}

workMode.addEventListener('change', positionProjectPanel);

function openProject(key) {
  if (currentOpenProject === key) {
    closeProject();
    return;
  }
  currentOpenProject = key;
  const p = projects[key];
  const preview = p.preview
    ? `<figure class="project-preview">
        <img src="${p.preview.src}" alt="${p.preview.label}" width="1024" height="493" decoding="async">
      </figure>`
    : `<div class="cdn-demo" data-route="hit">
        <fieldset>
          <legend>Trace a CDN request</legend>
          <div class="cdn-demo-controls">
            <label><input type="radio" name="cdn-route" value="hit" checked><span>Cache hit</span></label>
            <label><input type="radio" name="cdn-route" value="miss"><span>Cache miss</span></label>
          </div>
        </fieldset>
        <ol class="cdn-demo-route" aria-label="Request path">
          <li>Client</li><li>Router</li><li>Edge</li><li class="cdn-demo-origin" hidden>Origin</li>
        </ol>
        <output class="cdn-demo-result" aria-live="polite">~15 ms · served from the edge cache</output>
        <p>Example timings from the local simulation.</p>
      </div>`;

  document.querySelectorAll('.project-folder').forEach(btn => {
    btn.setAttribute('aria-expanded', btn.dataset.project === key ? 'true' : 'false');
  });
  positionProjectPanel();

  const stepsHtml = p.architectureSteps.map((step, idx) => `
    ${idx > 0 ? '<div class="arch-connector"></div>' : ''}
    <div class="arch-node-item">
      <div class="arch-badge">${step.name}</div>
      <div class="arch-desc">${step.desc}</div>
    </div>
  `).join('');

  container.innerHTML = `
    <div class="project-study">
      <div class="project-sticky-col">
        ${preview}
        <details class="project-code-toggle">
          <summary>View implementation sketch</summary>
          <div class="project-code-card"><pre tabindex="0"><code></code></pre></div>
        </details>
        <div class="project-stack-tags">
          ${p.stack.map(s => `<span>${s}</span>`).join('')}
        </div>
      </div>

      <div class="project-content">
        <div class="project-links">
          <a href="/work/${key}/" class="project-link-btn">Read full case study ↗</a>
          <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="project-link-btn">
            View on GitHub ↗
          </a>
        </div>

        <div class="project-section-block">
          <h4>What I built</h4>
          <ul class="project-bullets">
            ${p.bullets.map(b => `<li>${b}</li>`).join('')}
          </ul>
        </div>

        <div class="project-section-block">
          <h4>How it works</h4>
          <div class="arch-diagram-box">
            <div class="arch-flow-vertical">
              ${stepsHtml}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  panelTitle.textContent = p.title;
  panelCategory.textContent = p.category;
  container.querySelector('code').textContent = p.codeSnippet;
  const cdnDemo = container.querySelector('.cdn-demo');
  if (cdnDemo) {
    const origin = cdnDemo.querySelector('.cdn-demo-origin');
    const result = cdnDemo.querySelector('output');
    cdnDemo.addEventListener('change', ({ target }) => {
      const miss = target.value === 'miss';
      cdnDemo.dataset.route = target.value;
      origin.hidden = !miss;
      result.textContent = miss
        ? '~320 ms · fetched from the origin and cached at the edge'
        : '~15 ms · served from the edge cache';
    });
  }
  panelAnimation?.stop();
  panel.hidden = false;
  panel.focus({ preventScroll: true });
  panel.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
  if (!reducedMotion.matches) {
    panelAnimation = animate(container, { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0)'] }, {
      duration: .3, ease: [0.16, 1, 0.3, 1]
    });
  }
}

function closeProject() {
  const trigger = document.querySelector('.project-folder[aria-expanded="true"]');
  panelAnimation?.stop();
  panel.hidden = true;
  document.querySelectorAll('.project-folder').forEach(btn => btn.setAttribute('aria-expanded', 'false'));
  currentOpenProject = null;
  positionProjectPanel();
  trigger?.focus();
}

document.querySelectorAll('.project-folder').forEach(btn => {
  btn.addEventListener('click', () => openProject(btn.dataset.project));
});
panelClose.addEventListener('click', closeProject);
panel.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeProject();
});

/* =====================================================
   COPY EMAIL
===================================================== */
document.getElementById('copyEmail').addEventListener('click', function() {
  navigator.clipboard.writeText('jatinsharmasm2435@gmail.com').then(() => {
    this.style.color = '#1dbf73';
    setTimeout(() => { this.style.color = ''; }, 1500);
  });
});

/* =====================================================
   CONTACT FORM HANDLER (DIRECT DELIVERY VIA FORMSUBMIT)
===================================================== */
async function submitForm(e) {
  e.preventDefault();
  const form = document.getElementById('contactForm');
  const nameEl = document.getElementById('cName');
  const emailEl = document.getElementById('cEmail');
  const msgEl = document.getElementById('cMsg');
  const submitBtn = document.getElementById('contactSubmitBtn');
  const submitLabel = document.getElementById('contactSubmitLabel');
  const statusEl = document.getElementById('contactStatus');

  const name = nameEl.value.trim();
  const email = emailEl.value.trim();
  const msg = msgEl.value.trim();

  const showStatus = (text, isSuccess) => {
    statusEl.textContent = text;
    statusEl.className = `contact-status is-visible ${isSuccess ? 'is-success' : 'is-error'}`;
  };

  if (!name || !email || !msg) {
    showStatus('Please fill in your name, email address, and message.', false);
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showStatus('Please enter a valid email address.', false);
    emailEl.focus();
    return;
  }

  submitBtn.disabled = true;
  submitLabel.textContent = 'Sending...';
  statusEl.className = 'contact-status';

  try {
    const response = await fetch('https://formsubmit.co/ajax/jatinsharmasm2435@gmail.com', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        name: name,
        email: email,
        message: msg,
        _subject: `Portfolio Inquiry from ${name}`,
        _template: 'table'
      })
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok && (data.success === 'true' || data.success === true)) {
      form.reset();
      showStatus('Message sent! I will get back to you shortly.', true);
    } else {
      showStatus(data.message || 'Could not send message right now. Please email jatinsharmasm2435@gmail.com directly.', false);
    }
  } catch (err) {
    showStatus('Network error while sending. Please check your connection or email jatinsharmasm2435@gmail.com.', false);
  } finally {
    submitBtn.disabled = false;
    submitLabel.textContent = 'Send message';
  }
}

document.getElementById('contactForm').addEventListener('submit', submitForm);
