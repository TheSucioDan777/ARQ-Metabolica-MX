"""
Ejecutar migración de columnas en Supabase via REST API.
"""
import os
import requests
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")  # service_role key

SQL_MIGRATION = """
ALTER TABLE datos_territoriales ADD COLUMN IF NOT EXISTS latitud NUMERIC(9,6);
ALTER TABLE datos_territoriales ADD COLUMN IF NOT EXISTS longitud NUMERIC(9,6);
ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS puntos_totales INTEGER DEFAULT 0;
ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_comida_completado BOOLEAN DEFAULT FALSE;
ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_verde_completado BOOLEAN DEFAULT FALSE;
ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS reto_documento_completado BOOLEAN DEFAULT FALSE;
ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS acciones_implementadas INTEGER DEFAULT 0;
ALTER TABLE progreso_gamificacion ADD COLUMN IF NOT EXISTS acciones_detalle JSONB DEFAULT '[]'::jsonb;
"""

def ejecutar_sql(sql: str):
    """Ejecuta SQL en Supabase usando la API REST de pg."""
    url = f"{SUPABASE_URL}/rest/v1/rpc/exec_sql"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
    }
    
    # Supabase no tiene un endpoint exec_sql por defecto,
    # así que intentamos con el endpoint de management API
    # En su lugar, ejecutamos cada ALTER TABLE como un upsert con columnas que ya existen
    print("⚠️  Supabase no permite ALTER TABLE via REST API")
    print("📋 Debes ejecutar estas queries manualmente en:")
    print(f"   {SUPABASE_URL.replace('.co', '.co')}")
    print(f"   → Dashboard → SQL Editor")
    print()
    
    for line in SQL_MIGRATION.strip().split('\n'):
        line = line.strip()
        if line and not line.startswith('--'):
            print(f"   {line}")
    
    print()
    print("📌 O pega todo esto de un golpe:")
    print()
    print(SQL_MIGRATION)


if __name__ == "__main__":
    ejecutar_sql(SQL_MIGRATION)
