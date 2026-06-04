// src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, Lock, Eye, EyeOff } from 'lucide-react';
import { Button, Input, Divider } from '../components/shared/UI';
import { useLogin } from '../hooks/useAuth';
import useAuthStore from '../store/authStore';

const LoginPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const loginMutation = useLogin();

  const [form, setForm] = useState({ phone: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState({});

  // Already logged in
  React.useEffect(() => {
    if (isAuthenticated && user) {
      const roleHome = { CLIENT: '/client', DRIVER: '/driver', ADMIN: '/admin' };
      navigate(roleHome[user.role] || '/client', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validate = () => {
    const errs = {};
    if (!form.phone.match(/^01[0-9]{9}$/)) errs.phone = 'رقم موبايل مصري غير صحيح';
    if (form.password.length < 6) errs.password = 'كلمة المرور قصيرة جدًا';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    loginMutation.mutate(form);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Hero */}
      <div className="bg-primary-900 text-white px-6 pt-16 pb-10 text-center">
        <div className="text-5xl mb-3">🚛</div>
        <h1 className="text-3xl font-bold mb-1">ناقل</h1>
        <p className="text-white/70 text-sm">شحن البضائع بين المحافظات المصرية</p>
      </div>

      {/* Form Card */}
      <div className="flex-1 px-4 -mt-4 max-w-sm mx-auto w-full">
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-6 text-center">تسجيل الدخول</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="رقم الموبايل"
              type="tel"
              placeholder="01xxxxxxxxx"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={errors.phone}
              dir="ltr"
              inputMode="tel"
              maxLength={11}
            />

            <div className="w-full">
              <label className="label">كلمة المرور</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="كلمة المرور"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`input-field pl-10 ${errors.password ? 'border-red-400' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password}</p>}
            </div>

            <Button
              type="submit"
              className="w-full"
              loading={loginMutation.isPending}
            >
              دخول
            </Button>
          </form>

          <Divider label="أو" />

          <Link to="/register?role=CLIENT">
            <Button variant="secondary" className="w-full mb-2">
              📦 إنشاء حساب عميل
            </Button>
          </Link>
          <Link to="/register?role=DRIVER">
            <Button variant="secondary" className="w-full">
              🚛 إنشاء حساب سائق
            </Button>
          </Link>

          {/* Dev shortcuts */}
          {import.meta.env.DEV && (
            <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-xs text-amber-700 font-semibold mb-2">⚡ تسجيل دخول سريع (تطوير فقط)</p>
              <div className="flex gap-2">
                {[
                  { label: 'عميل', phone: '01111111111', pass: 'Client@123' },
                  { label: 'سائق', phone: '01222222222', pass: 'Driver@123' },
                  { label: 'أدمن', phone: '01000000000', pass: 'Admin@123456' },
                ].map(({ label, phone, pass }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setForm({ phone, password: pass });
                      setTimeout(() => loginMutation.mutate({ phone, password: pass }), 50);
                    }}
                    className="flex-1 text-xs bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg py-1.5 font-medium transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
