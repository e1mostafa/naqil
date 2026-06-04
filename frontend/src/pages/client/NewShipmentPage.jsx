// src/pages/client/NewShipmentPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button, Select, Input, Card, PageHeader } from '../../components/shared/UI';
import { ClientBottomNav } from '../../components/shared/BottomNav';
import shipmentService from '../../services/shipmentService';
import {
  EGYPTIAN_CITIES, CARGO_TYPE_LABELS, CARGO_TYPE_ICONS,
  getDistance, formatCurrency,
} from '../../utils/helpers';

const STEPS = ['المسار', 'البضاعة', 'التفاصيل', 'تأكيد'];

const NewShipmentPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const [form, setForm] = useState({
    fromCity: '',
    fromAddress: '',
    toCity: '',
    toAddress: '',
    cargoType: '',
    weightTon: '',
    isFragile: false,
    requiresCooling: false,
    notes: '',
    pickupDate: '',
  });

  const set = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const distanceKm = form.fromCity && form.toCity ? getDistance(form.fromCity, form.toCity) : 0;
  const estimatedPrice = distanceKm && form.weightTon && form.cargoType
    ? shipmentService.estimatePrice(
        distanceKm,
        form.weightTon,
        form.cargoType,
        form.isFragile,
        form.requiresCooling
      )
    : null;

  const createMutation = useMutation({
    mutationFn: () => shipmentService.create(form),
    onSuccess: (res) => {
      toast.success('تم إنشاء الشحنة! انتظر عروض الأسعار');
      navigate(`/client/shipments/${res.data.data.shipment.id}`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'خطأ في إنشاء الشحنة');
    },
  });

  const validateStep = () => {
    if (step === 0) {
      if (!form.fromCity || !form.toCity) { toast.error('اختر مدينة الشحن والتسليم'); return false; }
      if (form.fromCity === form.toCity) { toast.error('لا يمكن أن تكون المدينتان متماثلتان'); return false; }
      if (!form.fromAddress.trim()) { toast.error('أدخل العنوان التفصيلي لمكان الاستلام'); return false; }
    }
    if (step === 1) {
      if (!form.cargoType) { toast.error('اختر نوع البضاعة'); return false; }
      if (!form.weightTon || parseFloat(form.weightTon) <= 0) { toast.error('أدخل وزن صحيح'); return false; }
    }
    return true;
  };

  const next = () => { if (validateStep()) setStep((s) => s + 1); };
  const back = () => setStep((s) => s - 1);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title="طلب شحنة جديدة"
        subtitle={`خطوة ${step + 1} من ${STEPS.length}`}
        onBack={step === 0 ? () => navigate(-1) : back}
      />

      {/* Progress bar */}
      <div className="bg-primary-900 px-4 pb-3">
        <div className="flex gap-1 max-w-lg mx-auto">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full transition-all ${
                i <= step ? 'bg-white' : 'bg-white/30'
              }`}
            />
          ))}
        </div>
        <div className="flex justify-between max-w-lg mx-auto mt-1">
          {STEPS.map((s, i) => (
            <span key={s} className={`text-xs ${i <= step ? 'text-white' : 'text-white/40'}`}>
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto space-y-4">
        {/* Step 0 — المسار */}
        {step === 0 && (
          <Card>
            <h2 className="font-bold text-gray-900 mb-4 text-lg">📍 من فين لفين؟</h2>
            <div className="space-y-4">
              <Select
                label="مدينة الشحن (من)"
                value={form.fromCity}
                onChange={(e) => set('fromCity', e.target.value)}
              >
                <option value="">اختر المدينة</option>
                {EGYPTIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
              </Select>

              <Input
                label="العنوان التفصيلي للاستلام"
                placeholder="الحي، الشارع، رقم المبنى..."
                value={form.fromAddress}
                onChange={(e) => set('fromAddress', e.target.value)}
              />

              <Select
                label="مدينة التسليم (لـ)"
                value={form.toCity}
                onChange={(e) => set('toCity', e.target.value)}
              >
                <option value="">اختر المدينة</option>
                {EGYPTIAN_CITIES.filter((c) => c !== form.fromCity).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>

              <Input
                label="عنوان التسليم"
                placeholder="الحي، الشارع، رقم المبنى..."
                value={form.toAddress}
                onChange={(e) => set('toAddress', e.target.value)}
              />

              {distanceKm > 0 && (
                <div className="bg-blue-50 rounded-xl p-3 flex items-center gap-2">
                  <span className="text-blue-600 text-lg">🗺️</span>
                  <div>
                    <p className="text-blue-700 font-semibold text-sm">
                      المسافة التقريبية: {distanceKm} كم
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Step 1 — البضاعة */}
        {step === 1 && (
          <Card>
            <h2 className="font-bold text-gray-900 mb-4 text-lg">📦 نوع البضاعة</h2>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {Object.entries(CARGO_TYPE_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set('cargoType', key)}
                  className={`p-3 rounded-xl border-2 text-center transition-all ${
                    form.cargoType === key
                      ? 'border-primary-900 bg-primary-50 text-primary-900'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <span className="text-2xl block mb-1">{CARGO_TYPE_ICONS[key]}</span>
                  <span className="text-xs font-semibold">{label}</span>
                </button>
              ))}
            </div>

            <Input
              label="الوزن التقريبي (طن)"
              type="number"
              placeholder="مثال: 2.5"
              value={form.weightTon}
              onChange={(e) => set('weightTon', e.target.value)}
              min="0.1"
              max="100"
              step="0.5"
            />

            <div className="flex gap-3 mt-4">
              {[
                { key: 'isFragile', label: '⚠️ قابل للكسر', desc: 'زيادة 15%' },
                { key: 'requiresCooling', label: '❄️ يحتاج تبريد', desc: 'زيادة 40%' },
              ].map(({ key, label, desc }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set(key, !form[key])}
                  className={`flex-1 p-3 rounded-xl border-2 text-center transition-all ${
                    form[key]
                      ? 'border-primary-900 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </button>
              ))}
            </div>

            {estimatedPrice && (
              <div className="mt-4 bg-green-50 rounded-xl p-3">
                <p className="text-xs text-green-600 mb-0.5">السعر التقديري</p>
                <p className="text-xl font-bold text-green-700">{formatCurrency(estimatedPrice)}</p>
                <p className="text-xs text-green-600 mt-0.5">السائقون سيرسلون عروضهم</p>
              </div>
            )}
          </Card>
        )}

        {/* Step 2 — التفاصيل */}
        {step === 2 && (
          <Card>
            <h2 className="font-bold text-gray-900 mb-4 text-lg">📝 تفاصيل إضافية</h2>
            <div className="space-y-4">
              <Input
                label="تاريخ الاستلام المطلوب (اختياري)"
                type="date"
                value={form.pickupDate}
                onChange={(e) => set('pickupDate', e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
              <div>
                <label className="label">ملاحظات للسائق (اختياري)</label>
                <textarea
                  className="input-field resize-none"
                  rows={4}
                  placeholder="أي تعليمات خاصة للسائق..."
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  maxLength={500}
                />
                <p className="text-xs text-gray-400 mt-1 text-left">{form.notes.length}/500</p>
              </div>
            </div>
          </Card>
        )}

        {/* Step 3 — تأكيد */}
        {step === 3 && (
          <Card>
            <h2 className="font-bold text-gray-900 mb-4 text-lg">✅ مراجعة وتأكيد</h2>
            <div className="space-y-3">
              {[
                { label: 'من', value: `${form.fromCity} — ${form.fromAddress}` },
                { label: 'إلى', value: `${form.toCity} — ${form.toAddress}` },
                { label: 'البضاعة', value: CARGO_TYPE_LABELS[form.cargoType] },
                { label: 'الوزن', value: `${form.weightTon} طن` },
                { label: 'المسافة', value: `${distanceKm} كم` },
                { label: 'السعر التقديري', value: formatCurrency(estimatedPrice) },
                form.isFragile && { label: 'خاص', value: 'قابل للكسر' },
                form.requiresCooling && { label: 'خاص', value: 'يحتاج تبريد' },
              ].filter(Boolean).map(({ label, value }) => (
                <div key={label} className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500 text-sm">{label}</span>
                  <span className="font-semibold text-sm text-gray-900">{value}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 bg-amber-50 rounded-xl">
              <p className="text-amber-700 text-xs">
                ⚡ بعد الإرسال، سيتلقى السائقون المتاحون إشعارًا ويرسلون عروضهم.
                ستقبل أنت العرض المناسب.
              </p>
            </div>
          </Card>
        )}

        {/* Navigation buttons */}
        <div className="flex gap-3">
          {step < 3 ? (
            <Button className="flex-1" onClick={next}>
              التالي ←
            </Button>
          ) : (
            <Button
              className="flex-1"
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              إرسال الطلب 🚀
            </Button>
          )}
        </div>
      </div>

      <ClientBottomNav />
    </div>
  );
};

export default NewShipmentPage;
