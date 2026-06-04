// src/components/shared/BottomNav.jsx
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Package, Truck, BarChart3, Settings, LogOut } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { useLogout } from '../../hooks/useAuth';

// Client nav
export const ClientBottomNav = () => {
  const tabs = [
    { to: '/client',          icon: Home,    label: 'الرئيسية' },
    { to: '/client/shipments', icon: Package, label: 'شحناتي' },
  ];

  return <BottomNavBase tabs={tabs} />;
};

// Driver nav
export const DriverBottomNav = () => {
  const tabs = [
    { to: '/driver',           icon: Home,    label: 'الرئيسية' },
    { to: '/driver/available', icon: Package, label: 'الطلبات' },
    { to: '/driver/shipments', icon: Truck,   label: 'رحلاتي' },
  ];

  return <BottomNavBase tabs={tabs} />;
};

// Admin nav
export const AdminBottomNav = () => {
  const tabs = [
    { to: '/admin',           icon: BarChart3, label: 'لوحة التحكم' },
    { to: '/admin/drivers',   icon: Truck,     label: 'السائقون' },
    { to: '/admin/shipments', icon: Package,   label: 'الشحنات' },
  ];

  return <BottomNavBase tabs={tabs} />;
};

const BottomNavBase = ({ tabs }) => {
  const handleLogout = useLogout();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-50 safe-pb">
      <div className="flex items-center justify-around px-2 pt-2 pb-3 max-w-lg mx-auto">
        {tabs.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to.split('/').length === 2}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all text-xs font-medium
               ${isActive
                 ? 'text-primary-900 bg-primary-50'
                 : 'text-gray-500 hover:text-gray-700'}`
            }
          >
            <Icon size={20} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-gray-500 hover:text-red-500 transition-colors text-xs font-medium"
        >
          <LogOut size={20} strokeWidth={1.8} />
          <span>خروج</span>
        </button>
      </div>
    </nav>
  );
};
