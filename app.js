const demoTickets = [
  { id: 'FX-1024', title: '3F 會議室投影機無法開機', location: '3F・會議室 A', reporter: '王大明', initial: '王', priority: 'high', status: 'in_progress', time: '10 分鐘前', icon: '▣' },
  { id: 'FX-1023', title: '茶水間飲水機漏水', location: '2F・茶水間', reporter: '陳怡君', initial: '陳', priority: 'urgent', status: 'pending', time: '35 分鐘前', icon: '♧' },
  { id: 'FX-1022', title: '辦公區 A 冷氣異音', location: '5F・辦公區 A', reporter: '林小安', initial: '林', priority: 'medium', status: 'pending', time: '1 小時前', icon: '❄' },
  { id: 'FX-1021', title: '影印機卡紙', location: '1F・行政櫃台', reporter: '張雅婷', initial: '張', priority: 'low', status: 'resolved', time: '昨天', icon: '▤' },
  { id: 'FX-1020', title: '門禁感應器失效', location: 'B1・停車場入口', reporter: '李承翰', initial: '李', priority: 'high', status: 'resolved', time: '昨天', icon: '⌁' }
];
let tickets = [...demoTickets];
const statusText = { pending: '待處理', in_progress: '處理中', resolved: '已完成' };
const priorityText = { low: '低', medium: '一般', high: '高', urgent: '緊急' };
const $ = (s) => document.querySelector(s);
const supabaseConfig = window.FIXFLOW_CONFIG;
const supabaseClient = supabaseConfig?.url && supabaseConfig?.anonKey && window.supabase
  ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;
async function loadRemoteTickets() {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient.from('tickets').select('*, profiles:reporter_id(full_name)').order('created_at', { ascending: false }).limit(20);
  if (error || !data?.length) return;
  tickets = data.map(t => ({ id: `FX-${t.ticket_no}`, title: t.title, location: t.location, reporter: t.profiles?.full_name || '未知', initial: (t.profiles?.full_name || '?')[0], priority: t.priority, status: t.status, time: new Date(t.updated_at).toLocaleDateString('zh-TW'), icon: '✦' }));
  render();
}
function render() {
  const query = $('#searchInput').value.toLowerCase();
  const filter = $('#statusFilter').value;
  const shown = tickets.filter(t => (filter === 'all' || t.status === filter) && `${t.title}${t.location}${t.reporter}`.toLowerCase().includes(query));
  $('#ticketRows').innerHTML = shown.map(t => `<tr><td><div class="ticket-title"><span class="ticket-symbol">${t.icon}</span><div><div>${t.title}</div><small style="color:#a0aab0;font-weight:400">${t.id}</small></div></div></td><td>${t.location}</td><td><div class="person"><span class="mini-avatar">${t.initial}</span>${t.reporter}</div></td><td><span class="priority ${t.priority}">${priorityText[t.priority]}</span></td><td><span class="pill ${t.status}">${statusText[t.status]}</span></td><td>${t.time}</td><td><button class="row-menu" data-id="${t.id}">•••</button></td></tr>`).join('');
  $('#emptyState').hidden = shown.length > 0;
  $('#pendingCount').textContent = tickets.filter(t => t.status === 'pending').length;
  $('#progressCount').textContent = tickets.filter(t => t.status === 'in_progress').length;
  $('#doneCount').textContent = tickets.filter(t => t.status === 'resolved').length;
}
$('#newTicketBtn').addEventListener('click', () => $('#ticketDialog').showModal());
$('#searchInput').addEventListener('input', render);
$('#statusFilter').addEventListener('change', render);
$('#ticketForm').addEventListener('submit', (e) => { e.preventDefault(); const data = new FormData(e.target); tickets.unshift({ id: `FX-${1025 + tickets.length}`, title: data.get('title'), location: data.get('location'), reporter: '林小安', initial: '林', priority: data.get('priority'), status: 'pending', time: '剛剛', icon: '✦' }); e.target.reset(); $('#ticketDialog').close(); render(); });
$('#ticketRows').addEventListener('click', (e) => { const btn = e.target.closest('[data-id]'); if (!btn) return; const ticket = tickets.find(t => t.id === btn.dataset.id); const next = ticket.status === 'pending' ? 'in_progress' : ticket.status === 'in_progress' ? 'resolved' : 'pending'; ticket.status = next; ticket.time = '剛剛更新'; render(); });
render();
loadRemoteTickets();

