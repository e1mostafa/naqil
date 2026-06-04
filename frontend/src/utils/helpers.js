// src/utils/helpers.js

// =============================================
// التواريخ
// =============================================
export const formatDate = (date) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric', month: 'short', day: 'numeric',
  }).format(new Date(date));
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(date));
};

export const timeAgo = (date) => {
  if (!date) return '';
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'منذ لحظات';
  if (seconds < 3600) return `منذ ${Math.floor(seconds / 60)} دقيقة`;
  if (seconds < 86400) return `منذ ${Math.floor(seconds / 3600)} ساعة`;
  return formatDate(date);
};

// =============================================
// حالات الشحنة
// =============================================
export const SHIPMENT_STATUS = {
  PENDING:         { label: 'في انتظار عروض',   color: 'badge-pending',   icon: '⏳' },
  QUOTED:          { label: 'وصلت عروض',         color: 'badge-pending',   icon: '💰' },
  ACCEPTED:        { label: 'تم القبول',          color: 'badge-active',    icon: '✅' },
  DRIVER_ASSIGNED: { label: 'تم تعيين سائق',      color: 'badge-active',    icon: '🚛' },
  PICKED_UP:       { label: 'تم الاستلام',         color: 'badge-transit',   icon: '📦' },
  IN_TRANSIT:      { label: 'في الطريق',           color: 'badge-transit',   icon: '🛣️' },
  DELIVERED:       { label: 'تم التسليم',          color: 'badge-delivered', icon: '✅' },
  CANCELLED:       { label: 'ملغي',               color: 'badge-cancelled', icon: '❌' },
  DISPUTED:        { label: 'نزاع',               color: 'badge-cancelled', icon: '⚠️' },
};

export const CARGO_TYPE_LABELS = {
  BUILDING_MATERIALS: 'مواد بناء',
  AGRICULTURAL:       'محاصيل زراعية',
  FURNITURE:          'أثاث',
  COMMERCIAL_GOODS:   'بضائع تجارية',
  INDUSTRIAL:         'صناعي',
  FOOD:               'غذائي',
  OTHER:              'أخرى',
};

export const CARGO_TYPE_ICONS = {
  BUILDING_MATERIALS: '🏗️',
  AGRICULTURAL:       '🌾',
  FURNITURE:          '🛋️',
  COMMERCIAL_GOODS:   '📦',
  INDUSTRIAL:         '⚙️',
  FOOD:               '🍎',
  OTHER:              '📦',
};

export const VEHICLE_TYPE_LABELS = {
  PICKUP:       'بيك أب',
  SMALL_TRUCK:  'نقلة صغيرة',
  MEDIUM_TRUCK: 'نقلة متوسطة',
  LARGE_TRUCK:  'تريلا',
  REFRIGERATED: 'مبردة',
};

export const PAYMENT_METHOD_LABELS = {
  CASH:         'كاش عند التسليم',
  FAWRY:        'فوري',
  VODAFONE_CASH: 'فودافون كاش',
  CREDIT_CARD:  'بطاقة ائتمان',
  DEBIT_CARD:   'بطاقة خصم',
};

// =============================================
// المحافظات
// =============================================
export const EGYPTIAN_CITIES = [
  'أسوان', 'الأقصر', 'قنا', 'سوهاج', 'أسيوط', 'المنيا',
  'بني سويف', 'الفيوم', 'الجيزة', 'القاهرة', 'الإسكندرية',
  'مرسى مطروح', 'الغردقة', 'شرم الشيخ', 'الإسماعيلية',
  'السويس', 'بورسعيد', 'دمياط', 'المنصورة', 'طنطا',
  'الزقازيق', 'كفر الشيخ', 'الوادي الجديد',
];

// مسافات بين المحافظات الرئيسية
export const CITY_DISTANCES = {
  'أسوان_القاهرة': 899, 'أسوان_الأقصر': 215, 'أسوان_الإسكندرية': 1020,
  'الأقصر_القاهرة': 670, 'الأقصر_سوهاج': 160, 'قنا_القاهرة': 600,
  'قنا_الجيزة': 620, 'سوهاج_القاهرة': 460, 'سوهاج_أسيوط': 90,
  'أسيوط_القاهرة': 390, 'أسيوط_المنيا': 140, 'المنيا_القاهرة': 245,
  'بني سويف_القاهرة': 130, 'الجيزة_الإسكندرية': 220,
  'القاهرة_الإسكندرية': 225, 'الإسكندرية_مرسى مطروح': 320,
  'القاهرة_الغردقة': 450, 'القاهرة_شرم الشيخ': 550,
  'القاهرة_الإسماعيلية': 120, 'القاهرة_السويس': 135,
  'القاهرة_المنصورة': 130, 'القاهرة_طنطا': 100,
};

export const getDistance = (from, to) => {
  return CITY_DISTANCES[`${from}_${to}`]
    || CITY_DISTANCES[`${to}_${from}`]
    || 400; // default
};

// =============================================
// أرقام
// =============================================
export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '—';
  return new Intl.NumberFormat('ar-EG').format(Math.round(amount)) + ' جنيه';
};

export const formatNumber = (n) =>
  new Intl.NumberFormat('ar-EG').format(n || 0);

// =============================================
// تقييمات
// =============================================
export const renderStars = (rating) => {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(5 - full - (half ? 1 : 0));
};
