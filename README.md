# Gen Contenido CRM

CRM profesional para la agencia Gen Contenido. Gestión completa de leads, pipeline y reportes con integración Supabase.

## Características

✅ Dashboard con KPIs en tiempo real  
✅ Pipeline Kanban drag-and-drop  
✅ Gestión completa de leads  
✅ Reportes y análisis  
✅ Generación de emails con IA (Claude)  
✅ Persistencia en Supabase  

## Instalación

### 1. Requisitos previos

- Node.js 16+
- Cuenta en Supabase
- Cuenta en GitHub
- Cuenta en Netlify

### 2. Clonar y setup local

```bash
git clone https://github.com/[tu-usuario]/gen-contenido-crm.git
cd gen-contenido-crm
npm install
```

### 3. Variables de entorno

El proyecto ya tiene un `.env.local` con las credenciales de Supabase.

Para añadir tus propias credenciales:

```bash
cp .env.example .env.local
```

Edita `.env.local` y reemplaza:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

⚠️ **NO commites el `.env.local` a GitHub** (está en .gitignore)

### 4. Crear tabla en Supabase

1. Abre tu proyecto en [supabase.com/dashboard](https://supabase.com/dashboard)
2. Ve a **SQL Editor** (sidebar izquierdo)
3. Click en **New query**
4. Abre el archivo [SETUP_SUPABASE.sql](./SETUP_SUPABASE.sql) y copia todo el contenido
5. Pégalo en el editor y click en **Run**

✅ La tabla `leads` está lista

### 5. Iniciar desarrollo

```bash
npm run dev
```

Abre http://localhost:5000

## Estructura

```
/
├── index.html          (Archivo principal)
├── src/
│   ├── js/
│   │   ├── main.js     (Lógica principal)
│   │   └── supabase.js (Configuración Supabase)
│   └── css/
│       └── styles.css  (Estilos)
├── package.json
├── .env                (Credenciales - NO COMMITEAR)
└── .env.example        (Template)
```

## Deploy a Netlify

1. Conecta tu repo de GitHub en Netlify
2. Configura variables de entorno en Settings → Build & deploy
3. Deploy automático en cada push a main

## API Endpoints (Supabase)

### Leads
- `GET /leads` - Listar todos
- `POST /leads` - Crear nuevo
- `PUT /leads/:id` - Actualizar
- `DELETE /leads/:id` - Eliminar

## Licencia

MIT © Gen Contenido
