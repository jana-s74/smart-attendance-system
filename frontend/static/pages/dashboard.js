// ============================================================
// pages/dashboard.js — Attendance Dashboard
// ============================================================
const DashboardPage = {
  _interval: null,
  
  render() {
    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    return `
      <div class="page-header">
        <div>
          <div class="page-title">📊 Dashboard</div>
          <div class="page-subtitle">${today}</div>
        </div>
        <div class="page-actions">
          <a href="/download" class="btn btn-primary">⬇ Export CSV</a>
        </div>
      </div>
      <div class="page-content">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px;">
          <div class="stat-card">
            <div><div class="stat-card-label">Total Students</div><div class="stat-card-value" id="d-total">—</div></div>
            <div class="stat-card-icon" style="background:#EDE9FE;">🎓</div>
          </div>
          <div class="stat-card">
            <div><div class="stat-card-label">Present Today</div><div class="stat-card-value text-success" id="d-present">—</div></div>
            <div class="stat-card-icon" style="background:#D1FAE5;">✅</div>
          </div>
          <div class="stat-card">
            <div><div class="stat-card-label">Absent</div><div class="stat-card-value" style="color:var(--danger);" id="d-absent">—</div></div>
            <div class="stat-card-icon" style="background:#FEE2E2;">❌</div>
          </div>
          <div class="stat-card">
            <div><div class="stat-card-label">Attendance Rate</div><div class="stat-card-value" style="color:var(--accent);" id="d-rate">—</div></div>
            <div class="stat-card-icon" style="background:#DBEAFE;">📈</div>
          </div>
        </div>
        
        <div class="card">
          <div class="card-header"><div class="card-title">Recent Activity</div></div>
          <div class="table-wrap">
            <table id="dash-recent-table">
              <thead><tr><th>Student</th><th>Status</th><th>Time</th></tr></thead>
              <tbody><tr><td colspan="3" style="text-align:center;">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },
  
  async mount() {
    this._fetch();
    this._interval = setInterval(() => this._fetch(), 5000);
  },
  unmount() {
    clearInterval(this._interval);
  },
  
  async _fetch() {
    try {
      const [rr, ar] = await Promise.all([fetch('/students'), fetch('/attendance')]);
      const roster = await rr.json();
      const att = await ar.json();
      const today = new Date().toISOString().slice(0, 10);
      const attToday = att.filter(r => r.date === today);
      
      const total = roster.length || 0;
      // Unique check-ins
      const uniqueMap = new Map();
      attToday.forEach(r => uniqueMap.set(r.name, r));
      const present = uniqueMap.size;
      
      const absent = Math.max(0, total - present);
      const rate = total ? Math.round((present/total)*100) : 0;
      
      document.getElementById('d-total').textContent = total;
      document.getElementById('d-present').textContent = present;
      document.getElementById('d-absent').textContent = absent;
      document.getElementById('d-rate').textContent = rate + '%';
      
      const tbody = document.getElementById('dash-recent-table').querySelector('tbody');
      if (attToday.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-faint);padding:24px;">No recent activity</td></tr>';
      } else {
        tbody.innerHTML = [...attToday].reverse().slice(0, 10).map(r => `
          <tr>
            <td style="font-weight:600;">${r.name.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</td>
            <td><span class="badge badge-success">Present</span></td>
            <td style="font-family:'JetBrains Mono',monospace; font-size:12px; color:var(--text-muted);">${r.time}</td>
          </tr>
        `).join('');
      }
    } catch(e) {}
  }
};
