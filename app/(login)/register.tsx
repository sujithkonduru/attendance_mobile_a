import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons'; // ADDED: Icon library
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/axios';
import OTPModal from '@/components/OTPModal';

export default function RegisterScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  
  // Department State
  const [departments, setDepartments] = useState<any[]>([]);
  const [showDeptDropdown, setShowDeptDropdown] = useState(false);
  const [isFetchingDepts, setIsFetchingDepts] = useState(true);

  // Password Visibility State
  const [showPassword, setShowPassword] = useState(false);
  
  const { setPendingEmail, pendingEmail } = useAuthStore();

  const [formData, setFormData] = useState({
    Name: '', Email: '', mobile_no: '', Role: '', Department: '', password: ''
  });

  // --- FETCH DEPARTMENTS ON MOUNT ---
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await api.get('/users/getDepartments'); 
        if (response.data && response.data.data) {
          setDepartments(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch departments", error);
        Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to load departments' });
      } finally {
        setIsFetchingDepts(false);
      }
    };

    fetchDepartments();
  }, []);

  const handleRegister = async () => {
    if (Object.values(formData).some(value => value.trim() === '')) {
      Toast.show({ type: 'error', text1: 'Please fill all fields' });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/users/createUser', formData);
      
      setPendingEmail(response.data.Email || formData.Email);
      
      Toast.show({ type: 'success', text1: 'OTP Sent!', text2: 'Please verify your email.' });
      setShowOtpModal(true);

    } catch (error: any) {
      Toast.show({ 
        type: 'error', 
        text1: 'Registration Failed', 
        text2: error.response?.data?.message || 'Something went wrong' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
         <TouchableOpacity 
  style={{
    // position: 'absolute',
    top: 48, // Clears the notch/status bar
    // left: 20,
    zIndex: 999, // Forces it to stay on top of everything
    padding: 10, // Makes it easier to tap
  }} 
  onPress={() => router.back()}
>
  <Ionicons name="arrow-back" size={28} color="#0f172a" />
</TouchableOpacity>
        <Text style={styles.title}>Create Account</Text>

        <TextInput style={styles.input} placeholderTextColor="#94a3b8" placeholder="Full Name" value={formData.Name} onChangeText={(t) => setFormData({ ...formData, Name: t })} />
        <TextInput style={styles.input} placeholderTextColor="#94a3b8" placeholder="Email" value={formData.Email} onChangeText={(t) => setFormData({ ...formData, Email: t })} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={styles.input} placeholderTextColor="#94a3b8" placeholder="Mobile Number" value={formData.mobile_no} onChangeText={(t) => setFormData({ ...formData, mobile_no: t })} keyboardType="phone-pad" />
        
        <TextInput style={styles.input} placeholderTextColor="#94a3b8" placeholder="Role (e.g. EMP)" value={formData.Role} onChangeText={(t) => setFormData({ ...formData, Role: t })} autoCapitalize="characters" />
        
        {/* --- CUSTOM DEPARTMENT DROPDOWN TRIGGER --- */}
        <TouchableOpacity 
          style={[styles.input, styles.dropdownTrigger]} 
          onPress={() => setShowDeptDropdown(true)}
          disabled={isFetchingDepts}
        >
          {isFetchingDepts ? (
            <ActivityIndicator size="small" color="#3b82f6" />
          ) : (
            <Text style={{ color: formData.Department ? '#334155' : '#94a3b8', fontSize: 16 }}>
              {formData.Department ? formData.Department : 'Select Department'}
            </Text>
          )}
        </TouchableOpacity>

        {/* MODIFIED: Password Input Container with Toggle */}
        <View style={styles.passwordContainer}>
          <TextInput 
            style={styles.passwordInput} 
            placeholderTextColor="#94a3b8" 
            placeholder="Password" 
            value={formData.password} 
            onChangeText={(t) => setFormData({ ...formData, password: t })} 
            secureTextEntry={!showPassword} 
          />
          <TouchableOpacity 
            style={styles.eyeIcon} 
            onPress={() => setShowPassword(!showPassword)}
          >
            <Ionicons 
              name={showPassword ? "eye-off" : "eye"} 
              size={22} 
              color="#94a3b8" 
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleRegister} disabled={isLoading}>
          {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Register</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkBtn} onPress={() => router.back()}>
          <Text style={styles.linkText}>Already have an account? Login</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* --- DEPARTMENT SELECTION MODAL --- */}
      <Modal visible={showDeptDropdown} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Department</Text>
            <ScrollView style={styles.deptList} showsVerticalScrollIndicator={false}>
              {departments.length === 0 ? (
                <Text style={styles.emptyText}>No departments found.</Text>
              ) : (
                departments.map((dept, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.deptItem}
                    onPress={() => {
                      setFormData({ ...formData, Department: dept.Name || dept.name || dept.Department });
                      setShowDeptDropdown(false);
                    }}
                  >
                    <Text style={[
                      styles.deptItemText, 
                      formData.Department === (dept.Name || dept.name || dept.Department) && styles.deptItemTextActive
                    ]}>
                      {dept.Name || dept.name || dept.Department}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setShowDeptDropdown(false)}>
              <Text style={styles.closeModalText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <OTPModal 
        visible={showOtpModal} 
        email={pendingEmail || formData.Email} 
        onClose={() => setShowOtpModal(false)}
        onSuccess={() => {
          setShowOtpModal(false);
          router.back(); 
        }}
      />
      <Toast />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContainer: { padding: 24, flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#0f172a', marginBottom: 32, textAlign: 'center' },
  input: { backgroundColor: '#fff', color: '#0f172a', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0', fontSize: 16 },
  
  // ADDED: Styles for the password row container
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  passwordInput: {
    flex: 1,
    color: '#0f172a',
    padding: 16,
    fontSize: 16,
  },
  eyeIcon: {
    padding: 16,
  },

  dropdownTrigger: { justifyContent: 'center' },
  primaryBtn: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  linkBtn: { marginTop: 24, alignItems: 'center' },
  linkText: { color: '#64748b', fontSize: 15, fontWeight: '500' },
  
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '70%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#0f172a', marginBottom: 16, textAlign: 'center' },
  deptList: { marginBottom: 16 },
  deptItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  deptItemText: { fontSize: 16, color: '#334155', textAlign: 'center' },
  deptItemTextActive: { color: '#3b82f6', fontWeight: 'bold' },
  emptyText: { textAlign: 'center', color: '#94a3b8', padding: 20 },
  closeModalBtn: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, alignItems: 'center' },
  closeModalText: { color: '#64748b', fontSize: 16, fontWeight: '600' }
});