const AUTH_TOKEN_KEY = 'bam_auth_token';
const CURRENT_USER_KEY = 'bam_current_user';
 
// --- Tab switching ---
function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', (tab === 'login' ? i === 0 : i === 1));
  });
  document.getElementById('loginForm').classList.toggle('active', tab === 'login');
  document.getElementById('signupForm').classList.toggle('active', tab === 'signup');
}
 
// --- Toggle password visibility ---
function togglePassword(id, btn) {
  const input = document.getElementById(id);
  const isPass = input.type === 'password';
  input.type = isPass ? 'text' : 'password';
  btn.innerHTML = isPass ? '<i class="fa fa-eye-slash"></i>' : '<i class="fa fa-eye"></i>';
}
 
// --- Show message ---
function showMsg(id, msg, type) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = 'auth-msg ' + type;
}
 
// --- Generic API helper ---
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
 
  let data = {};
  try {
    data = await response.json();
  } catch (_) {
    data = {};
  }
 
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
 
  return data;
}
 
// --- Sign Up ---
async function handleSignup(e) {
  e.preventDefault();
 
  const first      = document.getElementById('firstName').value.trim();
  const last       = document.getElementById('lastName').value.trim();
  const email      = document.getElementById('signupEmail').value.trim().toLowerCase();
  const phone      = document.getElementById('signupPhone').value.trim();
  const city       = document.getElementById('signupCity').value.trim();
  const pass       = document.getElementById('signupPassword').value;
  const confirm    = document.getElementById('confirmPassword').value;
  const newsletter = document.getElementById('newsletter').checked;
 
  if (pass !== confirm) {
    showMsg('signupMsg', '❌ Passwords do not match.', 'error');
    return;
  }
 
  try {
    console.log('[DEBUG] Calling /api/auth/signup with:', { firstName: first, lastName: last, email });
 
    const data = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ firstName: first, lastName: last, email, phone, city, password: pass, newsletter })
    });
 
    console.log('[DEBUG] Signup response:', data);
 
    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(data.user));
 
    showMsg('signupMsg', '✅ Account created successfully! Logging you in...', 'success');
    setTimeout(() => showDashboard(data.user, '🎉 Welcome to Bedsheets and More!'), 900);
  } catch (err) {
    console.error('[DEBUG] Signup error:', err);
    showMsg('signupMsg', `❌ ${err.message}`, 'error');
  }
}
 
// --- Login ---
async function handleLogin(e) {
  e.preventDefault();
 
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass  = document.getElementById('loginPassword').value;
 
  try {
    console.log('[DEBUG] Calling /api/auth/login with:', { email });
 
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass })
    });
 
    console.log('[DEBUG] Login response:', data);
 
    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(data.user));
 
    showMsg('loginMsg', '✅ Login successful! Loading your account...', 'success');
    setTimeout(() => showDashboard(data.user, '👋 Welcome back, ' + data.user.firstName + '!'), 800);
  } catch (err) {
    console.error('[DEBUG] Login error:', err);
    showMsg('loginMsg', `❌ ${err.message}`, 'error');
  }
}
 
// --- Show dashboard ---
function showDashboard(user, welcomeMsg) {
  document.getElementById('authTabs').style.display = 'none';
  document.getElementById('loginForm').classList.remove('active');
  document.getElementById('signupForm').classList.remove('active');
 
  const dashboard = document.getElementById('dashboard');
  if (!dashboard) return;
 
  dashboard.classList.add('active');
  dashboard.innerHTML = `
    <div class="dashboard-welcome">${welcomeMsg}</div>
    <div class="dashboard-details">
      <div class="detail-item"><label>Name</label><span>${user.firstName} ${user.lastName}</span></div>
      <div class="detail-item"><label>Email</label><span>${user.email}</span></div>
      <div class="detail-item"><label>Phone</label><span>${user.phone || '—'}</span></div>
      <div class="detail-item"><label>City</label><span>${user.city || '—'}</span></div>
      <div class="detail-item"><label>Member Since</label><span>${user.joinedDate}</span></div>
    </div>
    <button onclick="handleLogout()" class="logout-btn">Logout</button>
  `;
}
 
// --- Logout ---
function handleLogout() {
  localStorage.removeItem(CURRENT_USER_KEY);
  localStorage.removeItem(AUTH_TOKEN_KEY);
 
  document.getElementById('authTabs').style.display = 'flex';
  document.getElementById('dashboard').classList.remove('active');
  switchTab('login');
}
 
// --- Auto-login if token exists ---
window.addEventListener('DOMContentLoaded', async () => {
  const token   = localStorage.getItem(AUTH_TOKEN_KEY);
  const current = localStorage.getItem(CURRENT_USER_KEY);
 
  if (!token) return;
 
  try {
    const data = await apiRequest('/api/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
 
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(data.user));
    showDashboard(data.user, '👋 Welcome back, ' + data.user.firstName + '!');
  } catch (_) {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(CURRENT_USER_KEY);
    if (current) {
      showMsg('loginMsg', 'Session expired. Please login again.', 'error');
    }
  }
});