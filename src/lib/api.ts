import axios from 'axios';
import { demoApiAdapter } from './demo-api';

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  ...(demoMode ? { adapter: demoApiAdapter } : {}),
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
