'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from './api';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  trustScore: number;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, role?: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

function demoUser(email: string, name?: string, selectedRole?: string): User {
  const normalized = email.toLowerCase();
  const role = selectedRole || (normalized.includes('admin') ? 'Admin' : normalized.includes('analyst') || normalized.includes('incois') ? 'Analyst' : 'Citizen');
  return {
    _id: `demo-${role.toLowerCase()}`,
    name: name || (role === 'Admin' ? 'System Admin' : role === 'Analyst' ? 'Dr. Sharma (INCOIS Scientist)' : 'Demo Citizen'),
    email,
    role,
    trustScore: role === 'Citizen' ? 0.8 : 1,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); }
      catch { localStorage.removeItem('user'); localStorage.removeItem('token'); }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    let userData: User;
    if (demoMode) {
      if (!email.trim() || !password.trim()) throw new Error('Enter an email and password');
      userData = demoUser(email);
      localStorage.setItem('token', 'coastalguard-demo-session');
      localStorage.setItem('user', JSON.stringify(userData));
    } else {
      const res = await api.post('/auth/login', { email, password });
      const { user: result, token } = res.data;
      userData = result;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
    }
    setUser(userData);
    return userData;
  };

  const register = async (name: string, email: string, password: string, role: string = 'Citizen'): Promise<User> => {
    let userData: User;
    if (demoMode) {
      if (!name.trim() || !email.trim() || password.length < 6) throw new Error('Complete all fields');
      userData = demoUser(email, name, role);
      localStorage.setItem('token', 'coastalguard-demo-session');
      localStorage.setItem('user', JSON.stringify(userData));
    } else {
      const res = await api.post('/auth/register', { name, email, password, role });
      const { user: result, token } = res.data;
      userData = result;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
    }
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
