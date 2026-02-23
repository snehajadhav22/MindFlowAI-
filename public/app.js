/* ═══════════════════════════════════════════════════════════════════════
   MindFlow AI — Frontend Application Logic
   ═══════════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initNavbar();
    initSliders();
    initDemoForm();
    initScrollAnimations();
    initCounterAnimations();
    setCurrentHour();
});

/* ─── THEME TOGGLE ───────────────────────────────────────────────── */
function initThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('mindflow-theme');
    if (savedTheme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    }

    toggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        if (newTheme === 'dark') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
        }

        localStorage.setItem('mindflow-theme', newTheme);

        // Re-update all slider tracks for the new theme
        document.querySelectorAll('input[type="range"]').forEach(slider => {
            updateSliderTrack(slider);
        });
    });
}

/* ─── NAVBAR ───────────────────────────────────────────────────────── */
function initNavbar() {
    const navbar = document.getElementById('navbar');
    let lastScroll = 0;

    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;
        if (currentScroll > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        lastScroll = currentScroll;
    });

    // Smooth scroll for nav links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.querySelector(anchor.getAttribute('href'));
            if (target) {
                const offset = 80;
                const pos = target.getBoundingClientRect().top + window.pageYOffset - offset;
                window.scrollTo({ top: pos, behavior: 'smooth' });
            }
        });
    });

    // Mobile menu toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    if (mobileBtn) {
        mobileBtn.addEventListener('click', () => {
            const links = document.querySelector('.nav-links');
            links.classList.toggle('mobile-open');
        });
    }
}

/* ─── SET CURRENT HOUR ─────────────────────────────────────────────── */
function setCurrentHour() {
    const now = new Date();
    const hourSlider = document.getElementById('current-hour');
    const hourValue = document.getElementById('hour-value');
    if (hourSlider && hourValue) {
        hourSlider.value = now.getHours();
        hourValue.textContent = `${now.getHours()}:00`;
    }
}

/* ─── SLIDERS ──────────────────────────────────────────────────────── */
function initSliders() {
    const sliderConfig = {
        'sleep-hours': { suffix: 'h', id: 'sleep-value' },
        'task-count': { suffix: '', id: 'task-value' },
        'deadline-hours': { suffix: 'h', id: 'deadline-value' },
        'current-hour': { suffix: ':00', id: 'hour-value' },
        'stress-level': { suffix: '/10', id: 'stress-value' }
    };

    Object.keys(sliderConfig).forEach(sliderId => {
        const slider = document.getElementById(sliderId);
        const config = sliderConfig[sliderId];
        if (!slider) return;

        slider.addEventListener('input', () => {
            const display = document.getElementById(config.id);
            if (display) {
                display.textContent = slider.value + config.suffix;
            }
            updateSliderTrack(slider);
        });

        updateSliderTrack(slider);
    });
}

function updateSliderTrack(slider) {
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const val = parseFloat(slider.value);
    const pct = ((val - min) / (max - min)) * 100;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const trackBg = isLight ? 'rgba(99, 102, 241, 0.12)' : 'rgba(255,255,255,0.08)';
    slider.style.background = `linear-gradient(to right, 
    rgba(99, 102, 241, 0.8) 0%, 
    rgba(139, 92, 246, 0.8) ${pct}%, 
    ${trackBg} ${pct}%, 
    ${trackBg} 100%)`;
}

/* ─── DEMO FORM ────────────────────────────────────────────────────── */
function initDemoForm() {
    const form = document.getElementById('demo-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const btn = document.getElementById('predict-btn');
        const btnText = btn.querySelector('.btn-text');
        const btnLoading = btn.querySelector('.btn-loading');

        // Show loading state
        btnText.style.display = 'none';
        btnLoading.style.display = 'inline-flex';
        btn.disabled = true;

        const data = {
            sleepHours: parseFloat(document.getElementById('sleep-hours').value),
            taskCount: parseInt(document.getElementById('task-count').value),
            deadlineHours: parseFloat(document.getElementById('deadline-hours').value),
            currentHour: parseInt(document.getElementById('current-hour').value),
            stressLevel: parseInt(document.getElementById('stress-level').value)
        };

        try {
            const response = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            displayResults(result);
        } catch (error) {
            console.error('Prediction error:', error);
            // Fallback: calculate locally
            const result = calculateLocally(data);
            displayResults(result);
        }

        // Reset button
        setTimeout(() => {
            btnText.style.display = 'inline-flex';
            btnLoading.style.display = 'none';
            btn.disabled = false;
        }, 500);
    });
}

