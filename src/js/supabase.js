// ── SUPABASE CLIENT ──────────────────────────────────────────
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://rvudwxegrnbtwhcuutaz.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ZpECmdXFMu3D41D48_UScQ_ji_unPTz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const USE_SUPABASE = true;

function getLocalLeads() {
  const stored = localStorage.getItem('gen-contenido-leads');
  return stored ? JSON.parse(stored) : getDefaultLeads();
}

function getDefaultLeads() {
  return [
    {id:1,name:'Lucía Martín',company:'Founderz',email:'lucia@founderz.com',phone:'+34 611 234 567',service:'Podcast completo',value:3500,phase:'Cerrado',notes:'Quieren lanzar podcast de emprendimiento en Q3. Muy avanzados en decisión.',source:'Referido',lastContact:'2025-05-20',nextAction:'Enviar brief de producción',date:'2025-05-10',activity:[{date:'2025-05-20',note:'Firmado contrato. Briefing la semana que viene.'},{date:'2025-05-15',note:'Reunión de cierre. Propuesta aceptada.'}]},
    {id:2,name:'Marcos Delgado',company:'Ealyx',email:'marcos@ealyx.com',phone:'+34 622 345 678',service:'UGC para Ads',value:2200,phase:'Propuesta',notes:'Necesitan 8 vídeos UGC para campaña Meta de agosto.',source:'LinkedIn',lastContact:'2025-05-28',nextAction:'Seguimiento el 5 de junio',date:'2025-05-20',activity:[{date:'2025-05-28',note:'Enviada propuesta. Tienen que consultarlo internamente.'}]},
    {id:3,name:'Sofia Ruiz',company:'Qonto España',email:'sofia@qonto.com',phone:'+34 633 456 789',service:'Marca personal',value:1800,phase:'Contactado',notes:'CEO quiere posicionarse como referente fintech en LinkedIn y YouTube. Muy interesada.',source:'Inbound web',lastContact:'2025-06-01',nextAction:'Llamada de discovery el 4 de junio',date:'2025-05-28',activity:[{date:'2025-06-01',note:'Primera llamada. Muy buena sintonía. Necesita aprobación de presupuesto.'}]},
    {id:4,name:'Javi Pons',company:'Doofinder',email:'javi@doofinder.com',phone:'',service:'YouTube SEO',value:4000,phase:'Prospecto',notes:'Inbound desde LinkedIn. Quieren canal YouTube corporativo enfocado a ecommerce.',source:'LinkedIn',lastContact:'2025-06-02',nextAction:'Enviar presentación de servicios',date:'2025-06-02',activity:[]},
    {id:5,name:'Elena Torres',company:'Sequra',email:'elena@sequra.com',phone:'+34 644 567 890',service:'Redes sociales',value:1500,phase:'Prospecto',notes:'Referida por Holaglow. Busca contenido mensual para RRSS.',source:'Referido',lastContact:'2025-06-02',nextAction:'Primera reunión pendiente',date:'2025-06-02',activity:[]},
    {id:6,name:'Andreu Vila',company:'Cocunat',email:'andreu@cocunat.com',phone:'+34 655 678 901',service:'Pack completo',value:6000,phase:'Contactado',notes:'Relanzamiento de marca. Quieren podcast + YouTube + RRSS. Gran oportunidad.',source:'Evento',lastContact:'2025-05-30',nextAction:'Propuesta para el 6 de junio',date:'2025-05-25',activity:[{date:'2025-05-30',note:'Reunión presencial en oficinas Cocunat. Muy interesados en el pack.'}]}
  ];
}

function saveLocalLeads(leads) {
  localStorage.setItem('gen-contenido-leads', JSON.stringify(leads));
}

// ── CRUD OPERATIONS ─────────────────────────────────────────

export async function fetchLeads() {
  try {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('date', { ascending: false });
    
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Error fetching leads:', err);
    return [];
  }
}

export async function createLead(lead) {
  try {
    const { data, error } = await supabase
      .from('leads')
      .insert([{
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        service: lead.service,
        value: lead.value,
        phase: lead.phase,
        notes: lead.notes,
        source: lead.source,
        lastContact: lead.lastContact,
        nextAction: lead.nextAction,
        date: lead.date,
        activity: lead.activity || []
      }])
      .select();
    
    if (error) throw error;
    return data?.[0] || null;
  } catch (err) {
    console.error('Error creating lead:', err);
    throw err;
  }
}

export async function updateLead(id, lead) {
  try {
    const { data, error } = await supabase
      .from('leads')
      .update({
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        service: lead.service,
        value: lead.value,
        phase: lead.phase,
        notes: lead.notes,
        source: lead.source,
        lastContact: lead.lastContact,
        nextAction: lead.nextAction,
        activity: lead.activity || []
      })
      .eq('id', id)
      .select();
    
    if (error) throw error;
    return data?.[0] || null;
  } catch (err) {
    console.error('Error updating lead:', err);
    throw err;
  }
}

export async function deleteLead(id) {
  try {
    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Error deleting lead:', err);
    throw err;
  }
}

export async function addActivity(leadId, note) {
  try {
    const { data: lead } = await supabase
      .from('leads')
      .select('activity')
      .eq('id', leadId)
      .single();
    
    const activity = lead?.activity || [];
    const newActivity = [
      { date: new Date().toISOString().split('T')[0], note },
      ...activity
    ];
    
    const { data, error } = await supabase
      .from('leads')
      .update({ activity: newActivity, lastContact: new Date().toISOString().split('T')[0] })
      .eq('id', leadId)
      .select();
    
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Error adding activity:', err);
    throw err;
  }
}

// ── SYNC HELPER ──────────────────────────────────────────
export async function syncLeads() {
  return await fetchLeads();
}
