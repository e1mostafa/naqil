// src/pages/driver/DriverProfilePage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button, Input, Select, Card, PageHeader } from '../../components/shared/UI';
import { DriverBottomNav } from '../../components/shared/BottomNav';
import driverService from '../../services/driverService';

const VEHICLE_TYPES = [
  { value: 'PICKUP',       label: 'بيك أب' },
  { value: 'SMALL_TRUCK',  label: 'نقلة صغيرة (حتى 3 طن)' },
  { value: 'MEDIUM_TRUCK', label: 'نقلة متوسطة (حتى 10 طن)' },
  { value: 'LARGE_TRUCK',  label: 'تريلا (أكثر من 10 طن)' },
  { value: 'REFRIGERATED', label: 'مبردة' },
];

const DriverProfilePage = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: profileData, isLoading } = useQuery({
    queryKey: ['driver-profile'],
    queryFn: driverService.getProfile,
  });

  const driver = profileData?.data?.data?.driver;

  const [form, setForm] = useState({
    licenseNumber: '',
    nationalId: '',
    vehicleType: 'MEDIUM_TRUCK',
    vehiclePlate: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleCapacityTon: '',
  });

  const [errors, setErrors] = useState({});

  // Pre-fill if driver exists
  useEffect(() => {
    if (driver) {
      setForm({
        licenseNumber: driver.licenseNumber || '',
        nationalId: driver.nationalId || '',
        vehicleType: driver.vehicleType || 'MEDIUM_TRUCK',
        vehiclePlate: driver.vehiclePlate || '',
        vehicleModel: driver.vehicleModel || '',
        vehicleYear: driver.vehicleYear ? String(driver.vehicleYear) : '',
        vehicleCapacityTon: driver.vehicleCapacityTon ? String(driver.vehicleCapacityTon) : '',
      });
    }
  }, [driver]);

  const set = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const validate = () => {
    const errs = {};
    if (!form.licenseNumber.trim() || form.licenseNumber.length < 5)
      errs.licenseNumber = 'رقم الرخصة مطلوب (5 أحرف على الأقل)';
    if (!form.nationalId.trim() || form.nationalId.length !== 14)
      errs.nationalId = 'الرقم القومي يجب أن يكون 14 خانة';
    if (!/^\d{14}$/.test(form.nationalId))
      errs.nationalId = 'الرقم القومي أرقام فقط (14 خانة)';
    if (!form.vehiclePlate.trim())
      errs.vehiclePlate = 'رقم اللوحة مطلوب';
    if (form.vehicleYear && (parseInt(form.vehicleYear) < 1990 || parseInt(form.vehicleYear) > new Date().getFullYear()))
      errs.vehicleYear = `سنة الصنع يجب أن تكون بين 1990 و ${new Date().getFullYear()}`;
    if (form.vehicleCapacityTon && parseFloat(form.vehicleCapacityTon) <= 0)
      errs.vehicleCapacityTon = 'الطاقة الاستيعابية غير صحيحة';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const saveMutation = useMutation({
    mutationFn: () => driverService.upsertProfile(form),
    onSuccess: () => {
      toast.success(driver ? 'تم تحديث بياناتك' : 'تم حفظ بياناتك — في انتظار التحقق');
      qc.invalidateQueries({ queryKey: ['driver-profile'] });
      navigate('/driver');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'خطأ في حفظ البيانات');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    saveMutation.mutate();
  };

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-4xl">🚛</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <PageHeader
        title={driver ? 'تعديل الملف الشخصي' : 'إكمال ملف السائق'}
        subtitle="بيانات العربية والرخصة"
        onBack={() => navigate('/driver')}
      />

      {driver?.status === 'PENDING_VERIFICATION' && (
        <div className="mx-4 mt-4 max-w-lg mx-auto">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="font-bold text-amber-800">⏳ في انتظار التحقق</p>
            <p className="text-amber-700 text-sm mt-1">
              تراجع الإدارة وثائقك. يمكنك تحديث البيانات في الوقت نفسه.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="px-4 pt-4 max-w-lg mx-auto space-y-4">
        {/* بيانات السائق */}
        <Card>
          <h3 className="font-bold text-gray-800 mb-4">👤 بيانات السائق</h3>
          <div className="space-y-4">
            <Input
              label="رقم رخصة القيادة"
              placeholder="أدخل رقم الرخصة"
              value={form.licenseNumber}
              onChange={(e) => set('licenseNumber', e.target.value)}
              error={errors.licenseNumber}
              disabled={!!driver?.licenseNumber}
            />
            <Input
              label="الرقم القومي (14 خانة)"
              placeholder="29xxxxxxxxxxxxxxxxx"
              value={form.nationalId}
              onChange={(e) => set('nationalId', e.target.value.replace(/\D/g, '').slice(0, 14))}
              error={errors.nationalId}
              maxLength={14}
              dir="ltr"
              disabled={!!driver?.nationalId}
            />
          </div>
        </Card>

        {/* بيانات العربية */}
        <Card>
          <h3 className="font-bold text-gray-800 mb-4">🚛 بيانات العربية</h3>
          <div className="space-y-4">
            <Select
              label="نوع العربية"
              value={form.vehicleType}
              onChange={(e) => set('vehicleType', e.target.value)}
            >
              {VEHICLE_TYPES.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>

            <Input
              label="رقم لوحة السيارة"
              placeholder="مثال: HUR-4444"
              value={form.vehiclePlate}
              onChange={(e) => set('vehiclePlate', e.target.value.toUpperCase())}
              error={errors.vehiclePlate}
              dir="ltr"
              disabled={!!driver?.vehiclePlate}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="موديل السيارة"
                placeholder="مثال: Mercedes Actros"
                value={form.vehicleModel}
                onChange={(e) => set('vehicleModel', e.target.value)}
              />
              <Input
                label="سنة الصنع"
                type="number"
                placeholder="2020"
                value={form.vehicleYear}
                onChange={(e) => set('vehicleYear', e.target.value)}
                error={errors.vehicleYear}
                min="1990"
                max={new Date().getFullYear()}
              />
            </div>

            <Input
              label="الطاقة الاستيعابية (طن)"
              type="number"
              placeholder="مثال: 10"
              value={form.vehicleCapacityTon}
              onChange={(e) => set('vehicleCapacityTon', e.target.value)}
              error={errors.vehicleCapacityTon}
              min="0.1"
              max="100"
              step="0.5"
            />
          </div>
        </Card>

        {/* Info box */}
        <div className="bg-blue-50 rounded-2xl p-4">
          <p className="text-blue-800 text-sm font-semibold mb-1">📋 ملاحظات مهمة</p>
          <ul className="text-blue-700 text-xs space-y-1">
            <li>• رقم الرخصة ورقم اللوحة لا يمكن تغييرهما بعد الحفظ</li>
            <li>• سيتم التحقق من وثائقك خلال 24-48 ساعة</li>
            <li>• لا يمكن استقبال طلبات قبل التحقق</li>
          </ul>
        </div>

        <Button
          type="submit"
          className="w-full"
          loading={saveMutation.isPending}
        >
          {driver ? 'تحديث البيانات' : 'حفظ وإرسال للتحقق'}
        </Button>
      </form>

      <DriverBottomNav />
    </div>
  );
};

export default DriverProfilePage;