// 介面確認階段：使用前端路由切換不同角色工作台，暫不寫入後端。
const dashboardMarkup = $('#appContent').innerHTML;
const viewTemplates = {
  'my-tickets': `<div class="view-heading"><div><p class="eyebrow">MY REQUESTS</p><h1>我的報修</h1><p class="subheading">查看你提出的所有報修與處理進度。</p></div><button class="primary-btn" data-action="new-ticket">＋ 新增報修</button></div><div class="filter-chips"><button class="chip active">全部 3</button><button class="chip">處理中 1</button><button class="chip">待確認 1</button><button class="chip">已完成 1</button></div><section class="ticket-panel"><div class="table-wrap"><table><thead><tr><th>報修單</th><th>位置</th><th>優先級</th><th>狀態</th><th>最後更新</th><th></th></tr></thead><tbody>${tickets.slice(0,3).map(ticketRow).join('')}</tbody></table></div></section>`,
  completed: `<div class="view-heading"><div><p class="eyebrow">HISTORY</p><h1>已完成報修</h1><p class="subheading">共完成 18 件報修，平均處理時間 1.8 天。</p></div><button class="secondary-btn">⇩ 匯出紀錄</button></div><div class="stats-grid compact"><div class="stat-card"><div class="stat-icon green">✓</div><div><span>本月完成</span><strong>18</strong></div></div><div class="stat-card"><div class="stat-icon blue">★</div><div><span>平均評分</span><strong>4.8</strong></div></div><div class="stat-card"><div class="stat-icon orange">◷</div><div><span>平均天數</span><strong>1.8 <small>天</small></strong></div></div></div><section class="ticket-panel"><div class="panel-head"><div><h2>完成紀錄</h2><p>所有已完成的報修案件</p></div><label class="search"><span>⌕</span><input placeholder="搜尋完成紀錄..." /></label></div><div class="table-wrap"><table><thead><tr><th>報修項目</th><th>位置</th><th>完成日期</th><th>處理人員</th><th>評分</th></tr></thead><tbody><tr><td>影印機卡紙</td><td>1F・行政櫃台</td><td>2026/12/01</td><td>周志明</td><td class="rating">★★★★★</td></tr><tr><td>門禁感應器失效</td><td>B1・停車場入口</td><td>2026/12/01</td><td>王大明</td><td class="rating">★★★★☆</td></tr></tbody></table></div></section>`,
  technician: `<div class="view-heading"><div><p class="eyebrow">TECHNICIAN WORKSPACE</p><h1>維修工作台</h1><p class="subheading">今天有 4 個任務需要你的關注。</p></div><button class="secondary-btn">☷ 我的篩選</button></div><div class="kanban"><div class="kanban-col"><div class="kanban-title"><span class="kanban-dot orange-dot"></span>待接手 <b>2</b></div>${tickets.filter(t=>t.status==='pending').map(kanbanCard).join('')}</div><div class="kanban-col"><div class="kanban-title"><span class="kanban-dot blue-dot"></span>處理中 <b>1</b></div>${tickets.filter(t=>t.status==='in_progress').map(kanbanCard).join('')}</div><div class="kanban-col"><div class="kanban-title"><span class="kanban-dot green-dot"></span>待確認 <b>1</b></div>${tickets.filter(t=>t.status==='resolved').slice(0,1).map(kanbanCard).join('')}</div></div>`,
  admin: `<div class="view-heading"><div><p class="eyebrow">ADMINISTRATION</p><h1>管理後台</h1><p class="subheading">管理團隊、分類、位置與系統營運狀況。</p></div><button class="primary-btn">＋ 邀請成員</button></div><div class="admin-grid"><div class="admin-card"><span class="admin-icon blue">♙</span><div><h3>團隊成員</h3><strong>24</strong><small>3 位待啟用</small></div><a href="#">管理 →</a></div><div class="admin-card"><span class="admin-icon orange">◈</span><div><h3>報修分類</h3><strong>8</strong><small>設備、環境、門禁...</small></div><a href="#">設定 →</a></div><div class="admin-card"><span class="admin-icon green">⌁</span><div><h3>服務位置</h3><strong>12</strong><small>辦公室與公共區域</small></div><a href="#">管理 →</a></div></div><section class="ticket-panel"><div class="panel-head"><div><h2>營運摘要</h2><p>最近 30 天的服務品質</p></div><select><option>最近 30 天</option><option>最近 90 天</option></select></div><div class="admin-chart"><div class="chart-bars"><i style="height:35%"></i><i style="height:52%"></i><i style="height:45%"></i><i style="height:68%"></i><i style="height:58%"></i><i style="height:82%"></i><i style="height:73%"></i><i style="height:92%"></i></div><div class="chart-labels"><span>11/25</span><span>11/27</span><span>11/29</span><span>12/01</span></div></div></section>`,
  settings: `<div class="view-heading"><div><p class="eyebrow">SETTINGS</p><h1>系統設定</h1><p class="subheading">管理個人偏好與報修系統規則。</p></div></div><div class="settings-layout"><div class="settings-nav"><button class="setting-tab active">個人資料</button><button class="setting-tab">通知設定</button><button class="setting-tab">報修規則</button><button class="setting-tab">權限角色</button></div><section class="settings-card"><h2>個人資料</h2><p>更新你的名稱、頭像與聯絡資訊。</p><div class="profile-large"><div class="large-avatar">林</div><button class="secondary-btn">更換頭像</button></div><div class="form-row"><label>姓名<input value="林小安" /></label><label>電子信箱<input value="lin.ann@example.com" /></label></div><label>預設辦公位置<select><option>台北辦公室・5F</option><option>台中辦公室・3F</option></select></label><div class="modal-actions"><button class="primary-btn">儲存變更</button></div></section></div>`
};
function ticketRow(t){ return `<tr><td><div class="ticket-title"><span class="ticket-symbol">${t.icon}</span><div><div>${t.title}</div><small style="color:#a0aab0;font-weight:400">${t.id}</small></div></div></td><td>${t.location}</td><td><span class="priority ${t.priority}">${priorityText[t.priority]}</span></td><td><span class="pill ${t.status}">${statusText[t.status]}</span></td><td>${t.time}</td><td><button class="row-menu" data-id="${t.id}">•••</button></td></tr>`; }
function kanbanCard(t){ return `<article class="kanban-card" data-id="${t.id}"><div class="kanban-card-top"><span class="pill ${t.priority==='urgent'?'pending':t.status}">${priorityText[t.priority]}</span><span>${t.id}</span></div><h3>${t.title}</h3><p>⌖ ${t.location}</p><footer><span class="mini-avatar">${t.initial}</span>${t.reporter}<button class="row-menu">•••</button></footer></article>`; }
function bindViewEvents(){ const btn=$('[data-action="new-ticket"]'); if(btn) btn.addEventListener('click',()=>$('#ticketDialog').showModal()); }
function showView(view){
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active', n.dataset.view===view));
  $('#appContent').innerHTML = view==='dashboard' ? dashboardMarkup : (viewTemplates[view] || viewTemplates.dashboard);
  bindViewEvents();
  if(view==='dashboard'){ render(); $('#newTicketBtn').addEventListener('click',()=>$('#ticketDialog').showModal()); $('#searchInput').addEventListener('input',render); $('#statusFilter').addEventListener('change',render); }
}
document.querySelectorAll('.nav-item[data-view]').forEach(n=>n.addEventListener('click',()=>showView(n.dataset.view)));
document.addEventListener('click', e=>{ const detail=e.target.closest('.ticket-title'); if(detail && e.target.closest('td')) { $('#detailTitle').textContent=detail.querySelector('div div').textContent; $('#detailDialog').showModal(); } });
