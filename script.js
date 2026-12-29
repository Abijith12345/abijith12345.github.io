(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── Loader ── */
  const loader = $('#loader');
  let loaderDone = false;
  const hideLoader = () => {
    if (loaderDone) return;
    loaderDone = true;
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    setTimeout(() => loader.remove(), 700);
    startTyper();
  };
  window.addEventListener('load', () => setTimeout(hideLoader, reduceMotion ? 0 : 1300));
  // Fallback in case a third-party asset (fonts/icons) stalls the load event.
  setTimeout(hideLoader, 4000);

  $('#year').textContent = new Date().getFullYear();

  /* ── Nav: scrolled state, mobile menu, active section ── */
  const nav = $('#nav');
  const navLinks = $('#nav-links');
  const navToggle = $('#nav-toggle');
  const progress = $('#scroll-progress');

  const setMenu = (open) => {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  };
  navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  $$('a', navLinks).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => { if (!nav.contains(e.target)) setMenu(false); });

  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    nav.classList.toggle('scrolled', window.scrollY > 20);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  const linkMap = new Map($$('a', navLinks).map(a => [a.getAttribute('href').slice(1), a]));
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      linkMap.forEach(a => a.classList.remove('active'));
      const link = linkMap.get(entry.target.id);
      if (link) link.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  linkMap.forEach((_, id) => { const s = document.getElementById(id); if (s) sectionObserver.observe(s); });

  /* ── Reveal on scroll with sibling stagger ── */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => {
    const siblings = $$(':scope > .reveal', el.parentElement);
    el.style.setProperty('--d', `${Math.min(siblings.indexOf(el), 6) * 0.08}s`);
    revealObserver.observe(el);
  });

  /* ── Role typer ── */
  const roles = ['CloudOps Engineer', 'Site Reliability Engineer', 'Terraform & IaC Automation', 'Observability · Datadog', 'AWS & Azure Operations'];
  const typer = $('#role-typer');
  let typerStarted = false;
  function startTyper() {
    if (typerStarted) return;
    typerStarted = true;
    if (reduceMotion) { typer.textContent = roles[0]; return; }
    let r = 0, c = 0, deleting = false;
    const tick = () => {
      const word = roles[r];
      c += deleting ? -1 : 1;
      typer.textContent = word.slice(0, c);
      let delay = deleting ? 35 : 75;
      if (!deleting && c === word.length) { deleting = true; delay = 1800; }
      else if (deleting && c === 0) { deleting = false; r = (r + 1) % roles.length; delay = 350; }
      setTimeout(tick, delay);
    };
    tick();
  }

  /* ── Counters ── */
  const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      counterObserver.unobserve(el);
      const target = parseFloat(el.dataset.target);
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const suffix = el.dataset.suffix || '';
      const fmt = v => v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      if (reduceMotion) { el.textContent = fmt(target); return; }
      const dur = 1600, t0 = performance.now();
      const step = now => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('.counter').forEach(el => counterObserver.observe(el));

  /* ── Seamless marquee: duplicate track content ── */
  if (!reduceMotion) {
    $$('.marquee-track').forEach(track => {
      [...track.children].forEach(node => {
        const clone = node.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
      });
    });
  }

  /* ── Pointer effects (desktop only) ── */
  if (finePointer && !reduceMotion) {
    const glow = $('#cursor-glow');
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, glowRunning = false;
    const animateGlow = () => {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.transform = `translate(${gx}px, ${gy}px)`;
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) requestAnimationFrame(animateGlow);
      else glowRunning = false;
    };
    window.addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add('on');
      if (!glowRunning) { glowRunning = true; requestAnimationFrame(animateGlow); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => glow.classList.remove('on'));

    $$('.glass-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });

    const holo = $('.holo-frame');
    const heroVisual = $('.hero-visual');
    heroVisual.addEventListener('pointermove', e => {
      const r = heroVisual.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      holo.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
    });
    heroVisual.addEventListener('pointerleave', () => { holo.style.transform = ''; });
  }

  /* ── Neural network background ── */
  const canvas = $('#net-canvas');
  const ctx = canvas.getContext('2d');
  const PALETTE = [[0, 240, 255], [139, 92, 246], [255, 43, 214], [61, 255, 168]];
  let W = 0, H = 0, dpr = 1, nodes = [], edges = [], adj = [], packets = [], rafId = 0;

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const density = W < 700 ? 150 : 120;
    const cols = Math.max(4, Math.round(W / density));
    const rows = Math.max(4, Math.round(H / density));
    const cw = W / cols, rh = H / rows;
    nodes = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        nodes.push({
          x: (c + 0.5 + (Math.random() - 0.5) * 0.6) * cw,
          y: (r + 0.5 + (Math.random() - 0.5) * 0.6) * rh,
          rad: Math.random() * 1.4 + 0.8,
          phase: Math.random() * Math.PI * 2,
          col: PALETTE[(Math.random() * PALETTE.length) | 0],
        });
      }
    }
    const maxD = Math.max(cw, rh) * 1.6;
    edges = []; adj = nodes.map(() => []);
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < maxD && Math.random() > 0.45) {
          adj[i].push(j); adj[j].push(i);
          edges.push([i, j, 1 - d / maxD]);
        }
      }
    }
    packets = [];
    const count = Math.min(40, Math.round(nodes.length / 3));
    for (let k = 0; k < count; k++) spawnPacket();
  }

  function spawnPacket(from) {
    if (from === undefined) from = (Math.random() * nodes.length) | 0;
    const next = adj[from];
    if (!next || !next.length) return;
    packets.push({ from, to: next[(Math.random() * next.length) | 0], t: 0, v: 0.004 + Math.random() * 0.008 });
  }

  function draw(ts) {
    const time = ts * 0.001;
    ctx.clearRect(0, 0, W, H);

    ctx.lineWidth = 0.7;
    for (const [a, b, s] of edges) {
      ctx.strokeStyle = `rgba(110, 130, 255, ${s * 0.16})`;
      ctx.beginPath(); ctx.moveTo(nodes[a].x, nodes[a].y); ctx.lineTo(nodes[b].x, nodes[b].y); ctx.stroke();
    }

    for (const n of nodes) {
      const p = (Math.sin(time * 1.4 + n.phase) + 1) / 2;
      ctx.fillStyle = `rgba(${n.col[0]}, ${n.col[1]}, ${n.col[2]}, ${0.25 + p * 0.55})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.rad * (0.8 + p * 0.5), 0, Math.PI * 2); ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = packets.length - 1; i >= 0; i--) {
      const pk = packets[i];
      pk.t += pk.v;
      if (pk.t >= 1) {
        packets.splice(i, 1);
        spawnPacket(pk.to);
        continue;
      }
      const a = nodes[pk.from], b = nodes[pk.to], col = a.col;
      const x = a.x + (b.x - a.x) * pk.t, y = a.y + (b.y - a.y) * pk.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.8)`);
      g.addColorStop(1, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    rafId = requestAnimationFrame(draw);
  }

  build();
  if (reduceMotion) {
    draw(0);
    cancelAnimationFrame(rafId);
  } else {
    rafId = requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(rafId);
      if (!document.hidden) rafId = requestAnimationFrame(draw);
    });
  }
  let resizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      // Ignore height-only resizes (mobile URL bar show/hide) to avoid re-randomizing the network.
      if (window.innerWidth === lastWidth && Math.abs(window.innerHeight - H) < 120) return;
      lastWidth = window.innerWidth;
      build();
      if (reduceMotion) { draw(0); cancelAnimationFrame(rafId); }
    }, 200);
  });

  /* ── Copy email ── */
  const toast = $('#toast');
  let toastTimer;
  const showToast = msg => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };
  $('#copy-email').addEventListener('click', async e => {
    const email = e.currentTarget.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('✓ Email copied to clipboard');
    } catch {
      showToast(email);
    }
  });

  /* ── Project modal ── */
  const projectData = {
    'synthetic-monitoring': {
      title: 'Synthetic Monitoring System',
      description: 'A comprehensive monitoring solution that continuously checks site endpoints to track availability, performance, and health status in real time.',
      overview: 'This system performs synthetic monitoring on URLs to detect response time anomalies, status code changes, and server availability issues. Results are stored in a persistent log for audit trails and historical analysis.',
      technologies: ['Python', 'S3', 'AWS CLI', 'ConnectWise', 'Jira JSM', 'HTML/CSS/JS'],
      features: [
        'Real-time URL status monitoring and alerting to respective teams',
        'Automated ticketing mechanism for detected issues integrated with Jira JSM',
        'Response time tracking and performance metrics',
        'HTTP status code monitoring and alerting',
        'Persistent log storage for audit compliance',
        'Graphical dashboard showing URL status trends over time periods',
        'Historical data analysis and reporting',
        'Configurable monitoring intervals and thresholds',
        'Automated uptime monitoring and SLA reporting',
        'Consolidated, responsive HTML page showing the live status of all monitored URLs with real-time updates'
      ],
      stats: [
        { label: 'URLs Monitored', value: '4000+' },
        { label: 'Data Retention', value: 'Long-term Audit Trail' },
        { label: 'Update Frequency', value: 'Real-time' },
        { label: 'Alerting', value: 'Automated Ticketing & Notifications' },
        { label: 'Performance Tracking', value: 'Response Time & Status Codes' }
      ]
    },
    'database-backup-management': {
      title: 'Database Backup Management System',
      description: 'An end-to-end backup automation platform for Microsoft SQL Server environments with centralized reporting and retention management.',
      overview: 'I built a complete system to manage SQL Server backups by hosting PowerShell and Python automation scripts on Windows Server. The workflow generates backups and logs, uploads them to Amazon S3 using AWS CLI, and produces a comprehensive daily status report. Cleanup tasks are automated, and script execution plus scheduled tasks are managed through Ansible.',
      technologies: ['Amazon S3', 'AWS CLI', 'Windows Server', 'Microsoft SQL Server', 'PowerShell', 'Python', 'Ansible'],
      features: [
        'Automated full and log backup workflows for SQL Server instances',
        'Backup and log archival to Amazon S3 for centralized storage',
        'Daily backup status reporting with detailed execution summaries',
        'Automated server-side cleanup and retention housekeeping',
        'End-to-end scripting for scheduling, transfer, validation, and reporting',
        'Centralized management of scripts and scheduled tasks through Ansible'
      ],
      stats: [
        { label: 'Backup Type', value: 'Full + Log Backups' },
        { label: 'Storage Target', value: 'Amazon S3' },
        { label: 'Operations', value: 'Daily Automated Runs' }
      ]
    },
    'ssl-monitoring-alerting': {
      title: 'SSL Monitoring and Alerting Mechanism',
      description: 'A certificate observability platform that tracks SSL health across multiple environments and proactively notifies teams before expiration.',
      overview: 'This solution monitors multiple SSL certificate categories, including server-side certificates and website SSL certificates across environments. It identifies expiring certificates early, notifies the responsible teams, and supports periodic sign-off requests to validate monitored certificates against the inventory. A consolidated dashboard provides real-time certificate status tracking for operational visibility.',
      technologies: ['Python', 'PowerShell', 'Windows Server', 'OpenSSL', 'SMTP Notifications', 'HTML/CSS/JS'],
      features: [
        'Monitoring for multiple certificate categories across different environments',
        'Coverage for both server-side and website SSL certificates',
        'Early detection of expiring certificates with proactive alerting',
        'Automated notifications to the respective owner teams',
        'Sign-off request workflow to validate monitored inventory coverage',
        'Consolidated responsive page for real-time SSL certificate status tracking'
      ],
      stats: [
        { label: 'Monitoring Scope', value: 'Multi-Environment SSL' },
        { label: 'Alerting Mode', value: 'Proactive Expiry Notifications' },
        { label: 'Visibility', value: 'Real-time Consolidated Dashboard' }
      ]
    },
    'ticket-management-system': {
      title: 'Ticket Management Analytics System',
      description: 'An operational analytics system that tracks SLA and MTTR performance across teams using Jira Service Management ticket data.',
      overview: "Ticket metrics from Jira Service Management are stored in a database and transformed into real-time dashboards. The system provides visibility into each team member's contribution to incident management, helps assess team progress, and highlights process gaps that require action.",
      technologies: ['Jira Service Management', 'SQL Database', 'Python', 'PowerShell', 'HTML/CSS/JS'],
      features: [
        'Real-time SLA and MTTR tracking across teams',
        'Individual contributor analytics for incident management activity',
        'Performance breakdown by environment and issue type',
        'Custom filtering for team, assignee, priority, and time range',
        'Trend views to measure team progress and operational maturity',
        'Gap analysis dashboards to identify bottlenecks and improvement areas'
      ],
      stats: [
        { label: 'Primary KPIs', value: 'SLA & MTTR' },
        { label: 'Data Source', value: 'JSM Ticket Metrics' },
        { label: 'Visibility', value: 'Real-time Team Dashboards' }
      ]
    },
    'mern-end-to-end-hosting': {
      title: 'MERN Stack End-to-End Hosting',
      description: 'A complete deployment and hosting framework for MERN applications with automated CI/CD, scalable Linux runtime management, and AWS infrastructure provisioning.',
      overview: 'I supported a startup team by designing and automating the end-to-end deployment lifecycle for MERN stack applications on Linux. The platform uses PM2 and Nginx to run and route frontend and backend services, while GitHub Actions handles continuous deployment. I also helped automate conversion of Excel-based source data into validated, database-ready records for MongoDB ingestion.',
      technologies: ['AWS', 'Linux', 'GitHub Actions', 'PM2', 'Nginx', 'MongoDB', 'Node.js', 'React', 'Python'],
      features: [
        'End-to-end MERN application hosting on Linux infrastructure',
        'Automated CI/CD pipelines using GitHub Actions',
        'Process management with PM2 for reliable backend runtime',
        'Nginx reverse proxy and routing for frontend and API services',
        'Infrastructure setup and deployment automation in AWS',
        'Automated conversion of Excel sheets into validated data for MongoDB ingestion'
      ],
      stats: [
        { label: 'Deployment Model', value: 'Automated End-to-End CI/CD' },
        { label: 'Runtime Stack', value: 'Linux + PM2 + Nginx' },
        { label: 'Cloud Platform', value: 'AWS Infrastructure' }
      ]
    },
    'internal-url-failure-detection': {
      title: 'Internal URL Failure Detection and Root-Cause Automation',
      description: 'An internal reliability mechanism that detects URL failures early, identifies the impacted service, and accelerates root-cause isolation and recovery.',
      overview: 'I built an automated solution to continuously monitor internal URLs, detect failures, and map incidents to the problematic service. The workflow captures diagnostics to support root-cause analysis, assists with first-level triage, and helps teams resolve issues quickly. It also generates and sends comprehensive status reports describing URL health, detected issues, and remediation outcomes.',
      technologies: ['IIS', 'PowerShell', 'Python', 'HTML/CSS/JS', 'SMTP', 'Windows Server'],
      features: [
        'Continuous monitoring of internal URLs across services',
        'Automated failure detection with rapid anomaly identification',
        'Service-level impact mapping to locate problematic components',
        'Root-cause analysis support using diagnostic and health signals',
        'Comprehensive reporting on URL status, issue details, and resolution updates',
        'Early-alert mechanism that acts as first-line verification for operations teams'
      ],
      stats: [
        { label: 'Primary Focus', value: 'Early Failure Detection' },
        { label: 'Analysis Scope', value: 'Service-Level RCA' },
        { label: 'Reporting', value: 'Automated Comprehensive Summaries' }
      ]
    }
  };

  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const modal = $('#project-modal');
  const modalBody = $('#modal-body');
  const closeBtn = $('.modal-close', modal);
  let lastFocus = null;
  let closeTimer;

  function openModal(id) {
    const p = projectData[id];
    if (!p) return;
    clearTimeout(closeTimer);
    modalBody.innerHTML = `
      <h2 id="modal-title">${esc(p.title)}</h2>
      <p class="modal-description">${esc(p.description)}</p>
      <div class="modal-section"><h3>Overview</h3><p>${esc(p.overview)}</p></div>
      <div class="modal-section"><h3>Technologies</h3><div class="tech-stack">${p.technologies.map(t => `<span class="tech-tag">${esc(t)}</span>`).join('')}</div></div>
      <div class="modal-section"><h3>Key Features</h3><ul class="features-list">${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
      <div class="modal-section"><h3>Project Metrics</h3><div class="stats-grid">${p.stats.map(s => `<div class="stat-item"><span class="stat-value">${esc(s.value)}</span><span class="stat-label">${esc(s.label)}</span></div>`).join('')}</div></div>`;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    $('.modal-panel', modal).scrollTop = 0;
    requestAnimationFrame(() => modal.classList.add('open'));
    closeBtn.focus();
  }

  function closeModal() {
    if (modal.hidden || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    closeTimer = setTimeout(() => { modal.hidden = true; }, reduceMotion ? 0 : 300);
    if (lastFocus) lastFocus.focus();
  }

  $$('[data-project]').forEach(card => card.addEventListener('click', () => openModal(card.dataset.project)));
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); setMenu(false); }
    if (e.key === 'Tab' && !modal.hidden) {
      const focusables = $$('button, a[href]', modal);
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
