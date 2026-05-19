import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { FileSpreadsheet, Download, Calendar } from 'lucide-react';
import * as XLSX from 'xlsx';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function Reports() {
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingYear, setIsExportingYear] = useState(false);
  const [selectedYear, setSelectedYear] = useState('');

  const students = useLiveQuery(() => db.students.toArray()) || [];
  const payments = useLiveQuery(() => db.payments.toArray()) || [];
  const academicYears = useLiveQuery(() => db.academic_years.toArray()) || [];
  const activeYearSetting = useLiveQuery(() => db.settings.get('active_academic_year'));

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
    </div>
  );
}
