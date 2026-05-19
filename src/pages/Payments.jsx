import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { Search, CheckCircle, Clock, AlertCircle } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const generatePaymentPeriods = (academicYear) => {
  if (!academicYear) return [];
  const parts = academicYear.split('/');
  if (parts.length !== 2) return [];
  
  const startYear = parseInt(parts[0], 10);
  const endYear = parseInt(parts[1], 10);
  
  const monthsData = [
    { name: 'Juli', num: '07', isNextYear: false },
    { name: 'Agustus', num: '08', isNextYear: false },
    { name: 'September', num: '09', isNextYear: false },
    { name: 'Oktober', num: '10', isNextYear: false },
    { name: 'November', num: '11', isNextYear: false },
    { name: 'Desember', num: '12', isNextYear: false },
    { name: 'Januari', num: '01', isNextYear: true },
    { name: 'Februari', num: '02', isNextYear: true },
    { name: 'Maret', num: '03', isNextYear: true },
    { name: 'April', num: '04', isNextYear: true },
    { name: 'Mei', num: '05', isNextYear: true },
    { name: 'Juni', num: '06', isNextYear: true }
  ];

  return monthsData.map(m => {
    const currentYear = m.isNextYear ? endYear : startYear;
    return {
      payment_period: `${currentYear}-${m.num}`,
      month_name: m.name,
      year: currentYear,
      label: `${m.name} ${currentYear}`,
      academic_year: academicYear
    };
  });
};

export function Payments() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('');
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('Cash');

  // Search students
  const searchResults = useLiveQuery(
    () => {
      if (searchTerm.length < 3) return [];
      return db.students
        .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.nis.includes(searchTerm))
        .toArray();
    },
    [searchTerm]
  );

  const academicYears = useLiveQuery(() => db.academic_years.toArray()) || [];
  const settingsList = useLiveQuery(() => db.settings.toArray()) || [];

  // Get payments for selected student
  const studentPayments = useLiveQuery(
    () => {
      if (!selectedStudent) return [];
      return db.payments.where('student_id').equals(selectedStudent.id).toArray();
    },
    [selectedStudent]
  ) || [];

  const handleSelectStudent = (student) => {
    setSelectedStudent(student);
    setSelectedAcademicYear(student.academic_year);
    setSearchTerm('');
  };

  const getPaymentStatus = (monthName) => {
    const payment = studentPayments.find(p => p.month === monthName && p.academic_year === selectedAcademicYear);
    if (!payment) return { status: 'Belum bayar', nominal: 0 };
    return payment;
  };

  const openPayModal = (period) => {
    setSelectedPeriod(period);
    setIsPayModalOpen(true);
    // Dapatkan tarif SPP dari pengaturan berdasarkan jenjang
    const levelKey = `spp_${selectedStudent?.level}`;
    const sppSetting = settingsList.find(s => s.key === levelKey);
    const sppAmount = sppSetting ? parseInt(sppSetting.value, 10) : (selectedStudent?.level === 'SMA' ? 450000 : 350000);
    setPayAmount(sppAmount);
  };

  const handlePay = async () => {
    if (!selectedStudent || !selectedPeriod) return;

    const adminStr = localStorage.getItem('loggedInAdmin');
    const adminData = adminStr ? JSON.parse(adminStr) : { name: 'Admin Utama' };

    await db.payments.add({
      student_id: selectedStudent.id,
      payment_period: selectedPeriod.payment_period,
      month: selectedPeriod.month_name,
      payment_label: selectedPeriod.label,
      academic_year: selectedAcademicYear,
      nominal: payAmount,
      status: 'Lunas',
      paid_amount: payAmount,
      date: new Date().toISOString(),
      method: payMethod,
      admin_name: adminData.name,
      created_at: new Date(),
      updated_at: new Date()
    });

    setIsPayModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Pembayaran SPP</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cari Siswa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Masukkan Nama atau NIS (Min. 3 karakter)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
            
            {searchResults && searchResults.length > 0 && searchTerm.length >= 3 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                {searchResults.map(student => (
                  <div
                    key={student.id}
                    className="p-3 hover:bg-accent cursor-pointer border-b border-border last:border-0"
                    onClick={() => handleSelectStudent(student)}
                  >
                    <div className="font-semibold">{student.name}</div>
                    <div className="text-xs text-muted-foreground">{student.nis} - {student.level} {student.class}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedStudent && (
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-1">
            <CardHeader className="bg-primary/5 border-b border-border">
              <CardTitle>Profil Siswa</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Nama Lengkap</div>
                <div className="font-semibold text-lg">{selectedStudent.name}</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">NIS</div>
                  <div className="font-medium">{selectedStudent.nis}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Kelas</div>
                  <div className="font-medium">{selectedStudent.level} {selectedStudent.class}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Tahun Ajaran</div>
                  <div className="font-medium">{selectedStudent.academic_year}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="font-medium text-primary">{selectedStudent.status}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
              <CardTitle>Tagihan SPP</CardTitle>
              <Select value={selectedAcademicYear} onValueChange={setSelectedAcademicYear}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Tahun Ajaran" />
                </SelectTrigger>
                <SelectContent>
                  {academicYears.map(year => (
                    <SelectItem key={year.id} value={year.name}>{year.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {generatePaymentPeriods(selectedAcademicYear).map(period => {
                  const payment = getPaymentStatus(period.month_name);
                  const isLunas = payment.status === 'Lunas';
                  
                  return (
                    <div 
                      key={period.payment_period} 
                      className={`border rounded-lg p-4 flex flex-col items-center text-center transition-all ${
                        isLunas ? 'bg-primary/5 border-primary/20' : 'bg-card hover:border-primary cursor-pointer shadow-sm'
                      }`}
                      onClick={() => !isLunas && openPayModal(period)}
                    >
                      <div className="font-medium mb-2">{period.label}</div>
                      {isLunas ? (
                        <>
                          <CheckCircle className="h-6 w-6 text-primary mb-2" />
                          <div className="text-xs text-primary font-semibold">Lunas</div>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-6 w-6 text-muted-foreground mb-2" />
                          <div className="text-xs text-muted-foreground font-medium">Belum Bayar</div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={isPayModalOpen} onOpenChange={setIsPayModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bayar SPP - {selectedPeriod?.label}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nominal Pembayaran</Label>
              <Input 
                type="number" 
                value={payAmount} 
                onChange={(e) => setPayAmount(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label>Metode Pembayaran</Label>
              <Select value={payMethod} onValueChange={setPayMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Tunai (Cash)</SelectItem>
                  <SelectItem value="Transfer">Transfer Bank</SelectItem>
                  <SelectItem value="QRIS">QRIS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {payMethod !== 'Cash' && (
              <div className="space-y-2">
                <Label>Upload Bukti Pembayaran</Label>
                <Input type="file" accept="image/*" />
                <p className="text-xs text-muted-foreground">Format JPG, PNG max 2MB.</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPayModalOpen(false)}>Batal</Button>
            <Button onClick={handlePay}>Proses Pembayaran</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
