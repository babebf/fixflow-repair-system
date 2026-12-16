(function () {
  var tickets = [
    { id: 'FX-1024', title: '3F 會議室投影機無法開機', location: '3F・會議室 A', reporter: '王大明', priority: 'high', status: 'in_progress', time: '10 分鐘前', icon: '▣' },
    { id: 'FX-1023', title: '茶水間飲水機漏水', location: '2F・茶水間', reporter: '陳怡君', priority: 'urgent', status: 'pending', time: '35 分鐘前', icon: '♧' },
    { id: 'FX-1022', title: '辦公區 A 冷氣異音', location: '5F・辦公區 A', reporter: '林小安', priority: 'medium', status: 'pending', time: '1 小時前', icon: '❄' },
    { id: 'FX-1021', title: '影印機卡紙', location: '1F・行政櫃台', reporter: '張雅婷', priority: 'low', status: 'resolved', time: '昨天', icon: '▤' },
    { id: 'FX-1020', title: '門禁感應器失效', location: 'B1・停車場入口', reporter: '李承翰', priority: 'high', status: 'resolved', time: '昨天', icon: '⌁' }
  ];
  var statusText = { pending: '待處理', in_progress: '處理中', resolved: '已完成' };
  var priorityText = { low: '低', medium: '一般', high: '高', urgent: '緊急' };
  var adminLoggedIn = false;
  var supabaseClient = null;
  var supabaseAccessToken = window.localStorage.getItem('fixflow-access-token') || null;
  var currentUser = null;
  var currentProfile = null;
  var usingLiveTickets = false;
  var $ = function (selector) { return document.querySelector(selector); };
  var dashboard = $('#appContent').innerHTML;

  function dialog(id) { var el = document.getElementById(id); if (el && !el.open) el.showModal(); }
  function closeDialog(id) { var el = document.getElementById(id); if (el && el.open) el.close('cancel'); }
  function info(title, message) { $('#infoTitle').textContent = title; $('#infoMessage').textContent = message; dialog('infoDialog'); }
  function toast(message) { var old = $('.toast'); if (old) old.remove(); var el = document.createElement('div'); el.className = 'toast'; el.textContent = message; document.body.appendChild(el); window.setTimeout(function () { if (el.parentNode) el.remove(); }, 2800); }
  function hasSupabase() { return !!(window.FIXFLOW_CONFIG && window.FIXFLOW_CONFIG.url && window.FIXFLOW_CONFIG.anonKey && window.FIXFLOW_CONFIG.anonKey.indexOf('your-') !== 0); }
  function apiHeaders(token) { return { apikey: window.FIXFLOW_CONFIG.anonKey, Authorization: 'Bearer ' + (token || supabaseAccessToken || window.FIXFLOW_CONFIG.anonKey), 'Content-Type': 'application/json' }; }
  async function supabaseUser() { if (!supabaseAccessToken) return null; var response = await fetch(window.FIXFLOW_CONFIG.url + '/auth/v1/user', { headers: apiHeaders() }); if (!response.ok) return null; return response.json(); }
  function identityName() { return (currentProfile && currentProfile.full_name) || (currentUser && currentUser.email ? currentUser.email.split('@')[0] : '尚未登入'); }
  function identityEmail() { return (currentUser && currentUser.email) || '請先登入 Supabase 帳號'; }
  function identityRole() { return currentProfile && currentProfile.role === 'admin' ? '管理員' : currentProfile && currentProfile.role === 'technician' ? '維修人員' : '一般使用者'; }
  function updateIdentityUI() {
    var name = identityName();
    var role = adminLoggedIn ? identityRole() : '未登入';
    var profile = $('#profileBtn');
    if (profile) { profile.querySelector('.avatar').textContent = name.charAt(0).toUpperCase(); profile.querySelector('strong').textContent = name; profile.querySelector('small').textContent = role; }
    var topAvatar = $('#topProfileBtn'); if (topAvatar) topAvatar.textContent = name.charAt(0).toUpperCase();
    var loginButton = $('#adminLoginBtn'); if (loginButton) loginButton.textContent = adminLoggedIn ? '✓ 已登入' : '🔐 管理者登入';
  }
  async function syncSession() {
    if (!hasSupabase()) { updateIdentityUI(); return; }
    currentUser = await supabaseUser();
    if (!currentUser) { adminLoggedIn = false; currentProfile = null; usingLiveTickets = false; updateIdentityUI(); render(); return; }
    var profileResponse = await fetch(window.FIXFLOW_CONFIG.url + '/rest/v1/profiles?select=full_name,role&id=eq.' + encodeURIComponent(currentUser.id), { headers: apiHeaders() });
    var profileRows = profileResponse.ok ? await profileResponse.json() : [];
    currentProfile = profileRows[0] || null;
    adminLoggedIn = !!(currentProfile && (currentProfile.role === 'admin' || currentProfile.role === 'technician'));
    updateIdentityUI();
    await loadTickets();
  }
  async function loadTickets() {
    if (!currentUser) return;
    var query = '?select=id,ticket_no,title,description,location,priority,status,created_at,updated_at,resolved_at,reporter:profiles!tickets_reporter_id_fkey(full_name),assignee:profiles!tickets_assignee_id_fkey(full_name)&order=created_at.desc';
    var response = await fetch(window.FIXFLOW_CONFIG.url + '/rest/v1/tickets' + query, { headers: apiHeaders() });
    if (!response.ok) throw new Error('無法讀取 tickets 資料表（HTTP ' + response.status + '）');
    var rows = await response.json();
    tickets = rows.map(function (ticket) {
      return {
        id: ticket.ticket_no ? 'FX-' + ticket.ticket_no : ticket.id,
        dbId: ticket.id,
        title: ticket.title,
        description: ticket.description || '',
        location: ticket.location,
        reporter: ticket.reporter && ticket.reporter.full_name || '未指定',
        priority: ticket.priority,
        status: ticket.status,
        time: new Date(ticket.updated_at || ticket.created_at).toLocaleString('zh-TW'),
        icon: '✦'
      };
    });
    usingLiveTickets = true;
    render();
  }
  async function initSupabase() {
    if (!hasSupabase()) return;
    try {
      await syncSession();
    } catch (error) { console.warn('Supabase 初始化失敗', error); updateIdentityUI(); info('資料庫連線提醒', error.message); }
  }
  function row(t) { return '<tr><td><div class="ticket-title"><span class="ticket-symbol">' + t.icon + '</span><div><div>' + t.title + '</div><small style="color:#a0aab0;font-weight:400">' + t.id + '</small></div></div></td><td>' + t.location + '</td><td><div class="person"><span class="mini-avatar">' + t.reporter.charAt(0) + '</span>' + t.reporter + '</div></td><td><span class="priority ' + t.priority + '">' + priorityText[t.priority] + '</span></td><td><span class="pill ' + t.status + '">' + statusText[t.status] + '</span></td><td>' + t.time + '</td><td><button class="row-menu" data-id="' + t.id + '" type="button">•••</button></td></tr>'; }
  function render() { var body = $('#ticketRows'); if (!body) return; var query = ($('#searchInput').value || '').toLowerCase(); var filter = $('#statusFilter').value; var shown = tickets.filter(function (t) { return (filter === 'all' || t.status === filter) && (t.title + t.location + t.reporter).toLowerCase().indexOf(query) >= 0; }); body.innerHTML = shown.map(row).join(''); $('#emptyState').hidden = shown.length > 0; $('#pendingCount').textContent = tickets.filter(function (t) { return t.status === 'pending'; }).length; $('#progressCount').textContent = tickets.filter(function (t) { return t.status === 'in_progress'; }).length; $('#doneCount').textContent = tickets.filter(function (t) { return t.status === 'resolved'; }).length; }
  function loginRequired(view) { if (!adminLoggedIn) { dialog('authDialog'); return true; } return false; }
  function settingsView() {
    return '<div class="view-heading"><div><p class="eyebrow">ADMIN SETTINGS</p><h1>帳號與權限</h1><p class="subheading">管理自己的登入資料，並邀請其他成員使用管理者功能。</p></div><button class="primary-btn" data-action="back-dashboard" type="button">回到報修總覽</button></div>' +
      '<div class="settings-layout"><nav class="settings-nav"><button class="setting-tab active" type="button">個人帳號</button><button class="setting-tab" type="button" data-action="members-tab">管理成員</button><button class="setting-tab" type="button">通知設定</button></nav>' +
      '<section class="settings-card" id="accountSettings"><h2>目前登入帳號</h2><p>' + (currentUser ? '目前帳號已連接 Supabase Auth。' : '尚未登入 Supabase 帳號。') + '</p><div class="profile-large"><div class="large-avatar">' + identityName().charAt(0).toUpperCase() + '</div><div><b>' + identityName() + '</b><small>' + identityRole() + ' · ' + identityEmail() + '</small></div></div><label>登入 Email<input id="accountEmail" type="email" value="' + identityEmail() + '" readonly></label><div class="form-row"><label>新密碼<input id="accountPassword" type="password" placeholder="請於 Supabase 修改密碼"></label><label>確認新密碼<input id="accountPasswordConfirm" type="password" placeholder="請於 Supabase 修改密碼"></label></div><div class="modal-actions"><button class="secondary-btn" type="button" data-action="cancel-settings">取消</button><button class="primary-btn" type="button" data-action="save-account">儲存帳號設定</button></div></section></div>';
  }
  function membersView() {
    return '<div class="view-heading"><div><p class="eyebrow">TEAM ACCESS</p><h1>管理成員</h1><p class="subheading">新增成員並指定登入權限。</p></div><button class="primary-btn" data-action="back-dashboard" type="button">回到報修總覽</button></div><section class="settings-card members-card"><div class="panel-head compact-head"><div><h2>團隊成員</h2><p>成員角色來自 Supabase profiles 資料表。</p></div><button class="primary-btn" type="button" data-action="add-member">＋ 新增管理者</button></div><div class="member-list"><div class="member-row"><span class="large-avatar">' + identityName().charAt(0).toUpperCase() + '</span><div><b>' + identityName() + '</b><small>' + identityEmail() + '</small></div><span class="role-badge ' + (currentProfile && currentProfile.role === 'technician' ? 'technician' : 'admin') + '">' + identityRole() + '</span><button class="text-action" type="button" data-action="edit-member">編輯</button></div></div></section>';
  }
  function showView(view) {
    if ((view === 'admin' || view === 'technician') && loginRequired(view)) return;
    document.querySelectorAll('.nav-item').forEach(function (item) { item.classList.toggle('active', item.dataset.view === view); });
    if (view === 'dashboard') { $('#appContent').innerHTML = dashboard; render(); bindDashboard(); return; }
    if (view === 'settings') { $('#appContent').innerHTML = settingsView(); bindSettings(); return; }
    var title = view === 'admin' ? '管理後台' : view === 'technician' ? '維修工作台' : view === 'completed' ? '已完成報修' : '我的報修';
    var message = view === 'admin' ? '管理者登入成功。團隊成員、報修分類與服務位置都可以在這裡管理。' : view === 'technician' ? '維修工作台已開啟，可查看待接手與處理中的任務。' : view === 'settings' ? '系統設定已開啟，點選設定頁籤即可切換內容。' : view === 'completed' ? '這裡可以查看已完成的報修紀錄。' : '這裡可以查看你提出的報修單。';
    $('#appContent').innerHTML = '<div class="view-heading"><div><p class="eyebrow">FIXFLOW</p><h1>' + title + '</h1><p class="subheading">' + message + '</p></div><button class="primary-btn" data-action="back-dashboard" type="button">回到報修總覽</button></div><section class="ticket-panel"><div class="panel-head"><div><h2>目前狀態</h2><p>所有操作都可以關閉或取消，不會誤送出資料。</p></div></div><div class="empty">功能介面已準備完成，後續可接入 Supabase 真實資料。</div></section>';
  }
  function bindSettings() {
    document.querySelector('[data-action="members-tab"]').addEventListener('click', function () { $('#appContent').innerHTML = membersView(); });
  }
  function bindDashboard() { $('#newTicketBtn').addEventListener('click', function () { dialog('ticketDialog'); }); $('#searchInput').addEventListener('input', render); $('#statusFilter').addEventListener('change', render); }
  document.querySelectorAll('.nav-item[data-view]').forEach(function (item) { item.addEventListener('click', function () { showView(item.dataset.view); }); });
  $('#newTicketBtn').addEventListener('click', function () { dialog('ticketDialog'); }); $('#searchInput').addEventListener('input', render); $('#statusFilter').addEventListener('change', render);
  $('#adminLoginBtn').addEventListener('click', function () { if (adminLoggedIn) info(identityName() + '｜' + identityRole(), '目前已透過 Supabase Auth 登入。'); else dialog('authDialog'); });
  $('#profileBtn').addEventListener('click', function () { if (adminLoggedIn) info(identityName() + '｜' + identityRole(), identityEmail()); else dialog('authDialog'); }); $('#topProfileBtn').addEventListener('click', function () { $('#profileBtn').click(); });
  $('#helpBtn').addEventListener('click', function () { info('使用指南', '點選左側導覽切換工作區；新增報修可隨時按取消，報修列的 ⋯ 可查看詳情。'); }); $('#notificationBtn').addEventListener('click', function () { info('通知中心', '目前有 2 則更新：FX-1024 已被接手，FX-1021 已完成。'); });
  $('#ticketForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    if (event.submitter && event.submitter.value === 'cancel') { closeDialog('ticketDialog'); return; }
    if (!currentUser) { closeDialog('ticketDialog'); dialog('authDialog'); info('需要登入', '請先使用 Supabase Auth 登入，才能建立報修單。'); return; }
    var form = new FormData(event.target);
    var response = await fetch(window.FIXFLOW_CONFIG.url + '/rest/v1/tickets', {
      method: 'POST', headers: Object.assign({}, apiHeaders(), { Prefer: 'return=representation' }),
      body: JSON.stringify({ title: form.get('title'), location: form.get('location'), description: form.get('description'), priority: form.get('priority'), reporter_id: currentUser.id })
    });
    if (!response.ok) { var error = await response.json().catch(function () { return {}; }); info('建立失敗', error.message || '無法新增報修單，請確認登入狀態與資料庫權限。'); return; }
    event.target.reset(); closeDialog('ticketDialog'); await loadTickets(); toast('報修單已寫入 Supabase'); showView('dashboard');
  });
  $('#authForm').addEventListener('submit', async function (event) { event.preventDefault(); if (event.submitter && event.submitter.value === 'cancel') { closeDialog('authDialog'); return; } var form = new FormData(event.target); var email = form.get('email'); var password = form.get('password'); if (hasSupabase()) { var response = await fetch(window.FIXFLOW_CONFIG.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: apiHeaders(), body: JSON.stringify({ email: email, password: password }) }); var result = response.ok ? await response.json() : { error_description: '請確認 Email 與密碼。' }; if (!response.ok || !result.access_token) { info('登入失敗', result.error_description || '請確認 Email 與密碼。'); return; } supabaseAccessToken = result.access_token; window.localStorage.setItem('fixflow-access-token', supabaseAccessToken); await syncSession(); if (!adminLoggedIn) { supabaseAccessToken = null; window.localStorage.removeItem('fixflow-access-token'); info('權限不足', '此帳號目前不是管理員或維修人員，請由管理員設定角色後再登入。'); return; } event.target.reset(); closeDialog('authDialog'); toast('Supabase 管理者登入成功'); showView('admin'); } else { info('無法連線', '目前未設定 Supabase，請先完成後端設定。'); } });
  $('#ticketRows').addEventListener('click', function (event) { var button = event.target.closest('[data-id]'); if (!button) return; var ticket = tickets.find(function (t) { return t.id === button.dataset.id; }); if (ticket) { $('#detailTitle').textContent = ticket.title; dialog('detailDialog'); } });
  $('#detailCloseBtn').addEventListener('click', function () { closeDialog('detailDialog'); });
  document.addEventListener('click', function (event) { var close = event.target.closest('[data-close-dialog]'); if (close) closeDialog(close.dataset.closeDialog); if (event.target.closest('#infoCloseBtn') || event.target.closest('#infoOkBtn')) closeDialog('infoDialog'); if (event.target.closest('[data-action="back-dashboard"]')) showView('dashboard'); if (event.target.closest('[data-action="cancel-settings"]')) showView('dashboard'); if (event.target.closest('[data-action="save-account"]')) { toast('帳號設定已暫存（展示模式）'); } if (event.target.closest('[data-action="add-member"]')) { dialog('memberDialog'); } if (event.target.closest('[data-action="edit-member"]')) { dialog('memberDialog'); } if (event.target.closest('.filter-btn')) { $('#statusFilter').focus(); toast('請選擇要查看的報修狀態'); } });
  $('#memberForm').addEventListener('submit', function (event) { event.preventDefault(); if (event.submitter && event.submitter.value === 'cancel') { closeDialog('memberDialog'); return; } var form = new FormData(event.target); var email = form.get('email'); var role = form.get('role') === 'admin' ? '管理員' : '維修人員'; event.target.reset(); closeDialog('memberDialog'); info('權限設定已儲存', email + ' 已標記為「' + role + '」。若該 Email 尚未存在 Supabase Auth，請先到 Supabase Authentication → Users 建立帳號。'); });
  ['detailDialog', 'ticketDialog', 'authDialog', 'infoDialog', 'memberDialog'].forEach(function (id) { var el = $('#' + id); el.addEventListener('click', function (event) { if (event.target === el) el.close('cancel'); }); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') document.querySelectorAll('dialog[open]').forEach(function (el) { el.close('cancel'); }); });
  render();
  initSupabase();
}());
