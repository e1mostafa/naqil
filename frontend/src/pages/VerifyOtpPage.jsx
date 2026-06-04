// src/pages/VerifyOtpPage.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/shared/UI';
import { useVerifyOtp } from '../hooks/useAuth';
import authService from '../services/authService';
import toast from 'react-hot-toast';

const VerifyOtpPage = () => {
  const [params] = useSearchParams();
  const phone = params.get('phone') || '';
  const navigate = useNavigate();
  const verifyMutation = useVerifyOtp();

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(120);
  const refs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  useEffect(() => {
    refs[0].current?.focus();
    const timer = setInterval(() => setResendTimer((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleChange = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...code];
    next[idx] = val.slice(-1);
    setCode(next);
    if (val && idx < 5) refs[idx + 1].current?.focus();
    if (next.every((d) => d)) {
      verifyMutation.mutate({ phone, code: next.join('') });
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !code[idx] && idx > 0) {
      refs[idx - 1].current?.focus();
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    try {
      await authService.resendOtp(phone);
      toast.success('تم إرسال كود جديد');
      setResendTimer(120);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="card max-w-sm w-full text-center">
        <div className="text-5xl mb-4">📱</div>
        <h1 className="text-2xl font-bold mb-2">أدخل كود التحقق</h1>
        <p className="text-gray-500 text-sm mb-2">
          تم إرسال كود مكون من 6 أرقام إلى
        </p>
        <p className="text-primary-900 font-bold mb-6 text-lg" dir="ltr">{phone}</p>

        {/* OTP inputs */}
        <div className="flex gap-2 justify-center mb-6 flex-row-reverse">
          {code.map((digit, idx) => (
            <input
              key={idx}
              ref={refs[idx]}
              type="tel"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-xl focus:border-primary-500 focus:outline-none transition-colors"
              dir="ltr"
            />
          ))}
        </div>

        <Button
          className="w-full mb-4"
          loading={verifyMutation.isPending}
          onClick={() => {
            if (code.every((d) => d)) {
              verifyMutation.mutate({ phone, code: code.join('') });
            }
          }}
        >
          تحقق
        </Button>

        <button
          onClick={handleResend}
          disabled={resendTimer > 0}
          className={`text-sm ${resendTimer > 0 ? 'text-gray-400' : 'text-primary-900 hover:underline'}`}
        >
          {resendTimer > 0
            ? `إعادة الإرسال بعد ${resendTimer} ثانية`
            : 'إعادة إرسال الكود'}
        </button>

        {import.meta.env.DEV && (
          <p className="mt-4 text-xs text-amber-600 bg-amber-50 rounded-lg p-2">
            وضع التطوير: الكود في لوجز السيرفر
          </p>
        )}
      </div>
    </div>
  );
};

export default VerifyOtpPage;
