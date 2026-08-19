import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform, 
  AppState, 
  AppStateStatus, 
  ScrollView, 
  RefreshControl,
  Animated,
  Dimensions,
  StatusBar,
  SafeAreaView
} from 'react-native';
import * as Location from 'expo-location';
import Toast from 'react-native-toast-message';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/axios'; 
import { useAuthStore } from '@/store/authStore';
import { 
  MaterialIcons,
  FontAwesome5,
  Ionicons,
  Feather,
  Octicons,
  AntDesign
} from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

export default function App() {
  const { user, logout } = useAuthStore(); 
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // Local Form States
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [lateReason, setLateReason] = useState('');
  const [showCheckOutForm, setShowCheckOutForm] = useState(false);
  const [taskHeading, setTaskHeading] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [earlyReason, setEarlyReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Animate on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const formatDisplayTime = (value: string | null) => {
    if (!value) return '-- : --';

    try {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
      }
      
      if (typeof value === 'string' && value.includes(':')) {
        const parts = value.split(':');
        if (parts.length >= 2) {
          let hours = parseInt(parts[0]);
          const minutes = parts[1];
          const ampm = hours >= 12 ? 'PM' : 'AM';
          hours = hours % 12 || 12;
          return `${hours}:${minutes} ${ampm}`;
        }
      }
      
      return value;
    } catch (error) {
      return value || '-- : --';
    }
  };

  // --- 1. TANSTACK QUERY: FETCH TODAY'S STATUS ---
  const fetchStatusFn = async () => {
    if (!user?.id) return null;

    try {
      const response = await api.get(`/fill/get_emp_status?userId=${user.id}`);
      const payload = response?.data?.data ?? response?.data ?? null;

      if (!payload) {
        return { isPresent: false, isShiftCompleted: false, checkInTime: null, checkOutTime: null };
      }

      const inTime =
        payload.In_Time ??
        payload.in_time ??
        payload.inTime ??
        payload.checkInTime ??
        null;

      const outTime =
        payload.Out_time ??
        payload.out_time ??
        payload.outTime ??
        payload.checkOutTime ??
        null;

      if (outTime && outTime !== '') {
        return {
          isPresent: false,
          isShiftCompleted: true,
          checkInTime: inTime,
          checkOutTime: outTime,
        };
      }

      if (inTime && inTime !== '') {
        return {
          isPresent: true,
          isShiftCompleted: false,
          checkInTime: inTime,
          checkOutTime: null,
        };
      }

      return {
        isPresent: false,
        isShiftCompleted: false,
        checkInTime: null,
        checkOutTime: null,
      };
    } catch (error: any) {
      if (error?.response?.status === 202) {
        return { isPresent: false, isShiftCompleted: false, checkInTime: null, checkOutTime: null };
      }

      console.log('Status fetch error:', error?.response?.data || error);
      return { isPresent: false, isShiftCompleted: false, checkInTime: null, checkOutTime: null };
    }
  };

  const { 
    data: statusData, 
    isLoading: isStatusLoading, 
    isRefetching, 
    refetch 
  } = useQuery({
    queryKey: ['todayStatus', user?.id],
    queryFn: fetchStatusFn,
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 60,
  });

  // Derived state from TanStack cache
  const isPresent = statusData?.isPresent || false;
  const isShiftCompleted = statusData?.isShiftCompleted || false;
  const checkInTime = statusData?.checkInTime;
  const checkOutTime = statusData?.checkOutTime;

  // --- 2. FOREGROUND APP STATE LISTENER ---
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        refetch();
      }
    });
    return () => subscription.remove();
  }, [refetch]);

  // --- HELPER LOGIC ---
  const isCurrentlyLate = () => {
    const now = new Date();
    return (now.getHours() * 60 + now.getMinutes()) > (9 * 60);
  };

  const getTodayDateString = () => {
    return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  };

  const fetchCurrentLocation = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Permission denied', text2: 'Location access is required.' });
      return null;
    }
    try {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      return location.coords;
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Location Error', text2: 'Could not fetch current location.' });
      return null;
    }
  };

  const getApiDateTime = () => new Date().toISOString();

  const buildAttendancePayload = (coords: { latitude: number; longitude: number }) => {
    if (!user?.id) {
      Toast.show({
        type: 'error',
        text1: 'Session expired',
        text2: 'Please login again.',
      });
      return null;
    }

    return {
      lat: Number(coords.latitude.toFixed(6)),
      lng: Number(coords.longitude.toFixed(6)),
      time: getApiDateTime(),
      userId: user.id,
    };
  };

  // --- ACTIONS ---
  const handleConfirmCheckIn = async () => {
    setIsSubmitting(true);
    const coords = await fetchCurrentLocation();

    if (!coords) {
      setIsSubmitting(false);
      return;
    }

    const payload = {
      ...buildAttendancePayload(coords),
      late_reason: lateReason || undefined,
    };

    if (!payload) {
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await api.post('/fill/in-time', payload);

      setShowCheckInForm(false);
      setLateReason('');
      await refetch();

      Toast.show({
        type: response.data?.isOutside ? 'info' : 'success',
        text1: response.data?.isOutside ? 'Notice' : 'Checked In',
        text2: response.data?.isOutside
          ? 'Attendance marked outside premises.'
          : 'Have a great workday!',
      });
    } catch (error: any) {
      console.log('Check-in error:', error?.response?.data);
      Toast.show({
        type: 'error',
        text1: 'Check In Failed',
        text2: error?.response?.data?.message || 'Server error occurred.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCheckOut = async () => {
    if (!taskHeading.trim() || !taskDescription.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Missing Details',
        text2: 'Please log your daily tasks.',
      });
      return;
    }

    setIsSubmitting(true);
    const coords = await fetchCurrentLocation();

    if (!coords) {
      setIsSubmitting(false);
      return;
    }

    const basePayload = buildAttendancePayload(coords);
    if (!basePayload) {
      setIsSubmitting(false);
      return;
    }

    const payload = {
      ...basePayload,
      task: taskHeading,
      T_reason: lateReason || undefined,
      early_going_reason: earlyReason || undefined,
      remarks: taskDescription,
    };

    try {
      const response = await api.post('/fill/out-time', payload);

      setShowCheckOutForm(false);
      setTaskHeading('');
      setTaskDescription('');
      setLateReason('');
      setEarlyReason('');
      await refetch();

      const totalHours = response.data?.attendance?.total_hours || 'your shift';
      Toast.show({
        type: response.data?.isOutside ? 'info' : 'success',
        text1: 'Shift Ended',
        text2: response.data?.isOutside
          ? `Logged ${totalHours}. (Outside Premises)`
          : `You logged ${totalHours} today.`,
      });
    } catch (error: any) {
      console.log('Check-out error:', error?.response?.data);
      Toast.show({
        type: 'error',
        text1: 'Check Out Failed',
        text2: error?.response?.data?.message || 'Server error occurred.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isStatusLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Syncing Dashboard...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.innerContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.dateText}>{getTodayDateString()}</Text>
              <Text style={styles.greeting}>Hello, {user?.Name?.split(' ')[0] || 'Employee'} 👤</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
              <Ionicons name="log-out-outline" size={20} color="#ef4444" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={<RefreshControl refreshing={isRefetching && !isStatusLoading} onRefresh={refetch} tintColor="#6366f1" />}
            contentContainerStyle={styles.scrollContent}
          >
            <Animated.View 
              style={[
                styles.statusCard,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }]
                }
              ]}
            >
              <LinearGradient
                colors={['#ffffff', '#f8fafc']}
                style={styles.statusCardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.statusHeaderRow}>
                  <Text style={styles.cardTitle}>
                    <FontAwesome5 name="calendar-alt" size={14} color="#6366f1" /> TODAY'S SHIFT
                  </Text>
                  <View style={[styles.statusDot, { backgroundColor: isPresent ? '#10b981' : isShiftCompleted ? '#6366f1' : '#94a3b8' }]} />
                </View>

                <Text style={[styles.statusMainText, { color: isPresent ? '#10b981' : isShiftCompleted ? '#6366f1' : '#64748b' }]}>
                  {isShiftCompleted ? '✅ Shift Completed' : isPresent ? '🟢 Active Check-In' : '⚪ Currently Offline'}
                </Text>

                <View style={styles.timeGrid}>
                  <View style={styles.timeBlock}>
                    <View style={styles.timeIconContainer}>
                      <FontAwesome5 name="sign-in-alt" size={16} color="#6366f1" />
                    </View>
                    <Text style={styles.timeLabel}>CHECK IN</Text>
                    <Text style={styles.timeValue}>{formatDisplayTime(checkInTime)}</Text>
                    {isPresent && <View style={styles.activePulse} />}
                  </View>
                  <View style={styles.timeDivider} />
                  <View style={styles.timeBlock}>
                    <View style={styles.timeIconContainer}>
                      <FontAwesome5 name="sign-out-alt" size={16} color="#6366f1" />
                    </View>
                    <Text style={styles.timeLabel}>CHECK OUT</Text>
                    <Text style={styles.timeValue}>{formatDisplayTime(checkOutTime)}</Text>
                  </View>
                </View>
              </LinearGradient>
            </Animated.View>

            {/* ACTION BUTTONS & FORMS */}
            {!isPresent && !isShiftCompleted && !showCheckInForm && (
              <TouchableOpacity 
                style={styles.primaryBtn} 
                onPress={() => isCurrentlyLate() ? setShowCheckInForm(true) : handleConfirmCheckIn()} 
                disabled={isSubmitting}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#6366f1', '#8b5cf6']}
                  style={styles.primaryBtnGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <MaterialIcons name="login" size={24} color="#fff" />
                      <Text style={styles.btnText}>Check In Now</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            )}

            {!isPresent && !isShiftCompleted && showCheckInForm && (
              <View style={styles.formContainer}>
                <LinearGradient
                  colors={['#ffffff', '#fef9e7']}
                  style={styles.formGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.formHeader}>
                    <View style={styles.formIconContainer}>
                      <MaterialIcons name="access-time" size={24} color="#fff" />
                    </View>
                    <Text style={styles.formTitle}>Late Arrival Log</Text>
                  </View>
                  <TextInput 
                    style={styles.input} 
                    placeholderTextColor="#94a3b8" 
                    placeholder="Reason for late arrival (Optional)" 
                    value={lateReason} 
                    onChangeText={setLateReason} 
                  />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmCheckIn} disabled={isSubmitting}>
                    <LinearGradient
                      colors={['#6366f1', '#8b5cf6']}
                      style={styles.primaryBtnGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Confirm Check In</Text>}
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => {
                    setShowCheckInForm(false);
                    setLateReason('');
                  }}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            )}

            {isPresent && !showCheckOutForm && (
              <TouchableOpacity 
                style={styles.secondaryBtn} 
                onPress={() => setShowCheckOutForm(true)}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#f59e0b', '#f97316']}
                  style={styles.secondaryBtnGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <MaterialIcons name="logout" size={24} color="#fff" />
                  <Text style={styles.btnText}>Check Out Shift</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            {isPresent && showCheckOutForm && (
              <View style={styles.formContainer}>
                <LinearGradient
                  colors={['#ffffff', '#e0f2fe']}
                  style={styles.formGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.formHeader}>
                    <View style={[styles.formIconContainer, { backgroundColor: '#f59e0b' }]}>
                      <FontAwesome5 name="tasks" size={22} color="#fff" />
                    </View>
                    <Text style={styles.formTitle}>Daily Task Log</Text>
                  </View>
                  
                  <TextInput 
                    style={styles.input} 
                    placeholderTextColor="#94a3b8" 
                    placeholder="Main Task (e.g., App UI)" 
                    value={taskHeading} 
                    onChangeText={setTaskHeading} 
                  />
                  
                  <TextInput 
                    style={[styles.input, styles.textArea]} 
                    placeholderTextColor="#94a3b8" 
                    placeholder="Brief description of work done..." 
                    value={taskDescription} 
                    onChangeText={setTaskDescription} 
                    multiline={true} 
                  />
                  
                  <TextInput 
                    style={styles.input} 
                    placeholderTextColor="#94a3b8" 
                    placeholder="Reason for leaving early (if applicable)" 
                    value={earlyReason} 
                    onChangeText={setEarlyReason} 
                  />
                  
                  <TextInput 
                    style={styles.input} 
                    placeholderTextColor="#94a3b8" 
                    placeholder="Reason for late arrival (if applicable)" 
                    value={lateReason} 
                    onChangeText={setLateReason} 
                  />
                  
                  <TouchableOpacity style={styles.secondaryBtn} onPress={handleConfirmCheckOut} disabled={isSubmitting}>
                    <LinearGradient
                      colors={['#f59e0b', '#f97316']}
                      style={styles.secondaryBtnGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Submit & Check Out</Text>}
                    </LinearGradient>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => {
                    setShowCheckOutForm(false);
                    setLateReason('');
                    setEarlyReason('');
                    setTaskHeading('');
                    setTaskDescription('');
                  }}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            )}
          </ScrollView>
        </View>
        <Toast />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// --- PREMIUM STYLES ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: { 
    flex: 1, 
    backgroundColor: '#f8fafc' 
  },
  innerContainer: { 
    flex: 1 
  },
  centerContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: '#f8fafc' 
  },
  loadingText: { 
    marginTop: 12, 
    color: '#64748b', 
    fontSize: 15, 
    fontWeight: '500' 
  },
  
  header: { 
    paddingHorizontal: 24, 
    paddingTop: 20, 
    paddingBottom: 16, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: '#ffffff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#f1f5f9' 
  },
  dateText: { 
    fontSize: 12, 
    textTransform: 'uppercase', 
    color: '#94a3b8', 
    fontWeight: '600', 
    letterSpacing: 0.5, 
    marginBottom: 2, 
    marginTop: 20
  },
  greeting: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#0f172a' 
  },
  logoutBtn: { 
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2', 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    borderRadius: 20,
    gap: 6,
  },
  logoutText: { 
    color: '#ef4444', 
    fontWeight: '600', 
    fontSize: 13 
  },

  scrollContent: { 
    padding: 20, 
    paddingBottom: 40, 
    flexGrow: 1 
  },

  statusCard: { 
    borderRadius: 24, 
    shadowColor: '#6366f1', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.08, 
    shadowRadius: 16, 
    elevation: 6, 
    marginBottom: 24, 
    borderWidth: 1, 
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  statusCardGradient: {
    padding: 24,
  },
  statusHeaderRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 12 
  },
  cardTitle: { 
    fontSize: 12, 
    color: '#94a3b8', 
    fontWeight: '700', 
    letterSpacing: 0.8 
  },
  statusDot: { 
    width: 12, 
    height: 12, 
    borderRadius: 6 
  },
  statusMainText: { 
    fontSize: 20, 
    fontWeight: '700', 
    marginBottom: 20 
  },
  
  timeGrid: { 
    flexDirection: 'row', 
    backgroundColor: '#f8fafc', 
    borderRadius: 16, 
    padding: 16, 
    borderWidth: 1, 
    borderColor: '#e2e8f0' 
  },
  timeBlock: { 
    flex: 1, 
    alignItems: 'center',
    position: 'relative',
    gap: 4,
  },
  timeIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#eef2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeDivider: { 
    width: 1, 
    backgroundColor: '#e2e8f0', 
    marginHorizontal: 16 
  },
  timeLabel: { 
    fontSize: 10, 
    color: '#94a3b8', 
    fontWeight: '700', 
    marginTop: 4,
    marginBottom: 4, 
    letterSpacing: 0.8 
  },
  timeValue: { 
    fontSize: 18, 
    color: '#0f172a', 
    fontWeight: '700' 
  },
  activePulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginTop: 4,
  },

  primaryBtn: { 
    borderRadius: 16, 
    overflow: 'hidden',
    shadowColor: '#6366f1', 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.25, 
    shadowRadius: 12,
    elevation: 6,
  },
  primaryBtnGradient: { 
    paddingVertical: 16, 
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'center',
    gap: 10,
  },
  secondaryBtn: { 
    borderRadius: 16, 
    overflow: 'hidden',
    shadowColor: '#f59e0b', 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.25, 
    shadowRadius: 12,
    elevation: 6,
  },
  secondaryBtnGradient: { 
    paddingVertical: 16, 
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'center',
    gap: 10,
  },
  btnText: { 
    color: '#ffffff', 
    fontSize: 16, 
    fontWeight: '700' 
  },

  formContainer: { 
    borderRadius: 24, 
    overflow: 'hidden',
    borderWidth: 1, 
    borderColor: '#e2e8f0',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  formGradient: {
    padding: 24,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  formIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#0f172a' 
  },
  input: { 
    backgroundColor: '#f8fafc', 
    color: '#0f172a', 
    borderRadius: 12, 
    padding: 16, 
    marginBottom: 14, 
    fontSize: 15, 
    borderWidth: 1, 
    borderColor: '#e2e8f0' 
  },
  textArea: { 
    height: 100, 
    textAlignVertical: 'top' 
  },
  cancelBtn: { 
    marginTop: 16, 
    alignItems: 'center' 
  },
  cancelBtnText: { 
    color: '#94a3b8', 
    fontSize: 15, 
    fontWeight: '600' 
  }
});