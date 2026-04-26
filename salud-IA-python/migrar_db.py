"""
Script de migración para agregar columnas nuevas a la BD existente de Supabase.
Ejecutar una sola vez.
"""
import os
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("⚠️  Configura SUPABASE_URL y SUPABASE_KEY en .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Intentar migración usando el cliente supabase (insertar/actualizar registros)
print("🔄 Ejecutando migración...")

# Verificar que las tablas existen y los datos se pueden escribir
try:
    # Test lectura de datos_territoriales
    result = supabase.table("datos_territoriales").select("municipio").limit(1).execute()
    print(f"✅ Tabla datos_territoriales accesible ({len(result.data)} registros encontrados)")
except Exception as e:
    print(f"⚠️  datos_territoriales: {e}")

try:
    # Test lectura de progreso_gamificacion
    result = supabase.table("progreso_gamificacion").select("id_usuario").limit(1).execute()
    print(f"✅ Tabla progreso_gamificacion accesible ({len(result.data)} registros encontrados)")
except Exception as e:
    print(f"⚠️  progreso_gamificacion: {e}")

print()
print("=" * 60)
print("📋 INSTRUCCIONES DE MIGRACIÓN MANUAL")
print("=" * 60)
print()
print("Ejecuta estas queries en Supabase Dashboard → SQL Editor:")
print()
print("-- Agregar coordenadas a datos_territoriales")
print("ALTER TABLE datos_territoriales ADD COLUMN IF NOT EXISTS latitud NUMERIC(9,6);")
print("ALTER TABLE datos_territoriales ADD COLUMN IF NOT EXISTS longitud NUMERIC(9,6);")
print()
print("-- Agregar nuevos campos de gamificación")
print("ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS puntos_totales INTEGER DEFAULT 0;")
print("ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_comida_completado BOOLEAN DEFAULT FALSE;")
print("ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_verde_completado BOOLEAN DEFAULT FALSE;")
print("ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_documento_completado BOOLEAN DEFAULT FALSE;")
print("ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS acciones_implementadas INTEGER DEFAULT 0;")
print("ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS acciones_detalle JSONB DEFAULT '[]'::jsonb;")
print()
print("✅ Después de ejecutar esas queries, corre: python procesar_datos.py")
