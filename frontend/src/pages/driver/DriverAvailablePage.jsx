// src/pages/driver/DriverAvailablePage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { MapPin, Weight, Clock, ChevronLeft } from 'lucide-react';
import {
  Card, EmptyState, Spinner, PageHeader, Button,
} from '../../components/shared/UI';
import { DriverBottomNav } from '../../components/shared/BottomNav';
import shipmentService from '../../services/shipmentService';
import quoteService from '../../services/quoteService';
import {
  EGYPTIAN_CITIES, CARGO_TYPE_LABELS, CARGO_TYPE_ICONS,
  formatCurrency, formatDate, timeAgo,
} from '../../utils/helpers';

const DriverAvailablePage = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [activeQuote, setActiveQuote] = useState(null); // { shipmentId, amount, notes }

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['available-shipments', fromCity, toCity],
    queryFn: () => shipmentService.getAvailable({
      fromCity: fromCity || undefined,
      toCity: toCity || undefined,
      limit: 20,
    }),
    refetchInterval: 30000,
  });

  const shipments = data?.data?.data || [];

  const quoteMutation = useMutation({
    mutationFn: ({ shipmentId, amountEgp, notes }) =>
      quoteService.submit(shipmentId, amountEgp, notes),
    onSuccess: () => {
      toast.success('✅ تم إرسال عرضك!');
      setActiveQuote(null);
      qc.invalidateQueries({ queryKey: ['available-shipments'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'خطأ في إرسال العرض');
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title="الطلبات المتاحة"
        subtitle="شحنات تنتظر سائقًا"
        right={
          <button
            onClick={() => refetch()}
            className="text-white/80 hover:text-white text-sm"
          >
            🔄 تحديث
          </button>
        }
      />

      {/* Filters */}
      <div className="bg-white border-b border-gray-100 px-4 py-3">
        <div className="flex gap-2 max-w-lg mx-auto">
          <select
            value={fromCity}
            onChange={(e) => setFromCity(e.target.value)}
            className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-primary-500"
          >
            <option value="">كل المدن (من)</option>
            {EGYPTIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select
            value={toCity}
            onChange={(e) => setToCity(e.target.value)}
            className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-primary-500"
          >
            <option value="">كل المدن (لـ)</option>
            {EGYPTIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto">
        {isLoading ? (
          <div className="flex justify-center py-12"><Spinner size={36} /></div>
        ) : shipments.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="لا توجد طلبات متاحة"
            subtitle="حاول تغيير الفلاتر أو انتظر طلبات جديدة"
            action={
              <Button variant="secondary" onClick={() => { setFromCity(''); setToCity(''); }}>
                إزالة الفلاتر
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">{shipments.length} طلب متاح</p>
            {shipments.map((s) => (
              <AvailableShipmentCard
                key={s.id}
                shipment={s}
                onQuote={() => setActiveQuote({ shipmentId: s.id, amount: String(s.estimatedPrice || ''), notes: '' })}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quote Modal */}
      {activeQuote && (
        <QuoteModal
          shipmentId={activeQuote.shipmentId}
          initialAmount={activeQuote.amount}
          isLoading={quoteMutation.isPending}
          onClose={() => setActiveQuote(null)}
          onSubmit={(amountEgp, notes) =>
            quoteMutation.mutate({ shipmentId: activeQuote.shipmentId, amountEgp, notes })
          }
        />
      )}

      <DriverBottomNav />
    </div>
  );
};

const AvailableShipmentCard = ({ shipment, onQuote }) => (
  <Card>
    {/* Header */}
    <div className="flex items-start justify-between mb-3">
      <div className="flex items-center gap-2">
        <span className="text-2xl">{CARGO_TYPE_ICONS[shipment.cargoType]}</span>
        <div>
          <p className="font-bold text-gray-900">
            {shipment.fromCity} ← {shipment.toCity}
          </p>
          <p className="text-xs text-gray-500">{timeAgo(shipment.createdAt)}</p>
        </div>
      </div>
      {shipment._count?.quotes > 0 && (
        <span className="badge bg-orange-100 text-orange-700 text-xs">
          {shipment._count.quotes} عرض
        </span>
      )}
    </div>

    {/* Details */}
    <div className="grid grid-cols-3 gap-2 mb-3 text-center">
      <div className="bg-gray-50 rounded-xl p-2">
        <p className="text-xs text-gray-500">النوع</p>
        <p className="text-xs font-semibold mt-0.5">{CARGO_TYPE_LABELS[shipment.cargoType]}</p>
      </div>
      <div className="bg-gray-50 rounded-xl p-2">
        <p className="text-xs text-gray-500">الوزن</p>
        <p className="text-xs font-semibold mt-0.5">{shipment.weightTon} طن</p>
      </div>
      <div className="bg-gray-50 rounded-xl p-2">
        <p className="text-xs text-gray-500">السعر التقديري</p>
        <p className="text-xs font-semibold text-green-700 mt-0.5">
          {shipment.estimatedPrice ? formatCurrency(shipment.estimatedPrice).replace(' جنيه', '﷼') : '—'}
        </p>
      </div>
    </div>

    {shipment.distanceKm && (
      <p className="text-xs text-gray-400 mb-3">📏 المسافة: {shipment.distanceKm} كم</p>
    )}

    <Button className="w-full" onClick={onQuote}>
      إرسال عرض سعر
    </Button>
  </Card>
);

const QuoteModal = ({ shipmentId, initialAmount, isLoading, onClose, onSubmit }) => {
  const [amount, setAmount] = useState(initialAmount);
  const [notes, setNotes] = useState('');

  const handleSubmit = () => {
    const val = parseFloat(amount);
    if (!val || val < 100) { toast.error('السعر يجب أن يكون 100 جنيه على الأقل'); return; }
    onSubmit(val, notes);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
      <div className="bg-white rounded-t-3xl w-full max-w-lg p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">إرسال عرض سعر</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">السعر المطلوب (جنيه مصري)</label>
            <input
              type="number"
              className="input-field text-xl font-bold"
              placeholder="أدخل سعرك"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="100"
              step="50"
              dir="ltr"
            />
            {amount && parseFloat(amount) >= 100 && (
              <p className="text-xs text-green-600 mt-1">
                أرباحك بعد عمولة 10%: {formatCurrency(parseFloat(amount) * 0.9)}
              </p>
            )}
          </div>

          <div>
            <label className="label">ملاحظة للعميل (اختياري)</label>
            <textarea
              className="input-field resize-none"
              rows={2}
              placeholder="مثال: يمكنني الوصول خلال 3 ساعات..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
            />
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              إلغاء
            </Button>
            <Button className="flex-1" loading={isLoading} onClick={handleSubmit}>
              إرسال العرض
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DriverAvailablePage;
