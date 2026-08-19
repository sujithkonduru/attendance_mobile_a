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
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions
} from 'react-native';
import { Link } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons, Feather, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/axios';
import OTPModal from '@/components/OTPModal';
import { Image } from 'expo-image';
import logo from '@/assets/images/stack.png';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  
  const { setAuthSuccess, setPendingEmail, pendingEmail } = useAuthStore();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.innerContainer}>
          {/* Logo */}
          <Animated.View 
            style={[
              styles.logoContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }]
              }
            ]}
          >
            {/* <LinearGradient
              colors={['#6366f1', '#8b5cf6']}
              style={styles.logoGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            > */}
              <Image
                source={logo}
                style={styles.logo}
                contentFit="contain"
              />
            {/* </LinearGradient> */}
          </Animated.View>

          {/* Form Container */}
          <Animated.View 
            style={[
              styles.formContainer,
              {
                opacity: fadeAnim,
                transform: [
                  { translateY: slideAnim },
                  { scale: scaleAnim }
                ]
              }
            ]}
          >
            <Text style={styles.welcomeText}>Welcome Back</Text>
            <Text style={styles.title}>Sign in to continue</Text>
            
            {/* Email Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <View style={styles.inputIconContainer}>
                  <Feather 
                    name="mail" 
                    size={20} 
                    color={emailFocused ? '#6366f1' : '#94a3b8'} 
                  />
                </View>
                <TextInput 
                  style={styles.input} 
                  placeholderTextColor="#94a3b8" 
                  placeholder="Email Address" 
                  value={email} 
                  onChangeText={setEmail} 
                  autoCapitalize="none" 
                  keyboardType="email-address"
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                />
              </View>
              {emailFocused && (
                <View style={styles.inputFocusIndicator}>
                  <LinearGradient
                    colors={['#6366f1', '#8b5cf6']}
                    style={styles.inputFocusGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  />
                </View>
              )}
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <View style={[styles.inputWrapper, styles.passwordWrapper]}>
                <View style={styles.inputIconContainer}>
                  <Feather 
                    name="lock" 
                    size={20} 
                    color={passwordFocused ? '#6366f1' : '#94a3b8'} 
                  />
                </View>
                <TextInput 
                  style={[styles.input, styles.passwordInput]} 
                  placeholderTextColor="#94a3b8" 
                  placeholder="Password" 
                  value={password} 
                  onChangeText={setPassword} 
                  secureTextEntry={!showPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon} 
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={22} 
                    color="#94a3b8" 
                  />
                </TouchableOpacity>
              </View>
              {passwordFocused && (
                <View style={styles.inputFocusIndicator}>
                  <LinearGradient
                    colors={['#6366f1', '#8b5cf6']}
                    style={styles.inputFocusGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  />
                </View>
              )}
            </View>

            {/* Forgot Password */}
            <TouchableOpacity style={styles.forgotPassword}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity 
              style={styles.primaryBtn} 
              onPress={handleLogin} 
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                style={styles.primaryBtnGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Text style={styles.btnText}>Login</Text>
                    <Feather name="arrow-right" size={20} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Register Link */}
            <Link href="/(login)/register" asChild>
              <TouchableOpacity style={styles.linkBtn}>
                <Text style={styles.linkText}>
                  Don't have an account? <Text style={styles.linkHighlight}>Register</Text>
                </Text>
              </TouchableOpacity>
            </Link>

            {/* Divider */}
            {/* <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.divider} />
            </View> */}

            {/* Social Login Options */}
            {/* <View style={styles.socialContainer}>
              <TouchableOpacity style={styles.socialBtn}>
                <View style={styles.socialIconContainer}>
                  <Ionicons name="logo-google" size={24} color="#DB4437" />
                </View>
                <Text style={styles.socialBtnText}>Google</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.socialBtn}>
                <View style={styles.socialIconContainer}>
                  <Ionicons name="logo-apple" size={24} color="#000" />
                </View>
                <Text style={styles.socialBtnText}>Apple</Text>
              </TouchableOpacity>
            </View> */}
          </Animated.View>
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
  innerContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  // Logo
 // For the logo container with gradient background:

logoContainer: {
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 30,
},
logoGradient: {
  width: 120,
  height: 120,
  borderRadius: 60,
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#6366f1',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.2,
  shadowRadius: 16,
  elevation: 8,
},
logo: {
  width: 190,
  height: 80,
  alignSelf: 'center',
},

  // Form
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  welcomeText: {
    fontSize: 14,
    color: '#94a3b8',
    fontWeight: '500',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 24,
  },

  // Inputs
  inputContainer: {
    marginBottom: 20,
    position: 'relative',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  passwordWrapper: {
    paddingRight: 4,
  },
  inputIconContainer: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#0f172a',
    paddingVertical: 16,
  },
  passwordInput: {
    paddingRight: 8,
  },
  eyeIcon: {
    padding: 12,
  },
  inputFocusIndicator: {
    position: 'absolute',
    bottom: -2,
    left: 0,
    right: 0,
    height: 2,
    borderRadius: 1,
  },
  inputFocusGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 1,
  },

  // Forgot Password
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '500',
  },

  // Login Button
  primaryBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryBtnGradient: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Register Link
  linkBtn: {
    marginTop: 20,
    alignItems: 'center',
  },
  linkText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '500',
  },
  linkHighlight: {
    color: '#6366f1',
    fontWeight: '600',
  },

  // Divider
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '500',
  },

  // Social Login
  socialContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 12,
  },
  socialIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  socialBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
});