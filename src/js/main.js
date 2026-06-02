// ── IMPORTS ──────────────────────────────────────────────────
import { 
  fetchLeads, 
  createLead, 
  updateLead, 
  deleteLead as deleteLeadApi, 
  addActivity 
} from './supabase.js';

// ── GLOBAL STATE ──────────────────────────────────────────
let leads = [];
let editingLeadId = null;

// ── CONSTANTS ─────────────────────────────────────────────
const PHASES = ['Prospecto', 'Contactado', 'Propuesta', 'Cerrado', 'Perdido'];
const DOT = {
  Prospecto: '#a8a59f',
  Contactado: '#93c5fd',
  Propuesta: '#fcd34d',
  Cerrado: '#6ee7b7',
  Perdido: '#fca5a5'
};
const BDGE = {
  Prospecto: 'b-pr',
  Contactado: 'b-co',
  Propuesta: 'b-pp',
  Cerrado: 'b-ce',
  Perdido: 'b-pe'
};

// ── UTILS ─────────────────────────────────────────────────
const fmt = n => '€' + Number(n || 0).toLocaleString('es-ES');
const today = () => new Date().toISOString().split('T')[0];

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ── INIT ──────────────────────────────────────────────────
export async function initApp() {
  console.log('Initializing Gen Contenido CRM...');
  
  // Cargar leads desde Supabase
  try {
    leads = await fetchLeads();
    console.log('Loaded', leads.length, 'leads from Supabase');
  } catch (err) {
    console.error('Error loading leads:', err);
    showToast('Error cargando datos. Revisa la consola.');
  }
  
  // Renderizar dashboard por defecto
  renderDash();
  
  // Exponer funciones globales
  window.goto = goto;
  window.openDetail = openDetail;
  window.closeDetail = closeDetail;
  window.openM = openM;
  window.closeM = closeM;
  window.openEmailM = openEmailM;
  window.addLead = addLead;
  window.saveLead = saveLead;
  window.deleteLead = deleteLeadUI;
  window.confirmDelete = confirmDelete;
  window.addActivity = addActivityUI;
  window.openGmail = openGmail;
  window.copyEmail = copyEmail;
  window.genEmail = genEmail;
  window.renderDash = renderDash;
  window.renderAll = renderAll;
  window.renderKanban = renderKanban;
  window.renderReports = renderReports;
  window.filterLeads = filterLeads;
}

// ── NAVIGATION ────────────────────────────────────────────
const pages = ['dashboard', 'pipeline', 'leads', 'reports'];

function goto(pg, el) {
  document.querySelectorAll('.ni').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  
  const titles = {
    dashboard: 'Dashboard',
    pipeline: 'Pipeline · Kanban',
    leads: 'Leads',
    reports: 'Reportes'
  };
  
  document.getElementById('ttitle').textContent = titles[pg];
  
  pages.forEach(p => {
    const el2 = document.getElementById('pg-' + p);
    if (!el2) return;
    el2.style.display = 'none';
  });
  
  const target = document.getElementById('pg-' + pg);
  if (pg === 'pipeline') target.style.display = 'flex';
  else target.style.display = 'block';
  
  if (pg === 'dashboard') renderDash();
  if (pg === 'leads') renderAll();
  if (pg === 'reports') renderReports();
  if (pg === 'pipeline') renderKanban();
}

// ── DASHBOARD ─────────────────────────────────────────────
function renderDash() {
  const active = leads.filter(l => l.phase !== 'Perdido' && l.phase !== 'Cerrado');
  const closed = leads.filter(l => l.phase === 'Cerrado');
  const proposals = leads.filter(l => l.phase === 'Propuesta' || l.phase === 'Cerrado');
  
  document.getElementById('k-pipeline').textContent = fmt(active.reduce((a, l) => a + (+l.value || 0), 0));
  document.getElementById('k-active').textContent = active.length;
  document.getElementById('k-closed').textContent = fmt(closed.reduce((a, l) => a + (+l.value || 0), 0));
  document.getElementById('k-rate').textContent = (proposals.length ? Math.round(closed.length / proposals.length * 100) : 0) + '%';
  
  const rows = [...leads].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  document.getElementById('tbDash').innerHTML = rows.map(l => `
    <tr>
      <td class="td-p td-click" onclick="openDetail(${l.id})">${l.name}</td>
      <td>${l.company}</td>
      <td>${l.service}</td>
      <td class="td-m">${fmt(l.value)}</td>
      <td><span class="badge ${BDGE[l.phase]}">${l.phase}</span></td>
      <td style="color:var(--text3)">${l.lastContact || '—'}</td>
      <td><button class="ibtn email" onclick="openEmailM(${l.id})">
        <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,12 2,6"/></svg>Email
      </button></td>
    </tr>`).join('');
}

