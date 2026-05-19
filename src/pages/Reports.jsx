import React, { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { FileSpreadsheet, Download, Calendar, Search } from 'lucide-react';
import * as XLSX from 'xlsx';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const MONTHS = [
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'
];

export function Reports() {
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingYear, setIsExportingYear] = useState(false);
  const [selectedYear, setSelectedYear] = useState('');
  const [debtorSearch, setDebtorSearch] = useState('');
 
  const students = useLiveQuery(() => db.students.toArray()) || [];
  const payments = useLiveQuery(() => db.payments.toArray()) || [];
  const academicYears = useLiveQuery(() => db.academic_years.toArray()) || [];
  const allSettings = useLiveQuery(() => db.settings.toArray()) || [];

  const activeYearSetting = allSettings.find(s => s.key === 'active_academic_year');
  const activeYear = activeYearSetting?.value || '2025/2026';

  useEffect(() => {
    if (activeYearSetting?.value && !selectedYear) {
      setSelectedYear(activeYearSetting.value);
    }
  }, [activeYearSetting, selectedYear]);

  const generateExcel = (studentsData, paymentsData, filename) => {
    const wb = XLSX.utils.book_new();
    
    const wsStudents = XLSX.utils.json_to_sheet(studentsData);
    XLSX.utils.book_append_sheet(wb, wsStudents, "Data Siswa");
    
    const wsPayments = XLSX.utils.json_to_sheet(paymentsData);
    XLSX.utils.book_append_sheet(wb, wsPayments, "Data Pembayaran");

    const adjustWidths = (ws, data) => {
      if(data.length === 0) return;
      const colWidths = Object.keys(data[0]).map(k => ({ wch: k.length + 5 }));
      ws['!cols'] = colWidths;
    };
    
    adjustWidths(wsStudents, studentsData);
    adjustWidths(wsPayments, paymentsData);

    XLSX.writeFile(wb, filename);
  };

  const formatStudentData = (filteredStudents) => {
    return filteredStudents.map(s => ({
      'NIS': s.nis,
      'Nama Lengkap': s.name,
      'Jenjang': s.level,
      'Kelas': s.class,
      'Tahun Ajaran': s.academic_year,
      'Nama Wali': s.guardian_name,
      'No HP': s.phone,
      'Status': s.status
    }));
  };

  const formatPaymentData = (filteredPayments) => {
    return filteredPayments.map(p => {
      const student = students.find(s => s.id === p.student_id);
      return {
        'No Invoice': `INV/AF/${new Date(p.date).getFullYear()}/${p.id}`,
        'Tanggal Bayar': new Date(p.date).toLocaleDateString('id-ID'),
        'Periode': p.payment_label || p.month,
        'Tahun Ajaran': p.academic_year,
        'NIS': student ? student.nis : '-',
        'Nama Siswa': student ? student.name : '-',
        'Jenjang': student ? student.level : '-',
        'Nominal (Rp)': p.nominal,
        'Status': p.status,
        'Metode': p.method,
        'Admin': p.admin_name
      };
    });
  };

  const handleExportAll = () => {
    setIsExporting(true);
    try {
      const studentsData = formatStudentData(students);
      const paymentsData = formatPaymentData(payments);
      const dateStr = new Date().toISOString().split('T')[0];
      generateExcel(studentsData, paymentsData, `Laporan_Keseluruhan_AlFatich_${dateStr}.xlsx`);
    } catch (error) {
      console.error('Export failed', error);
      alert('Gagal melakukan export data.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportByYear = () => {
    if (!selectedYear) return;
    setIsExportingYear(true);
    try {
      const filteredStudents = students.filter(s => s.academic_year === selectedYear);
      const filteredPayments = payments.filter(p => p.academic_year === selectedYear);

      const studentsData = formatStudentData(filteredStudents);
      const paymentsData = formatPaymentData(filteredPayments);

      generateExcel(studentsData, paymentsData, `Laporan_TA_${selectedYear.replace('/', '-')}.xlsx`);
    } catch (error) {
      console.error('Export failed', error);
      alert('Gagal melakukan export data.');
    } finally {
      setIsExportingYear(false);
    }
  };

  const getExpectedMonthsForYear = (yearName) => {
    if (yearName < activeYear) {
      return MONTHS;
    } else if (yearName === activeYear) {
      const currentMonthIndex = new Date().getMonth();
      const jsToMonthName = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const currentMonthName = jsToMonthName[currentMonthIndex];
      const currentIdx = MONTHS.indexOf(currentMonthName);
      return currentIdx >= 0 ? MONTHS.slice(0, currentIdx + 1) : [MONTHS[0]];
    } else {
      return [];
    }
  };

  const getSppRate = (level) => {
    const setting = allSettings.find(s => s.key === `spp_${level}`);
    if (setting) return parseInt(setting.value, 10);
    switch (level) {
      case 'SMA': return 450000;
      case 'SMP': return 350000;
      case 'SD': return 250000;
      case 'TK': return 150000;
      default: return 0;
    }
  };

  const reportsData = useMemo(() => {
    if (!selectedYear) return null;

    const expectedMonths = getExpectedMonthsForYear(selectedYear);

    const levelStats = {
      TK: { pemasukan: 0, tunggakan: 0, siswaMenunggak: 0, totalSiswa: 0 },
      SD: { pemasukan: 0, tunggakan: 0, siswaMenunggak: 0, totalSiswa: 0 },
      SMP: { pemasukan: 0, tunggakan: 0, siswaMenunggak: 0, totalSiswa: 0 },
      SMA: { pemasukan: 0, tunggakan: 0, siswaMenunggak: 0, totalSiswa: 0 }
    };

    let totalPemasukan = 0;
    let totalTunggakan = 0;
    const listMenunggak = [];

    // Calculate Pemasukan from all paid payments of that year
    const paymentsInYear = payments.filter(p => p.academic_year === selectedYear && p.status === 'Lunas');
    paymentsInYear.forEach(p => {
      const student = students.find(s => s.id === p.student_id);
      const level = student ? student.level : '-';
      if (levelStats[level]) {
        levelStats[level].pemasukan += p.nominal;
      }
      totalPemasukan += p.nominal;
    });

    // Calculate Tunggakan from active students
    const activeStudentsInYear = students.filter(s => s.academic_year === selectedYear && s.status === 'Aktif');
    activeStudentsInYear.forEach(student => {
      const level = student.level;
      if (!levelStats[level]) return;

      levelStats[level].totalSiswa += 1;
      const rate = getSppRate(level);

      const studentPayments = payments.filter(p => p.student_id === student.id && p.academic_year === selectedYear && p.status === 'Lunas');
      const paidMonths = studentPayments.map(p => p.month);
      
      const unpaid = expectedMonths.filter(m => !paidMonths.includes(m));

      if (unpaid.length > 0) {
        const studentOwes = unpaid.length * rate;
        levelStats[level].tunggakan += studentOwes;
        levelStats[level].siswaMenunggak += 1;
        totalTunggakan += studentOwes;

        listMenunggak.push({
          student,
          unpaidMonths: unpaid,
          totalOwed: studentOwes
        });
      }
    });

    return {
      levelStats,
      totalPemasukan,
      totalTunggakan,
      listMenunggak
    };
  }, [students, payments, selectedYear, allSettings, activeYear]);

  const filteredDebtors = useMemo(() => {
    if (!reportsData) return [];
    return reportsData.listMenunggak.filter(item => 
      item.student.name.toLowerCase().includes(debtorSearch.toLowerCase()) || 
      item.student.nis.includes(debtorSearch)
    );
  }, [reportsData, debtorSearch]);

  const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);

  const handleExportDebtors = () => {
    if (!reportsData || reportsData.listMenunggak.length === 0) return;
    try {
      const exportData = reportsData.listMenunggak.map(item => ({
        'NIS': item.student.nis,
        'Nama Lengkap': item.student.name,
        'Jenjang': item.student.level,
        'Kelas': item.student.class,
        'No HP Wali': item.student.phone,
        'Tunggakan Bulan': item.unpaidMonths.join(', '),
        'Jumlah Bulan': item.unpaidMonths.length,
        'Total Tunggakan (Rp)': item.totalOwed
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);
      XLSX.utils.book_append_sheet(wb, ws, "Daftar Tunggakan Siswa");

      // Auto-fit columns
      if (exportData.length > 0) {
        const colWidths = Object.keys(exportData[0]).map(k => ({ wch: k.length + 5 }));
        ws['!cols'] = colWidths;
      }

      XLSX.writeFile(wb, `Laporan_Tunggakan_Siswa_TA_${selectedYear.replace('/', '-')}.xlsx`);
    } catch (error) {
      console.error('Failed to export debtors', error);
      alert('Gagal mengekspor data tunggakan.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Laporan & Export Data</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="text-primary" />
              Export Semua Data
            </CardTitle>
            <CardDescription>
              Download seluruh data siswa dan riwayat pembayaran sejak awal aplikasi digunakan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm">
                <ul className="list-disc list-inside space-y-1 text-muted-foreground mb-4">
                  <li>Sheet 1: Data detail seluruh siswa</li>
                  <li>Sheet 2: Data riwayat seluruh transaksi pembayaran</li>
                </ul>
              </div>
              <Button onClick={handleExportAll} disabled={isExporting || students.length === 0} className="w-full">
                {isExporting ? 'Mengekspor...' : (
                  <>
                    <Download className="mr-2 h-4 w-4" /> Export Keseluruhan ke Excel
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="text-primary" />
              Laporan per Tahun Ajaran
            </CardTitle>
            <CardDescription>
              Pilih Tahun Ajaran spesifik untuk mengunduh rekap laporan tahunan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Pilih Tahun Ajaran</Label>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Tahun Ajaran" />
                  </SelectTrigger>
                  <SelectContent>
                    {academicYears.map(year => (
                      <SelectItem key={year.id} value={year.name}>{year.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="text-sm mt-4">
                <ul className="list-disc list-inside space-y-1 text-muted-foreground mb-4">
                  <li>Data siswa yang aktif pada TA tersebut</li>
                  <li>Transaksi pembayaran di TA tersebut</li>
                </ul>
              </div>
              
              <Button 
                onClick={handleExportByYear} 
                disabled={isExportingYear || !selectedYear} 
                variant="secondary"
                className="w-full"
              >
                {isExportingYear ? 'Mengekspor...' : (
                  <>
                    <Download className="mr-2 h-4 w-4" /> Export Excel TA {selectedYear}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION LAPORAN DAN ANALISIS VISUAL */}
      {selectedYear && reportsData && (
        <div className="space-y-6">
          <div className="border-t pt-6">
            <h2 className="text-2xl font-bold tracking-tight mb-4">Analisis Keuangan Tahun Ajaran {selectedYear}</h2>
          </div>

          {/* RINGKASAN KARTU */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-primary/5 border-primary/20 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-muted-foreground">Total Pendapatan SPP (Lunas)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">{formatRupiah(reportsData.totalPemasukan)}</div>
                <p className="text-xs text-muted-foreground mt-1">Total dana masuk yang berhasil dibukukan</p>
              </CardContent>
            </Card>

            <Card className="bg-destructive/5 border-destructive/20 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-muted-foreground">Total Piutang Tunggakan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-destructive">{formatRupiah(reportsData.totalTunggakan)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Dari {reportsData.listMenunggak.length} siswa yang memiliki kewajiban belum lunas
                </p>
              </CardContent>
            </Card>
          </div>

          {/* TABEL BREAKDOWN PER JENJANG */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Rincian Keuangan per Jenjang (TK - SMA)</CardTitle>
              <CardDescription>
                Distribusi pendapatan masuk dan tunggakan untuk masing-masing jenjang pendidikan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative overflow-x-auto border rounded-lg">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted text-muted-foreground font-semibold border-b">
                    <tr>
                      <th className="p-4">Jenjang Sekolah</th>
                      <th className="p-4 text-center">Jumlah Siswa</th>
                      <th className="p-4 text-right">Pendapatan Masuk</th>
                      <th className="p-4 text-right">Tunggakan Siswa</th>
                      <th className="p-4 text-center">Rasio Kepatuhan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {['TK', 'SD', 'SMP', 'SMA'].map(level => {
                      const stats = reportsData.levelStats[level] || { pemasukan: 0, tunggakan: 0, siswaMenunggak: 0, totalSiswa: 0 };
                      const totalExpected = stats.pemasukan + stats.tunggakan;
                      const complianceRate = totalExpected > 0 ? Math.round((stats.pemasukan / totalExpected) * 100) : 100;
                      
                      return (
                        <tr key={level} className="hover:bg-accent/20 transition-colors">
                          <td className="p-4 font-semibold">{level}</td>
                          <td className="p-4 text-center">
                            {stats.totalSiswa} siswa <span className="text-xs text-muted-foreground">({stats.siswaMenunggak} menunggak)</span>
                          </td>
                          <td className="p-4 text-right font-medium text-primary">{formatRupiah(stats.pemasukan)}</td>
                          <td className="p-4 text-right font-medium text-destructive">{formatRupiah(stats.tunggakan)}</td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-20 bg-muted rounded-full h-2 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${
                                    complianceRate > 80 ? 'bg-primary' : complianceRate > 50 ? 'bg-amber-500' : 'bg-destructive'
                                  }`}
                                  style={{ width: `${complianceRate}%` }}
                                />
                              </div>
                              <span className="font-semibold text-xs">{complianceRate}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* DAFTAR DETIL SISWA MENUNGGAK */}
          <Card className="shadow-sm">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 space-y-2 sm:space-y-0 border-b">
              <div>
                <CardTitle>Daftar Tunggakan Siswa</CardTitle>
                <CardDescription>
                  Siswa aktif yang memiliki tunggakan pembayaran SPP di Tahun Ajaran {selectedYear}.
                </CardDescription>
              </div>
              <Button 
                onClick={handleExportDebtors} 
                disabled={reportsData.listMenunggak.length === 0}
                variant="outline" 
                size="sm"
                className="w-full sm:w-auto"
              >
                <Download className="mr-2 h-4 w-4" /> Export Daftar Tunggakan
              </Button>
            </CardHeader>
            <CardContent className="pt-4">
              {/* Kolom Pencarian */}
              <div className="mb-4 max-w-sm relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Cari siswa menunggak..."
                  value={debtorSearch}
                  onChange={(e) => setDebtorSearch(e.target.value)}
                  className="pl-8"
                />
              </div>

              {filteredDebtors.length > 0 ? (
                <div className="relative overflow-x-auto border rounded-lg">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted text-muted-foreground font-semibold border-b">
                      <tr>
                        <th className="p-4">NIS</th>
                        <th className="p-4">Nama Siswa</th>
                        <th className="p-4">Jenjang</th>
                        <th className="p-4">Kelas</th>
                        <th className="p-4">No. HP Wali</th>
                        <th className="p-4">Bulan Belum Bayar</th>
                        <th className="p-4 text-right">Total Tunggakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredDebtors.map(item => (
                        <tr key={item.student.id} className="hover:bg-accent/20 transition-colors">
                          <td className="p-4 font-mono">{item.student.nis}</td>
                          <td className="p-4 font-semibold">{item.student.name}</td>
                          <td className="p-4">{item.student.level}</td>
                          <td className="p-4">{item.student.class}</td>
                          <td className="p-4 text-muted-foreground">{item.student.phone}</td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1">
                              {item.unpaidMonths.map(m => (
                                <span key={m} className="px-2 py-0.5 rounded text-[10px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
                                  {m}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-4 text-right font-bold text-destructive">{formatRupiah(item.totalOwed)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Tidak ada data siswa menunggak untuk kriteria pencarian ini.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
