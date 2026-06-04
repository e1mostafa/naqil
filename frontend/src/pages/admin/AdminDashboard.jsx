// src/pages/admin/AdminDashboard.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users, Truck, Package, TrendingUp, ChevronLeft, AlertCircle } from 'lucide-react';
import { Card, Spinner, PageHeader } from '../../components/shared/UI';
import { AdminBottomNav } from '../../components/shared/BottomNav';
import adminService from '../../services/adminService';
import { formatCurrency, formatNumber } from '../../utils/helpers';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
    refetchInterval: 60000,
  });

  const stats = data?.data?.data;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title="لوحة التحكم"
        subtitle="ناقل — نظرة عامة"
        right={
          <button
            onClick={() => refetch()}
            className="text-white/80 hover:text-white text-sm"
          >
            🔄
          </button>
        }
      />

      <div className="px-4 pt-4 max-w-lg mx-auto space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size={36} /></div>
        ) : !stats ? (
          <div className="text-center py-16 text-gray-500">تعذر تحميل البيانات</div>
        ) : (
          <>
            {/* Alert: pending drivers */}
            {stats.drivers?.pendingVerification > 0 && (
              <div
                className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 cursor-pointer"
                onClick={() => navigate('/admin/drivers')}
              >
                <AlertCircle size={20} className="text-amber-600 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-bold text-amber-800">
                    {stats.drivers.pendingVerification} سائق في انتظار التحقق
                  </p>
                  <p className="text-amber-700 text-sm">اضغط للمراجعة</p>
                </div>
                <ChevronLeft size={18} className="text-amber-600" />
              </div>
            )}

            {/* Revenue highlight */}
            <div className="bg-primary-900 text-white rounded-2xl p-5">
              <p className="text-white/70 text-sm mb-1">إجمالي عمولات المنصة</p>
              <p className="text-3xl font-bold">
                {formatCurrency(stats.revenue?.platformCommission || 0)}
              </p>
              <p className="text-white/60 text-xs mt-1">
                من إجمالي معاملات: {formatCurrency(stats.revenue?.totalRevenue || 0)}
              </p>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3">
              <StatCard
                icon={<Users size={22} className="text-blue-600" />}
                label="العملاء"
                value={formatNumber(stats.users?.total)}
                bg="bg-blue-50"
              />
              <StatCard
                icon={<Truck size={22} className="text-green-600" />}
                label="السائقون النشطون"
                value={formatNumber(stats.drivers?.active)}
                sub={`من ${formatNumber(stats.drivers?.total)} إجمالي`}
                bg="bg-green-50"
              />
              <StatCard
                icon={<Package size={22} className="text-purple-600" />}
                label="شحنات اليوم"
                value={formatNumber(stats.shipments?.deliveredToday)}
                sub="مكتملة"
                bg="bg-purple-50"
              />
              <StatCard
                icon={<TrendingUp size={22} className="text-orange-600" />}
                label="شحنات نشطة"
                value={formatNumber(stats.shipments?.active)}
                sub={`من ${formatNumber(stats.shipments?.total)} إجمالي`}
                bg="bg-orange-50"
              />
            </div>

            {/* Quick actions */}
            <Card>
              <h3 className="font-bold mb-3 text-gray-800">⚡ إجراءات سريعة</h3>
              <div className="space-y-2">
                {[
                  {
                    label: 'مراجعة السائقين المعلقين',
                    sub: `${stats.drivers?.pendingVerification} في الانتظار`,
                    path: '/admin/drivers',
                    icon: '🔍',
                  },
                  {
                    label: 'الشحنات النشطة',
                    sub: `${stats.shipments?.active} شحنة جارية`,
                    path: '/admin/shipments',
                    icon: '🚛',
                  },
                ].map(({ label, sub, path, icon }) => (
                  <button
                    key={path}
                    onClick={() => navigate(path)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors text-right"
                  >
                    <span className="text-2xl">{icon}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-gray-900">{label}</p>
                      <p className="text-xs text-gray-500">{sub}</p>
                    </div>
                    <ChevronLeft size={16} className="text-gray-400" />
                  </button>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>

      <AdminBottomNav />
    </div>
  );
};

const StatCard = ({ icon, label, value, sub, bg }) => (
  <div className={`${bg} rounded-2xl p-4`}>
    <div className="flex items-center gap-2 mb-2">{icon}</div>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-xs font-semibold text-gray-700 mt-0.5">{label}</p>
    {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
  </div>
);

export default AdminDashboard;