// ── KANBAN ────────────────────────────────────────────────
function renderKanban() {
  const kanbanPhases = ['Prospecto', 'Contactado', 'Propuesta', 'Cerrado'];
  
  document.getElementById('psum').innerHTML = kanbanPhases.map((p, i) => {
    const v = leads.filter(l => l.phase === p).reduce((a, l) => a + (+l.value || 0), 0);
    return `<div class="ps-item"${i ? 'style="border-left:1px solid var(--border)"' : ''}><div class="ps-label">${p}</div><div class="ps-val">${fmt(v)}</div></div>`;
  }).join('');
  
  document.getElementById('kanban').innerHTML = kanbanPhases.map(phase => {
    const cols = leads.filter(l => l.phase === phase);
    const cards = cols.length ? cols.map(l => `
      <div class="k-card" draggable="true" data-id="${l.id}">
        <div class="k-company">${l.company}</div>
        <div class="k-name" onclick="openDetail(${l.id})">${l.name}</div>
        <div class="k-service">${l.service}</div>
        ${l.nextAction ? `<div style="font-size:11px;color:var(--amber);background:var(--amber-bg);border:1px solid var(--amber-bd);border-radius:4px;padding:3px 8px;margin-bottom:6px;">→ ${l.nextAction}</div>` : ''}
        <div class="k-footer">
          <span class="k-value">${fmt(l.value)}</span>
          <span class="k-date">${l.lastContact || l.date}</span>
        </div>
        <div class="k-actions">
          <button class="ibtn email" onclick="openEmailM(${l.id})">
            <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,12 2,6"/></svg>Email
          </button>
          <button class="ibtn" onclick="openDetail(${l.id})">Editar →</button>
        </div>
      </div>`).join('') : `<div class="k-empty">Sin leads</div>`;
    
    return `<div class="k-col">
      <div class="k-col-head">
        <div class="k-col-title"><span class="k-dot" style="background:${DOT[phase]}"></span>${phase}</div>
        <span class="k-count">${cols.length}</span>
      </div>
      <div class="k-col-body" data-phase="${phase}">${cards}</div>
    </div>`;
  }).join('');
  
  // Drag & drop
  document.querySelectorAll('.k-col-body').forEach(col => {
    col.addEventListener('dragover', e => {
      e.preventDefault();
      col.classList.add('drag-over');
    });
    col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
    col.addEventListener('drop', async e => {
      e.preventDefault();
      col.classList.remove('drag-over');
      const id = +e.dataTransfer.getData('text/plain');
      const l = leads.find(x => x.id === id);
      if (l) {
        l.phase = col.dataset.phase;
        l.lastContact = today();
        try {
          await updateLead(id, l);
          renderKanban();
          renderDash();
          showToast('Lead movido ✓');
        } catch (err) {
          showToast('Error actualizando lead');
        }
      }
    });
  });
  
  document.querySelectorAll('.k-card').forEach(c => {
    c.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', c.dataset.id));
  });
}

// ── ALL LEADS ─────────────────────────────────────────────
function renderAll() {
  const fp = document.getElementById('filter-phase').value;
  const fs2 = document.getElementById('filter-service').value;
  
  let filtered = [...leads];
  if (fp) filtered = filtered.filter(l => l.phase === fp);
  if (fs2) filtered = filtered.filter(l => l.service === fs2);
  
  document.getElementById('leads-count').textContent = filtered.length;
  document.getElementById('tbAll').innerHTML = filtered.map(l => `
    <tr>
      <td class="td-p td-click" onclick="openDetail(${l.id})">${l.name}</td>
      <td>${l.company}</td>
      <td style="color:var(--blue);font-size:12.5px;">${l.email || '—'}</td>
      <td>${l.service}</td>
      <td class="td-m">${fmt(l.value)}</td>
      <td><span class="badge ${BDGE[l.phase]}">${l.phase}</span></td>
      <td style="color:var(--text3)">${l.lastContact || '—'}</td>
      <td style="font-size:12px;color:${l.nextAction ? 'var(--amber)' : 'var(--text3)'};max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${l.nextAction || '—'}</td>
      <td style="white-space:nowrap;">
        <button class="ibtn email" onclick="openEmailM(${l.id})" style="margin-right:4px;">
          <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,12 2,6"/></svg>Email
        </button>
        <button class="ibtn" onclick="openDetail(${l.id})">Editar</button>
      </td>
    </tr>`).join('');
}

