// src/components/shared/UI.jsx
import React from 'react';
import { Loader2 } from 'lucide-react';

// =============================================
// Button
// =============================================
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  ...props
}) => {
  const variants = {
    primary:   'btn-primary',
    secondary: 'btn-secondary',
    danger:    'btn-danger',
    ghost:     'bg-transparent text-gray-600 hover:bg-gray-100 rounded-xl transition-colors',
  };
  const sizes = {
    sm: 'py-2 px-4 text-sm',
    md: 'py-3 px-6',
    lg: 'py-4 px-8 text-lg',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${variants[variant]} ${sizes[size]} flex items-center justify-center gap-2 ${className}`}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
};

// =============================================
// Input
// =============================================
export const Input = React.forwardRef(({
  label, error, className = '', icon, ...props
}, ref) => (
  <div className="w-full">
    {label && <label className="label">{label}</label>}
    <div className="relative">
      {icon && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
          {icon}
        </span>
      )}
      <input
        ref={ref}
        className={`input-field ${icon ? 'pr-10' : ''} ${error ? 'border-red-400 focus:ring-red-400' : ''} ${className}`}
        {...props}
      />
    </div>
    {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
  </div>
));
Input.displayName = 'Input';

// =============================================
// Select
// =============================================
export const Select = React.forwardRef(({ label, error, children, className = '', ...props }, ref) => (
  <div className="w-full">
    {label && <label className="label">{label}</label>}
    <select
      ref={ref}
      className={`input-field ${error ? 'border-red-400' : ''} ${className}`}
      {...props}
    >
      {children}
    </select>
    {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
  </div>
));
Select.displayName = 'Select';

// =============================================
// Badge
// =============================================
export const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    default:   'bg-gray-100 text-gray-700',
    pending:   'bg-yellow-100 text-yellow-800',
    active:    'bg-green-100 text-green-800',
    transit:   'bg-blue-100 text-blue-800',
    delivered: 'bg-gray-100 text-gray-600',
    cancelled: 'bg-red-100 text-red-700',
    danger:    'bg-red-100 text-red-700',
  };
  return (
    <span className={`badge ${variants[variant] || variants.default} ${className}`}>
      {children}
    </span>
  );
};

// =============================================
// Spinner
// =============================================
export const Spinner = ({ size = 24, className = '' }) => (
  <Loader2 size={size} className={`animate-spin text-primary-900 ${className}`} />
);

// =============================================
// Card
// =============================================
export const Card = ({ children, className = '', onClick }) => (
  <div
    className={`card ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''} ${className}`}
    onClick={onClick}
  >
    {children}
  </div>
);

// =============================================
// EmptyState
// =============================================
export const EmptyState = ({ icon = '📭', title, subtitle, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center px-4">
    <span className="text-5xl mb-4">{icon}</span>
    <h3 className="text-lg font-semibold text-gray-800 mb-1">{title}</h3>
    {subtitle && <p className="text-sm text-gray-500 mb-6">{subtitle}</p>}
    {action}
  </div>
);

// =============================================
// PageHeader
// =============================================
export const PageHeader = ({ title, subtitle, right, left, onBack }) => (
  <div className="page-header">
    <div className="flex items-center justify-between max-w-lg mx-auto">
      <div className="flex items-center gap-3">
        {onBack && (
          <button onClick={onBack} className="text-white/80 hover:text-white p-1 rounded-lg">
            ←
          </button>
        )}
        <div>
          <h1 className="text-lg font-bold leading-tight">{title}</h1>
          {subtitle && <p className="text-xs text-white/70 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {right}
        {left}
      </div>
    </div>
  </div>
);

// =============================================
// Loading Screen
// =============================================
export const LoadingScreen = ({ message = 'جارٍ التحميل...' }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50">
    <div className="text-4xl">🚛</div>
    <Spinner size={32} />
    <p className="text-gray-500 text-sm">{message}</p>
  </div>
);

// =============================================
// Divider
// =============================================
export const Divider = ({ label }) => (
  <div className="flex items-center gap-3 my-4">
    <div className="flex-1 h-px bg-gray-200" />
    {label && <span className="text-sm text-gray-400">{label}</span>}
    <div className="flex-1 h-px bg-gray-200" />
  </div>
);

// =============================================
// StarRating
// =============================================
export const StarRating = ({ value, onChange, readonly = false }) => (
  <div className="flex gap-1 flex-row-reverse justify-center">
    {[5, 4, 3, 2, 1].map((star) => (
      <button
        key={star}
        type="button"
        disabled={readonly}
        onClick={() => onChange?.(star)}
        className={`text-3xl transition-colors ${
          star <= (value || 0) ? 'text-yellow-400' : 'text-gray-200'
        } ${!readonly ? 'hover:text-yellow-300 cursor-pointer' : 'cursor-default'}`}
      >
        ★
      </button>
    ))}
  </div>
);
