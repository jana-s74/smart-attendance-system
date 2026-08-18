// ============================================================
// pages/live.js — Live Camera Feed
// ============================================================
const LivePage = {
  _detectionTimer:null, _pollInterval:null, _knownNames:new Set(),
  _cameraActive:true, _clockInterval:null, _roster:[],

  render() {
    return `
      <div class="page-header">
        <div>
          <div class="page-title">📹 Live Camera</div>
          <div class="page-subtitle">Real-time face recognition &amp; barcode attendance</div>
        </div>
        <div class="page-actions">
          <div class="live-badge"><span class="pulse-dot" style="color:var(--danger);"></span>LIVE</div>
          <button id="btn-start-camera" onclick="LivePage._toggleCamera(true)"
            class="btn btn-outline" style="border-color:#059669;color:#059669;background:#F0FDF4;">
            ▶ Start
          </button>
          <button id="btn-stop-camera" onclick="LivePage._toggleCamera(false)"
            class="btn btn-outline" style="border-color:var(--danger);color:var(--danger);background:#FEF2F2;">
            ■ Stop
          </button>
          <a href="/download" class="btn btn-primary">⬇ Export CSV</a>
        </div>
      </div>

      <div class="page-content">
        <div style="display:grid;grid-template-columns:1fr 360px;gap:20px;align-items:start;margin-bottom:24px;">

          <!-- Camera -->
          <div>
            <div class="camera-wrapper">
              <img id="camera-stream" src="/video" alt="Live Camera Stream"
                   style="width:100%;display:block;min-height:360px;object-fit:cover;background:#111827;">

              <!-- Paused overlay -->
              <div id="cam-paused-overlay" style="display:none;position:absolute;inset:0;background:rgba(0,0,0,.82);flex-direction:column;align-items:center;justify-content:center;gap:14px;">
                <div style="width:66px;height:66px;border-radius:50%;border:2px solid #374151;display:flex;align-items:center;justify-content:center;font-size:26px;color:#6B7280;">⏸</div>
                <div style="color:#9CA3AF;font-size:15px;font-weight:700;">Camera Paused</div>
                <div style="color:#6B7280;font-size:12px;">Click ▶ Start to resume</div>
              </div>

              <div class="camera-overlay" id="cam-overlay">
                <div class="detection-success" id="detection-success">
                  <div class="success-ring">✓</div>
                  <div style="background:rgba(0,0,0,.7);color:#fff;padding:6px 16px;border-radius:100px;font-size:13px;font-weight:600;" id="success-name">Attendance Marked</div>
                </div>
              </div>

              <!-- Status bar -->
              <div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,.7));padding:16px 16px 12px;display:flex;align-items:center;justify-content:space-between;">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="pulse-dot" id="cam-dot" style="color:var(--danger);"></span>
                  <span style="color:#fff;font-size:12px;font-weight:600;" id="cam-status-txt">Camera Active</span>
                </div>
                <span id="cam-time" style="color:rgba(255,255,255,.7);font-size:12px;font-family:'JetBrains Mono',monospace;"></span>
              </div>
            </div>

            <!-- Mini stats -->
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:16px;">
              <div class="card" style="padding:16px;text-align:center;">
                <div style="font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px;">Scans Today</div>
                <div style="font-size:28px;font-weight:800;" id="live-total">0</div>
              </div>
              <div class="card" style="padding:16px;text-align:center;">
                <div style="font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px;">Unique Present</div>
                <div style="font-size:28px;font-weight:800;color:var(--success);" id="live-unique">0</div>
              </div>
              <div class="card" style="padding:16px;text-align:center;">
                <div style="font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px;">System</div>
                <div style="font-size:13px;font-weight:700;color:var(--success);margin-top:6px;display:flex;align-items:center;justify-content:center;gap:6px;">
                  <span class="pulse-dot" style="color:var(--success);"></span> Operational
                </div>
              </div>
            </div>
          </div>

          <!-- Recent Check-ins -->
          <div class="card" style="display:flex;flex-direction:column;max-height:560px;">
            <div class="card-header">
              <div>
                <div class="card-title">Recent Check-ins</div>
                <div class="card-subtitle">Auto-updating every 2 seconds</div>
              </div>
              <span class="badge badge-accent" id="feed-count">0 today</span>
            </div>
            <div style="flex:1;overflow-y:auto;padding:12px 20px;" id="live-feed">
              <div class="empty-state"><div class="empty-state-icon">👁</div><div class="empty-state-title">Waiting for detections</div></div>
            </div>
          </div>

        </div>

        <!-- Detailed Table Below Camera -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Today's Detailed Attendance</div>
              <div class="card-subtitle">Full details of all students scanned today</div>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No.</th>
                  <th>Department</th>
                  <th>Check-in Time</th>
                </tr>
              </thead>
              <tbody id="detailed-table-body">
                <tr><td colspan="4" style="text-align:center;color:var(--text-faint);padding:30px;">Waiting for first scan...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>`;
  },

  async mount() {
    this._syncStatus();
    this._clockInterval = setInterval(()=>{const el=document.getElementById('cam-time');if(el)el.textContent=new Date().toLocaleTimeString();},1000);
    
    // Fetch master roster to display roll and dept in the details table
    try {
      const r = await (await fetch('/students')).json();
      if(Array.isArray(r)) this._roster = r;
    } catch(e) {}

    this._poll();
    this._pollInterval = setInterval(()=>this._poll(),2000);
  },

  unmount() {
    clearInterval(this._clockInterval);
    clearInterval(this._pollInterval);
    clearTimeout(this._detectionTimer);
  },

  async _toggleCamera(start) {
    const img=document.getElementById('camera-stream');
    const overlay=document.getElementById('cam-paused-overlay');
    if(!start){if(img)img.src='';if(overlay)overlay.style.display='flex';}
    else{if(overlay)overlay.style.display='none';if(img)img.src='/video';}
    try{await fetch(start?'/start':'/stop',{method:'POST'});}catch(e){}
    this._cameraActive=start;
    this._applyButtonState();
    App.showToast(start?'▶ Camera started':'■ Camera stopped',start?'success':'error');
  },

  async _syncStatus() {
    try{
      const data=await(await fetch('/camera_status')).json();
      this._cameraActive=data.active;
      this._applyButtonState();
      const img=document.getElementById('camera-stream');
      const overlay=document.getElementById('cam-paused-overlay');
      if(!this._cameraActive){if(img)img.src='';if(overlay)overlay.style.display='flex';}
      else{if(overlay)overlay.style.display='none';if(img&&!img.src.includes('/video'))img.src='/video';}
    }catch(e){}
  },

  _applyButtonState() {
    const s=document.getElementById('btn-start-camera');
    const t=document.getElementById('btn-stop-camera');
    const txt=document.getElementById('cam-status-txt');
    if(s){s.disabled=this._cameraActive;s.style.opacity=this._cameraActive?'0.4':'1';}
    if(t){t.disabled=!this._cameraActive;t.style.opacity=this._cameraActive?'1':'0.4';}
    if(txt) txt.textContent=this._cameraActive?'Camera Active':'Camera Paused';
  },

  async _poll() {
    try{
      const data=await(await fetch('/attendance')).json();
      if(!Array.isArray(data)) return;
      const today=new Date().toISOString().slice(0,10);
      const todayData=data.filter(r=>r.date===today);
      document.getElementById('live-total').textContent=todayData.length;
      
      // Get unique check-ins (keep first or last, here keeping first appearance logic)
      const uniqueMap = new Map();
      todayData.forEach(r => {
        if(!uniqueMap.has(r.name)) uniqueMap.set(r.name, r);
      });
      const uniqueRecords = Array.from(uniqueMap.values());

      document.getElementById('live-unique').textContent=uniqueMap.size;
      document.getElementById('feed-count').textContent=`${todayData.length} total scans`;
      
      todayData.forEach(r=>{
        if(!this._knownNames.has(r.name)){
          this._knownNames.add(r.name);
          this._showDetected(r.name);
          App.showToast(`✓ ${r.name} checked in`,'success');
        }
      });
      this._renderFeed(todayData);
      this._renderDetailedTable(uniqueRecords);
    }catch(e){}
  },

  _renderFeed(records) {
    const el=document.getElementById('live-feed'); if(!el) return;
    if(!records.length){el.innerHTML=`<div class="empty-state"><div class="empty-state-icon">👁</div><div class="empty-state-title">Waiting for detections</div></div>`;return;}
    el.innerHTML=[...records].reverse().map(r=>`
      <div class="feed-item">
        <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${this._color(r.name)});">${r.name.charAt(0).toUpperCase()}</div>
        <div class="feed-info"><div class="feed-name">${this._esc(r.name)}</div><div class="feed-date">${r.date}</div></div>
        <div class="feed-time">${r.time}</div>
      </div>`).join('');
  },

  _renderDetailedTable(uniqueRecords) {
    const el = document.getElementById('detailed-table-body');
    if(!el) return;

    if(!uniqueRecords.length){
      el.innerHTML=`<tr><td colspan="4" style="text-align:center;color:var(--text-faint);padding:30px;">Waiting for first scan today...</td></tr>`;
      return;
    }

    el.innerHTML = uniqueRecords.sort((a,b)=>b.time.localeCompare(a.time)).map(r => {
      // Find details from master roster
      const student = this._roster.find(s => s.name.toLowerCase() === r.name.toLowerCase());
      const roll = student ? student.roll : '—';
      const dept = student ? student.department : '—';
      
      const ini = r.name.charAt(0).toUpperCase();
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="avatar avatar-sm" style="background:linear-gradient(135deg,${this._color(r.name)});">${ini}</div>
              <div style="font-weight:600; font-size:13.5px;">${this._esc(r.name)}</div>
            </div>
          </td>
          <td style="font-family:'JetBrains Mono',monospace; font-size:12px; color:var(--text-muted);">${this._esc(roll)}</td>
          <td style="font-size:12px; color:var(--text-muted);">${this._esc(dept)}</td>
          <td><span class="badge badge-accent" style="font-family:'JetBrains Mono',monospace;">${r.time}</span></td>
        </tr>`;
    }).join('');
  },

  _showDetected(name) {
    const el=document.getElementById('detection-success');
    const ne=document.getElementById('success-name');
    if(!el||!ne) return;
    ne.textContent=`✓ ${name} Marked Present`;
    el.classList.add('show');
    clearTimeout(this._detectionTimer);
    this._detectionTimer=setTimeout(()=>el.classList.remove('show'),2500);
  },

  _color(n){const c=['#7C3AED','#A78BFA','#059669','#34D399','#0891B2','#67E8F9','#D97706','#FCD34D','#DC2626','#F87171'];let h=0;for(let x of n)h=(h*31+x.charCodeAt(0))&0xfffffff;return c[h%c.length];},
  _esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
};

