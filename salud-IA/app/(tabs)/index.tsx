import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { calcularIARRI, type IARRIResult } from '@/lib/iarri';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function InicioScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { user, signOut } = useAuth();
  const [perfil, setPerfil] = useState<any>(null);
  const [territorio, setTerritorio] = useState<any>(null);
  const [iarriResult, setIarriResult] = useState<IARRIResult | null>(null);
  const [progreso, setProgreso] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const cargarDatos = useCallback(async () => {
    if (!user) return;

    // Cargar perfil
    const { data: perfilData } = await supabase
      .from('perfiles_usuarios')
      .select('*, datos_territoriales(*)')
      .eq('id', user.id)
      .single();
if (perfilData) {
  
     if (perfilData.test_inicial_completado === false || perfilData.test_inicial_completado === null) {
          router.replace('/onboarding-test'); // Lo expulsa inmediatamente a la pantalla del test
          return; // Detiene la carga del inicio
      }

      setPerfil(perfilData);
      // Solo verificamos que el objeto exista
      if (perfilData.datos_territoriales) {
        const t = perfilData.datos_territoriales;
        setTerritorio(t);
        const result = calcularIARRI({
          av: Number(t.av),
          ic: Number(t.ic),
          ed: Number(t.ed),
          ear: Number(t.ear),
          im: Number(t.im),
        });
        setIarriResult(result);
      }
    }
    // Cargar progreso
    const { data: progData } = await supabase
      .from('progreso_gamificacion')
      .select('*')
      .eq('id_usuario', user.id)
      .single();
    if (progData) setProgreso(progData);
  }, [user]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const onRefresh = async () => {
    setRefreshing(true);
    await cargarDatos();
    setRefreshing(false);
  };

  const getRiskColor = (nivel: string) => {
    switch (nivel) {
      case 'Bajo': return colors.riskLow;
      case 'Medio': return colors.riskMedium;
      case 'Alto': return colors.riskHigh;
      default: return colors.textSecondary;
    }
  };

  // Stats
  const insigniasCount = [
    progreso?.arquitecto_bioactivo,
    progreso?.disenador_preventivo,
    progreso?.agente_metabolico,
  ].filter(Boolean).length;

  const retosCount = [
    progreso?.reto_caminar_completado,
    progreso?.reto_redisena_completado,
    progreso?.reto_comida_completado,
    progreso?.reto_verde_completado,
    progreso?.reto_documento_completado,
  ].filter(Boolean).length;

  const cursoCount = progreso?.curso_insulina_completado ? 1 : 0;
  const puntos = progreso?.puntos_totales || 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.headerSection}>
        <Text style={[styles.greeting, { color: colors.textSecondary }]}>
          Hola, {perfil?.nombre || user?.email?.split('@')[0] || 'Usuario'} 👋
        </Text>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Tu Salud Territorial
        </Text>
      </View>

      {/* Tarjeta de Riesgo IARRI */}
      <View style={[styles.riskCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>
          ÍNDICE IARRI
        </Text>
        {iarriResult ? (
          <>
            <View style={styles.riskValueRow}>
              <Text style={[styles.riskValue, { color: getRiskColor(iarriResult.nivel) }]}>
                {iarriResult.iarri.toFixed(3)}
              </Text>
              <View style={[styles.riskBadge, { backgroundColor: getRiskColor(iarriResult.nivel) + '20' }]}>
                <Text style={[styles.riskBadgeText, { color: getRiskColor(iarriResult.nivel) }]}>
                  {iarriResult.nivel}
                </Text>
              </View>
            </View>
            {territorio && (
              <Text style={[styles.municipioText, { color: colors.textSecondary }]}>
                📍 {territorio.municipio}, {territorio.estado}
              </Text>
            )}

            {/* Desglose */}
            <View style={styles.desgloseContainer}>
              <Text style={[styles.desgloseTitle, { color: colors.text }]}>
                Desglose de Variables
              </Text>
              {iarriResult.desglose.map((d, i) => (
                <View key={i} style={styles.desgloseRow}>
                  <Text style={[styles.desgloseName, { color: colors.text }]}>
                    {d.componente}
                  </Text>
                  <View style={styles.desgloseBarContainer}>
                    <View
                      style={[
                        styles.desgloseBar,
                        {
                          width: `${d.contribucion / 0.25 * 100}%`,
                          backgroundColor: getRiskColor(
                            d.contribucion / d.peso > 0.66 ? 'Alto' :
                              d.contribucion / d.peso > 0.33 ? 'Medio' : 'Bajo'
                          ),
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.desgloseValue, { color: colors.textSecondary }]}>
                    {(d.contribucion * 100).toFixed(1)}%
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🏘️</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No hay datos de tu territorio aún.{'\n'}Pide a tu administrador que asocie tu perfil con un municipio.
            </Text>
          </View>
        )}
      </View>

      {/* Info Cards */}
      <View style={styles.infoRow}>
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.infoEmoji}>⭐</Text>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Puntos</Text>
          <Text style={[styles.infoValue, { color: colors.tint }]}>{puntos}</Text>
        </View>
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.infoEmoji}>🏅</Text>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Insignias</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>{insigniasCount}/3</Text>
        </View>
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.infoEmoji}>🎯</Text>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Retos</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>{retosCount}/5</Text>
        </View>
      </View>

      {/* Quick status */}
      <View style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.statusTitle, { color: colors.text }]}>Estado del programa</Text>
        <View style={styles.statusRow}>
          <Text style={styles.statusEmoji}>{cursoCount ? '✅' : '⬜'}</Text>
          <Text style={[styles.statusText, { color: colors.text }]}>Microcurso</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusEmoji}>{retosCount === 5 ? '✅' : `${retosCount}/5`}</Text>
          <Text style={[styles.statusText, { color: colors.text }]}>Retos completados</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusEmoji}>{(progreso?.acciones_implementadas || 0) > 0 ? '✅' : '⬜'}</Text>
          <Text style={[styles.statusText, { color: colors.text }]}>Acciones implementadas: {progreso?.acciones_implementadas || 0}</Text>
        </View>
      </View>

      {/* Cerrar sesión */}
      <TouchableOpacity
        style={[styles.logoutButton, { borderColor: colors.danger }]}
        onPress={signOut}
      >
        <Text style={[styles.logoutText, { color: colors.danger }]}>
          Cerrar Sesión
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 60 },
  headerSection: { marginBottom: 24 },
  greeting: { fontSize: 15, marginBottom: 4 },
  headerTitle: { fontSize: 28, fontWeight: '800' },
  riskCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  riskValueRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  riskValue: { fontSize: 40, fontWeight: '800' },
  riskBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  riskBadgeText: { fontSize: 14, fontWeight: '700' },
  municipioText: { fontSize: 14, marginTop: 4 },
  desgloseContainer: { marginTop: 20 },
  desgloseTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  desgloseRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  desgloseName: { fontSize: 13, width: 120 },
  desgloseBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  desgloseBar: { height: '100%', borderRadius: 4 },
  desgloseValue: { fontSize: 12, width: 45, textAlign: 'right' },
  emptyState: { alignItems: 'center', paddingVertical: 24 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  infoRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  infoCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  infoEmoji: { fontSize: 28, marginBottom: 8 },
  infoLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  infoValue: { fontSize: 20, fontWeight: '800' },
  statusCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  statusTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  statusEmoji: { fontSize: 18, width: 30 },
  statusText: { fontSize: 14, flex: 1 },
  logoutButton: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 40,
  },
  logoutText: { fontSize: 15, fontWeight: '600' },
});
