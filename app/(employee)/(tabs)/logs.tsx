import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  RefreshControl,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { api } from '@/api/axios';
import { useAuthStore } from '@/store/authStore';

type FilterType = 'today' | 'week' | 'month' | 'all';

interface AttendanceRecord {
  _id: string;
  In_Time: string;
  Out_time?: string;
  total_hours?: string;
  Todays_Task?: string;
  createdAt: string;
}

const filterConfig = {
  today: { label: 'Today', icon: 'today-outline' },
  week: { label: 'Week', icon: 'calendar-outline' },
  month: { label: 'Month', icon: 'calendar' },
  all: { label: 'All', icon: 'infinite-outline' }
};

export default function LogsScreen() {
  const { user } = useAuthStore();
  
  const [filter, setFilter] = useState<FilterType>('today');
  const [logs, setLogs] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState({ totalDays: 0, totalHours: '0h 0m', avgPerDay: '0h 0m' });
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const safeRender = (value: any): string => {
    if (value === null || value === undefined) return '--';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return String(value);
    
    if (typeof value === 'object') {
      if ('hours' in value || 'minutes' in value || 'seconds' in value) {
        const hours = value.hours || 0;
        const minutes = value.minutes || 0;
        const seconds = value.seconds || 0;
        
        if (hours > 0) {
          return `${hours}h ${minutes}m`;
        } else if (minutes > 0) {
          return `${minutes}m ${seconds}s`;
        } else {
          return `${seconds}s`;
        }
      }
      
      if (value instanceof Date) {
        return value.toLocaleDateString('en-US');
      }
      
      try {
        return JSON.stringify(value);
      } catch {
        return 'Invalid data';
      }
    }
    
    return String(value);
  };

  const formatDisplayTime = (value: string | null | undefined): string => {
    if (!value || value === '') return '--:--';

    try {
      if (typeof value === 'string' && /^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) {
        const parts = value.split(':');
        if (parts.length >= 2) {
          let hours = parseInt(parts[0]);
          const minutes = parts[1];
          if (isNaN(hours)) return value;
          const ampm = hours >= 12 ? 'PM' : 'AM';
          hours = hours % 12 || 12;
          return `${hours}:${minutes} ${ampm}`;
        }
        return value;
      }

      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      }

      return String(value);
    } catch (error) {
      return String(value || '--:--');
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      if (!dateString) return 'Invalid Date';
      
      const d = new Date(dateString);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-US', { 
          weekday: 'short', 
          month: 'short', 
          day: 'numeric', 
          year: 'numeric' 
        });
      }
      return String(dateString);
    } catch (error) {
      return String(dateString || 'Invalid Date');
    }
  };

  const convertTimeObjectToString = (timeObj: any): string => {
    if (!timeObj) return '0h 0m';
    if (typeof timeObj === 'string') return timeObj;
    
    if (typeof timeObj === 'object') {
      const hours = timeObj.hours || 0;
      const minutes = timeObj.minutes || 0;
      const seconds = timeObj.seconds || 0;
      
      if (hours > 0) {
        return `${hours}h ${minutes}m`;
      } else if (minutes > 0) {
        return `${minutes}m ${seconds}s`;
      } else {
        return `${seconds}s`;
      }
    }
    
    return String(timeObj || '0h 0m');
  };

  const fetchLogs = async (currentFilter: FilterType) => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }
    
    if (!refreshing) setIsLoading(true);

    try {
      const response = await api.post('/fill/getAttendance', {
        userId: user.id,
        filter: currentFilter
      });

      if (response.data.success) {
        setLogs(response.data.attendance || []);
        
        const totalHours = convertTimeObjectToString(response.data.total_hours);
        const avgPerDay = convertTimeObjectToString(response.data.avg_per_day);
        
        setStats({
          totalDays: typeof response.data.total_days === 'number' ? response.data.total_days : 0,
          totalHours: totalHours,
          avgPerDay: avgPerDay,
        });
      } else {
        setLogs([]);
        setStats({ totalDays: 0, totalHours: '0h 0m', avgPerDay: '0h 0m' });
      }
    } catch (error: any) {
      if (error.response?.status !== 404) {
        Toast.show({
          type: 'error',
          text1: 'Fetch Failed',
          text2: error.response?.data?.message || 'Could not fetch logs.',
        });
      }
      setLogs([]);
      setStats({ totalDays: 0, totalHours: '0h 0m', avgPerDay: '0h 0m' });
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs(filter);
  }, [filter]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLogs(filter);
  };

  const getFilterIcon = (filterType: FilterType): keyof typeof Ionicons.glyphMap => {
    return filterConfig[filterType].icon as keyof typeof Ionicons.glyphMap;
  };

  const getStatusColor = (log: AttendanceRecord) => {
    if (!log.Out_time) return '#10b981';
    return '#3b82f6';
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.Name?.split(' ')[0] || 'Employee'}</Text>
            <Text style={styles.pageTitle}>Attendance Logs</Text>
          </View>
          {/* <View style={styles.profileButton}>
            <View style={styles.profileGradient}>
              {/* <Text style={styles.profileInitial}>
                {user?.Name?.charAt(0) || 'U'}
              </Text> */}
            {/* </View> */}
          {/* </View> */} 
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            {(['today', 'week', 'month', 'all'] as FilterType[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTab, filter === tab && styles.activeFilterTab]}
                onPress={() => setFilter(tab)}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={getFilterIcon(tab)} 
                  size={18} 
                  color={filter === tab ? '#3b82f6' : '#94a3b8'} 
                />
                <Text style={[styles.filterTabText, filter === tab && styles.activeFilterTabText]}>
                  {filterConfig[tab].label}
                </Text>
                {filter === tab && <View style={styles.filterActiveDot} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, styles.statCardLeft]}>
              <View style={[styles.statIconContainer, styles.statIconBlue]}>
                <Ionicons name="calendar-outline" size={20} color="#fff" />
              </View>
              <Text style={styles.statValue}>{safeRender(stats.totalDays)}</Text>
              <Text style={styles.statLabel}>Days</Text>
            </View>

            <View style={[styles.statCard, styles.statCardCenter]}>
              <View style={[styles.statIconContainer, styles.statIconGreen]}>
                <Feather name="clock" size={20} color="#fff" />
              </View>
              <Text style={styles.statValue}>{safeRender(stats.totalHours)}</Text>
              <Text style={styles.statLabel}>Worked</Text>
            </View>

            <View style={[styles.statCard, styles.statCardRight]}>
              <View style={[styles.statIconContainer, styles.statIconPurple]}>
                <Ionicons name="trending-up-outline" size={20} color="#fff" />
              </View>
              <Text style={styles.statValue}>{safeRender(stats.avgPerDay)}</Text>
              <Text style={styles.statLabel}>Daily Avg</Text>
            </View>
          </View>
        </View>

        {/* Logs List */}
        {isLoading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.loadingText}>Loading your logs...</Text>
          </View>
        ) : logs.length === 0 ? (
          <ScrollView 
            contentContainerStyle={styles.emptyContainer}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#3b82f6" />}
          >
            <View style={styles.emptyContent}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="calendar-outline" size={64} color="#cbd5e1" />
              </View>
              <Text style={styles.emptyTitle}>No Logs Found</Text>
              <Text style={styles.emptyText}>
                You haven't clocked in yet for this period.
              </Text>
              <TouchableOpacity style={styles.emptyButton} onPress={handleRefresh}>
                <View style={styles.emptyButtonGradient}>
                  <Ionicons name="refresh-outline" size={20} color="#fff" />
                  <Text style={styles.emptyButtonText}>Refresh</Text>
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : (
          <ScrollView 
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#3b82f6" />}
            contentContainerStyle={styles.logsContainer}
          >
            {logs.map((log) => {
              const formattedDate = formatDate(log.createdAt);
              const inTime = formatDisplayTime(log.In_Time);
              const outTime = log.Out_time ? formatDisplayTime(log.Out_time) : 'Active Now';
              const hoursDisplay = log.Out_time ? (log.total_hours || 'Absent') : 'Active Now';
              const statusColor = getStatusColor(log);
              const isActive = !log.Out_time;
              
              return (
                <View key={log._id || Math.random().toString()} style={[styles.logCard, isActive && styles.logCardActive]}>
                  <View style={styles.logCardHeader}>
                    <View style={styles.logDateContainer}>
                      <View style={styles.logDateIcon}>
                        <Ionicons name="calendar-outline" size={16} color="#3b82f6" />
                      </View>
                      <Text style={styles.logDate}>{formattedDate}</Text>
                    </View>
                    <View style={[styles.logStatusBadge, { backgroundColor: `${statusColor}15` }]}>
                      <Ionicons 
                        name={isActive ? 'checkmark-circle' : 'time-outline'} 
                        size={14} 
                        color={statusColor} 
                      />
                      <Text style={[styles.logStatusText, { color: statusColor }]}>
                        {isActive ? 'Active' : 'Completed'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.logDivider} />

                  <View style={styles.logDetails}>
                    <View style={styles.logTimeContainer}>
                      <View style={styles.logTimeItem}>
                        <View style={[styles.logTimeDot, { backgroundColor: '#3b82f6' }]} />
                        <View>
                          <Text style={styles.logTimeLabel}>Check In</Text>
                          <Text style={styles.logTimeValue}>{inTime}</Text>
                        </View>
                      </View>
                      <View style={styles.logTimeArrow}>
                        <Ionicons name="arrow-forward" size={16} color="#cbd5e1" />
                      </View>
                      <View style={styles.logTimeItem}>
                        <View style={[styles.logTimeDot, { backgroundColor: isActive ? '#10b981' : '#94a3b8' }]} />
                        <View>
                          <Text style={styles.logTimeLabel}>Check Out</Text>
                          <Text style={[styles.logTimeValue, isActive && styles.logTimeValueActive]}>
                            {outTime}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.logHoursContainer}>
                      <Feather name="clock" size={16} color="#64748b" />
                      <Text style={styles.logHoursText}>{safeRender(hoursDisplay)}</Text>
                    </View>
                  </View>

                  {log.Todays_Task && (
                    <View style={styles.logTaskContainer}>
                      <Ionicons name="clipboard-outline" size={14} color="#94a3b8" />
                      <Text style={styles.logTask} numberOfLines={1}>
                        {log.Todays_Task}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
            <View style={styles.footerSpacer} />
          </ScrollView>
        )}
        <Toast />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
    // marginBottom: 5,
    marginTop:17
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.5,
    marginTop: 10,
    marginBottom:4,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  profileGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
  },
  profileInitial: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  filterWrapper: {
    marginBottom: 16,
  },
  filterScroll: {
    flexDirection: 'row',
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginRight: 8,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    gap: 8,
    position: 'relative',
  },
  activeFilterTab: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  activeFilterTabText: {
    color: '#3b82f6',
  },
  filterActiveDot: {
    position: 'absolute',
    bottom: 4,
    left: '50%',
    marginLeft: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3b82f6',
  },
  statsContainer: {
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  statCardLeft: {
    borderRightWidth: 1,
    borderRightColor: '#f1f5f9',
  },
  statCardCenter: {
    borderRightWidth: 1,
    borderRightColor: '#f1f5f9',
  },
  statCardRight: {
    // No border
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginBottom: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statIconBlue: {
    backgroundColor: '#3b82f6',
  },
  statIconGreen: {
    backgroundColor: '#10b981',
  },
  statIconPurple: {
    backgroundColor: '#8b5cf6',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  logsContainer: {
    paddingBottom: 20,
  },
  logCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  logCardActive: {
    borderColor: '#d1fae5',
    borderWidth: 2,
  },
  logCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logDateIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  logStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  logStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  logDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginBottom: 10,
  },
  logDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logTimeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  logTimeLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  logTimeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  logTimeValueActive: {
    color: '#10b981',
  },
  logTimeArrow: {
    paddingHorizontal: 4,
  },
  logHoursContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  logHoursText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  logTaskContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 8,
  },
  logTask: {
    fontSize: 13,
    color: '#64748b',
    flex: 1,
  },
  footerSpacer: {
    height: 20,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyContent: {
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 32,
  },
  emptyButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: '#3b82f6',
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});