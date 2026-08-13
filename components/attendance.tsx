import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import * as Location from 'expo-location';
import Toast from 'react-native-toast-message';

const COMPANY_COORDS = {
  latitude: 14.407513,
  longitude: 79.949118,
};// Update with your coordinates 
const ALLOWED_RADIUS_METERS = 100;

// --- UTILITY ---
const getDistanceInMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export default function App() {
  // Status State
  const [isPresent, setIsPresent] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Forms State
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [lateReason, setLateReason] = useState('');
  const [showCheckOutForm, setShowCheckOutForm] = useState(false);
  const [taskHeading, setTaskHeading] = useState('');
  const [taskDescription, setTaskDescription] = useState('');

  // Check if current time is past 9:00 AM
  const isCurrentlyLate = () => {
    const now = new Date();
    return (now.getHours() * 60 + now.getMinutes()) > (9 * 60);
  };

  const validateLocation = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Permission denied', text2: 'Location access is required.' });
      return false;
    }
    try {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const distance = getDistanceInMeters(location.coords.latitude, location.coords.longitude, COMPANY_COORDS.latitude, COMPANY_COORDS.longitude);
      
      if (distance <= ALLOWED_RADIUS_METERS) return true;
      
      Toast.show({ type: 'error', text1: 'Out of Range', text2: `You are ${distance.toFixed(0)}m away from the office.` });
      return false;
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Location Error', text2: 'Could not fetch current location.' });
      return false;
    }
  };

  const initiateCheckIn = () => {
    if (isCurrentlyLate()) {
      setShowCheckInForm(true);
    } else {
      handleConfirmCheckIn();
    }
  };

  const handleConfirmCheckIn = async () => {
    setIsLoading(true);
    const isAtOffice = await validateLocation();
    
    if (isAtOffice) {
      const now = new Date();
      setCheckInTime(now);
      setIsPresent(true);
      setShowCheckInForm(false);
      
      console.log('--- CHECK IN SUCCESS ---');
      console.log(`Time: ${now.toLocaleTimeString()}`);
      if (lateReason) console.log(`Late Reason: ${lateReason}`);
      
      Toast.show({ type: 'success', text1: 'Checked In Successfully', text2: 'Have a great workday!' });
    }
    setIsLoading(false);
  };

  const handleConfirmCheckOut = async () => {
    if (!taskHeading.trim() || !taskDescription.trim()) {
      Toast.show({ type: 'error', text1: 'Missing Details', text2: 'Please log your daily tasks.' });
      return;
    }

    setIsLoading(true);
    const isAtOffice = await validateLocation();

    if (isAtOffice) {
      const now = new Date();
      const hoursStayed = ((now - checkInTime) / (1000 * 60 * 60)).toFixed(2);

      console.log('--- CHECK OUT SUMMARY ---');
      console.log(`Hours Logged: ${hoursStayed}`);
      console.log(`Tasks: ${taskHeading} - ${taskDescription}`);

      Toast.show({ type: 'success', text1: 'Shift Completed', text2: `You logged ${hoursStayed} hours today.` });
      
      // Reset State
      setIsPresent(false);
      setCheckInTime(null);
      setShowCheckOutForm(false);
      setTaskHeading('');
      setTaskDescription('');
      setLateReason('');
    }
    setIsLoading(false);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.viewContainer}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, Employee</Text>
            <Text style={styles.subGreeting}>Ready for a great day?</Text>
          </View>
          <View style={[styles.statusDot, { backgroundColor: isPresent ? '#10b981' : '#94a3b8' }]} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today's Status</Text>
          <Text style={[styles.statusText, { color: isPresent ? '#10b981' : '#64748b' }]}>
            {isPresent ? 'Active Check-In' : 'Currently Offline'}
          </Text>
          {checkInTime && <Text style={styles.timeText}>Arrived at {checkInTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>}
        </View>

        {!isPresent && !showCheckInForm && (
          <TouchableOpacity style={styles.primaryBtn} onPress={initiateCheckIn} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Check In</Text>}
          </TouchableOpacity>
        )}

        {/* LATE CHECK IN FORM */}
        {!isPresent && showCheckInForm && (
          <View style={styles.formCard}>
            <Text style={styles.formHeader}>Notice: Late Arrival</Text>
            <Text style={styles.formSubHeader}>It's past 9:00 AM. Please provide an optional reason.</Text>
            <TextInput
              style={styles.input}
              placeholder="Reason for late arrival (Optional)"
              value={lateReason}
              onChangeText={setLateReason}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmCheckIn} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Confirm Check In</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCheckInForm(false)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {isPresent && !showCheckOutForm && (
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowCheckOutForm(true)}>
            <Text style={styles.btnText}>Check Out</Text>
          </TouchableOpacity>
        )}

        {/* CHECK OUT FORM */}
        {isPresent && showCheckOutForm && (
          <View style={styles.formCard}>
            <Text style={styles.formHeader}>Daily Log</Text>
            <TextInput
              style={styles.input}
              placeholder="Main Task (e.g., UI Development)"
              value={taskHeading}
              onChangeText={setTaskHeading}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Brief description of work done..."
              value={taskDescription}
              onChangeText={setTaskDescription}
              multiline={true}
            />
            <TouchableOpacity style={styles.secondaryBtn} onPress={handleConfirmCheckOut} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Submit & Check Out</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCheckOutForm(false)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      <Toast />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  viewContainer: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subGreeting: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 4,
  },
  statusDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: '#94a3b8',
    fontWeight: '600',
  },
  statusText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },
  timeText: {
    marginTop: 8,
    fontSize: 15,
    color: '#64748b',
  },
  primaryBtn: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  secondaryBtn: {
    backgroundColor: '#0f172a',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  formSubHeader: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    fontSize: 15,
    color: '#334155',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  cancelBtn: {
    marginTop: 16,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '500',
  },
});