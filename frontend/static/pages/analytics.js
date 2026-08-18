// ============================================================
// pages/analytics.js — Attendance Trends & Analytics
// ============================================================

const AnalyticsPage = {

  _data: [],

  render() {
    return `
      <div class="page-header">
        <div>
          <div class="page-title">📈 Analytics</div>
          <div class="page-subtitle">Attendance trends, patterns &amp; insights</div>
        </div>
        <div class="page-actions">
          <a href="/download" class="btn btn-outline">⬇ Export CSV</a>
        </div>
      </div>

      <div class="page-content">

        <!-- Summary Row -->
        <div class="stat-cards mb-24" id="analytics-stats">
          <div class="stat-card"><div class="stat-card-info"><div class="stat-card-label">Avg Daily</div><div class="stat-card-value" id="avg-daily">—</div></div><div class="stat-card-icon" style="background:var(--accent-light);">📈</div></div>
          <div class="stat-card"><div class="stat-card-info"><div class="stat-card-label">Peak Day</div><div class="stat-card-value" style="font-size:16px;" id="peak-day">—</div></div><div class="stat-card-icon" style="background:var(--success-light);">🏆</div></div>
          <div class="stat-card"><div class="stat-card-info"><div class="stat-card-label">Total People</div><div class="stat-card-value" id="total-people">—</div></div><div class="stat-card-icon" style="background:var(--surface-2);">👥</div></div>
          <div class="stat-card"><div class="stat-card-info"><div class="stat-card-label">Active Days</div><div class="stat-card-value" id="active-days">—</div></div><div class="stat-card-icon" style="background:var(--warning-light);">📅</div></div>
        </div>

        <!-- Charts Row 1 -->
        <div class="grid-2 mb-20">

          <!-- Daily Bar Chart -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Daily Attendance (Last 14 Days)</div>
                <div class="card-subtitle">Check-ins per day</div>
              </div>
            </div>
            <div class="card-body">
              <div id="bar-chart" style="display:flex; align-items:flex-end; gap:6px; height:160px; padding-bottom:4px;">
              </div>
              <div id="bar-labels" style="display:flex; gap:6px; margin-top:8px;"></div>
            </div>
          </div>

          <!-- Person Distribution Donut -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Top Attendees</div>
              <div class="card-subtitle">Most frequent check-ins</div>
            </div>
            <div class="card-body">
              <div id="top-list" style="display:flex; flex-direction:column; gap:10px;"></div>
            </div>
          </div>
        </div>

        <!-- Charts Row 2 -->
        <div class="grid-2">

          <!-- Weekly Line Chart (SVG) -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Weekly Trend</div>
              <div class="card-subtitle">Attendance by day of week</div>
            </div>
            <div class="card-body">
              <svg id="line-chart" width="100%" height="160" viewBox="0 0 400 160" preserveAspectRatio="none"
                   style="overflow:visible;"></svg>
              <div style="display:flex; justify-content:space-around; margin-top:8px;">
                ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span class="text-xs text-muted">${d}</span>`).join('')}
              </div>
            </div>
          </div>

          <!-- Hourly Heatmap -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Peak Hours Heatmap</div>
              <div class="card-subtitle">When people usually arrive</div>
            </div>
            <div class="card-body">
              <div id="heatmap" style="display:grid; grid-template-columns: repeat(12, 1fr); gap:4px;"></div>
              <div style="display:flex; justify-content:space-between; margin-top:8px;">
                <span class="text-xs text-muted">6 AM</span>
                <span class="text-xs text-muted">12 PM</span>
                <span class="text-xs text-muted">6 PM</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px; margin-top:12px;">
                <span class="text-xs text-muted">Less</span>
                ${[0.1,0.3,0.5,0.7,1].map(o => `<div style="width:16px; height:16px; border-radius:3px; background:var(--accent); opacity:${o};"></div>`).join('')}
                <span class="text-xs text-muted">More</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  mount() {
    this._fetch();
  },

  unmount() {},

  async _fetch() {
    try {
      const res  = await fetch('/attendance');
      const data = await res.json();
      if (!Array.isArray(data)) return;
      this._data = data;
      this._render(data);
    } catch(e) {}
  },

  _render(data) {
    if (data.length === 0) {
      document.getElementById('bar-chart').innerHTML = `<div class="empty-state" style="width:100%;"><div class="empty-state-icon">📊</div><div class="empty-state-title">No data yet</div></div>`;
      return;
    }

    // Summary stats
    const uniquePeople = new Set(data.map(r => r.name));
    const dayMap  = {};
    data.forEach(r => { dayMap[r.date] = (dayMap[r.date] || 0) + 1; });
    const days    = Object.keys(dayMap).sort();
    const counts  = days.map(d => dayMap[d]);
    const avgDay  = Math.round(counts.reduce((a,b) => a+b, 0) / (counts.length||1));
    const peakDay = days[counts.indexOf(Math.max(...counts))] || '—';
    const peakFmt = peakDay !== '—' ? new Date(peakDay + 'T00:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'}) : '—';

    this._setEl('avg-daily',    avgDay);
    this._setEl('peak-day',     peakFmt);
    this._setEl('total-people', uniquePeople.size);
    this._setEl('active-days',  days.length);

    // Bar chart — last 14 days
    this._renderBar(days.slice(-14), counts.slice(-14));

    // Top attendees
    this._renderTop(data);

    // Weekly trend
    this._renderLine(data);

    // Heatmap
    this._renderHeatmap(data);
  },

  _renderBar(days, counts) {
    const chart  = document.getElementById('bar-chart');
    const labels = document.getElementById('bar-labels');
    if (!chart || !labels) return;
    const max = Math.max(...counts, 1);
    const today = new Date().toISOString().slice(0, 10);

    chart.innerHTML = days.map((d, i) => {
      const pct    = (counts[i] / max) * 100;
      const isToday = d === today;
      return `
        <div style="flex:1; display:flex; flex-direction:column; align-items:center; gap:3px; height:100%;" title="${d}: ${counts[i]} check-ins">
          <div style="font-size:10px; color:var(--text-muted); font-weight:600;">${counts[i]}</div>
          <div style="width:100%; flex:1; display:flex; align-items:flex-end;">
            <div style="width:100%; height:${Math.max(pct, 4)}%; background:${isToday ? 'linear-gradient(to top, var(--accent), #f97316)' : 'var(--surface-2)'}; border-radius:4px 4px 0 0; transition:height .6s ease; border:${isToday ? '1px solid var(--accent-border)' : '1px solid var(--border)'};">
            </div>
          </div>
        </div>
      `;
    }).join('');

    labels.innerHTML = days.map((d, i) => {
      const dt  = new Date(d + 'T00:00:00');
      const lbl = dt.toLocaleDateString('en-US', {month:'numeric', day:'numeric'});
      const isToday = d === new Date().toISOString().slice(0, 10);
      return `<div style="flex:1; text-align:center; font-size:10px; color:${isToday ? 'var(--accent)' : 'var(--text-faint)'}; font-weight:${isToday ? '700':'400'};">${lbl}</div>`;
    }).join('');
  },

  _renderTop(data) {
    const el = document.getElementById('top-list');
    if (!el) return;
    const freq = {};
    data.forEach(r => { freq[r.name] = (freq[r.name] || 0) + 1; });
    const sorted = Object.entries(freq).sort((a,b) => b[1]-a[1]).slice(0, 7);
    const max = sorted[0]?.[1] || 1;
    const colors = ['var(--accent)','var(--success)','#2563eb','#9333ea','#0891b2','#dc2626','#d97706'];

    el.innerHTML = sorted.map(([name, cnt], i) => `
      <div>
        <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <div class="avatar avatar-sm" style="background:${colors[i]}; font-size:10px;">${name.charAt(0).toUpperCase()}</div>
            <span style="font-size:13px; font-weight:600;">${this._esc(name)}</span>
          </div>
          <span class="text-sm" style="color:${colors[i]}; font-weight:700;">${cnt}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${(cnt/max)*100}%; background:${colors[i]};"></div>
        </div>
      </div>
    `).join('');
  },

  _renderLine(data) {
    const svg = document.getElementById('line-chart');
    if (!svg) return;

    // Count by day-of-week (0=Sun..6=Sat → remap Mon=0..Sun=6)
    const dow = Array(7).fill(0);
    data.forEach(r => {
      const d = new Date(r.date + 'T00:00:00');
      const i = (d.getDay() + 6) % 7; // Mon=0
      dow[i]++;
    });

    const W=400, H=160, pad=20;
    const max = Math.max(...dow, 1);
    const pts = dow.map((v, i) => {
      const x = pad + (i / 6) * (W - pad*2);
      const y = H - pad - (v / max) * (H - pad*2);
      return [x, y];
    });

    const path = pts.map((p, i) => `${i===0?'M':'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const fill = [...pts, [pts[pts.length-1][0], H-pad], [pts[0][0], H-pad]].map((p,i) => `${i===0?'M':'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';

    svg.innerHTML = `
      <defs>
        <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ea580c" stop-opacity=".2"/>
          <stop offset="100%" stop-color="#ea580c" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <!-- Grid lines -->
      ${[0.25,0.5,0.75,1].map(f => {
        const y = (H-pad) - f*(H-pad*2);
        return `<line x1="${pad}" y1="${y.toFixed(1)}" x2="${W-pad}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
      }).join('')}
      <!-- Fill -->
      <path d="${fill}" fill="url(#lineGrad)"/>
      <!-- Line -->
      <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Dots -->
      ${pts.map(([x,y], i) => `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--accent)" stroke="#fff" stroke-width="2"/>
        <text x="${x.toFixed(1)}" y="${(y-10).toFixed(1)}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${dow[i]}</text>
      `).join('')}
    `;
  },

  _renderHeatmap(data) {
    const el = document.getElementById('heatmap');
    if (!el) return;
    const hours = Array(12).fill(0);
    data.forEach(r => {
      const h = parseInt(r.time.split(':')[0], 10);
      const i = h - 6;
      if (i >= 0 && i < 12) hours[i]++;
    });
    const max = Math.max(...hours, 1);
    el.innerHTML = hours.map((v, i) => {
      const op   = (v / max).toFixed(2);
      const label = `${i+6}:00 — ${v} check-ins`;
      return `<div title="${label}" style="height:40px; border-radius:6px; background:var(--accent); opacity:${Math.max(op, v>0 ? .12 : .04)}; cursor:default; transition:opacity .3s;"></div>`;
    }).join('');
  },

  _setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  },

  _esc(s) {
    return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
};
