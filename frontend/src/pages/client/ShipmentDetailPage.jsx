// src/pages/client/ShipmentDetailPage.jsx
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Phone, CheckCircle, XCircle } from 'lucide-react';
import {
  Button, Card, Spinner, PageHeader, EmptyState, StarRating,
} from '../../components/shared/UI';
import { ClientBottomNav } from '../../components/shared/BottomNav';
import shipmentService from '../../services/shipmentService';
import quoteService from '../../services/quoteService';
import paymentService from '../../services/paymentService';
import api from '../../services/api';
import {
  formatDateTime, formatCurrency, SHIPMENT_STATUS,
  CARGO_TYPE_LABELS, CARGO_TYPE_ICONS, PAYMENT_METHOD_LABELS,
} from '../../utils/helpers';

const ShipmentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showRating, setShowRating] = useState(false);
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [showPayment, setShowPayment] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['shipment', id],
    queryFn: () => shipmentService.getById(id),
    refetchInterval: 30000,
  });

  const shipment = data?.data?.data?.shipment;

  const acceptQuoteMutation = useMutation({
    mutationFn: (quoteId) => quoteService.accept(quoteId),
    onSuccess: () => {
      toast.success('تم قبول العرض! تواصل مع السائق');
      qc.invalidateQueries({ queryKey: ['shipment', id] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => shipmentService.cancel(id),
    onSuccess: () => {
      toast.success('تم إلغاء الشحنة');
      navigate('/client/shipments');
    },
  });

  const payMutation = useMutation({
    mutationFn: (method) => paymentService.initiate(id, method),
    onSuccess: (res) => {
      const { iframeUrl, isDev } = res.data.data;
      if (isDev) {
        paymentService.simulateSuccess(id).then(() => {
          toast.success('[DEV] تم الدفع بنجاح');
          qc.invalidateQueries({ queryKey: ['shipment', id] });
        });
      } else if (iframeUrl) {
        window.open(iframeUrl, '_blank');
      }
      setShowPayment(false);
    },
  });

  const ratingMutation = useMutation({
    mutationFn: () => api.post('/ratings', { shipmentId: id, score: ratingScore, comment: ratingComment }),
    onSuccess: () => {
      toast.success('شكرًا على تقييمك!');
      setShowRating(false);
      qc.invalidateQueries({ queryKey: ['shipment', id] });
    },
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner size={36} /></div>;
  if (!shipment) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-500">الشحنة غير موجودة</p></div>;

  const status = SHIPMENT_STATUS[shipment.status];
  const canCancel = ['PENDING', 'QUOTED'].includes(shipment.status);
  const isDelivered = shipment.status === 'DELIVERED';
  const hasRating = shipment.ratings?.some((r) => r.raterId === shipment.clientId);
  const needsPayment = shipment.status === 'DRIVER_ASSIGNED' && !shipment.payment;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title="تفاصيل الشحنة"
        subtitle={`#${id.slice(0, 8)}`}
        onBack={() => navigate('/client/shipments')}
      />

      <div className="px-4 pt-4 max-w-lg mx-auto space-y-4">
        {/* Status Banner */}
        <div className={`rounded-2xl p-4 text-center ${
          isDelivered ? 'bg-green-50 border border-green-200' :
          shipment.status === 'CANCELLED' ? 'bg-red-50 border border-red-200' :
          'bg-blue-50 border border-blue-200'
        }`}>
          <p className="text-3xl mb-1">{status?.icon}</p>
          <p className={`font-bold text-lg ${
            isDelivered ? 'text-green-700' :
            shipment.status === 'CANCELLED' ? 'text-red-700' : 'text-blue-700'
          }`}>{status?.label}</p>
          {shipment.deliveredAt && (
            <p className="text-sm text-gray-500 mt-1">
              وصلت في {formatDateTime(shipment.deliveredAt)}
            </p>
          )}
        </div>

        {/* Route Card */}
        <Card>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">📍 تفاصيل المسار</h3>
          <div className="space-y-2">
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <div className="w-0.5 h-8 bg-gray-200" />
                <div className="w-3 h-3 rounded-full bg-red-500" />
              </div>
              <div className="flex-1 space-y-2">
                <div>
                  <p className="font-semibold text-gray-900">{shipment.fromCity}</p>
                  <p className="text-xs text-gray-500">{shipment.fromAddress}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{shipment.toCity}</p>
                  <p className="text-xs text-gray-500">{shipment.toAddress}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-4 text-sm text-gray-600">
            <span>📏 {shipment.distanceKm} كم</span>
            <span>{CARGO_TYPE_ICONS[shipment.cargoType]} {CARGO_TYPE_LABELS[shipment.cargoType]}</span>
            <span>⚖️ {shipment.weightTon} طن</span>
          </div>
        </Card>

        {/* Driver Card */}
        {shipment.driver && (
          <Card>
            <h3 className="font-bold mb-3 text-gray-700 text-sm">🚛 السائق</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-900 font-bold text-lg">
                {shipment.driver.user?.name?.[0]}
              </div>
              <div className="flex-1">
                <p className="font-bold">{shipment.driver.user?.name}</p>
                <p className="text-sm text-gray-500">
                  ⭐ {shipment.driver.rating} · {shipment.driver.vehicleModel || shipment.driver.vehicleType}
                </p>
                <p className="text-xs text-gray-400">{shipment.driver.vehiclePlate}</p>
              </div>
              <a
                href={`tel:${shipment.driver.user?.phone}`}
                className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white"
              >
                <Phone size={18} />
              </a>
            </div>
            {shipment.finalPrice && (
              <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between">
                <span className="text-gray-500">السعر المتفق عليه</span>
                <span className="font-bold text-primary-900">{formatCurrency(shipment.finalPrice)}</span>
              </div>
            )}
          </Card>
        )}

        {/* Quotes */}
        {shipment.quotes?.length > 0 && shipment.status === 'QUOTED' && (
          <Card>
            <h3 className="font-bold mb-3">💰 عروض الأسعار ({shipment.quotes.length})</h3>
            <div className="space-y-3">
              {[...shipment.quotes]
                .sort((a, b) => a.amountEgp - b.amountEgp)
                .map((q, idx) => (
                  <div
                    key={q.id}
                    className={`p-3 rounded-xl border-2 ${
                      idx === 0 ? 'border-green-400 bg-green-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        {idx === 0 && <span className="text-xs text-green-600 font-bold mb-1 block">🏆 الأفضل سعرًا</span>}
                        <p className="font-bold text-lg text-primary-900">
                          {formatCurrency(q.amountEgp)}
                        </p>
                        <p className="text-sm text-gray-500">
                          ⭐ {q.driver?.rating || 0} · {q.driver?.user?.name}
                        </p>
                        {q.notes && <p className="text-xs text-gray-400 mt-1">{q.notes}</p>}
                      </div>
                      <Button
                        size="sm"
                        loading={acceptQuoteMutation.isPending}
                        onClick={() => acceptQuoteMutation.mutate(q.id)}
                      >
                        قبول
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        )}

        {/* Payment */}
        {needsPayment && (
          <Card>
            <h3 className="font-bold mb-3">💳 إتمام الدفع</h3>
            {!showPayment ? (
              <Button className="w-full" onClick={() => setShowPayment(true)}>
                ادفع {formatCurrency(shipment.finalPrice)}
              </Button>
            ) : (
              <div className="space-y-2">
                {['CASH', 'FAWRY', 'VODAFONE_CASH', 'CREDIT_CARD'].map((method) => (
                  <button
                    key={method}
                    onClick={() => payMutation.mutate(method)}
                    disabled={payMutation.isPending}
                    className="w-full p-3 rounded-xl border-2 border-gray-200 hover:border-primary-900 text-right transition-all font-semibold"
                  >
                    {PAYMENT_METHOD_LABELS[method]}
                  </button>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Rating */}
        {isDelivered && !hasRating && (
          <Card>
            <h3 className="font-bold mb-3">⭐ قيّم السائق</h3>
            {!showRating ? (
              <Button className="w-full" variant="secondary" onClick={() => setShowRating(true)}>
                اكتب تقييم
              </Button>
            ) : (
              <div className="space-y-3">
                <StarRating value={ratingScore} onChange={setRatingScore} />
                <textarea
                  className="input-field resize-none"
                  rows={3}
                  placeholder="شاركنا تجربتك..."
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                />
                <Button
                  className="w-full"
                  disabled={!ratingScore}
                  loading={ratingMutation.isPending}
                  onClick={() => ratingMutation.mutate()}
                >
                  إرسال التقييم
                </Button>
              </div>
            )}
          </Card>
        )}

        {/* Cancel */}
        {canCancel && (
          <Button
            variant="danger"
            className="w-full"
            loading={cancelMutation.isPending}
            onClick={() => {
              if (confirm('هل تريد إلغاء الشحنة؟')) cancelMutation.mutate();
            }}
          >
            إلغاء الشحنة
          </Button>
        )}
      </div>

      <ClientBottomNav />
    </div>
  );
};

export default ShipmentDetailPage;
