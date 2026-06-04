// src/pages/RegisterPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Input } from '../components/shared/UI';
import { useRegister } from '../hooks/useAuth';

const RegisterPage = () => {
  const [params] = useSearchParams();
  const role = params.get('role') === 'DRIVER' ? 'DRIVER' : 'CLIENT';
  const registerMutation = useRegister();

  const [form, setForm] = useState({ name: '', phone: '', password: '', role });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!form.name.trim() || form.name.length < 2) errs.name = 'الاسم مطلوب (حرفان على الأقل)';
    if (!form.phone.match(/^01[0-9]{9}$/)) errs.phone = 'رقم موبايل مصري غير صحيح';
    if (form.password.length < 8) errs.password = 'كلمة المرور 8 أحرف على الأقل';
    if (!/[A-Z]/.test(form.password)) errs.password = 'يجب أن تحتوي على حرف إنجليزي كبير';
    if (!/[0-9]/.test(form.password)) errs.password = 'يجب أن تحتوي على رقم';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    registerMutation.mutate(form);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="bg-primary-900 text-white px-6 pt-16 pb-10 text-center">
        <div className="text-5xl mb-3">{role === 'DRIVER' ? '🚛' : '📦'}</div>
        <h1 className="text-2xl font-bold mb-1">
          {role === 'DRIVER' ? 'تسجيل سائق جديد' : 'حساب عميل جديد'}
        </h1>
        <p className="text-white/70 text-sm">ناقل — شحن البضائع بين المحافظات</p>
      </div>

      <div className="flex-1 px-4 -mt-4 max-w-sm mx-auto w-full">
        <div className="card">
          {/* Role toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            {[{ v: 'CLIENT', label: '📦 عميل' }, { v: 'DRIVER', label: '🚛 سائق' }].map(({ v, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => setForm({ ...form, role: v })}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                  form.role === v
                    ? 'bg-white shadow text-primary-900'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="الاسم الكامل"
              type="text"
              placeholder="محمد أحمد"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={errors.name}
            />
            <Input
              label="رقم الموبايل"
              type="tel"
              placeholder="01xxxxxxxxx"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={errors.phone}
              dir="ltr"
              maxLength={11}
            />
            <Input
              label="كلمة المرور"
              type="password"
              placeholder="8 أحرف على الأقل + حرف كبير + رقم"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
            />

            <Button type="submit" className="w-full" loading={registerMutation.isPending}>
              إنشاء الحساب
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            عندك حساب؟{' '}
            <Link to="/login" className="text-primary-900 font-semibold hover:underline">
              سجل دخولك
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
