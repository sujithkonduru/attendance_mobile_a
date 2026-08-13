import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/axios';

export default function OutsideRequestScreen() {
  const { user } = useAuthStore();
  const [type, setType] = useState<'In_Time' | 'Out_time'>('In_Time');
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Toast.show({ type: 'error', text1: 'Missing Reason', text2: 'Please explain why you were outside.' });
      return;
    }

    setIsLoading(true);
    try {
      // Calls your new backend route
      const response = await api.post('/users/sendOutsideReason', {
        type,
        reason,
        userId: user?.id
      });

      if (response.data.success) {
        Toast.show({ type: 'success', text1: 'Request Sent', text2: 'Your head has been notified.' });
        setReason(''); // Clear the form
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

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.pageTitle}>Outside Location Request</Text>
        <Text style={styles.subtitle}>Send an approval request to your Department Head if you marked attendance outside the office.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Which attendance are you explaining?</Text>
          
          <View style={styles.toggleContainer}>
            <TouchableOpacity 
              style={[styles.toggleBtn, type === 'In_Time' && styles.toggleBtnActive]} 
              onPress={() => setType('In_Time')}
            >
              <Text style={[styles.toggleText, type === 'In_Time' && styles.toggleTextActive]}>Check In</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.toggleBtn, type === 'Out_time' && styles.toggleBtnActive]} 
              onPress={() => setType('Out_time')}
            >
              <Text style={[styles.toggleText, type === 'Out_time' && styles.toggleTextActive]}>Check Out</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Reason for being outside:</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="E.g., Client meeting at their office..."
            value={reason}
            onChangeText={setReason}
            multiline
            numberOfLines={4}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send to Head</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
      <Toast />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContainer: { padding: 24, paddingTop: 60, flexGrow: 1 },
  pageTitle: { fontSize: 28, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#64748b', marginBottom: 24, lineHeight: 22 },
  card: { backgroundColor: '#ffffff', padding: 24, borderRadius: 16, shadowColor: '#64748b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  label: { fontSize: 16, fontWeight: '600', color: '#334155', marginBottom: 12 },
  toggleContainer: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 12, padding: 4, marginBottom: 24 },
  toggleBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  toggleText: { fontSize: 15, fontWeight: '600', color: '#64748b' },
  toggleTextActive: { color: '#0f172a' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 16, fontSize: 16, color: '#0f172a', marginBottom: 24 },
  textArea: { height: 120, textAlignVertical: 'top' },
  primaryBtn: { backgroundColor: '#3b82f6', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  btnText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' }
});