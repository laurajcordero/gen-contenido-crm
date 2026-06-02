-- Ejecuta este SQL en Supabase para crear la tabla leads
-- Ve a: SQL Editor (en el sidebar) → Paste este código → Run

CREATE TABLE IF NOT EXISTS leads (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  service TEXT,
  value NUMERIC(10,2),
  phase TEXT DEFAULT 'Prospecto',
  notes TEXT,
  source TEXT DEFAULT 'Otro',
  lastContact DATE,
  nextAction TEXT,
  date DATE DEFAULT CURRENT_DATE,
  activity JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Habilitar RLS (Row Level Security)
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- Crear políticas públicas (MODO DESARROLLO - permite todo)
CREATE POLICY "Allow all for development" ON leads
  FOR ALL USING (true) WITH CHECK (true);

-- Índices para mejor rendimiento
CREATE INDEX idx_leads_phase ON leads(phase);
CREATE INDEX idx_leads_date ON leads(date DESC);
CREATE INDEX idx_leads_company ON leads(company);

-- Listo! La tabla está creada y lista para usar.