function filterLeads() {
  renderAll();
}

// ── DETAIL PANEL ──────────────────────────────────────────
function openDetail(id) {
  const l = leads.find(x => x.id === id);
  if (!l) return;
  
  editingLeadId = id;
  document.getElementById('dp-name').textContent = l.name;
  document.getElementById('dp-company').textContent = l.company;
  document.getElementById('dp-f-name').value = l.name;
  document.getElementById('dp-f-company').value = l.company;
  document.getElementById('dp-f-email').value = l.email || '';
  document.getElementById('dp-f-phone').value = l.phone || '';
  document.getElementById('dp-f-service').value = l.service;
  document.getElementById('dp-f-value').value = l.value || '';
  document.getElementById('dp-f-phase').value = l.phase;
  document.getElementById('dp-f-lastcontact').value = l.lastContact || '';
  document.getElementById('dp-f-next').value = l.nextAction || '';
  document.getElementById('dp-f-source').value = l.source || 'Otro';
  document.getElementById('dp-f-notes').value = l.notes || '';
  
  renderActivityUI(l);
  document.getElementById('detailPanel').classList.add('open');
}

function renderActivityUI(l) {
  const acts = l.activity || [];
  document.getElementById('dp-activity').innerHTML = acts.length
    ? acts.map(a => `<div class="activity-item"><div class="act-date">${a.date}</div><div class="act-note">${a.note}</div></div>`).join('')
    : `<div style="font-size:12px;color:var(--text3);text-align:center;padding:12px 0;">Sin actividad registrada</div>`;
}

function closeDetail() {
  document.getElementById('detailPanel').classList.remove('open');
  editingLeadId = null;
}

async function saveLead() {
  if (!editingLeadId) return;
  
  const l = leads.find(x => x.id === editingLeadId);
  if (!l) return;
  
  l.name = document.getElementById('dp-f-name').value;
  l.company = document.getElementById('dp-f-company').value;
  l.email = document.getElementById('dp-f-email').value;
  l.phone = document.getElementById('dp-f-phone').value;
  l.service = document.getElementById('dp-f-service').value;
  l.value = parseFloat(document.getElementById('dp-f-value').value) || 0;
  l.phase = document.getElementById('dp-f-phase').value;
  l.lastContact = document.getElementById('dp-f-lastcontact').value;
  l.nextAction = document.getElementById('dp-f-next').value;
  l.source = document.getElementById('dp-f-source').value;
  l.notes = document.getElementById('dp-f-notes').value;
  
  try {
    await updateLead(editingLeadId, l);
    document.getElementById('dp-name').textContent = l.name;
    document.getElementById('dp-company').textContent = l.company;
    renderDash();
    renderAll();
    renderKanban();
    showToast('Lead guardado ✓');
  } catch (err) {
    showToast('Error guardando lead');
  }
}

async function deleteLeadUI() {
  openM('mConfirm');
}

async function confirmDelete() {
  try {
    await deleteLeadApi(editingLeadId);
    leads = leads.filter(x => x.id !== editingLeadId);
    closeM('mConfirm');
    closeDetail();
    renderDash();
    renderAll();
    renderKanban();
    showToast('Lead eliminado');
  } catch (err) {
    showToast('Error eliminando lead');
  }
}

// ── ADD LEAD ──────────────────────────────────────────────
async function addLead() {
  const name = document.getElementById('fn').value.trim();
  const company = document.getElementById('fc').value.trim();
  
  if (!name || !company) {
    alert('Nombre y empresa son obligatorios.');
    return;
  }
  
  const newLead = {
    name,
    company,
    email: document.getElementById('fe').value.trim(),
    phone: document.getElementById('fp').value.trim(),
    service: document.getElementById('fs').value,
    value: parseFloat(document.getElementById('fv').value) || 0,
    phase: document.getElementById('ff').value,
    source: document.getElementById('fo').value,
    nextAction: document.getElementById('fnext').value.trim(),
    notes: document.getElementById('fno').value.trim(),
    lastContact: today(),
    date: today(),
    activity: []
  };
  
  try {
    const created = await createLead(newLead);
    if (created) {
      leads.unshift(created);
      closeM('mLead');
      ['fn', 'fc', 'fe', 'fp', 'fv', 'fno', 'fnext'].forEach(id => document.getElementById(id).value = '');
      renderDash();
      showToast('Lead añadido ✓');
    }
  } catch (err) {
    showToast('Error creando lead');
  }
}

