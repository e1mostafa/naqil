// src/pages/client/ClientHomePage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, Plus, MapPin, Clock, ChevronLeft } from 'lucide-react';
import { Button, Card, EmptyState, Spinner, Badge } from '../../components/shared/UI';
import { ClientBottomNav } from '../../components/shared/BottomNav';
import { PageHeader } from '../../components/shared/UI';
import useAuthStore from '../../store/authStore';
import shipmentService from '../../services/shipmentService';
import { formatDate, formatCurrency, SHIPMENT_STATUS } from '../../utils/helpers';

const ClientHomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['my-shipments', 'recent'],
    queryFn: () => shipmentService.getMy({ limit: 5, page: 1 }),
  });

  const shipments = data?.data?.data || [];
  const activeShipment = shipments.find((s) =>
    ['DRIVER_ASSIGNED', 'PICKED_UP', 'IN_TRANSIT'].includes(s.status)
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-primary-900 text-white px-4 pt-12 pb-8">
        <p className="text-white/70 text-sm">أهلًا بك 👋</p>
        <h1 className="text-2xl font-bold">{user?.name}</h1>
        <p className="text-white/60 text-xs mt-1">ناقل — شحن البضائع بين المحافظات</p>
      </div>

      <div className="px-4 -mt-4 space-y-4 max-w-lg mx-auto">
        {/* Active shipment banner */}
        {activeShipment && (
          <Card
            className="border-l-4 border-l-blue-500 cursor-pointer"
            onClick={() => navigate(`/client/shipments/${activeShipment.id}`)}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-blue-600 font-semibold mb-1">شحنة نشطة</p>
                <p className="font-bold">
                  {activeShipment.fromCity} ← {activeShipment.toCity}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <span className={`badge ${SHIPMENT_STATUS[activeShipment.status]?.color}`}>
                    {SHIPMENT_STATUS[activeShipment.status]?.icon}{' '}
                    {SHIPMENT_STATUS[activeShipment.status]?.label}
                  </span>
                </div>
              </div>
              <div className="text-3xl">🚛</div>
            </div>
          </Card>
        )}

        {/* New shipment CTA */}
        <Button
          className="w-full flex items-center justify-center gap-2"
          onClick={() => navigate('/client/new-shipment')}
        >
          <Plus size={20} />
          طلب شحنة جديدة
        </Button>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="text-center">
            <p className="text-3xl font-bold text-primary-900">
              {shipments.filter((s) => s.status === 'DELIVERED').length}
            </p>
            <p className="text-xs text-gray-500 mt-1">شحنة مكتملة</p>
          </Card>
          <Card className="text-center">
            <p className="text-3xl font-bold text-blue-600">
              {shipments.filter((s) => ['PENDING', 'QUOTED', 'DRIVER_ASSIGNED', 'PICKED_UP', 'IN_TRANSIT'].includes(s.status)).length}
            </p>
            <p className="text-xs text-gray-500 mt-1">شحنة نشطة</p>
          </Card>
        </div>

        {/* Recent shipments */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-900">آخر الشحنات</h2>
            <button
              onClick={() => navigate('/client/shipments')}
              className="text-sm text-primary-900 font-medium flex items-center gap-1"
            >
              الكل <ChevronLeft size={16} />
            </button>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : shipments.length === 0 ? (
            <EmptyState
              icon="📦"
              title="لا توجد شحنات بعد"
              subtitle="اضغط على 'طلب شحنة جديدة' للبدء"
            />
          ) : (
            <div className="space-y-3">
              {shipments.map((s) => (
                <ShipmentCard
                  key={s.id}
                  shipment={s}
                  onClick={() => navigate(`/client/shipments/${s.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ClientBottomNav />
    </div>
  );
};

const ShipmentCard = ({ shipment, onClick }) => {
  const status = SHIPMENT_STATUS[shipment.status];
  return (
    <Card onClick={onClick}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`badge ${status?.color}`}>
              {status?.icon} {status?.label}
            </span>
          </div>
          <div className="flex items-center gap-1 text-gray-900 font-semibold">
            <MapPin size={14} className="text-gray-400" />
            <span>{shipment.fromCity}</span>
            <span className="text-gray-400">←</span>
            <span>{shipment.toCity}</span>
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={12} /> {formatDate(shipment.createdAt)}
            </span>
            {shipment.finalPrice && (
              <span className="font-semibold text-primary-900">
                {formatCurrency(shipment.finalPrice)}
              </span>
            )}
          </div>
        </div>
        <ChevronLeft size={18} className="text-gray-400 mt-1" />
      </div>
    </Card>
  );
};

export default ClientHomePage;