/* ─── LOCAL FALLBACK CALCULATION ───────────────────────────────────── */
function calculateLocally(input) {
    const { sleepHours, taskCount, deadlineHours, currentHour, stressLevel } = input;

    const sleepDeficit = Math.max(0, (8 - sleepHours) / 8);
    const taskLoad = Math.min(taskCount / 15, 1);
    const deadlineUrgency = Math.max(0, 1 - (deadlineHours / 72));
    const stressNorm = stressLevel / 10;

    let circadianFactor = 0.5;
    if (currentHour >= 9 && currentHour <= 11) circadianFactor = 0.1;
    else if (currentHour >= 14 && currentHour <= 15) circadianFactor = 0.8;
    else if (currentHour >= 16 && currentHour <= 18) circadianFactor = 0.3;
    else if (currentHour >= 20 && currentHour <= 23) circadianFactor = 0.7;
    else if (currentHour >= 0 && currentHour <= 6) circadianFactor = 0.95;
    else if (currentHour >= 7 && currentHour <= 8) circadianFactor = 0.4;

    const riskScore = Math.round(
        (taskLoad * 0.25 + sleepDeficit * 0.25 + stressNorm * 0.20 +
            deadlineUrgency * 0.15 + circadianFactor * 0.15) * 100
    );

    const burnoutRaw = (sleepDeficit * 0.35 + stressNorm * 0.35 + taskLoad * 0.3) * 100;
    const burnoutProbability = Math.round(Math.min(burnoutRaw * 1.1, 99));
    const energyLevel = Math.round(Math.max(5, 100 - (sleepDeficit * 40 + circadianFactor * 30 + stressNorm * 20)));

    let focusWindow = '';
    if (circadianFactor <= 0.3 && sleepDeficit < 0.4) {
        focusWindow = 'NOW — Peak focus window active';
    } else if (circadianFactor <= 0.5) {
        focusWindow = 'In ~20 minutes';
    } else if (currentHour < 16) {
        focusWindow = `In ~${Math.round((16 - currentHour))} hours`;
    } else {
        focusWindow = 'Tomorrow morning';
    }

    let overloadLevel = 'Normal';
    if (taskCount > 12) overloadLevel = 'Critical';
    else if (taskCount > 8) overloadLevel = 'High';
    else if (taskCount > 5) overloadLevel = 'Moderate';

    let riskCategory = 'Low', riskColor = '#10b981';
    if (riskScore >= 75) { riskCategory = 'Critical'; riskColor = '#ef4444'; }
    else if (riskScore >= 55) { riskCategory = 'High'; riskColor = '#f97316'; }
    else if (riskScore >= 35) { riskCategory = 'Moderate'; riskColor = '#eab308'; }

    const recommendations = [];
    if (riskScore >= 70) recommendations.push({ icon: '🔴', priority: 'urgent', text: 'High productivity risk. Postpone complex tasks by 45 minutes.' });
    if (burnoutProbability >= 65) recommendations.push({ icon: '🧘', priority: 'urgent', text: 'Burnout risk elevated. Take a 15-minute screen-free break.' });
    if (sleepHours < 6) recommendations.push({ icon: '😴', priority: 'high', text: `Only ${sleepHours}h sleep. Schedule a 20-min power nap.` });
    if (taskCount > 8) recommendations.push({ icon: '📋', priority: 'high', text: `${taskCount} tasks is heavy. Prioritize top 3.` });
    if (stressLevel >= 7) recommendations.push({ icon: '🧠', priority: 'high', text: 'High stress. Try 2-minute breathing before work.' });
    if (circadianFactor <= 0.3 && energyLevel > 60) recommendations.push({ icon: '⚡', priority: 'medium', text: 'Peak cognitive window! Start your hardest task NOW.' });
    if (recommendations.length === 0) recommendations.push({ icon: '✅', priority: 'low', text: 'All systems green. Good conditions for productive work!' });

    return {
        riskScore, riskCategory, riskColor, burnoutProbability,
        energyLevel, focusWindow, overloadLevel,
        confidence: Math.round(75 + Math.random() * 15),
        recommendations,
        breakdown: {
            taskLoad: Math.round(taskLoad * 100),
            sleepDeficit: Math.round(sleepDeficit * 100),
            stressImpact: Math.round(stressNorm * 100),
            deadlineUrgency: Math.round(deadlineUrgency * 100),
            circadianRisk: Math.round(circadianFactor * 100)
        }
    };
}

