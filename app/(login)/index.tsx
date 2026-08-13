import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Link } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/axios';
import OTPModal from '@/components/OTPModal';
import { Image } from 'expo-image';
import logo from '@/assets/images/stack.png';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  
  const [showPassword, setShowPassword] = useState(false);
  
  const { setAuthSuccess, setPendingEmail, pendingEmail } = useAuthStore();

  const handleLogin = async () => {
    if (!email || !password) {
      Toast.show({ type: 'error', text1: 'Please fill in all fields' });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/users/userLogin', { email, password });
      const token = response.data.Logintoken;
      
      await setAuthSuccess(token);
      Toast.show({ type: 'success', text1: 'Login Successful' });
      
    } catch (error: any) {
      if (error.response?.status === 401 && error.response?.data?.Verification_token) {
        setPendingEmail(email);
        Toast.show({ type: 'info', text1: 'Verification required', text2: 'Please check your email for OTP.' });
        setShowOtpModal(true);
      } else {
        Toast.show({ 
          type: 'error', 
          text1: 'Login Failed', 
          text2: error.response?.data?.message || 'Something went wrong.' 
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      
      {/* FIXED: Applied absolute positioning style to pin it to the top left */}
      <Image
        source={logo}
        style={styles.logo}
        contentFit="contain"
      />

      <View style={styles.formContainer}>
        
        <Text style={styles.title}>Attendance Login</Text>
        
        <TextInput 
          style={styles.input} 
          placeholderTextColor="#94a3b8" 
          placeholder="Email" 
          value={email} 
          onChangeText={setEmail} 
          autoCapitalize="none" 
          keyboardType="email-address" 
        />
        
        <View style={styles.passwordContainer}>
          <TextInput 
            style={styles.passwordInput} 
            placeholderTextColor="#94a3b8" 
            placeholder="Password" 
            value={password} 
            onChangeText={setPassword} 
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

        <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={isLoading}>
          {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Login</Text>}
        </TouchableOpacity>

        <Link href="/(login)/register" asChild>
          <TouchableOpacity style={styles.linkBtn}>
            <Text style={styles.linkText}>Don't have an account? Register</Text>
          </TouchableOpacity>
        </Link>
      </View>

      <OTPModal 
        visible={showOtpModal} 
        email={pendingEmail || email} 
        onClose={() => setShowOtpModal(false)}
        onSuccess={() => {
          setShowOtpModal(false);
          handleLogin(); 
        }}
      />
      <Toast />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', justifyContent: 'center' },
  
  // ADDED: Logo styling to force it to the top-left corner
  logo: {
    width: 150, 
    height: 80,
    position: 'absolute',
    top: 40, // Pushes it down safely below the status bar/notch
    left: 24, // Aligns perfectly with the left padding of your form
  },

  formContainer: { padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#000000', marginBottom: 32, textAlign: 'center' },
  input: { 
    backgroundColor: '#fff', 
    color: '#0f172a', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 16, 
    borderWidth: 1, 
    borderColor: '#e2e8f0', 
    fontSize: 16 
  },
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
  primaryBtn: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  linkBtn: { marginTop: 24, alignItems: 'center' },
  linkText: { color: '#3b82f6', fontSize: 15, fontWeight: '500' },
});