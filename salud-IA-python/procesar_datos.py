"""
ARQ-Metabolica-MX — Script de Procesamiento de Datos Territoriales
Extrae/simula datos INEGI/DENUE, normaliza variables y calcula IARRI.
Inyecta los datos procesados a Supabase.

Uso:
  1. Activar venv: source ../salud-IA-python/env/bin/activate
  2. Instalar deps: pip install -r requirements.txt
  3. Configurar .env con credenciales de Supabase
  4. Ejecutar: python procesar_datos.py             (modo simulado)
              python procesar_datos.py --real       (modo API real INEGI/DENUE)
"""

import os
import sys
import numpy as np  # type: ignore
import pandas as pd  # type: ignore
import requests  # type: ignore
from dotenv import load_dotenv  # type: ignore
from supabase import create_client, Client  # type: ignore

load_dotenv()

# ============================================================
# Configuración
# ============================================================
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
INEGI_TOKEN = os.getenv("INEGI_TOKEN", "")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Configura SUPABASE_URL y SUPABASE_KEY en el archivo .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Ponderaciones IARRI
ALPHA = 0.20  # Acceso a Verde
BETA  = 0.25  # Caminabilidad
GAMMA = 0.15  # Equipamiento Deportivo
DELTA = 0.25  # Entorno Alimentario de Riesgo
EPSILON = 0.15  # Marginación

# Claves geoestadísticas INEGI para municipios de Puebla (estado = 21)
CLAVES_MUNICIPIOS = {
    "Puebla":                  "21114",
    "San Andrés Cholula":      "21119",
    "San Pedro Cholula":       "21140",
    "Cuautlancingo":           "21041",
    "Amozoc":                  "21015",
    "Atlixco":                 "21019",
    "Tehuacán":                "21156",
    "Huejotzingo":             "21069",
    "San Martín Texmelucan":   "21132",
    "Izúcar de Matamoros":     "21076",
    "Tecamachalco":            "21152",
    "Zacatlán":                "21208",
    "Chignahuapan":            "21049",
    "Huauchinango":            "21071",
    "Teziutlán":               "21174",
}

# ============================================================
# Datos de simulación (municipios de Puebla) CON COORDENADAS REALES
# En producción, estos datos vendrían del INEGI y DENUE
# ============================================================
DATOS_SIMULACION = [
    # municipio, estado, AV, IC, ED, EAR, IM, latitud, longitud
    ("Puebla", "Puebla", 65, 58, 72, 55, 35, 19.0414, -98.2063),
    ("San Andrés Cholula", "Puebla", 70, 62, 60, 40, 25, 19.0535, -98.2829),
    ("San Pedro Cholula", "Puebla", 55, 50, 45, 60, 40, 19.0586, -98.3064),
    ("Cuautlancingo", "Puebla", 40, 35, 30, 70, 55, 19.1048, -98.2620),
    ("Amozoc", "Puebla", 30, 25, 20, 75, 65, 19.0390, -98.0464),
    ("Atlixco", "Puebla", 60, 45, 50, 50, 45, 18.9064, -98.4390),
    ("Tehuacán", "Puebla", 45, 40, 35, 65, 50, 18.4625, -97.3928),
    ("Huejotzingo", "Puebla", 50, 42, 38, 55, 48, 19.1589, -98.4078),
    ("San Martín Texmelucan", "Puebla", 48, 38, 32, 62, 52, 19.2836, -98.4386),
    ("Izúcar de Matamoros", "Puebla", 35, 28, 25, 70, 60, 18.5992, -98.4639),
    ("Tecamachalco", "Puebla", 28, 22, 18, 78, 70, 18.8811, -97.7264),
    ("Zacatlán", "Puebla", 72, 30, 28, 45, 55, 19.9372, -97.9597),
    ("Chignahuapan", "Puebla", 78, 25, 22, 42, 58, 19.8378, -98.0300),
    ("Huauchinango", "Puebla", 68, 32, 30, 50, 52, 20.1753, -98.0522),
    ("Teziutlán", "Puebla", 55, 42, 40, 55, 48, 19.8147, -97.3564),
]

