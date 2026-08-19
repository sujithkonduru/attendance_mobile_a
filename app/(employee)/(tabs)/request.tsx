import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/axios';

const { width, height } = Dimensions.get('window');

export default function OutsideRequestScreen() {
  const { user } = useAuthStore();
  const [type, setType] = useState<'In_Time' | 'Out_time'>('In_Time');
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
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

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Toast.show({ 
        type: 'error', 
        text1: 'Missing Reason', 
        text2: 'Please explain why you were outside.' 
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/users/sendOutsideReason', {
        type,
        reason,
        userId: user?.id
      });

      if (response.data.success) {
        Toast.show({ 
          type: 'success', 
          text1: 'Request Sent', 
          text2: 'Your department head has been notified.' 
        });
        setReason('');
      }
    } catch (error: any) {
      Toast.show({ 
        type: 'error', 
        text1: 'Submission Failed', 
        text2: error.response?.data?.message || 'Could not send request.' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeIcon = () => {
    return type === 'In_Time' ? 'log-in-outline' : 'log-out-outline';
  };

  const getTypeColor = () => {
    return type === 'In_Time' ? '#6366f1' : '#f59e0b';
  };

  const getTypeGradient = () => {
    return type === 'In_Time' 
      ? ['#6366f1', '#8b5cf6'] 
      : ['#f59e0b', '#f97316'];
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Section */}
          <Animated.View 
            style={[
              styles.headerSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >
            <View style={styles.headerIconContainer}>
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                style={styles.headerIconGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <FontAwesome5 name="map-marker-alt" size={28} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.pageTitle}>Outside Location Request</Text>
            <Text style={styles.subtitle}>
              Send an approval request to your Department Head if you marked attendance outside the office premises.
            </Text>
          </Animated.View>

          {/* Main Card */}
          <Animated.View 
            style={[
              styles.card,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }]
              }
            ]}
          >
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={styles.cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {/* Attendance Type Selection */}
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="event-note" size={20} color="#6366f1" />
                  <Text style={styles.sectionTitle}>Which attendance are you explaining?</Text>
                </View>
                
                <View style={styles.toggleContainer}>
                  <TouchableOpacity 
                    style={[
                      styles.toggleBtn, 
                      type === 'In_Time' && styles.toggleBtnActive
                    ]} 
                    onPress={() => setType('In_Time')}
                    activeOpacity={0.7}
                  >
                    {type === 'In_Time' && (
                      <LinearGradient
                        colors={['#6366f1', '#8b5cf6']}
                        style={styles.toggleActiveBg}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      />
                    )}
                    <View style={styles.toggleContent}>
                      <Ionicons 
                        name="log-in-outline" 
                        size={20} 
                        color={type === 'In_Time' ? '#fff' : '#64748b'} 
                      />
                      <Text style={[
                        styles.toggleText, 
                        type === 'In_Time' && styles.toggleTextActive
                      ]}>
                        Check In
                      </Text>
                    </View>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[
                      styles.toggleBtn, 
                      type === 'Out_time' && styles.toggleBtnActive
                    ]} 
                    onPress={() => setType('Out_time')}
                    activeOpacity={0.7}
                  >
                    {type === 'Out_time' && (
                      <LinearGradient
                        colors={['#f59e0b', '#f97316']}
                        style={styles.toggleActiveBg}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      />
                    )}
                    <View style={styles.toggleContent}>
                      <Ionicons 
                        name="log-out-outline" 
                        size={20} 
                        color={type === 'Out_time' ? '#fff' : '#64748b'} 
                      />
                      <Text style={[
                        styles.toggleText, 
                        type === 'Out_time' && styles.toggleTextActive
                      ]}>
                        Check Out
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Reason Input */}
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <Feather name="message-square" size={20} color="#6366f1" />
                  <Text style={styles.sectionTitle}>Reason for being outside</Text>
                </View>
                
                <View style={styles.inputWrapper}>
                  <View style={styles.inputIconContainer}>
                    <Feather name="edit-2" size={18} color="#94a3b8" />
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="E.g., Client meeting at their office, Field visit, etc."
                    placeholderTextColor="#94a3b8"
                    value={reason}
                    onChangeText={setReason}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>
                
                <View style={styles.charCount}>
                  <Text style={styles.charCountText}>
                    {reason.length} characters
                  </Text>
                </View>
              </View>

              {/* Submit Button */}
              <TouchableOpacity 
                style={styles.submitBtn} 
                onPress={handleSubmit} 
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={getTypeGradient()}
                  style={styles.submitBtnGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="send-outline" size={22} color="#fff" />
                      <Text style={styles.btnText}>Send to Department Head</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Info Note */}
              <View style={styles.infoNote}>
                <Ionicons name="information-circle-outline" size={18} color="#94a3b8" />
                <Text style={styles.infoText}>
                  Your request will be sent to your department head for approval
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>
        </ScrollView>
        <Toast />
      </KeyboardAvoidingView>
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
    backgroundColor: '#f8fafc',
  },
  scrollContainer: {
    padding: 24,
    paddingTop: 20,
    flexGrow: 1,
  },
  
  // Header Section
  headerSection: {
    alignItems: 'center',
    marginBottom: 28,
  },
  headerIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 36,
    marginBottom: 16,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
    marginTop:15,
  },
  headerIconGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },

  // Main Card
  card: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardGradient: {
    padding: 24,
  },

  // Sections
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
  },

  // Toggle Buttons
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  toggleActiveBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 10,
  },
  toggleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  toggleText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  toggleTextActive: {
    color: '#ffffff',
  },

  // Input
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    minHeight: 120,
  },
  inputIconContainer: {
    marginRight: 12,
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#0f172a',
    padding: 0,
    paddingBottom: 14,
    minHeight: 100,
  },
  charCount: {
    alignItems: 'flex-end',
    marginTop: 6,
    paddingRight: 4,
  },
  charCountText: {
    fontSize: 12,
    color: '#94a3b8',
  },

  // Submit Button
  submitBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnGradient: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Info Note
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
  },
});