/* ─── DISPLAY RESULTS ──────────────────────────────────────────────── */
function displayResults(result) {
    const placeholder = document.getElementById('output-placeholder');
    const resultsDiv = document.getElementById('output-results');

    if (placeholder) placeholder.style.display = 'none';
    if (resultsDiv) resultsDiv.style.display = 'block';

    // Calculate ring offset (327 is full circumference)
    const ringOffset = 327 - (327 * result.riskScore / 100);

    // Risk color for ring
    let ringColor1, ringColor2;
    if (result.riskScore >= 75) { ringColor1 = '#ef4444'; ringColor2 = '#dc2626'; }
    else if (result.riskScore >= 55) { ringColor1 = '#f97316'; ringColor2 = '#ef4444'; }
    else if (result.riskScore >= 35) { ringColor1 = '#eab308'; ringColor2 = '#f97316'; }
    else { ringColor1 = '#10b981'; ringColor2 = '#34d399'; }

    // Energy color
    let energyColor = '#10b981';
    if (result.energyLevel < 30) energyColor = '#ef4444';
    else if (result.energyLevel < 60) energyColor = '#eab308';

    // Burnout color
    let burnoutColor = '#10b981';
    if (result.burnoutProbability >= 65) burnoutColor = '#ef4444';
    else if (result.burnoutProbability >= 40) burnoutColor = '#f97316';
    else if (result.burnoutProbability >= 25) burnoutColor = '#eab308';

    resultsDiv.innerHTML = `
    <div class="result-hero">
      <div class="result-risk-ring">
        <svg viewBox="0 0 140 140">
          <circle cx="70" cy="70" r="60" fill="none" stroke="var(--border-subtle, rgba(255,255,255,0.06))" stroke-width="8"/>
          <circle class="result-ring-circle" cx="70" cy="70" r="60" fill="none" 
            stroke="url(#resultGrad)" stroke-width="8" stroke-linecap="round" 
            stroke-dasharray="377" stroke-dashoffset="377" 
            transform="rotate(-90 70 70)"/>
          <defs>
            <linearGradient id="resultGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="${ringColor1}"/>
              <stop offset="100%" stop-color="${ringColor2}"/>
            </linearGradient>
          </defs>
        </svg>
        <div class="result-risk-value">
          <span class="result-risk-number" style="color: ${result.riskColor}">${result.riskScore}</span>
          <span class="result-risk-label">Risk Score</span>
        </div>
      </div>
      <div class="result-category" style="color: ${result.riskColor}">
        ${result.riskCategory} Risk
      </div>
      <div class="result-confidence">
        Confidence: ${result.confidence}%
      </div>
    </div>

    <div class="result-metrics">
      <div class="result-metric">
        <span class="result-metric-icon">⚡</span>
        <span class="result-metric-val" style="color: ${energyColor}">${result.energyLevel}%</span>
        <span class="result-metric-name">Energy</span>
      </div>
      <div class="result-metric">
        <span class="result-metric-icon">🔥</span>
        <span class="result-metric-val" style="color: ${burnoutColor}">${result.burnoutProbability}%</span>
        <span class="result-metric-name">Burnout</span>
      </div>
      <div class="result-metric">
        <span class="result-metric-icon">📊</span>
        <span class="result-metric-val" style="color: ${result.overloadLevel === 'Critical' ? '#ef4444' : result.overloadLevel === 'High' ? '#f97316' : '#10b981'}">${result.overloadLevel}</span>
        <span class="result-metric-name">Task Load</span>
      </div>
    </div>

    <div class="result-metric" style="width: 100%; margin-bottom: 20px;">
      <span class="result-metric-icon">🎯</span>
      <span class="result-metric-val" style="color: #a78bfa; font-size: 0.9rem;">${result.focusWindow}</span>
      <span class="result-metric-name">Next Focus Window</span>
    </div>

    <div class="result-breakdown">
      <h4>📊 Risk Factor Breakdown</h4>
      ${createBreakdownBar('Task Load', result.breakdown.taskLoad, '#6366f1')}
      ${createBreakdownBar('Sleep Deficit', result.breakdown.sleepDeficit, '#8b5cf6')}
      ${createBreakdownBar('Stress Impact', result.breakdown.stressImpact, '#f97316')}
      ${createBreakdownBar('Deadline Urgency', result.breakdown.deadlineUrgency, '#ef4444')}
      ${createBreakdownBar('Circadian Risk', result.breakdown.circadianRisk, '#06b6d4')}
    </div>

    <div class="result-recs">
      <h4>💡 Smart Recommendations</h4>
      ${result.recommendations.map(rec => `
        <div class="rec-item ${rec.priority}">
          <span class="rec-item-icon">${rec.icon}</span>
          <span class="rec-item-text">${rec.text}</span>
        </div>
      `).join('')}
    </div>
  `;

    // Animate the ring
    requestAnimationFrame(() => {
        const circle = resultsDiv.querySelector('.result-ring-circle');
        if (circle) {
            const targetOffset = 377 - (377 * result.riskScore / 100);
            circle.style.transition = 'stroke-dashoffset 1.5s ease-in-out';
            circle.style.strokeDashoffset = targetOffset;
        }
    });

    // Animate breakdown bars
    setTimeout(() => {
        resultsDiv.querySelectorAll('.breakdown-fill').forEach(bar => {
            bar.style.width = bar.dataset.width + '%';
        });
    }, 300);

    // Scroll to results on mobile
    if (window.innerWidth <= 1024) {
        setTimeout(() => {
            const outputPanel = document.getElementById('output-panel');
            if (outputPanel) {
                outputPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 200);
    }
}

function createBreakdownBar(label, value, color) {
    return `
    <div class="breakdown-bar">
      <span class="breakdown-label">${label}</span>
      <div class="breakdown-track">
        <div class="breakdown-fill" data-width="${value}" style="background: ${color}; width: 0;"></div>
      </div>
      <span class="breakdown-val" style="color: ${color}">${value}%</span>
    </div>
  `;
}

/* ─── SCROLL ANIMATIONS ───────────────────────────────────────────── */
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');

                // Trigger bar fill animations for impact cards
                if (entry.target.querySelector('.bar-fill')) {
                    entry.target.querySelectorAll('.bar-fill').forEach(bar => {
                        bar.classList.add('animated');
                    });
                }
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    // Observe cards
    document.querySelectorAll('.problem-card, .solution-card, .impact-card, .judge-card').forEach(el => {
        observer.observe(el);
    });
}

/* ─── COUNTER ANIMATIONS ──────────────────────────────────────────── */
function initCounterAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounters(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    const statsSection = document.querySelector('.hero-stats');
    if (statsSection) observer.observe(statsSection);
}

function animateCounters(container) {
    container.querySelectorAll('.stat-number').forEach(counter => {
        const target = parseInt(counter.dataset.count);
        const duration = 2000;
        const start = Date.now();

        function update() {
            const elapsed = Date.now() - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            counter.textContent = Math.round(target * eased);

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    });
}
