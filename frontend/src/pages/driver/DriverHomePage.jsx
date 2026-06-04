// src/pages/driver/DriverHomePage.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ToggleLeft, ToggleRight, Package, Star, Truck } from 'lucide-react';
import { Card, EmptyState, Spinner, PageHeader, Button } from '../../components/shared/UI';
import { DriverBottomNav } from '../../components/shared/BottomNav';
import useAuthStore from '../../store/authStore';
import driverService from '../../services/driverService';
import shipmentService from '../../services/shipmentService';
import { formatCurrency, SHIPMENT_STATUS, formatDate } from '../../utils/helpers';

const DriverHomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const qc = useQueryClient();

  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ['driver-profile'],
    queryFn: driverService.getProfile,
  });

  const { data: shipmentsData } = useQuery({
    queryKey: ['driver-shipments', 'recent'],
    queryFn: () => driverService.getMyShipments({ limit: 3, page: 1 }),
  });

  const statusMutation = useMutation({
    mutationFn: (status) => driverService.setStatus(status),
    onSuccess: (_, status) => {
      toast.success(status === 'ACTIVE' ? '✅ أنت متاح لاستقبال الطلبات' : 'تم الذهاب أوفلاين');
      qc.invalidateQueries({ queryKey: ['driver-profile'] });
    },
  });

  const driver = profileData?.data?.data?.driver;
  const totalEarnings = profileData?.data?.data?.totalEarnings || 0;
  const recentShipments = shipmentsData?.data?.data?.shipments || [];

  if (profileLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner size={36} /></div>;

  // No driver profile yet
  if (!driver) {
    return (
      <div className="min-h-screen bg-gray-50 pb-24">
        <PageHeader title="حساب السائق" />
        <div className="px-4 pt-8 max-w-lg mx-auto">
          <EmptyState
            icon="🚛"
            title="أكمل بيانات العربية"
            subtitle="لتتمكن من استقبال الطلبات، أدخل بيانات السيارة ورخصة القيادة"
            action={
              <Button onClick={() => navigate('/driver/profile')}>
                إكمال الملف الشخصي
              </Button>
            }
          />
        </div>
        <DriverBottomNav />
      </div>
    );
  }

  const isActive = driver.status === 'ACTIVE';
  const isPending = driver.status === 'PENDING_VERIFICATION';

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-primary-900 text-white px-4 pt-12 pb-8">
        <p className="text-white/70 text-sm">أهلًا بك 👋</p>
        <h1 className="text-2xl font-bold">{user?.name}</h1>
        <div className="flex items-center gap-2 mt-1">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400' : 'bg-gray-400'}`} />
          <p className="text-white/70 text-sm">
            {isPending ? 'في انتظار التحقق' :
             isActive ? 'متاح لاستقبال الطلبات' : 'أوفلاين'}
          </p>
        </div>
      </div>

      <div className="px-4 -mt-4 max-w-lg mx-auto space-y-4">
        {/* Status toggle */}
        {!isPending && (
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900">
                  {isActive ? '🟢 متاح للطلبات' : '⚫ أوفلاين'}
                </p>
                <p className="text-sm text-gray-500 mt-0.5">
                  {isActive ? 'ستصلك إشعارات الطلبات الجديدة' : 'لن تصلك إشعارات'}
                </p>
              </div>
              <button
                onClick={() => statusMutation.mutate(isActive ? 'OFFLINE' : 'ACTIVE')}
                disabled={statusMutation.isPending}
                className={`w-14 h-8 rounded-full transition-all ${isActive ? 'bg-green-500' : 'bg-gray-300'}`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow transition-transform mx-1 ${isActive ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>
          </Card>
        )}

        {isPending && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-amber-800 font-bold">⏳ في انتظار التحقق</p>
            <p className="text-amber-700 text-sm mt-1">
              تراجع الإدارة وثائقك وتفعّل حسابك في أقرب وقت.
            </p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'الرحلات', value: driver.totalTrips || 0, icon: Truck },
            { label: 'التقييم', value: (driver.rating || 0).toFixed(1) + ' ⭐', icon: Star },
            { label: 'الأرباح', value: formatCurrency(totalEarnings).replace(' جنيه', ''), icon: Package },
          ].map(({ label, value }) => (
            <Card key={label} className="text-center p-3">
              <p className="text-xl font-bold text-primary-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </Card>
          ))}
        </div>

        {/* Vehicle info */}
        <Card>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">🚛 بيانات العربية</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              ['النوع', driver.vehicleType],
              ['الموديل', driver.vehicleModel || '—'],
              ['اللوحة', driver.vehiclePlate],
              ['الطاقة', `${driver.vehicleCapacityTon} طن`],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-gray-500 text-xs">{k}</p>
                <p className="font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3 w-full text-sm"
            onClick={() => navigate('/driver/profile')}
          >
            تعديل البيانات
          </Button>
        </Card>

        {/* Recent trips */}
        {recentShipments.length > 0 && (
          <div>
            <h3 className="font-bold mb-3">آخر الرحلات</h3>
            <div className="space-y-3">
              {recentShipments.map((s) => {
                const st = SHIPMENT_STATUS[s.status];
                return (
                  <Card
                    key={s.id}
                    onClick={() => navigate(`/driver/shipments/${s.id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm">
                          {s.fromCity} ← {s.toCity}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`badge ${st?.color} text-xs`}>{st?.label}</span>
                          <span className="text-xs text-gray-500">{formatDate(s.createdAt)}</span>
                        </div>
                      </div>
                      {s.payment?.driverEarning && (
                        <p className="font-bold text-primary-900 text-sm">
                          {formatCurrency(s.payment.driverEarning)}
                        </p>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <DriverBottomNav />
    </div>
  );
};

export default DriverHomePage;
