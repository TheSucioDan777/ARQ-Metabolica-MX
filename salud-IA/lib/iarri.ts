/**
 * Cálculo del Índice de Arquitectura de Riesgo de Resistencia a la Insulina (IARRI)
 * IARRI = α(1−AV) + β(1−IC) + γ(1−ED) + δ(EAR) + ε(IM)
 */

import { IARRI_WEIGHTS, IARRI_THRESHOLDS } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

export interface DatosTerritorial {
    id: number;
    municipio: string;
    estado: string;
    av: number;
    ic: number;
    ed: number;
    im: number;
    ear: number;
    iarri_calculado: number | null;
    nivel_riesgo: string | null;
    latitud: number | null;
    longitud: number | null;
}

export interface IARRIResult {
    iarri: number;
    nivel: 'Bajo' | 'Medio' | 'Alto';
    desglose: {
        componente: string;
        variable: string;
        valor: number;
        peso: number;
        contribucion: number;
    }[];
}

/**
 * Calcula IARRI localmente (fallback si no hay conexión)
 */
export function calcularIARRI(datos: {
    av: number;
    ic: number;
    ed: number;
    ear: number;
    im: number;
}): IARRIResult {
    const { alpha, beta, gamma, delta, epsilon } = IARRI_WEIGHTS;

    const desglose = [
        {
            componente: 'Acceso a Verde',
            variable: 'AV',
            valor: datos.av,
            peso: alpha,
            contribucion: alpha * (1 - datos.av),
        },
        {
            componente: 'Caminabilidad',
            variable: 'IC',
            valor: datos.ic,
            peso: beta,
            contribucion: beta * (1 - datos.ic),
        },
        {
            componente: 'Equipamiento Deportivo',
            variable: 'ED',
            valor: datos.ed,
            peso: gamma,
            contribucion: gamma * (1 - datos.ed),
        },
        {
            componente: 'Entorno Alimentario',
            variable: 'EAR',
            valor: datos.ear,
            peso: delta,
            contribucion: delta * datos.ear,
        },
        {
            componente: 'Marginación',
            variable: 'IM',
            valor: datos.im,
            peso: epsilon,
            contribucion: epsilon * datos.im,
        },
    ];

    const iarri = desglose.reduce((sum, d) => sum + d.contribucion, 0);

    let nivel: 'Bajo' | 'Medio' | 'Alto';
    if (iarri <= IARRI_THRESHOLDS.low) {
        nivel = 'Bajo';
    } else if (iarri <= IARRI_THRESHOLDS.medium) {
        nivel = 'Medio';
    } else {
        nivel = 'Alto';
    }

    return { iarri, nivel, desglose };
}

/**
 * Obtiene datos territoriales de Supabase por municipio
 */
export async function obtenerDatosMunicipio(
    municipio: string
): Promise<DatosTerritorial | null> {
    const { data, error } = await supabase
        .from('datos_territoriales')
        .select('*')
        .ilike('municipio', municipio)
        .limit(1)
        .single();

    if (error || !data) return null;
    return data as DatosTerritorial;
}

/**
 * Calcula IARRI usando la función RPC en Supabase
 */
export async function calcularIARRIRemoto(
    municipio: string
): Promise<IARRIResult | null> {
    // Primero obtener datos para el desglose
    const datos = await obtenerDatosMunicipio(municipio);
    if (!datos) return null;

    // Intentar RPC
    const { data, error } = await supabase.rpc('calcular_iarri', {
        p_municipio: municipio,
    });

    if (error || !data || data.length === 0) {
        // Fallback: cálculo local
        return calcularIARRI({
            av: datos.av,
            ic: datos.ic,
            ed: datos.ed,
            ear: datos.ear,
            im: datos.im,
        });
    }

    const result = data[0];
    const calculo = calcularIARRI({
        av: datos.av,
        ic: datos.ic,
        ed: datos.ed,
        ear: datos.ear,
        im: datos.im,
    });

    return {
        iarri: Number(result.iarri),
        nivel: result.nivel as 'Bajo' | 'Medio' | 'Alto',
        desglose: calculo.desglose,
    };
}

/**
 * Obtiene todos los municipios disponibles
 */
export async function obtenerMunicipios(): Promise<
    Pick<DatosTerritorial, 'id' | 'municipio' | 'estado' | 'nivel_riesgo'>[]
> {
    const { data, error } = await supabase
        .from('datos_territoriales')
        .select('id, municipio, estado, nivel_riesgo')
        .order('municipio');

    if (error) return [];
    return data || [];
}

/**
 * Obtiene todos los municipios con coordenadas para el mapa
 */
export async function obtenerMunicipiosConCoordenadas(): Promise<
    Pick<DatosTerritorial, 'id' | 'municipio' | 'estado' | 'iarri_calculado' | 'nivel_riesgo' | 'latitud' | 'longitud'>[]
> {
    const { data, error } = await supabase
        .from('datos_territoriales')
        .select('id, municipio, estado, iarri_calculado, nivel_riesgo, latitud, longitud')
        .not('latitud', 'is', null)
        .not('longitud', 'is', null)
        .order('municipio');

    if (error) return [];
    return data || [];
}
