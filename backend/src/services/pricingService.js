// src/services/pricingService.js — نظام التسعير الديناميكي

const prisma = require('../config/database');

const VEHICLE_MULTIPLIERS = {
  PICKUP: 0.7,
  SMALL_TRUCK: 0.85,
  MEDIUM_TRUCK: 1.0,
  LARGE_TRUCK: 1.3,
  REFRIGERATED: 1.6,
};

const CARGO_MULTIPLIERS = {
  BUILDING_MATERIALS: 0.9,
  AGRICULTURAL: 0.85,
  FURNITURE: 1.1,
  COMMERCIAL_GOODS: 1.0,
  INDUSTRIAL: 1.2,
  FOOD: 1.05,
  OTHER: 1.0,
};

/**
 * حساب السعر التقديري
 * السعر = المسافة × سعر الكيلو الأساسي × معامل الوزن × معامل نوع البضاعة + رسوم ثابتة
 */
const calculatePrice = async ({ fromCity, toCity, weightTon, cargoType, isFragile, requiresCooling }) => {
  // جلب المسافة من قاعدة البيانات
  const route = await prisma.governorateRoute.findUnique({
    where: { fromCity_toCity: { fromCity, toCity } },
  });

  let distanceKm = route?.distanceKm || estimateDistance(fromCity, toCity);

  const basePricePerKm = parseFloat(process.env.BASE_PRICE_PER_KM || '3.5');
  const weight = parseFloat(weightTon) || 1;

  // العوامل
  const weightFactor = calculateWeightFactor(weight);
  const cargoFactor = CARGO_MULTIPLIERS[cargoType] || 1.0;
  const fragileFactor = isFragile ? 1.15 : 1.0;
  const coolingFactor = requiresCooling ? 1.4 : 1.0;

  // الرسوم الثابتة
  const baseFixedFee = 150; // جنيه

  const estimatedPrice = Math.round(
    (distanceKm * basePricePerKm * weightFactor * cargoFactor * fragileFactor * coolingFactor) + baseFixedFee
  );

  return {
    distanceKm,
    estimatedPrice,
    breakdown: {
      distanceKm,
      weightFactor,
      cargoFactor,
      fragileFactor,
      coolingFactor,
      baseFixedFee,
    },
  };
};

/**
 * حساب معامل الوزن
 */
const calculateWeightFactor = (weightTon) => {
  if (weightTon <= 1) return 1.0;
  if (weightTon <= 3) return 1.2;
  if (weightTon <= 5) return 1.4;
  if (weightTon <= 10) return 1.6;
  return 1.8;
};

/**
 * تقدير المسافة إذا لم تكن في قاعدة البيانات
 */
const estimateDistance = (fromCity, toCity) => {
  // مسافة افتراضية متوسطة
  return 400;
};

/**
 * حساب عمولة المنصة وأرباح السائق
 */
const calculateCommission = (totalAmount) => {
  const commissionPercent = parseFloat(process.env.PLATFORM_COMMISSION_PERCENT || '10');
  const commissionEgp = Math.round(totalAmount * (commissionPercent / 100));
  const driverEarning = totalAmount - commissionEgp;

  return { commissionEgp, driverEarning, commissionPercent };
};

module.exports = { calculatePrice, calculateCommission, VEHICLE_MULTIPLIERS };
