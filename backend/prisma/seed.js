// prisma/seed.js — بيانات ابتدائية: المحافظات المصرية + مسافاتها

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const ROUTES = [
  { fromCity: 'أسوان',       toCity: 'القاهرة',     distanceKm: 899,  durationH: 12.0 },
  { fromCity: 'أسوان',       toCity: 'الأقصر',      distanceKm: 215,  durationH: 3.0  },
  { fromCity: 'أسوان',       toCity: 'الإسكندرية',  distanceKm: 1020, durationH: 14.0 },
  { fromCity: 'الأقصر',      toCity: 'القاهرة',     distanceKm: 670,  durationH: 9.0  },
  { fromCity: 'الأقصر',      toCity: 'سوهاج',       distanceKm: 160,  durationH: 2.5  },
  { fromCity: 'سوهاج',       toCity: 'القاهرة',     distanceKm: 460,  durationH: 6.0  },
  { fromCity: 'سوهاج',       toCity: 'أسيوط',       distanceKm: 90,   durationH: 1.5  },
  { fromCity: 'قنا',         toCity: 'القاهرة',     distanceKm: 600,  durationH: 8.0  },
  { fromCity: 'قنا',         toCity: 'الجيزة',      distanceKm: 620,  durationH: 8.5  },
  { fromCity: 'أسيوط',       toCity: 'القاهرة',     distanceKm: 390,  durationH: 5.5  },
  { fromCity: 'أسيوط',       toCity: 'المنيا',      distanceKm: 140,  durationH: 2.0  },
  { fromCity: 'المنيا',      toCity: 'القاهرة',     distanceKm: 245,  durationH: 3.5  },
  { fromCity: 'بني سويف',    toCity: 'القاهرة',     distanceKm: 130,  durationH: 2.0  },
  { fromCity: 'الجيزة',      toCity: 'الإسكندرية',  distanceKm: 220,  durationH: 2.5  },
  { fromCity: 'القاهرة',     toCity: 'الإسكندرية',  distanceKm: 225,  durationH: 2.5  },
  { fromCity: 'الإسكندرية',  toCity: 'مرسى مطروح',  distanceKm: 320,  durationH: 4.0  },
  { fromCity: 'القاهرة',     toCity: 'الغردقة',     distanceKm: 450,  durationH: 6.0  },
  { fromCity: 'القاهرة',     toCity: 'شرم الشيخ',   distanceKm: 550,  durationH: 7.0  },
  { fromCity: 'القاهرة',     toCity: 'الإسماعيلية', distanceKm: 120,  durationH: 1.5  },
  { fromCity: 'القاهرة',     toCity: 'السويس',      distanceKm: 135,  durationH: 2.0  },
  { fromCity: 'القاهرة',     toCity: 'الزقازيق',    distanceKm: 90,   durationH: 1.5  },
  { fromCity: 'القاهرة',     toCity: 'المنصورة',    distanceKm: 130,  durationH: 2.0  },
  { fromCity: 'القاهرة',     toCity: 'طنطا',        distanceKm: 100,  durationH: 1.5  },
  { fromCity: 'القاهرة',     toCity: 'الفيوم',      distanceKm: 100,  durationH: 1.5  },
];

// إضافة المسارات العكسية تلقائيًا
const allRoutes = [];
ROUTES.forEach(r => {
  allRoutes.push(r);
  allRoutes.push({
    fromCity: r.toCity,
    toCity: r.fromCity,
    distanceKm: r.distanceKm,
    durationH: r.durationH,
  });
});

async function main() {
  console.log('🌱 بدء إضافة البيانات الابتدائية...');

  // إضافة مسارات المحافظات
  for (const route of allRoutes) {
    await prisma.governorateRoute.upsert({
      where: { fromCity_toCity: { fromCity: route.fromCity, toCity: route.toCity } },
      update: { distanceKm: route.distanceKm, durationH: route.durationH },
      create: route,
    });
  }
  console.log(`✅ تم إضافة ${allRoutes.length} مسار`);

  // إضافة حساب أدمن تجريبي
  const adminPassword = await bcrypt.hash('Admin@123456', 12);
  const admin = await prisma.user.upsert({
    where: { phone: '01000000000' },
    update: {},
    create: {
      name: 'مدير النظام',
      phone: '01000000000',
      email: 'admin@naqil.eg',
      passwordHash: adminPassword,
      role: 'ADMIN',
      isVerified: true,
    },
  });
  console.log(`✅ تم إنشاء حساب الأدمن: ${admin.phone}`);

  // إضافة عميل تجريبي
  const clientPassword = await bcrypt.hash('Client@123', 12);
  await prisma.user.upsert({
    where: { phone: '01111111111' },
    update: {},
    create: {
      name: 'محمد أحمد',
      phone: '01111111111',
      email: 'client@test.eg',
      passwordHash: clientPassword,
      role: 'CLIENT',
      isVerified: true,
    },
  });

  // إضافة سائق تجريبي
  const driverPassword = await bcrypt.hash('Driver@123', 12);
  const driverUser = await prisma.user.upsert({
    where: { phone: '01222222222' },
    update: {},
    create: {
      name: 'أحمد محمود',
      phone: '01222222222',
      passwordHash: driverPassword,
      role: 'DRIVER',
      isVerified: true,
    },
  });

  await prisma.driver.upsert({
    where: { userId: driverUser.id },
    update: {},
    create: {
      userId: driverUser.id,
      licenseNumber: 'LIC-001-TEST',
      nationalId: '29001010100000',
      vehicleType: 'MEDIUM_TRUCK',
      vehiclePlate: 'HUR-4444',
      vehicleModel: 'Mercedes Actros',
      vehicleYear: 2020,
      vehicleCapacityTon: 10.0,
      status: 'ACTIVE',
      rating: 4.8,
      totalTrips: 127,
    },
  });

  console.log('✅ تم إضافة المستخدمين التجريبيين');
  console.log('');
  console.log('📋 بيانات الدخول التجريبية:');
  console.log('  الأدمن:  01000000000 / Admin@123456');
  console.log('  عميل:   01111111111 / Client@123');
  console.log('  سائق:   01222222222 / Driver@123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
