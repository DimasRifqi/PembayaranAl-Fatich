import Dexie from 'dexie';

export const db = new Dexie('AlFatichPaymentSystem');

db.version(1).stores({
  students: '++id, nis, name, level, class, academic_year, guardian_name, phone, status, created_at, updated_at',
  payments: '++id, student_id, month, academic_year, nominal, status, paid_amount, date, method, admin_name, created_at, updated_at',
  settings: 'key, value'
});

db.version(2).stores({
  academic_years: '++id, name'
});

db.version(3).stores({
  admins: '++id, username, pin, name, role'
});

db.version(4).stores({
  admins: '++id, username, password, name, role'
});

export const initDb = async () => {
  const currentAcademicYear = await db.settings.get('active_academic_year');
  if (!currentAcademicYear) {
    await db.settings.put({ key: 'active_academic_year', value: '2025/2026' });
  }

  // Initialize default SPP rates per level if they do not exist
  const sppTK = await db.settings.get('spp_TK');
  if (!sppTK) await db.settings.put({ key: 'spp_TK', value: '150000' });
  
  const sppSD = await db.settings.get('spp_SD');
  if (!sppSD) await db.settings.put({ key: 'spp_SD', value: '250000' });
  
  const sppSMP = await db.settings.get('spp_SMP');
  if (!sppSMP) await db.settings.put({ key: 'spp_SMP', value: '350000' });
  
  const sppSMA = await db.settings.get('spp_SMA');
  if (!sppSMA) await db.settings.put({ key: 'spp_SMA', value: '450000' });

  const yearsCount = await db.academic_years.count();
  if (yearsCount === 0) {
    await db.academic_years.bulkAdd([
      { name: '2023/2024' },
      { name: '2024/2025' },
      { name: '2025/2026' },
      { name: '2026/2027' }
    ]);
  }

  const adminsCount = await db.admins.count();
  if (adminsCount === 0) {
    await db.admins.add({
      username: 'admin',
      password: 'Admin@123',
      name: 'Admin Utama',
      role: 'Super Admin'
    });
  } else {
    // Migrate existing admins that were created with 'pin' to have a 'password'
    const existingAdmins = await db.admins.toArray();
    for (const admin of existingAdmins) {
      if (!admin.password) {
        await db.admins.update(admin.id, { password: 'Admin@123' });
      }
    }
  }
};

db.on('ready', function () {
  return initDb();
});
