// ============================================================
// pages/students.js — AI & DS Class Roster
// ============================================================
const StudentsPage = {
  _interval:null, _filter:'all', _search:'', _data:[], _view:'grid',

  render() {
    return `
      <div class="page-header">
        <div>
          <div class="page-title">👥 Students</div>
          <div class="page-subtitle">AI &amp; Data Science · Batch 2024 · 64 students</div>
        </div>
        <div class="page-actions">
          <button class="btn-icon" id="view-toggle" title="Toggle view" onclick="StudentsPage.toggleView()">⊞</button>
          <a href="/download" class="btn btn-primary">⬇ Export CSV</a>
        </div>
      </div>

      <div class="page-content">
        <!-- Stats -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:22px;">
          <div class="stat-card">
            <div><div class="stat-card-label">Total Students</div><div class="stat-card-value" id="s-total">—</div></div>
            <div class="stat-card-icon" style="background:#EDE9FE;">🎓</div>
          </div>
          <div class="stat-card">
            <div><div class="stat-card-label">Present Today</div><div class="stat-card-value text-success" id="s-present">—</div></div>
            <div class="stat-card-icon" style="background:#D1FAE5;">✅</div>
          </div>
          <div class="stat-card">
            <div><div class="stat-card-label">Pending</div><div class="stat-card-value" style="color:var(--warning);" id="s-pending">—</div></div>
            <div class="stat-card-icon" style="background:#FEF3C7;">⏳</div>
          </div>
        </div>

        <!-- Controls -->
        <div class="card" style="padding:14px 18px;margin-bottom:18px;">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <div class="search-bar" style="flex:1;min-width:220px;max-width:380px;">
              <span class="search-icon">🔍</span>
              <input type="text" placeholder="Search by name or roll number…" oninput="StudentsPage.onSearch(this.value)" id="stu-search">
            </div>
            <div class="filter-pills">
              <button class="pill active" id="pill-all"     onclick="StudentsPage.setFilter('all')">All</button>
              <button class="pill"        id="pill-present" onclick="StudentsPage.setFilter('present')">✅ Present</button>
              <button class="pill"        id="pill-pending" onclick="StudentsPage.setFilter('pending')">⏳ Pending</button>
            </div>
            <div style="display:flex;align-items:center;gap:8px;margin-left:auto;">
              <span style="font-size:12px;color:var(--text-muted);" id="att-label">0/0 present</span>
              <div style="width:100px;"><div class="progress-bar"><div class="progress-fill" id="att-bar" style="width:0%"></div></div></div>
              <span style="font-size:12px;font-weight:700;color:var(--accent);font-family:'JetBrains Mono',monospace;" id="att-pct">0%</span>
            </div>
          </div>
        </div>

        <div id="student-roster">
          <div class="empty-state"><div class="empty-state-icon">⏳</div><div class="empty-state-title">Loading roster…</div></div>
        </div>
      </div>`;
  },

  mount() { this._filter='all';this._search='';this._view='grid';this._data=[];this._fetch();this._interval=setInterval(()=>this._fetch(),5000); },
  unmount() { clearInterval(this._interval); },

  setFilter(f) {
    this._filter=f;
    ['all','present','pending'].forEach(id=>{const el=document.getElementById('pill-'+id);if(el)el.classList.toggle('active',id===f);});
    this._render();
  },
  onSearch(v) { this._search=v.toLowerCase(); this._render(); },
  toggleView() {
    this._view=this._view==='grid'?'list':'grid';
    const b=document.getElementById('view-toggle'); if(b) b.textContent=this._view==='grid'?'⊞':'☰';
    this._render();
  },

  async _fetch() {
    try {
      const [rr,ar]=await Promise.all([fetch('/students'),fetch('/attendance')]);
      const roster=await rr.json(); const att=await ar.json();
      if(!Array.isArray(roster)) return;
      const today=new Date().toISOString().slice(0,10);
      const attMap={};
      if(Array.isArray(att)) att.forEach(r=>{const k=r.name.trim().toLowerCase();if(!attMap[k])attMap[k]=[];attMap[k].push(r);});
      this._data=roster.map(s=>{
        const k=s.name.trim().toLowerCase(), recs=attMap[k]||[], td=recs.find(e=>e.date===today);
        return{name:s.name,roll:s.roll,department:s.department,status:td?'present':'pending',time:td?td.time:null,date:td?td.date:null,total:recs.length};
      });
      this._updateStats(); this._render();
    }catch(e){}
  },

  _updateStats() {
    const total=this._data.length, present=this._data.filter(p=>p.status==='present').length;
    const pct=total?Math.round(present/total*100):0;
    this._s('s-total',total); this._s('s-present',present); this._s('s-pending',total-present);
    this._s('att-pct',pct+'%'); this._s('att-label',`${present}/${total} present`);
    const bar=document.getElementById('att-bar');
    if(bar){bar.style.width=pct+'%';bar.className='progress-fill'+(pct>=75?' success':pct<40?' danger':'');}
  },

  _render() {
    const el=document.getElementById('student-roster'); if(!el) return;
    let f=[...this._data];
    if(this._search) f=f.filter(p=>p.name.toLowerCase().includes(this._search)||(p.roll&&p.roll.includes(this._search)));
    if(this._filter!=='all') f=f.filter(p=>p.status===this._filter);
    f.sort((a,b)=>{if(a.status!==b.status)return a.status==='present'?-1:1;return a.name.localeCompare(b.name);});

    if(!f.length){el.innerHTML=`<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-title">No students found</div><div class="empty-state-desc">Try a different search or filter</div></div>`;return;}
    el.innerHTML = this._view==='grid'
      ? `<div class="student-grid">${f.map(p=>this._card(p)).join('')}</div>`
      : this._table(f);
  },

  _card(p) {
    const ini=p.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const g=this._grad(p.name);
    const badge=p.status==='present'
      ?`<span class="badge badge-success"><span class="badge-dot"></span>Present</span>`
      :`<span class="badge badge-warning"><span class="badge-dot"></span>Pending</span>`;
    const timeChip=p.time
      ?`<span style="font-size:10px;font-family:'JetBrains Mono',monospace;color:var(--accent-text);background:var(--accent-light);border:1px solid var(--accent-border);padding:2px 7px;border-radius:100px;">🕐 ${p.time}</span>`
      :`<span style="font-size:10px;color:var(--text-faint);">Not checked in</span>`;
    return `
      <div class="student-card ${p.status}" style="align-items:flex-start;">
        <div class="avatar" style="background:linear-gradient(135deg,${g});flex-shrink:0;margin-top:2px;">${ini}</div>
        <div class="student-info" style="flex:1;min-width:0;">
          <div class="student-name">${this._esc(p.name)}</div>
          <div class="student-roll">${this._esc(p.roll||'')}</div>
          <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
            ${badge}
          </div>
          <div style="margin-top:6px;">${timeChip}</div>
        </div>
      </div>`;
  },

  _table(rows) {
    const body=rows.map(p=>{
      const ini=p.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
      const badge=p.status==='present'
        ?`<span class="badge badge-success"><span class="badge-dot"></span>Present</span>`
        :`<span class="badge badge-warning"><span class="badge-dot"></span>Pending</span>`;
      return `<tr>
        <td><div style="display:flex;align-items:center;gap:10px;">
          <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${this._grad(p.name)});">${ini}</div>
          <div><div style="font-weight:600;">${this._esc(p.name)}</div><div style="font-size:11px;color:var(--text-muted);">${this._esc(p.department||'')}</div></div>
        </div></td>
        <td style="font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--text-muted);">${this._esc(p.roll||'')}</td>
        <td>${badge}</td>
        <td style="font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--accent-text);">${p.time||'—'}</td>
        <td style="font-size:12px;color:var(--text-muted);">${p.total}</td>
      </tr>`;
    }).join('');
    return `<div class="card"><div class="table-wrap"><table><thead><tr><th>Student</th><th>Roll No.</th><th>Status</th><th>Check-in</th><th>Total Visits</th></tr></thead><tbody>${body}</tbody></table></div></div>`;
  },

  _grad(n){const g=['#7C3AED,#A78BFA','#059669,#34D399','#D97706,#FCD34D','#DC2626,#F87171','#0891B2,#67E8F9','#EC4899,#F9A8D4'];let h=0;for(let c of n)h=(h*31+c.charCodeAt(0))&0xfffffff;return g[h%g.length];},
  _s(id,v){const el=document.getElementById(id);if(el)el.textContent=v;},
  _esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
};
