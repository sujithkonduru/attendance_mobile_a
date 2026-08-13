import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';

const TOKEN_KEY = 'attendance_jwt_token';

export interface User {
  id: string;
  Name: string;
  Role: string;
  email: string;
  userType: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAppReady: boolean;
  pendingEmail: string | null;
  
  checkAuth: () => Promise<void>;
  setAuthSuccess: (token: string) => Promise<void>;
  setPendingEmail: (email: string) => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAppReady: false,
  pendingEmail: null,

  // Called in _layout.tsx to check if user is already logged in
  // Called in _layout.tsx to check if user is already logged in
  checkAuth: async () => {
    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
      if (storedToken) {
        const decodedUser = jwtDecode<User>(storedToken);
        console.log("🔥 Startup Token Decoded:", decodedUser);
        
        // BATCH UPDATE: Set token, user, AND isAppReady all at once!
        set({ token: storedToken, user: decodedUser, isAppReady: true });
        return; // Exit early
      }
    } catch (error) {
      console.error("Failed to load token:", error);
    }
    // If no token or error, just set ready
    set({ isAppReady: true });
  },

  // Called by your Login UI after a successful API call
  setAuthSuccess: async (token: string) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    const decodedUser = jwtDecode<User>(token);
    
    // --- ADDED CONSOLE LOG HERE ---
    console.log("✅ New Login Token Decoded:", decodedUser);
    
    set({ token, user: decodedUser, pendingEmail: null });
  },

  // Temporarily holds email for OTP verification
  setPendingEmail: (email: string) => {
    set({ pendingEmail: email });
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      set({ token: null, user: null, pendingEmail: null });
    } catch (error) {
      console.error("Failed to delete token:", error);
    }
  }
}));