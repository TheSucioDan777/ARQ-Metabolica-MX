-- ============================================================
-- ARQ-Metabolica-MX — Schema para Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Tabla de datos territoriales (municipios y sus variables)
CREATE TABLE IF NOT EXISTS datos_territoriales (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  municipio   TEXT NOT NULL UNIQUE,
  estado      TEXT NOT NULL DEFAULT 'Puebla',
  av          NUMERIC(5,4) CHECK (av >= 0 AND av <= 1),  -- Acceso a Verde
  ic          NUMERIC(5,4) CHECK (ic >= 0 AND ic <= 1),  -- Caminabilidad
  ed          NUMERIC(5,4) CHECK (ed >= 0 AND ed <= 1),  -- Equipamiento Deportivo
  im          NUMERIC(5,4) CHECK (im >= 0 AND im <= 1),  -- Marginación
  ear         NUMERIC(5,4) CHECK (ear >= 0 AND ear <= 1), -- Entorno Alimentario de Riesgo
  iarri_calculado NUMERIC(5,4),
  nivel_riesgo    TEXT CHECK (nivel_riesgo IN ('Bajo', 'Medio', 'Alto')),
  latitud     NUMERIC(9,6),   -- Coordenada de latitud del municipio
  longitud    NUMERIC(9,6),   -- Coordenada de longitud del municipio
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Índice para búsquedas por municipio
CREATE INDEX IF NOT EXISTS idx_datos_territoriales_municipio
  ON datos_territoriales (municipio);

-- 2. Tabla de perfiles de usuarios
CREATE TABLE IF NOT EXISTS perfiles_usuarios (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre          TEXT NOT NULL DEFAULT '',
  id_territorio   BIGINT REFERENCES datos_territoriales(id),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabla de progreso y gamificación
CREATE TABLE IF NOT EXISTS progreso_gamificacion (
  id_usuario          UUID PRIMARY KEY REFERENCES perfiles_usuarios(id) ON DELETE CASCADE,
  pasos_caminados     INTEGER DEFAULT 0,
  puntos_totales      INTEGER DEFAULT 0,
  -- Insignias
  arquitecto_bioactivo   BOOLEAN DEFAULT FALSE,
  disenador_preventivo   BOOLEAN DEFAULT FALSE,
  agente_metabolico      BOOLEAN DEFAULT FALSE,
  -- Microcursos completados
  curso_insulina_completado  BOOLEAN DEFAULT FALSE,
  quiz_score                 INTEGER DEFAULT 0,
  -- Retos
  reto_caminar_completado    BOOLEAN DEFAULT FALSE,
  reto_redisena_completado   BOOLEAN DEFAULT FALSE,
  reto_comida_completado     BOOLEAN DEFAULT FALSE,
  reto_verde_completado      BOOLEAN DEFAULT FALSE,
  reto_documento_completado  BOOLEAN DEFAULT FALSE,
  -- Recomendaciones implementadas
  acciones_implementadas     INTEGER DEFAULT 0,
  acciones_detalle           JSONB DEFAULT '[]'::jsonb,
  created_at                 TIMESTAMPTZ DEFAULT NOW(),
  updated_at                 TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- Función RPC: Calcular IARRI para un municipio
-- IARRI = α(1−AV) + β(1−IC) + γ(1−ED) + δ(EAR) + ε(IM)
-- α=0.20, β=0.25, γ=0.15, δ=0.25, ε=0.15
-- ============================================================
CREATE OR REPLACE FUNCTION calcular_iarri(p_municipio TEXT)
RETURNS TABLE (
  municipio TEXT,
  iarri NUMERIC,
  nivel TEXT
) AS $$
DECLARE
  v_av NUMERIC; v_ic NUMERIC; v_ed NUMERIC; v_ear NUMERIC; v_im NUMERIC;
  v_iarri NUMERIC;
  v_nivel TEXT;
BEGIN
  SELECT dt.av, dt.ic, dt.ed, dt.ear, dt.im
  INTO v_av, v_ic, v_ed, v_ear, v_im
  FROM datos_territoriales dt
  WHERE LOWER(dt.municipio) = LOWER(p_municipio)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Municipio "%" no encontrado', p_municipio;
  END IF;

  -- Calcular IARRI
  v_iarri := 0.20 * (1 - v_av)
           + 0.25 * (1 - v_ic)
           + 0.15 * (1 - v_ed)
           + 0.25 * v_ear
           + 0.15 * v_im;

  -- Clasificar nivel
  IF v_iarri <= 0.33 THEN
    v_nivel := 'Bajo';
  ELSIF v_iarri <= 0.66 THEN
    v_nivel := 'Medio';
  ELSE
    v_nivel := 'Alto';
  END IF;

  -- Actualizar la tabla
  UPDATE datos_territoriales dt
  SET iarri_calculado = v_iarri, nivel_riesgo = v_nivel
  WHERE LOWER(dt.municipio) = LOWER(p_municipio);

  RETURN QUERY SELECT p_municipio, v_iarri, v_nivel;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

-- Datos territoriales: lectura pública
ALTER TABLE datos_territoriales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lectura pública de datos territoriales"
  ON datos_territoriales FOR SELECT
  USING (true);

-- Perfiles: usuarios solo ven/editan su propio perfil
ALTER TABLE perfiles_usuarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios ven su propio perfil"
  ON perfiles_usuarios FOR SELECT
  USING (auth.uid() = id);
CREATE POLICY "Usuarios actualizan su propio perfil"
  ON perfiles_usuarios FOR UPDATE
  USING (auth.uid() = id);
CREATE POLICY "Usuarios insertan su propio perfil"
  ON perfiles_usuarios FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Progreso: usuarios solo ven/editan su propio progreso
ALTER TABLE progreso_gamificacion ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios ven su propio progreso"
  ON progreso_gamificacion FOR SELECT
  USING (auth.uid() = id_usuario);
CREATE POLICY "Usuarios actualizan su propio progreso"
  ON progreso_gamificacion FOR UPDATE
  USING (auth.uid() = id_usuario);
CREATE POLICY "Usuarios insertan su propio progreso"
  ON progreso_gamificacion FOR INSERT
  WITH CHECK (auth.uid() = id_usuario);

-- ============================================================
-- Trigger: Crear perfil + progreso automáticamente al registrarse
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.perfiles_usuarios (id, nombre)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nombre', ''));

  INSERT INTO public.progreso_gamificacion (id_usuario)
  VALUES (NEW.id);

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- No bloquear el signup si las tablas aún no existen
    RAISE WARNING 'handle_new_user falló: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop trigger if exists, then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- Migration: Agregar columnas nuevas si la tabla ya existe
-- (Ejecutar solo si se necesita actualizar una BD existente)
-- ============================================================
-- ALTER TABLE datos_territoriales ADD COLUMN IF NOT EXISTS latitud NUMERIC(9,6);
-- ALTER TABLE datos_territoriales ADD COLUMN IF NOT EXISTS longitud NUMERIC(9,6);
-- ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS puntos_totales INTEGER DEFAULT 0;
-- ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_comida_completado BOOLEAN DEFAULT FALSE;
-- ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_verde_completado BOOLEAN DEFAULT FALSE;
-- ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_documento_completado BOOLEAN DEFAULT FALSE;
-- ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS acciones_implementadas INTEGER DEFAULT 0;
-- ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS acciones_detalle JSONB DEFAULT '[]'::jsonb;
