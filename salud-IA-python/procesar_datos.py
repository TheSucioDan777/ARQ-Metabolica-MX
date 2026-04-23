"""
ARQ-Metabolica-MX — Script de Procesamiento de Datos Territoriales
Extrae/simula datos INEGI/DENUE, normaliza variables y calcula IARRI.
Inyecta los datos procesados a Supabase.

Uso:
  1. Activar venv: source ../salud-IA-python/env/bin/activate
  2. Instalar deps: pip install -r requirements.txt
  3. Configurar .env con credenciales de Supabase
  4. Ejecutar: python procesar_datos.py
"""

import os
import numpy as np  # type: ignore
import pandas as pd  # type: ignore
from dotenv import load_dotenv  # type: ignore
from supabase import create_client, Client  # type: ignore

load_dotenv()

# ============================================================
# Configuración
# ============================================================
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("⚠️  Configura SUPABASE_URL y SUPABASE_KEY en el archivo .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Ponderaciones IARRI
ALPHA = 0.20  # Acceso a Verde
BETA  = 0.25  # Caminabilidad
GAMMA = 0.15  # Equipamiento Deportivo
DELTA = 0.25  # Entorno Alimentario de Riesgo
EPSILON = 0.15  # Marginación


# ============================================================
# Datos de simulación (municipios de Puebla)
# En producción, estos datos vendrían del INEGI y DENUE
# ============================================================
DATOS_SIMULACION = [
    # municipio, estado, AV, IC, ED, EAR, IM (valores crudos 0-100)
    ("Puebla", "Puebla", 65, 58, 72, 55, 35),
    ("San Andrés Cholula", "Puebla", 70, 62, 60, 40, 25),
    ("San Pedro Cholula", "Puebla", 55, 50, 45, 60, 40),
    ("Cuautlancingo", "Puebla", 40, 35, 30, 70, 55),
    ("Amozoc", "Puebla", 30, 25, 20, 75, 65),
    ("Atlixco", "Puebla", 60, 45, 50, 50, 45),
    ("Tehuacán", "Puebla", 45, 40, 35, 65, 50),
    ("Huejotzingo", "Puebla", 50, 42, 38, 55, 48),
    ("San Martín Texmelucan", "Puebla", 48, 38, 32, 62, 52),
    ("Izúcar de Matamoros", "Puebla", 35, 28, 25, 70, 60),
    ("Tecamachalco", "Puebla", 28, 22, 18, 78, 70),
    ("Zacatlán", "Puebla", 72, 30, 28, 45, 55),
    ("Chignahuapan", "Puebla", 78, 25, 22, 42, 58),
    ("Huauchinango", "Puebla", 68, 32, 30, 50, 52),
    ("Teziutlán", "Puebla", 55, 42, 40, 55, 48),
]


def normalizar(valor: float, min_val: float = 0.0, max_val: float = 100.0) -> float:
    """Normaliza un valor al rango [0, 1]."""
    normalized: float = (float(valor) - min_val) / (max_val - min_val)
    clamped: float = max(0.0, min(1.0, normalized))
    return float(f"{clamped:.4f}")


def calcular_iarri(av: float, ic: float, ed: float, ear: float, im: float) -> float:
    """Calcula el IARRI con las ponderaciones definidas."""
    result: float = (
        ALPHA * (1 - av) +
        BETA * (1 - ic) +
        GAMMA * (1 - ed) +
        DELTA * ear +
        EPSILON * im
    )
    return float(f"{float(result):.4f}")


def clasificar_nivel(iarri: float) -> str:
    """Clasifica el nivel de riesgo IARRI."""
    if iarri <= 0.33:
        return "Bajo"
    elif iarri <= 0.66:
        return "Medio"
    else:
        return "Alto"


def procesar_datos() -> pd.DataFrame:
    """Procesa los datos simulados, normaliza y calcula IARRI."""
    print("📊 Procesando datos territoriales...")

    registros = []
    for municipio, estado, av_raw, ic_raw, ed_raw, ear_raw, im_raw in DATOS_SIMULACION:
        av = normalizar(av_raw)
        ic = normalizar(ic_raw)
        ed = normalizar(ed_raw)
        ear = normalizar(ear_raw)
        im = normalizar(im_raw)

        iarri = calcular_iarri(av, ic, ed, ear, im)
        nivel = clasificar_nivel(iarri)

        registros.append({
            "municipio": municipio,
            "estado": estado,
            "av": av,
            "ic": ic,
            "ed": ed,
            "ear": ear,
            "im": im,
            "iarri_calculado": iarri,
            "nivel_riesgo": nivel,
        })

    df = pd.DataFrame(registros)
    print(f"✅ {len(df)} municipios procesados\n")
    print(df[["municipio", "av", "ic", "ed", "ear", "im", "iarri_calculado", "nivel_riesgo"]]
          .to_string(index=False))
    return df


def inyectar_a_supabase(df: pd.DataFrame):
    """Inyecta los datos procesados a la tabla datos_territoriales."""
    print(f"\n🔄 Inyectando {len(df)} registros a Supabase...")

    # Convertir a lista de diccionarios
    registros = df.to_dict(orient="records")

    # Upsert: si el municipio ya existe, actualiza
    try:
        result = supabase.table("datos_territoriales").upsert(
            registros,
            on_conflict="municipio"
        ).execute()
        print(f"✅ {len(result.data)} registros inyectados exitosamente")
    except Exception as e:
        print(f"❌ Error al inyectar datos: {e}")
        print("   Intentando inserción individual...")
        exitos = 0
        errores = 0
        for reg in registros:
            try:
                supabase.table("datos_territoriales").upsert(
                    reg, on_conflict="municipio"
                ).execute()
                exitos += 1
            except Exception as e2:
                print(f"   ⚠️  Error con {reg['municipio']}: {e2}")
                errores += 1
        print(f"   Resultado: {exitos} éxitos, {errores} errores")


def main():
    print("=" * 60)
    print("🏛️  ARQ-Metabolica-MX — Procesamiento de Datos")
    print("=" * 60)
    print()

    # Procesar datos
    df = procesar_datos()

    # Inyectar a Supabase
    inyectar_a_supabase(df)

    print()
    print("=" * 60)
    print("✅ Proceso completado")
    print("=" * 60)


if __name__ == "__main__":
    main()