// ── ACTIVITY ──────────────────────────────────────────────
async function addActivityUI() {
  const note = prompt('Nota de contacto:');
  if (!note || !note.trim()) return;
  
  try {
    await addActivity(editingLeadId, note.trim());
    const l = leads.find(x => x.id === editingLeadId);
    if (l) {
      if (!l.activity) l.activity = [];
      l.activity.unshift({ date: today(), note: note.trim() });
      l.lastContact = today();
      renderActivityUI(l);
      showToast('Actividad añadida');
    }
  } catch (err) {
    showToast('Error añadiendo actividad');
  }
}

// ── REPORTS ──────────────────────────────────────────────
function renderReports() {
  const all = leads;
  const ticket = all.length ? Math.round(all.reduce((a, l) => a + (+l.value || 0), 0) / all.length) : 0;
  const thisMonth = all.filter(l => l.date && l.date.startsWith('2025-06')).length;
  
  document.getElementById('r-ticket').textContent = fmt(ticket);
  document.getElementById('r-time').textContent = '~14d';
  document.getElementById('r-month').textContent = thisMonth;
  
  // By service
  const svcs = {};
  all.forEach(l => { svcs[l.service] = (svcs[l.service] || 0) + (+l.value || 0); });
  const maxSvc = Math.max(...Object.values(svcs));
  document.getElementById('rep-service').innerHTML = Object.entries(svcs)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<div class="bar-row">
      <div class="bar-label" title="${k}">${k}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round(v / maxSvc * 100)}%"></div></div>
      <div class="bar-val">${fmt(v)}</div>
    </div>`).join('');
  
  // By phase (count)
  const phaseCount = {};
  PHASES.forEach(p => { phaseCount[p] = all.filter(l => l.phase === p).length; });
  const maxPh = Math.max(...Object.values(phaseCount));
  document.getElementById('rep-phase').innerHTML = PHASES
    .map(p => `<div class="bar-row">
      <div class="bar-label">${p}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${maxPh ? Math.round(phaseCount[p] / maxPh * 100) : 0}%;background:${DOT[p]}"></div></div>
      <div class="bar-val">${phaseCount[p]} lead${phaseCount[p] !== 1 ? 's' : ''}</div>
    </div>`).join('');
  
  // General stats
  const closed = all.filter(l => l.phase === 'Cerrado');
  const lostV = all.filter(l => l.phase === 'Perdido').reduce((a, l) => a + (+l.value || 0), 0);
  const sources = {};
  all.forEach(l => { sources[l.source || 'Otro'] = (sources[l.source || 'Otro'] || 0) + 1; });
  const topSource = Object.entries(sources).sort((a, b) => b[1] - a[1])[0];
  
  document.getElementById('rep-stats').innerHTML = `
    <div class="stat-row"><span class="stat-k">Total leads</span><span class="stat-v">${all.length}</span></div>
    <div class="stat-row"><span class="stat-k">Pipeline total (€)</span><span class="stat-v">${fmt(all.reduce((a, l) => a + (+l.value || 0), 0))}</span></div>
    <div class="stat-row"><span class="stat-k">Cerrados</span><span class="stat-v">${closed.length} · ${fmt(closed.reduce((a, l) => a + (+l.value || 0), 0))}</span></div>
    <div class="stat-row"><span class="stat-k">Perdidos (€)</span><span class="stat-v">${fmt(lostV)}</span></div>
    <div class="stat-row"><span class="stat-k">Principal origen</span><span class="stat-v">${topSource ? topSource[0] : '—'}</span></div>
    <div class="stat-row"><span class="stat-k">Con próxima acción</span><span class="stat-v">${all.filter(l => l.nextAction).length} leads</span></div>`;
  
  // Top leads by value
  const topLeads = [...all].sort((a, b) => (+b.value || 0) - (+a.value || 0)).slice(0, 5);
  const maxL = +topLeads[0]?.value || 1;
  document.getElementById('rep-top').innerHTML = topLeads.map(l => `<div class="bar-row">
    <div class="bar-label" title="${l.name}">${l.name}</div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.round((+l.value || 0) / maxL * 100)}%"></div></div>
    <div class="bar-val">${fmt(l.value)}</div>
  </div>`).join('');
}

// ── MODAL ─────────────────────────────────────────────────
function openM(id) {
  document.getElementById(id).classList.add('open');
}

function closeM(id) {
  document.getElementById(id).classList.remove('open');
}

document.querySelectorAll('.overlay').forEach(o => {
  o.addEventListener('click', e => {
    if (e.target === o) closeM(o.id);
  });
});

// ── EMAIL ─────────────────────────────────────────────────
function openEmailM(leadId) {
  const sel = document.getElementById('esel');
  sel.innerHTML = '<option value="">— Selecciona un lead —</option>' +
    leads.map(l => `<option value="${l.id}"${l.id === leadId ? ' selected' : ''}>${l.name} · ${l.company}</option>`).join('');
  
  document.getElementById('eout').style.display = 'none';
  document.getElementById('egenerating').style.display = 'none';
  document.getElementById('bcopy').style.display = 'none';
  document.getElementById('bgmail').style.display = 'none';
  document.getElementById('eextra').value = '';
  openM('mEmail');
}

const OBJS = {
  primer_contacto: 'primer contacto en frío',
  seguimiento: 'seguimiento de conversación previa',
  propuesta: 'envío de propuesta comercial',
  cierre: 'intento de cierre',
  reactivar: 'reactivar lead frío'
};

async function genEmail() {
  const leadId = +document.getElementById('esel').value;
  const lead = leads.find(l => l.id === leadId);
  
  if (!lead) {
    alert('Selecciona un lead.');
    return;
  }
  
  document.getElementById('egenerating').style.display = 'block';
  document.getElementById('eout').style.display = 'none';
  document.getElementById('bcopy').style.display = 'none';
  document.getElementById('bgmail').style.display = 'none';
  
  const obj = document.getElementById('eobj').value;
  const extra = document.getElementById('eextra').value;
  
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `Eres el asistente de ventas de Gen Contenido, agencia boutique de producción de contenido en vídeo en Barcelona. Servicios: podcast, YouTube SEO, UGC para Meta Ads, marca personal, redes sociales, estrategia de contenido. CEO: Laura. Tono: cercano, directo, sin frases corporativas. Responde SOLO con JSON sin markdown: {"subject":"...","body":"..."}. Firma: Laura · Gen Contenido.`,
        messages: [{
          role: 'user',
          content: `Email de ${OBJS[obj]} para:\n- Nombre: ${lead.name}\n- Empresa: ${lead.company}\n- Servicio: ${lead.service}\n- Fase: ${lead.phase}\n- Origen: ${lead.source || 'desconocido'}\n- Notas: ${lead.notes || 'ninguna'}\n- Próxima acción prevista: ${lead.nextAction || 'ninguna'}${extra ? '\n- Extra: ' + extra : ''}`
        }]
      })
    });
    
    const data = await res.json();
    const text = data.content?.find(b => b.type === 'text')?.text || '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    
    document.getElementById('esubject').value = parsed.subject;
    document.getElementById('ebody').textContent = parsed.body;
    document.getElementById('eout').style.display = 'block';
    document.getElementById('bcopy').style.display = 'flex';
    document.getElementById('bgmail').style.display = 'flex';
    window._emailLead = lead;
  } catch (err) {
    document.getElementById('ebody').textContent = 'Error al generar. Inténtalo de nuevo.';
    document.getElementById('eout').style.display = 'block';
  } finally {
    document.getElementById('egenerating').style.display = 'none';
  }
}

function copyEmail() {
  const t = `Asunto: ${document.getElementById('esubject').value}\n\n${document.getElementById('ebody').textContent}`;
  navigator.clipboard.writeText(t).then(() => {
    const b = document.getElementById('bcopy');
    b.textContent = '✓ Copiado';
    setTimeout(() => b.textContent = 'Copiar', 2000);
  });
}

function openGmail() {
  const lead = window._emailLead;
  const s = encodeURIComponent(document.getElementById('esubject').value);
  const b = encodeURIComponent(document.getElementById('ebody').textContent);
  window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(lead?.email || '')}&su=${s}&body=${b}`, '_blank');
}

export { initApp };
