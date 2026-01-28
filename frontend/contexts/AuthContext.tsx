import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';
import { router } from 'expo-router';
import storage from '../utils/storage';

interface User {
  id: number;
  email: string;
  name: string;
  age?: number;
  height?: number;
  weight?: number;
  fitness_goal?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  age?: number;
  height?: number;
  weight?: number;
  fitness_goal?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on mount
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await storage.getItem('accessToken');
      if (token) {
        // Fetch user profile
        const response = await api.get('/users/profile');
        if (response.data.success) {
          setUser(response.data.user);
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      try {
        await storage.deleteItem('accessToken');
        await storage.deleteItem('refreshToken');
      } catch (deleteError) {
        console.error('Error clearing tokens:', deleteError);
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting login for:', email);
      const response = await api.post('/auth/login', { email, password });
      console.log('✅ Login response:', response.data);
      
      if (response.data.success) {
        const { user, accessToken, refreshToken } = response.data;
        console.log('💾 Storing tokens...');
        await storage.setItem('accessToken', accessToken);
        if (refreshToken) {
          await storage.setItem('refreshToken', refreshToken);
        }
        setUser(user);
        
        // Check if onboarding is needed
        if (!user.age || !user.height || !user.weight || !user.fitness_goal) {
          console.log('➡️ Redirecting to onboarding');
          router.replace('/onboarding');
        } else {
          console.log('➡️ Redirecting to tabs');
          router.replace('/(tabs)');
        }
      }
    } catch (error: any) {
      console.error('❌ Login failed:', error);
      console.error('Response data:', error.response?.data);
      console.error('Status:', error.response?.status);
      throw new Error(error.response?.data?.detail || error.response?.data?.message || 'Login failed');
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const response = await api.post('/auth/register', data);
      if (response.data.success) {
        const { user, accessToken, refreshToken } = response.data;
        await storage.setItem('accessToken', accessToken);
        if (refreshToken) {
          await storage.setItem('refreshToken', refreshToken);
        }
        setUser(user);
        
        // Check if onboarding is needed
        if (!user.age || !user.height || !user.weight || !user.fitness_goal) {
          router.replace('/onboarding');
        } else {
          router.replace('/(tabs)');
        }
      }
    } catch (error: any) {
      console.error('Registration failed:', error);
      throw new Error(error.response?.data?.detail || error.response?.data?.message || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      await storage.deleteItem('accessToken');
      await storage.deleteItem('refreshToken');
      setUser(null);
      router.replace('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const updateProfile = async (data: Partial<User>) => {
    try {
      const response = await api.put('/users/profile', data);
      if (response.data.success) {
        setUser(response.data.user);
      }
    } catch (error: any) {
      console.error('Profile update failed:', error);
      throw new Error(error.response?.data?.message || 'Profile update failed');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};