# Códigos SCIAN para clasificación de establecimientos en DENUE
# Comida rápida / no saludable
SCIAN_COMIDA_RAPIDA = [
    "722515",  # Restaurantes de comida rápida (hamburguesas, hot dogs, pizzas, pollos)
    "722517",  # Restaurantes de comida rápida (tacos, tortas, etc.)
    "461160",  # Comercio al por menor de dulces y materias primas para repostería
    "461170",  # Comercio al por menor de paletas de hielo y helados
]

# Comida saludable / mercados
SCIAN_COMIDA_SALUDABLE = [
    "461130",  # Comercio al por menor de frutas y verduras frescas
    "461110",  # Comercio al por menor de abarrotes
    "461121",  # Comercio al por menor de carnes rojas
    "461122",  # Comercio al por menor de carne de aves
    "461123",  # Comercio al por menor de pescados y mariscos
]

# Equipamiento deportivo
SCIAN_DEPORTIVO = [
    "711211",  # Equipos deportivos profesionales
    "711212",  # Deportistas profesionales independientes
    "713941",  # Clubes deportivos
    "713942",  # Centros de acondicionamiento físico (gimnasios)
    "713943",  # Boliches, billares y similares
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


# ============================================================
# Funciones de integración con API INEGI/DENUE
# ============================================================

def consultar_denue_buscar(condicion: str, latitud: float, longitud: float,
                           metros: int = 5000) -> list:
    """
    Consulta la API del DENUE para buscar establecimientos por condición
    en un radio de metros alrededor de coordenadas dadas.
    """
    url = (
        f"https://www.inegi.org.mx/app/api/denue/v1/consulta/buscar/"
        f"{condicion}/{latitud},{longitud}/{metros}/{INEGI_TOKEN}"
    )
    try:
        resp = requests.get(url, timeout=30)
        resp.raise_for_status()
        data = resp.json()
        if isinstance(data, list):
            return data
        return []
    except Exception as e:
        print(f"   ⚠️  Error consultando DENUE ({condicion}): {e}")
        return []


def consultar_denue_cuantificar(actividad: str, area_geo: str) -> int:
    """
    Cuenta establecimientos por actividad económica y área geográfica.
    actividad: código SCIAN o 'todos'
    area_geo: clave geoestadística del municipio
    """
    url = (
        f"https://www.inegi.org.mx/app/api/denue/v1/consulta/cuantificar/"
        f"{actividad}/{area_geo}/0/0/{INEGI_TOKEN}"
    )
    try:
        resp = requests.get(url, timeout=30)
        resp.raise_for_status()
        data = resp.json()
        if isinstance(data, list) and len(data) > 0:
            # El campo de total suele venir en la tercera posición
            total = data[0].get("Total", 0)
            return int(total) if total else 0
        return 0
    except Exception as e:
        print(f"   ⚠️  Error cuantificando DENUE ({actividad}): {e}")
        return 0


def obtener_datos_denue_municipio(municipio: str, latitud: float,
                                   longitud: float) -> dict:
    """
    Obtiene métricas de un municipio consultando la API del DENUE.
    Retorna un dict con conteos de establecimientos por categoría.
    """
    clave_geo = CLAVES_MUNICIPIOS.get(municipio, "")
    print(f"   📡 Consultando DENUE para {municipio} (clave: {clave_geo})...")

    # Buscar establecimientos en radio de 5km del centro del municipio
    comida_rapida = consultar_denue_buscar("comida rapida", latitud, longitud, 5000)
    comida_saludable = consultar_denue_buscar("frutas verduras", latitud, longitud, 5000)
    deportivos = consultar_denue_buscar("gimnasio", latitud, longitud, 5000)
    parques = consultar_denue_buscar("parque", latitud, longitud, 5000)

    resultado = {
        "comida_rapida": len(comida_rapida),
        "comida_saludable": len(comida_saludable),
        "deportivos": len(deportivos),
        "parques": len(parques),
    }

    print(f"      🍔 Comida rápida: {resultado['comida_rapida']}")
    print(f"      🥗 Comida saludable: {resultado['comida_saludable']}")
    print(f"      🏋️ Deportivos: {resultado['deportivos']}")
    print(f"      🌳 Parques: {resultado['parques']}")

    return resultado


def calcular_variables_desde_denue(datos_denue: dict) -> dict:
    """
    Transforma los conteos del DENUE en las 5 variables IARRI (0-100).
    Usa heurísticas razonables para convertir conteos a índices.
    """
    comida_rapida = datos_denue.get("comida_rapida", 0)
    comida_saludable = datos_denue.get("comida_saludable", 0)
    deportivos = datos_denue.get("deportivos", 0)
    parques = datos_denue.get("parques", 0)

    # AV (Acceso a Verde): basado en parques encontrados (0=0, 10+=100)
    av_raw = min(100, parques * 10)

    # IC (Caminabilidad): inferido de la densidad general de establecimientos
    total_establecimientos = comida_rapida + comida_saludable + deportivos + parques
    ic_raw = min(100, total_establecimientos * 2)

    # ED (Equipamiento Deportivo): basado en establecimientos deportivos (0=0, 10+=100)
    ed_raw = min(100, deportivos * 10)

    # EAR (Entorno Alimentario de Riesgo): ratio comida rápida vs saludable
    total_comida = comida_rapida + comida_saludable
    if total_comida > 0:
        ear_raw = int((comida_rapida / total_comida) * 100)
    else:
        ear_raw = 50  # Si no hay datos, asumir riesgo medio

    # IM (Marginación): se mantiene del dato simulado ya que DENUE no provee esto
    im_raw = 50  # Valor neutral; se sobreescribe si hay dato previo

    return {
        "av": av_raw,
        "ic": ic_raw,
        "ed": ed_raw,
        "ear": ear_raw,
        "im": im_raw,
    }


# ============================================================
# Procesamiento principal
# ============================================================

def procesar_datos_simulados() -> pd.DataFrame:
    """Procesa los datos simulados, normaliza y calcula IARRI."""
    print("📊 Procesando datos territoriales (modo SIMULADO)...")

    registros = []
    for municipio, estado, av_raw, ic_raw, ed_raw, ear_raw, im_raw, lat, lng in DATOS_SIMULACION:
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
            "latitud": lat,
            "longitud": lng,
        })

    df = pd.DataFrame(registros)
    print(f"✅ {len(df)} municipios procesados\n")
    print(df[["municipio", "av", "ic", "ed", "ear", "im", "iarri_calculado", "nivel_riesgo"]]
          .to_string(index=False))
    return df


