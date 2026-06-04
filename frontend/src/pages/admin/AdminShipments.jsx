// src/pages/admin/AdminShipments.jsx
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Clock } from 'lucide-react';
import { Card, EmptyState, Spinner, PageHeader } from '../../components/shared/UI';
import { AdminBottomNav } from '../../components/shared/BottomNav';
import adminService from '../../services/adminService';
import {
  formatDate, formatCurrency, SHIPMENT_STATUS,
  CARGO_TYPE_LABELS, EGYPTIAN_CITIES,
} from '../../utils/helpers';

const STATUS_FILTERS = [
  { label: 'الكل',        value: '' },
  { label: 'انتظار',      value: 'PENDING' },
  { label: 'عروض',        value: 'QUOTED' },
  { label: 'في الطريق',   value: 'IN_TRANSIT' },
  { label: 'مكتملة',     value: 'DELIVERED' },
  { label: 'ملغية',      value: 'CANCELLED' },
];

const AdminShipments = () => {
  const [filter, setFilter] = useState('');
  const [fromCity, setFromCity] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shipments', filter, fromCity, page],
    queryFn: () => adminService.getShipments({
      status: filter || undefined,
      fromCity: fromCity || undefined,
      page,
      limit: 15,
    }),
    refetchInterval: 30000,
  });

  const shipments = data?.data?.data || [];
  const pagination = data?.data?.pagination;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader title="إدارة الشحنات" subtitle="كل الشحنات في المنصة" />

      {/* Status filters */}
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

      {/* City filter */}
      <div className="bg-white border-b border-gray-100 px-4 py-2">
        <div className="max-w-lg mx-auto">
          <select
            value={fromCity}
            onChange={(e) => { setFromCity(e.target.value); setPage(1); }}
            className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-primary-500"
          >
            <option value="">كل المدن</option>
            {EGYPTIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto">
        {isLoading ? (
          <div className="flex justify-center py-12"><Spinner size={36} /></div>
        ) : shipments.length === 0 ? (
          <EmptyState icon="📦" title="لا توجد شحنات" subtitle="لا توجد نتائج لهذه الفلاتر" />
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-3">
              {pagination?.total || shipments.length} شحنة
            </p>
            <div className="space-y-3">
              {shipments.map((s) => <AdminShipmentCard key={s.id} shipment={s} />)}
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
                <span className="px-4 py-2 text-sm text-gray-500">
                  {page} / {pagination.pages}
                </span>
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

      <AdminBottomNav />
    </div>
  );
};

const AdminShipmentCard = ({ shipment }) => {
  const status = SHIPMENT_STATUS[shipment.status];
  return (
    <Card>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`badge ${status?.color}`}>
            {status?.icon} {status?.label}
          </span>
        </div>
        <span className="text-xs text-gray-400 flex items-center gap-1">
          <Clock size={11} />{formatDate(shipment.createdAt)}
        </span>
      </div>

      <div className="flex items-center gap-1 font-bold text-gray-900 mb-2">
        <MapPin size={14} className="text-gray-400 flex-shrink-0" />
        <span>{shipment.fromCity}</span>
        <span className="text-gray-400 font-normal text-sm">←</span>
        <span>{shipment.toCity}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
        <div>
          <p className="text-gray-400">العميل</p>
          <p className="font-semibold">{shipment.client?.name}</p>
          <p>{shipment.client?.phone}</p>
        </div>
        <div>
          <p className="text-gray-400">السائق</p>
          {shipment.driver ? (
            <>
              <p className="font-semibold">{shipment.driver.user?.name}</p>
              <p>{shipment.driver.user?.phone}</p>
            </>
          ) : (
            <p className="text-gray-400 italic">لم يُعيَّن</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
        <span>{CARGO_TYPE_LABELS[shipment.cargoType]} · {shipment.weightTon} طن</span>
        {shipment.finalPrice && (
          <span className="font-bold text-primary-900">
            {formatCurrency(shipment.finalPrice)}
          </span>
        )}
        {shipment.payment && (
          <span className={`badge text-xs ${
            shipment.payment.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
          }`}>
            {shipment.payment.status === 'PAID' ? '✅ مدفوع' : '⏳ انتظار دفع'}
          </span>
        )}
      </div>
    </Card>
  );
};

export default AdminShipments;
