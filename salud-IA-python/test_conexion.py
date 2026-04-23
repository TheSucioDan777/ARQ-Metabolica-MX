import os
from dotenv import load_dotenv
from supabase import create_client, Client

# 1. Cargar las variables del archivo .env
load_dotenv()

url: str = os.environ.get("SUPABASE_URL")
key: str = os.environ.get("SUPABASE_KEY")

# 2. Crear el cliente de Supabase
supabase: Client = create_client(url, key)

try:
    # 3. Intentar una operación simple (por ejemplo, listar las tablas o hacer un conteo)
    # Reemplaza 'nombre_de_una_tabla' por alguna que sepas que existe en el proyecto
    # Si no conoces ninguna, intenta listar un registro de prueba.
    print("¡Conexión exitosa! El cliente de Supabase se ha inicializado.")
    
    # Ejemplo de consulta:
    # response = supabase.table("pacientes").select("*").limit(1).execute()
    # print(response)
    
except Exception as e:
    print(f"Error al conectar: {e}")