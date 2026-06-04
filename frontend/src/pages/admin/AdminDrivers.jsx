// src/pages/admin/AdminDrivers.jsx
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle, XCircle, Clock, Phone } from 'lucide-react';
import { Card, EmptyState, Spinner, PageHeader, Badge } from '../../components/shared/UI';
import { AdminBottomNav } from '../../components/shared/BottomNav';
import adminService from '../../services/adminService';
import { formatDate, VEHICLE_TYPE_LABELS } from '../../utils/helpers';

const STATUS_FILTERS = [
  { label: 'الكل',           value: '' },
  { label: '⏳ انتظار تحقق', value: 'PENDING_VERIFICATION' },
  { label: '✅ نشط',         value: 'ACTIVE' },
  { label: '⛔ موقوف',        value: 'SUSPENDED' },
];

const DriverStatusBadge = ({ status }) => {
  const map = {
    ACTIVE:               { variant: 'active',    label: 'نشط' },
    PENDING_VERIFICATION: { variant: 'pending',   label: 'انتظار تحقق' },
    SUSPENDED:            { variant: 'cancelled', label: 'موقوف' },
    OFFLINE:              { variant: 'delivered', label: 'أوفلاين' },
    BUSY:                 { variant: 'transit',   label: 'مشغول' },
  };
  const s = map[status] || { variant: 'default', label: status };
  return <Badge variant={s.variant}>{s.label}</Badge>;
};

const AdminDrivers = () => {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('PENDING_VERIFICATION');
  const [page, setPage] = useState(1);
  const [confirmAction, setConfirmAction] = useState(null); // { driverId, status, name }

  const { data, isLoading } = useQuery({
    queryKey: ['admin-drivers', filter, page],
    queryFn: () => adminService.getDrivers({ status: filter || undefined, page, limit: 15 }),
  });

  const drivers = data?.data?.data || [];
  const pagination = data?.data?.pagination;

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.updateDriverStatus(id, status),
    onSuccess: (_, { status }) => {
      const msgs = {
        ACTIVE:    '✅ تم تفعيل السائق',
        SUSPENDED: '⛔ تم إيقاف السائق',
        PENDING_VERIFICATION: 'تم إعادة التحقق',
      };
      toast.success(msgs[status] || 'تم التحديث');
      setConfirmAction(null);
      qc.invalidateQueries({ queryKey: ['admin-drivers'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: () => toast.error('خطأ في التحديث'),
  });

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader title="إدارة السائقين" subtitle="تفعيل وتعليق الحسابات" />

      {/* Filter tabs */}
      <div className="bg-white border-b border-gray-100 px-4 py-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide max-w-lg mx-auto">
          {STATUS_FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => { setFilter(value); setPage(1); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                filter === value
                  ? 'bg-primary-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto">
        {isLoading ? (
          <div className="flex justify-center py-12"><Spinner size={36} /></div>
        ) : drivers.length === 0 ? (
          <EmptyState icon="🚛" title="لا يوجد سائقون" subtitle="لا توجد نتائج لهذا الفلتر" />
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-3">
              {pagination?.total || drivers.length} سائق
            </p>
            <div className="space-y-3">
              {drivers.map((driver) => (
                <DriverCard
                  key={driver.id}
                  driver={driver}
                  onActivate={() => setConfirmAction({ driverId: driver.id, status: 'ACTIVE', name: driver.user?.name })}
                  onSuspend={() => setConfirmAction({ driverId: driver.id, status: 'SUSPENDED', name: driver.user?.name })}
                  isUpdating={updateMutation.isPending}
                />
              ))}
            </div>

            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center gap-3 mt-6">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 text-sm"
                >
                  ← السابق
                </button>
                <span className="px-4 py-2 text-sm text-gray-500">{page} / {pagination.pages}</span>
                <button
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 text-sm"
                >
                  التالي →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Confirm Modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <p className="text-lg font-bold text-center mb-2">
              {confirmAction.status === 'ACTIVE' ? '✅ تفعيل السائق' : '⛔ إيقاف السائق'}
            </p>
            <p className="text-gray-600 text-center text-sm mb-6">
              هل تريد {confirmAction.status === 'ACTIVE' ? 'تفعيل' : 'إيقاف'} حساب{' '}
              <strong>{confirmAction.name}</strong>؟
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium"
              >
                إلغاء
              </button>
              <button
                onClick={() => updateMutation.mutate({ id: confirmAction.driverId, status: confirmAction.status })}
                disabled={updateMutation.isPending}
                className={`flex-1 py-2.5 rounded-xl text-white text-sm font-semibold ${
                  confirmAction.status === 'ACTIVE' ? 'bg-green-600' : 'bg-red-600'
                }`}
              >
                {updateMutation.isPending ? '...' : 'تأكيد'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminBottomNav />
    </div>
  );
};

const DriverCard = ({ driver, onActivate, onSuspend, isUpdating }) => (
  <Card>
    <div className="flex items-start gap-3 mb-3">
      <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-900 font-bold flex-shrink-0">
        {driver.user?.name?.[0]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-bold text-gray-900 truncate">{driver.user?.name}</p>
          <DriverStatusBadge status={driver.status} />
        </div>
        <p className="text-sm text-gray-500">{driver.user?.phone}</p>
        <p className="text-xs text-gray-400 mt-0.5">
          {VEHICLE_TYPE_LABELS[driver.vehicleType] || driver.vehicleType} · {driver.vehiclePlate}
        </p>
      </div>
    </div>

    <div className="grid grid-cols-3 gap-2 mb-3 text-center text-xs">
      <div className="bg-gray-50 rounded-xl p-2">
        <p className="text-gray-500">الرحلات</p>
        <p className="font-bold">{driver._count?.shipments || 0}</p>
      </div>
      <div className="bg-gray-50 rounded-xl p-2">
        <p className="text-gray-500">التقييم</p>
        <p className="font-bold">⭐ {(driver.rating || 0).toFixed(1)}</p>
      </div>
      <div className="bg-gray-50 rounded-xl p-2">
        <p className="text-gray-500">منذ</p>
        <p className="font-bold">{formatDate(driver.user?.createdAt)}</p>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-3 p-2 bg-gray-50 rounded-xl">
      <span>🪪 {driver.licenseNumber}</span>
      <span>🆔 {driver.nationalId?.slice(0, 6)}xxxxxxxx</span>
    </div>

    {/* Actions */}
    <div className="flex gap-2">
      {driver.status !== 'ACTIVE' && (
        <button
          onClick={onActivate}
          disabled={isUpdating}
          className="flex-1 flex items-center justify-center gap-1 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl text-sm font-semibold transition-colors"
        >
          <CheckCircle size={16} /> تفعيل
        </button>
      )}
      {driver.status !== 'SUSPENDED' && (
        <button
          onClick={onSuspend}
          disabled={isUpdating}
          className="flex-1 flex items-center justify-center gap-1 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-sm font-semibold transition-colors"
        >
          <XCircle size={16} /> إيقاف
        </button>
      )}
      <a
        href={`tel:${driver.user?.phone}`}
        className="flex items-center justify-center gap-1 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-sm transition-colors"
      >
        <Phone size={16} />
      </a>
    </div>
  </Card>
);

export default AdminDrivers;
