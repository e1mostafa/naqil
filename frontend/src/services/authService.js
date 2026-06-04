// src/services/authService.js
import api from './api';

const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (phone, password) => api.post('/auth/login', { phone, password }),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  verifyOtp: (phone, code) => api.post('/auth/verify-otp', { phone, code }),
  resendOtp: (phone) => api.post('/auth/resend-otp', { phone }),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
};

export default authService;