def procesar_datos_reales() -> pd.DataFrame:
    """Procesa datos usando la API real del INEGI/DENUE."""
    if not INEGI_TOKEN:
        print("❌ No se encontró INEGI_TOKEN en .env")
        print("   Cambiando a modo simulado...")
        return procesar_datos_simulados()

    print("📊 Procesando datos territoriales (modo API REAL - DENUE)...")
    print(f"   Token INEGI: {INEGI_TOKEN[:8]}...\n")

    registros = []
    for municipio, estado, av_sim, ic_sim, ed_sim, ear_sim, im_sim, lat, lng in DATOS_SIMULACION:
        print(f"\n🔍 Procesando: {municipio}")

        # Intentar obtener datos reales del DENUE
        try:
            datos_denue = obtener_datos_denue_municipio(municipio, lat, lng)
            variables = calcular_variables_desde_denue(datos_denue)

            # Para IM usamos el valor simulado ya que DENUE no provee marginación
            variables["im"] = im_sim

            av_raw = variables["av"]
            ic_raw = variables["ic"]
            ed_raw = variables["ed"]
            ear_raw = variables["ear"]
            im_raw = variables["im"]

            print(f"   ✅ Datos DENUE obtenidos: AV={av_raw} IC={ic_raw} ED={ed_raw} EAR={ear_raw}")
        except Exception as e:
            print(f"   ⚠️  Error con API, usando datos simulados: {e}")
            av_raw, ic_raw, ed_raw, ear_raw, im_raw = av_sim, ic_sim, ed_sim, ear_sim, im_sim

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
            "latitud": lat,
            "longitud": lng,
        })

    df = pd.DataFrame(registros)
    print(f"\n✅ {len(df)} municipios procesados\n")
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

    # Determinar modo
    modo_real = "--real" in sys.argv

    if modo_real:
        df = procesar_datos_reales()
    else:
        df = procesar_datos_simulados()

    # Inyectar a Supabase
    inyectar_a_supabase(df)

    print()
    print("=" * 60)
    print("✅ Proceso completado")
    print("=" * 60)


if __name__ == "__main__":
    main()
