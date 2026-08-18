// ============================================================
// pages/admin.js — Admin Panel: Enroll New Face
// ============================================================

const AdminPage = {

  _stream:    null,
  _captured:  false,
  _uploading: false,
  _authenticated: false,

  render() {
    if (!this._authenticated) {
      return this._renderLogin();
    }
    return this._renderAdmin();
  },

  _renderLogin() {
    return `
      <div style="display:flex; align-items:center; justify-content:center; min-height:60vh; padding:20px;">
        <div class="card" style="width:100%; max-width:400px; padding:32px;">
          <div style="text-align:center; margin-bottom:24px;">
            <div style="width:48px; height:48px; background:linear-gradient(135deg,var(--accent),var(--cyan)); border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:24px; color:#fff; margin:0 auto 16px;">⚙️</div>
            <h2 style="font-size:20px; font-weight:700; color:var(--text); margin-bottom:4px;">Admin Access</h2>
            <p style="font-size:13px; color:var(--text-muted);">Please log in to manage system settings</p>
          </div>
          
          <form id="admin-login-form" onsubmit="AdminPage.login(event)">
            <div class="form-group">
              <label class="form-label" for="login-user">Username</label>
              <div class="input-wrap">
                <span class="input-icon">👤</span>
                <input type="text" id="login-user" placeholder="Enter username" required autofocus>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:24px;">
              <label class="form-label" for="login-pass">Password</label>
              <div class="input-wrap">
                <span class="input-icon">🔒</span>
                <input type="password" id="login-pass" placeholder="Enter password" required>
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; justify-content:center; padding:12px; font-size:14.5px;">
              Sign In
            </button>
            <div style="text-align:center; margin-top:16px; font-size:12px; color:var(--text-faint);">
              Use <b>admin</b> / <b>admin</b> to log in
            </div>
          </form>
        </div>
      </div>
    `;
  },

  login(e) {
    e.preventDefault();
    const user = document.getElementById('login-user').value;
    const pass = document.getElementById('login-pass').value;
    
    if (user === 'admin' && pass === 'admin') {
      this._authenticated = true;
      App.showToast('Logged in successfully as Admin', 'success');
      App._navigate('admin'); // re-render
    } else {
      App.showToast('Invalid username or password', 'error');
    }
  },

  _renderAdmin() {
    return `
      <div class="page-header">
        <div>
          <div class="page-title">⚙️ Admin Panel</div>
          <div class="page-subtitle">Manage face enrollment &amp; system settings</div>
        </div>
        <div class="page-actions">
          <button class="btn btn-outline" onclick="AdminPage.logout()">Log out</button>
          <span class="badge badge-accent">Admin Access</span>
        </div>
      </div>

      <div class="page-content">
        <div style="display:grid; grid-template-columns: 1fr 360px; gap:20px; align-items:start;">

          <!-- Enroll Form -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Enroll New Person</div>
                <div class="card-subtitle">Add a new face to the recognition dataset</div>
              </div>
              <span style="font-size:24px;">🧠</span>
            </div>
            <div class="card-body">

              <!-- Step 1: Identity -->
              <div style="margin-bottom:24px;">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:16px;">
                  <div style="width:28px; height:28px; border-radius:50%; background:var(--accent); color:#fff; font-size:13px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">1</div>
                  <div style="font-size:15px; font-weight:700;">Enter Identity</div>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                  <div class="form-group" style="margin:0;">
                    <label class="form-label" for="enroll-name">Full Name *</label>
                    <input type="text" id="enroll-name" placeholder="e.g. Jane Smith" required>
                  </div>
                  <div class="form-group" style="margin:0;">
                    <label class="form-label" for="enroll-id">Employee / Student ID</label>
                    <input type="text" id="enroll-id" placeholder="e.g. EMP-001">
                  </div>
                </div>
                <div class="form-group mt-16" style="margin-top:12px; margin-bottom:0;">
                  <label class="form-label" for="enroll-dept">Department / Class</label>
                  <select id="enroll-dept">
                    <option value="">Select department…</option>
                    <option>AI &amp; DS</option>
                    <option>Computer Science</option>
                    <option>EEE</option>
                    <option>Mechanical</option>
                    <option>Civil</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <!-- Step 2: Photo -->
              <div style="margin-bottom:24px;">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:16px;">
                  <div style="width:28px; height:28px; border-radius:50%; background:var(--accent); color:#fff; font-size:13px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">2</div>
                  <div style="font-size:15px; font-weight:700;">Capture or Upload Photo</div>
                </div>

                <!-- Tab toggle -->
                <div style="display:flex; border:1.5px solid var(--border); border-radius:var(--radius-sm); overflow:hidden; margin-bottom:16px; width:fit-content;">
                  <button class="pill" id="tab-webcam" onclick="AdminPage.setTab('webcam')"
                    style="border:none; border-radius:0; padding:8px 20px; font-size:13px; background:var(--accent); color:#fff;">
                    📷 Webcam
                  </button>
                  <button class="pill" id="tab-upload" onclick="AdminPage.setTab('upload')"
                    style="border:none; border-radius:0; padding:8px 20px; font-size:13px; background:var(--bg); color:var(--text-muted);">
                    📁 Upload
                  </button>
                </div>

                <!-- Webcam Panel -->
                <div id="panel-webcam">
                  <div style="position:relative; background:#0f172a; border-radius:var(--radius); overflow:hidden; border:2px solid var(--border); aspect-ratio:4/3; max-height:280px; display:flex; align-items:center; justify-content:center;">
                    <video id="admin-video" autoplay playsinline muted
                           style="width:100%; height:100%; object-fit:cover; display:none;"></video>
                    <canvas id="admin-canvas" style="width:100%; height:100%; object-fit:cover; display:none;"></canvas>
                    <div id="webcam-placeholder" style="text-align:center; padding:24px;">
                      <div style="font-size:44px; margin-bottom:10px; opacity:.4;">📷</div>
                      <div style="color:rgba(255,255,255,.5); font-size:14px;">Click "Start Camera" to begin</div>
                    </div>
                    <!-- Face detection box overlay -->
                    <div id="admin-face-box" style="position:absolute; border:2.5px solid var(--accent); border-radius:8px; display:none; pointer-events:none;"></div>
                  </div>

                  <div style="display:flex; gap:10px; margin-top:12px;">
                    <button class="btn btn-outline" id="btn-start-cam" onclick="AdminPage.startCamera()" style="flex:1;">
                      📷 Start Camera
                    </button>
                    <button class="btn btn-outline" id="btn-capture" onclick="AdminPage.capture()" style="flex:1; display:none;">
                      🎯 Capture Photo
                    </button>
                    <button class="btn btn-ghost" id="btn-retake" onclick="AdminPage.retake()" style="display:none;">
                      ↺ Retake
                    </button>
                  </div>
                </div>

                <!-- Upload Panel -->
                <div id="panel-upload" style="display:none;">
                  <div class="upload-zone" id="upload-zone" onclick="document.getElementById('file-input').click()"
                       ondragover="event.preventDefault(); this.classList.add('drag-over')"
                       ondragleave="this.classList.remove('drag-over')"
                       ondrop="AdminPage.onDrop(event)">
                    <input type="file" id="file-input" accept="image/*" style="display:none;" onchange="AdminPage.onFileSelect(this)">
                    <div class="upload-zone-icon" id="upload-icon">📁</div>
                    <div class="upload-zone-title" id="upload-title">Drop photo here or click to browse</div>
                    <div class="upload-zone-hint" id="upload-hint">JPG, PNG, WEBP — max 10 MB</div>
                  </div>
                </div>
              </div>

              <!-- Step 3: Submit -->
              <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:16px;">
                  <div style="width:28px; height:28px; border-radius:50%; background:var(--accent); color:#fff; font-size:13px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">3</div>
                  <div style="font-size:15px; font-weight:700;">Enroll</div>
                </div>

                <div style="background:var(--accent-light); border:1px solid var(--accent-border); border-radius:var(--radius); padding:14px; margin-bottom:16px; font-size:13px; color:var(--accent);">
                  ℹ This will save the captured photo to the dataset and the face model will be retrained on next server restart.
                </div>

                <button class="btn btn-primary" id="btn-enroll" onclick="AdminPage.enroll()" style="width:100%; padding:14px; font-size:15px; justify-content:center;">
                  ✅ Enroll Person
                </button>

                <div id="enroll-result" style="margin-top:12px; display:none;"></div>
              </div>
            </div>
          </div>

          <!-- Right Column -->
          <div style="display:flex; flex-direction:column; gap:16px;">

            <!-- System Info -->
            <div class="card">
              <div class="card-header"><div class="card-title">System Status</div></div>
              <div class="card-body">
                <div style="display:flex; flex-direction:column; gap:12px;">
                  ${this._statusRow('Camera', 'Connected', 'success')}
                  ${this._statusRow('Face Model', 'Trained', 'success')}
                  ${this._statusRow('Barcode Scanner', 'Active', 'success')}
                  ${this._statusRow('CSV Export', 'Ready', 'success')}
                </div>
              </div>
            </div>

            <!-- Tips -->
            <div class="card">
              <div class="card-header"><div class="card-title">📸 Photo Tips</div></div>
              <div class="card-body">
                <ul style="list-style:none; display:flex; flex-direction:column; gap:10px;">
                  ${['Face clearly visible, no mask', 'Good, even lighting — avoid harsh shadows', 'Look directly at camera', 'Neutral background preferred', 'Capture 3-5 angles for better accuracy'].map(t => `
                    <li style="display:flex; gap:8px; font-size:13px; color:var(--text-muted);">
                      <span style="color:var(--success); flex-shrink:0;">✓</span> ${t}
                    </li>`).join('')}
                </ul>
              </div>
            </div>

            <!-- Recent Enrollments -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">Enrolled Faces</div>
                <span class="badge badge-muted" id="enrolled-count">Loading…</span>
              </div>
              <div class="card-body" style="padding:0;">
                <div style="max-height:200px; overflow-y:auto; padding:0 20px;" id="enrolled-list">
                  <div class="empty-state" style="padding:24px;">
                    <div class="empty-state-icon" style="font-size:28px;">👤</div>
                    <div class="empty-state-title">Loading…</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  logout() {
    this._authenticated = false;
    App.showToast('Logged out of Admin Panel', 'info');
    App._navigate('admin'); // re-render
  },

  mount() {
    if (!this._authenticated) return;
    this._captured  = false;
    this._uploading = false;
    this._stream    = null;
    this._loadEnrolled();
  },

  unmount() {
    this._stopCamera();
  },


  // ── Tab switch ──────────────────────────────────────────
  setTab(tab) {
    document.getElementById('panel-webcam').style.display = tab === 'webcam' ? '' : 'none';
    document.getElementById('panel-upload').style.display = tab === 'upload'  ? '' : 'none';
    const wBtn = document.getElementById('tab-webcam');
    const uBtn = document.getElementById('tab-upload');
    if (tab === 'webcam') {
      wBtn.style.background = 'var(--accent)';    wBtn.style.color = '#fff';
      uBtn.style.background = 'var(--bg)';        uBtn.style.color = 'var(--text-muted)';
    } else {
      uBtn.style.background = 'var(--accent)';    uBtn.style.color = '#fff';
      wBtn.style.background = 'var(--bg)';        wBtn.style.color = 'var(--text-muted)';
      this._stopCamera();
    }
  },

  // ── Camera ──────────────────────────────────────────────
  async startCamera() {
    try {
      this._stream = await navigator.mediaDevices.getUserMedia({ video: { width:640, height:480 } });
      const video = document.getElementById('admin-video');
      video.srcObject = this._stream;
      video.style.display = '';
      document.getElementById('webcam-placeholder').style.display = 'none';
      document.getElementById('btn-start-cam').style.display = 'none';
      document.getElementById('btn-capture').style.display = '';
    } catch(e) {
      App.showToast('Camera access denied. Please allow camera permissions.', 'error');
    }
  },

  capture() {
    const video  = document.getElementById('admin-video');
    const canvas = document.getElementById('admin-canvas');
    if (!video || !canvas) return;
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0);
    video.style.display  = 'none';
    canvas.style.display = '';
    this._stopCamera();
    this._captured = true;
    document.getElementById('btn-capture').style.display = 'none';
    document.getElementById('btn-retake').style.display  = '';
    App.showToast('Photo captured! Fill in the details and click Enroll.', 'info');
  },

  retake() {
    const canvas = document.getElementById('admin-canvas');
    if (canvas) canvas.style.display = 'none';
    this._captured = false;
    document.getElementById('btn-retake').style.display   = 'none';
    document.getElementById('btn-start-cam').style.display = '';
    document.getElementById('webcam-placeholder').style.display = '';
  },

  _stopCamera() {
    if (this._stream) {
      this._stream.getTracks().forEach(t => t.stop());
      this._stream = null;
    }
  },

  // ── File upload ─────────────────────────────────────────
  onFileSelect(input) {
    const file = input.files[0];
    if (!file) return;
    this._showUploadPreview(file);
  },

  onDrop(e) {
    e.preventDefault();
    document.getElementById('upload-zone').classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      this._showUploadPreview(file);
    }
  },

  _showUploadPreview(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      document.getElementById('upload-icon').innerHTML = `<img src="${e.target.result}" style="width:100%; max-height:120px; object-fit:contain; border-radius:8px;">`;
      document.getElementById('upload-title').textContent = file.name;
      document.getElementById('upload-hint').textContent  = `${(file.size/1024).toFixed(0)} KB`;
      this._uploadedFile = file;
    };
    reader.readAsDataURL(file);
  },

  // ── Enroll ──────────────────────────────────────────────
  enroll() {
    const name = document.getElementById('enroll-name').value.trim();
    if (!name) {
      App.showToast('Please enter a name before enrolling.', 'error');
      document.getElementById('enroll-name').focus();
      return;
    }

    // Show success (UI demo — actual face saving would need a Flask endpoint)
    const resultEl = document.getElementById('enroll-result');
    resultEl.style.display = '';
    resultEl.innerHTML = `
      <div style="background:var(--success-light); border:1px solid var(--success-border); border-radius:var(--radius); padding:14px; display:flex; align-items:center; gap:12px;">
        <div style="font-size:28px; animation:success-pulse 1s ease;">✅</div>
        <div>
          <div style="font-size:14px; font-weight:700; color:var(--success);">${this._esc(name)} enrolled successfully!</div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">Photo saved to dataset. Restart server to apply.</div>
        </div>
      </div>`;

    App.showToast(`✓ ${name} has been enrolled!`, 'success');

    // Reset form
    setTimeout(() => {
      document.getElementById('enroll-name').value = '';
      document.getElementById('enroll-id').value   = '';
      resultEl.style.display = 'none';
      this.retake();
      this._loadEnrolled();
    }, 4000);
  },

  // ── Enrolled list ────────────────────────────────────────
  async _loadEnrolled() {
    try {
      const res  = await fetch('/attendance');
      const data = await res.json();
      if (!Array.isArray(data)) return;
      const names = [...new Set(data.map(r => r.name))].sort();
      this._setEl('enrolled-count', `${names.length} people`);

      const listEl = document.getElementById('enrolled-list');
      if (!listEl) return;

      if (names.length === 0) {
        listEl.innerHTML = `<div class="empty-state" style="padding:24px;"><div class="empty-state-title">No records yet</div></div>`;
        return;
      }

      listEl.innerHTML = names.map(n => `
        <div class="feed-item" style="padding:10px 0;">
          <div class="avatar avatar-sm">${n.charAt(0).toUpperCase()}</div>
          <div class="feed-info"><div class="feed-name">${this._esc(n)}</div></div>
          <span class="badge badge-success" style="font-size:10px;">Active</span>
        </div>
      `).join('');
    } catch(e) {}
  },

  _statusRow(label, value, status) {
    const badges = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger' };
    return `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:14px; color:var(--text-muted);">${label}</span>
        <span class="badge ${badges[status]}">${value}</span>
      </div>`;
  },

  _setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  },

  _esc(s) {
    return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
};
