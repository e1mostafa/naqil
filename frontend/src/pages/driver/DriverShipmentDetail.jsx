// src/pages/driver/DriverShipmentDetail.jsx
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Phone } from 'lucide-react';
import {
  Button, Card, Spinner, PageHeader,
} from '../../components/shared/UI';
import { DriverBottomNav } from '../../components/shared/BottomNav';
import shipmentService from '../../services/shipmentService';
import {
  formatDateTime, formatCurrency, SHIPMENT_STATUS,
  CARGO_TYPE_LABELS, CARGO_TYPE_ICONS,
} from '../../utils/helpers';

const STATUS_FLOW = {
  DRIVER_ASSIGNED: {
    next: 'PICKED_UP',
    label: '📦 تأكيد استلام البضاعة',
    desc: 'اضغط بعد وصولك لمكان الاستلام وتسلّم البضاعة',
    color: 'btn-primary',
  },
  PICKED_UP: {
    next: 'IN_TRANSIT',
    label: '🛣️ بدء الرحلة',
    desc: 'اضغط عند انطلاقك نحو الوجهة',
    color: 'btn-primary',
  },
  IN_TRANSIT: {
    next: 'DELIVERED',
    label: '✅ تأكيد التسليم',
    desc: 'اضغط بعد تسليم البضاعة للعميل',
    color: 'bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition-all',
  },
};

const DriverShipmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['driver-shipment', id],
    queryFn: () => shipmentService.getById(id),
    refetchInterval: 60000,
  });

  const statusMutation = useMutation({
    mutationFn: (status) => shipmentService.updateStatus(id, status),
    onSuccess: (_, status) => {
      const msgs = {
        PICKED_UP:  '📦 تم تأكيد استلام البضاعة',
        IN_TRANSIT: '🛣️ تم بدء الرحلة',
        DELIVERED:  '✅ تم تأكيد التسليم بنجاح!',
      };
      toast.success(msgs[status] || 'تم تحديث الحالة');
      qc.invalidateQueries({ queryKey: ['driver-shipment', id] });
      qc.invalidateQueries({ queryKey: ['driver-shipments'] });
      if (status === 'DELIVERED') navigate('/driver/shipments');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'خطأ في التحديث'),
  });

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size={36} />
    </div>
  );

  const shipment = data?.data?.data?.shipment;
  if (!shipment) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">الشحنة غير موجودة</p>
    </div>
  );

  const status = SHIPMENT_STATUS[shipment.status];
  const nextStep = STATUS_FLOW[shipment.status];

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title="تفاصيل الشحنة"
        subtitle={`#${id.slice(0, 8)}`}
        onBack={() => navigate('/driver/shipments')}
      />

      <div className="px-4 pt-4 max-w-lg mx-auto space-y-4">
        {/* Status */}
        <div className="bg-primary-900 text-white rounded-2xl p-4 text-center">
          <p className="text-3xl mb-1">{status?.icon}</p>
          <p className="text-xl font-bold">{status?.label}</p>
          {shipment.deliveredAt && (
            <p className="text-white/70 text-sm mt-1">
              {formatDateTime(shipment.deliveredAt)}
            </p>
          )}
        </div>

        {/* Next action */}
        {nextStep && (
          <Card className="border-2 border-blue-200 bg-blue-50">
            <p className="text-blue-700 text-sm font-medium mb-3">{nextStep.desc}</p>
            <Button
              className={`w-full ${nextStep.color}`}
              loading={statusMutation.isPending}
              onClick={() => {
                if (nextStep.next === 'DELIVERED') {
                  if (!confirm('هل تأكد من تسليم البضاعة للعميل؟')) return;
                }
                statusMutation.mutate(nextStep.next);
              }}
            >
              {nextStep.label}
            </Button>
          </Card>
        )}

        {/* Route */}
        <Card>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">📍 تفاصيل المسار</h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-500">من</p>
              <p className="font-bold">{shipment.fromCity}</p>
              <p className="text-sm text-gray-600">{shipment.fromAddress}</p>
            </div>
            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs text-gray-500">إلى</p>
              <p className="font-bold">{shipment.toCity}</p>
              <p className="text-sm text-gray-600">{shipment.toAddress}</p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-3 text-sm text-gray-600">
            <span>📏 {shipment.distanceKm} كم</span>
            <span>{CARGO_TYPE_ICONS[shipment.cargoType]} {CARGO_TYPE_LABELS[shipment.cargoType]}</span>
            <span>⚖️ {shipment.weightTon} طن</span>
            {shipment.isFragile && <span>⚠️ قابل للكسر</span>}
            {shipment.requiresCooling && <span>❄️ يحتاج تبريد</span>}
          </div>
        </Card>

        {/* Client contact */}
        <Card>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">👤 العميل</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold">{shipment.client?.name}</p>
              <p className="text-sm text-gray-500">{shipment.client?.phone}</p>
            </div>
            <a
              href={`tel:${shipment.client?.phone}`}
              className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white"
            >
              <Phone size={20} />
            </a>
          </div>
        </Card>

        {/* Earnings */}
        {shipment.finalPrice && (
          <Card>
            <h3 className="font-bold mb-3 text-gray-700 text-sm">💰 المالية</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">سعر الشحنة</span>
                <span className="font-semibold">{formatCurrency(shipment.finalPrice)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">عمولة المنصة (10%)</span>
                <span className="text-red-600 font-semibold">
                  - {formatCurrency(shipment.finalPrice * 0.1)}
                </span>
              </div>
              <div className="flex justify-between font-bold border-t border-gray-100 pt-2">
                <span>أرباحك الصافية</span>
                <span className="text-green-700 text-lg">
                  {formatCurrency(shipment.finalPrice * 0.9)}
                </span>
              </div>
            </div>
            {shipment.payment?.method && (
              <p className="text-xs text-gray-500 mt-2">
                طريقة الدفع: {shipment.payment.method === 'CASH' ? 'كاش عند التسليم' : shipment.payment.method}
              </p>
            )}
          </Card>
        )}

        {shipment.notes && (
          <Card>
            <h3 className="font-bold mb-2 text-gray-700 text-sm">📝 ملاحظات العميل</h3>
            <p className="text-gray-700 text-sm">{shipment.notes}</p>
          </Card>
        )}
      </div>

      <DriverBottomNav />
    </div>
  );
};

export default DriverShipmentDetail;
