// src/pages/client/ClientShipmentsPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Clock, ChevronLeft } from 'lucide-react';
import { Card, EmptyState, Spinner, PageHeader, Button } from '../../components/shared/UI';
import { ClientBottomNav } from '../../components/shared/BottomNav';
import shipmentService from '../../services/shipmentService';
import { formatDate, formatCurrency, SHIPMENT_STATUS } from '../../utils/helpers';

const FILTERS = [
  { label: 'الكل', value: '' },
  { label: 'نشطة', value: 'IN_TRANSIT' },
  { label: 'انتظار', value: 'PENDING' },
  { label: 'مكتملة', value: 'DELIVERED' },
  { label: 'ملغية', value: 'CANCELLED' },
];

const ClientShipmentsPage = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['my-shipments', filter, page],
    queryFn: () => shipmentService.getMy({ status: filter || undefined, page, limit: 10 }),
  });

  const shipments = data?.data?.data || [];
  const pagination = data?.data?.pagination;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title="شحناتي"
        right={
          <Button
            size="sm"
            onClick={() => navigate('/client/new-shipment')}
            className="text-xs py-2 px-3"
          >
            + جديد
          </Button>
        }
      />

      {/* Filter tabs */}
      <div className="bg-white border-b border-gray-100 px-4 py-2 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 min-w-max">
          {FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => { setFilter(value); setPage(1); }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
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
          <div className="flex justify-center py-12"><Spinner size={32} /></div>
        ) : shipments.length === 0 ? (
          <EmptyState
            icon="📦"
            title="لا توجد شحنات"
            subtitle="اضغط على + جديد لإنشاء شحنة"
            action={
              <Button onClick={() => navigate('/client/new-shipment')}>
                طلب شحنة جديدة
              </Button>
            }
          />
        ) : (
          <>
            <div className="space-y-3">
              {shipments.map((s) => (
                <ShipmentListCard
                  key={s.id}
                  shipment={s}
                  onClick={() => navigate(`/client/shipments/${s.id}`)}
                />
              ))}
            </div>

            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center gap-3 mt-6">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                  className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 text-sm"
                >
                  ← السابق
                </button>
                <span className="px-4 py-2 text-sm text-gray-500">
                  {page} / {pagination.pages}
                </span>
                <button
                  disabled={page >= pagination.pages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-4 py-2 rounded-xl border border-gray-200 disabled:opacity-40 text-sm"
                >
                  التالي →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <ClientBottomNav />
    </div>
  );
};

const ShipmentListCard = ({ shipment, onClick }) => {
  const status = SHIPMENT_STATUS[shipment.status];
  const pendingQuotes = shipment.quotes?.length || 0;

  return (
    <Card onClick={onClick}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`badge ${status?.color}`}>
              {status?.icon} {status?.label}
            </span>
            {pendingQuotes > 0 && shipment.status === 'QUOTED' && (
              <span className="badge bg-orange-100 text-orange-700">
                {pendingQuotes} عرض
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 font-semibold text-gray-900">
            <MapPin size={14} className="text-gray-400 flex-shrink-0" />
            <span>{shipment.fromCity}</span>
            <span className="text-gray-400 text-sm">←</span>
            <span>{shipment.toCity}</span>
          </div>

          <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={12} />
              {formatDate(shipment.createdAt)}
            </span>
            <span>{shipment.weightTon} طن</span>
            {shipment.finalPrice && (
              <span className="text-primary-900 font-bold">
                {formatCurrency(shipment.finalPrice)}
              </span>
            )}
          </div>
        </div>
        <ChevronLeft size={18} className="text-gray-400 mt-1 flex-shrink-0" />
      </div>
    </Card>
  );
};

export default ClientShipmentsPage;
