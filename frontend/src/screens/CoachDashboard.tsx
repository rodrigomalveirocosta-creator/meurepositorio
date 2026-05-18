import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { colors, spacing, fontSize, globalStyles } from '../utils/theme';
import apiService from '../services/api';

interface DashboardStats {
  totalClients: number;
  activeClients: number;
  inactiveClients: number;
  activeTrainingPrograms: number;
}

interface Alert {
  clientId: string;
  clientName: string;
  clientEmail: string;
}

export default function CoachDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [recentCheckins, setRecentCheckins] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = async () => {
    try {
      const response = await apiService.getDashboard();
      if (response.success) {
        setStats(response.data.stats);
        setAlerts(response.data.alerts.clientsWithoutCheckin);
        setRecentCheckins(response.data.recentCheckins);
      }
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.subtitle}>Visão geral dos teus clientes</Text>
        </View>

        {/* Stats Cards */}
        {stats && (
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalClients}</Text>
              <Text style={styles.statLabel}>Total Clientes</Text>
            </View>
            <View style={[styles.statCard, styles.statCardActive]}>
              <Text style={[styles.statValue, { color: colors.success }]}>{stats.activeClients}</Text>
              <Text style={styles.statLabel}>Ativos</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: colors.warning }]}>{stats.inactiveClients}</Text>
              <Text style={styles.statLabel}>Inativos</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: colors.primary }]}>{stats.activeTrainingPrograms}</Text>
              <Text style={styles.statLabel}>Treinos Ativos</Text>
            </View>
          </View>
        )}

        {/* Alerts Section */}
        {alerts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚠️ Atenção Necessária</Text>
            <Text style={styles.sectionSubtitle}>
              {alerts.length} cliente(s) sem check-in há 3+ dias
            </Text>
            
            {alerts.map((alert) => (
              <TouchableOpacity key={alert.clientId} style={styles.alertCard}>
                <View style={styles.alertContent}>
                  <Text style={styles.alertName}>{alert.clientName}</Text>
                  <Text style={styles.alertEmail}>{alert.clientEmail}</Text>
                </View>
                <Text style={styles.alertAction}>Contactar</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Check-ins */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Check-ins Recentes</Text>
          
          {recentCheckins.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Sem check-ins recentes</Text>
            </View>
          ) : (
            recentCheckins.map((checkin) => (
              <View key={checkin.id} style={styles.checkinCard}>
                <View style={styles.checkinHeader}>
                  <Text style={styles.checkinClientName}>
                    {checkin.client.user.name}
                  </Text>
                  <Text style={styles.checkinDate}>
                    {new Date(checkin.date).toLocaleDateString('pt-PT')}
                  </Text>
                </View>
                
                <View style={styles.checkinMetrics}>
                  {checkin.energyLevel && (
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>{checkin.energyLevel}/10</Text>
                      <Text style={styles.metricLabel}>Energia</Text>
                    </View>
                  )}
                  {checkin.sleepQuality && (
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>{checkin.sleepQuality}/10</Text>
                      <Text style={styles.metricLabel}>Sono</Text>
                    </View>
                  )}
                  {checkin.weight && (
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>{checkin.weight}kg</Text>
                      <Text style={styles.metricLabel}>Peso</Text>
                    </View>
                  )}
                </View>
                
                {checkin.mood && (
                  <Text style={styles.checkinMood}>"{checkin.mood}"</Text>
                )}
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ações Rápidas</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionButtonText}>+ Novo Cliente</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionButtonText}>+ Criar Treino</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionButtonText}>+ Plano Nutricional</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: 'bold',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statCardActive: {
    borderColor: colors.success,
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: 'bold',
    color: colors.text,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  alertCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  alertContent: {
    flex: 1,
  },
  alertName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  alertEmail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  alertAction: {
    fontSize: fontSize.sm,
    color: colors.primary,
    fontWeight: '600',
  },
  checkinCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  checkinHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  checkinClientName: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
  },
  checkinDate: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  checkinMetrics: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  metric: {
    marginRight: spacing.lg,
  },
  metricValue: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.primary,
  },
  metricLabel: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  checkinMood: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  actionButtonText: {
    color: colors.background,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
});
