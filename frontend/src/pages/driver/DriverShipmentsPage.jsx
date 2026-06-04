// src/pages/driver/DriverShipmentsPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Clock, ChevronLeft } from 'lucide-react';
import { Card, EmptyState, Spinner, PageHeader } from '../../components/shared/UI';
import { DriverBottomNav } from '../../components/shared/BottomNav';
import driverService from '../../services/driverService';
import { formatDate, formatCurrency, SHIPMENT_STATUS } from '../../utils/helpers';

const FILTERS = [
  { label: 'الكل',     value: '' },
  { label: 'نشطة',    value: 'IN_TRANSIT' },
  { label: 'انتظار',  value: 'DRIVER_ASSIGNED' },
  { label: 'مكتملة', value: 'DELIVERED' },
];

const DriverShipmentsPage = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['driver-shipments', filter, page],
    queryFn: () => driverService.getMyShipments({
      status: filter || undefined,
      page,
      limit: 10,
    }),
  });

  const shipments = data?.data?.data?.shipments || [];
  const pagination = data?.data?.data?.pagination;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader title="رحلاتي" subtitle="تاريخ شحناتك" />

      {/* Filter tabs */}
      <div className="bg-white border-b border-gray-100 px-4 py-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => { setFilter(value); setPage(1); }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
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
        ) : shipments.length === 0 ? (
          <EmptyState
            icon="🚛"
            title="لا توجد رحلات"
            subtitle="اقبل طلبات من قسم الطلبات المتاحة"
          />
        ) : (
          <>
            <div className="space-y-3">
              {shipments.map((s) => {
                const status = SHIPMENT_STATUS[s.status];
                return (
                  <Card
                    key={s.id}
                    onClick={() => navigate(`/driver/shipments/${s.id}`)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`badge ${status?.color}`}>
                            {status?.icon} {status?.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 font-semibold text-gray-900">
                          <MapPin size={14} className="text-gray-400" />
                          <span>{s.fromCity}</span>
                          <span className="text-gray-400">←</span>
                          <span>{s.toCity}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock size={12} />{formatDate(s.createdAt)}
                          </span>
                          <span>{s.weightTon} طن</span>
                        </div>
                      </div>
                      <div className="text-left flex-shrink-0">
                        {s.payment?.driverEarning && (
                          <p className="font-bold text-green-700 text-sm">
                            {formatCurrency(s.payment.driverEarning)}
                          </p>
                        )}
                        <ChevronLeft size={18} className="text-gray-400 mt-1 mr-auto" />
                      </div>
                    </div>
                  </Card>
                );
              })}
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

      <DriverBottomNav />
    </div>
  );
};

export default DriverShipmentsPage;
