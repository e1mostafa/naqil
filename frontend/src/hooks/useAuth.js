// src/hooks/useAuth.js
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import authService from '../services/authService';

export const useLogin = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ phone, password }) => authService.login(phone, password),
    onSuccess: (res) => {
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth({ user, accessToken, refreshToken });
      toast.success(`أهلًا ${user.name}!`);
      if (user.role === 'ADMIN')  navigate('/admin');
      else if (user.role === 'DRIVER') navigate('/driver');
      else navigate('/client');
    },
  });
};

export const useRegister = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data) => authService.register(data),
    onSuccess: (res, variables) => {
      toast.success('تم إنشاء الحساب — أدخل كود التحقق');
      navigate(`/verify-otp?phone=${encodeURIComponent(variables.phone)}&role=${variables.role}`);
    },
  });
};

export const useVerifyOtp = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ phone, code }) => authService.verifyOtp(phone, code),
    onSuccess: (res, variables) => {
      toast.success('تم التحقق بنجاح!');
      navigate('/login');
    },
  });
};

export const useLogout = () => {
  const { logout, getRefreshToken } = useAuthStore();
  const navigate = useNavigate();

  return () => {
    const token = getRefreshToken();
    authService.logout(token).catch(() => {});
    logout();
    navigate('/login');
    toast.success('تم تسجيل الخروج');
  };
};
