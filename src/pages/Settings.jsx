import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { Save, Download, Upload, AlertTriangle, Plus, Trash2, Coins } from 'lucide-react';
import "dexie-export-import";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function Settings() {
  const [academicYear, setAcademicYear] = useState('');
  const [newYearName, setNewYearName] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [sppTK, setSppTK] = useState('');
  const [sppSD, setSppSD] = useState('');
  const [sppSMP, setSppSMP] = useState('');
  const [sppSMA, setSppSMA] = useState('');

  const academicYears = useLiveQuery(() => db.academic_years.toArray()) || [];

  useEffect(() => {
    const fetchSettings = async () => {
      const year = await db.settings.get('active_academic_year');
      if (year) {
        setAcademicYear(year.value);
      }
      const tk = await db.settings.get('spp_TK');
      if (tk) setSppTK(tk.value);
      const sd = await db.settings.get('spp_SD');
      if (sd) setSppSD(sd.value);
      const smp = await db.settings.get('spp_SMP');
      if (smp) setSppSMP(smp.value);
      const sma = await db.settings.get('spp_SMA');
      if (sma) setSppSMA(sma.value);
    };
    fetchSettings();
  }, []);

  const handleSaveYear = async () => {
    if (!academicYear) return;
    await db.settings.put({ key: 'active_academic_year', value: academicYear });
    alert('Tahun ajaran aktif berhasil disimpan!');
    window.location.reload();
  };

  const handleAddYear = async (e) => {
    e.preventDefault();
    if (!newYearName) return;
    try {
      // Check if it already exists
      const exists = await db.academic_years.where('name').equals(newYearName).first();
      if (exists) {
        alert('Tahun ajaran ini sudah ada!');
        return;
      }
      await db.academic_years.add({ name: newYearName });
      setNewYearName('');
    } catch (error) {
      console.error('Failed to add year:', error);
    }
  };

  const handleDeleteYear = async (id, name) => {
    if (name === academicYear) {
      alert('Tidak bisa menghapus tahun ajaran yang sedang aktif!');
      return;
    }
    if (window.confirm(`Yakin ingin menghapus tahun ajaran ${name}?`)) {
      await db.academic_years.delete(id);
    }
  };

  const handleSaveSppRates = async () => {
    try {
      await db.settings.put({ key: 'spp_TK', value: sppTK });
      await db.settings.put({ key: 'spp_SD', value: sppSD });
      await db.settings.put({ key: 'spp_SMP', value: sppSMP });
      await db.settings.put({ key: 'spp_SMA', value: sppSMA });
      alert('Tarif SPP per jenjang berhasil disimpan!');
    } catch (error) {
      console.error('Failed to save SPP rates:', error);
      alert('Gagal menyimpan tarif SPP.');
    }
  };

  const handleBackup = async () => {
    setIsExporting(true);
    try {
      const blob = await db.export();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_alfatich_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Backup failed:', error);
      alert('Backup gagal.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.confirm('PERINGATAN: Restore akan menimpa (overwrite) semua data saat ini. Lanjutkan?')) {
      e.target.value = null;
      return;
    }

    setIsImporting(true);
    try {
      await db.delete(); 
      await db.open(); 
      await db.import(file);
      alert('Restore data berhasil! Halaman akan dimuat ulang.');
      window.location.reload();
    } catch (error) {
      console.error('Restore failed:', error);
      alert('Restore gagal. Pastikan file JSON valid.');
    } finally {
      setIsImporting(false);
      e.target.value = null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Pengaturan</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tahun Ajaran Aktif</CardTitle>
              <CardDescription>Pilih tahun ajaran yang aktif saat ini.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Select value={academicYear} onValueChange={setAcademicYear}>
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
              <Button onClick={handleSaveYear}>
                <Save className="mr-2 h-4 w-4" /> Simpan Perubahan
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-primary" />
                Tarif SPP per Jenjang
              </CardTitle>
              <CardDescription>Atur nilai nominal tagihan bulanan SPP berdasarkan jenjang pendidikan.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="spp-tk">TK (Taman Kanak-kanak)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm text-muted-foreground">Rp</span>
                    <Input 
                      id="spp-tk" 
                      type="number" 
                      value={sppTK} 
                      onChange={(e) => setSppTK(e.target.value)} 
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spp-sd">SD (Sekolah Dasar)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm text-muted-foreground">Rp</span>
                    <Input 
                      id="spp-sd" 
                      type="number" 
                      value={sppSD} 
                      onChange={(e) => setSppSD(e.target.value)} 
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spp-smp">SMP (Sekolah Menengah Pertama)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm text-muted-foreground">Rp</span>
                    <Input 
                      id="spp-smp" 
                      type="number" 
                      value={sppSMP} 
                      onChange={(e) => setSppSMP(e.target.value)} 
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spp-sma">SMA (Sekolah Menengah Atas)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm text-muted-foreground">Rp</span>
                    <Input 
                      id="spp-sma" 
                      type="number" 
                      value={sppSMA} 
                      onChange={(e) => setSppSMA(e.target.value)} 
                      className="pl-8"
                    />
                  </div>
                </div>
              </div>
              <Button onClick={handleSaveSppRates} className="w-full">
                <Save className="mr-2 h-4 w-4" /> Simpan Tarif SPP
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Kelola Data Tahun Ajaran</CardTitle>
              <CardDescription>Tambah atau hapus daftar tahun ajaran sistem.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddYear} className="flex gap-2 mb-6">
                <Input 
                  placeholder="Contoh: 2027/2028" 
                  value={newYearName}
                  onChange={(e) => setNewYearName(e.target.value)}
                />
                <Button type="submit" variant="secondary">
                  <Plus className="h-4 w-4 mr-2" /> Tambah
                </Button>
              </form>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                {academicYears.map(year => (
                  <div key={year.id} className="flex justify-between items-center p-3 border rounded-md bg-card">
                    <span className="font-medium">{year.name} {year.name === academicYear && <span className="text-xs text-primary ml-2">(Aktif)</span>}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDeleteYear(year.id, year.name)}
                      disabled={year.name === academicYear}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-destructive/50 h-fit">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Backup & Restore Data
            </CardTitle>
            <CardDescription>
              Karena data disimpan secara lokal di browser ini, **WAJIB** melakukan backup rutin ke file JSON.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <h3 className="font-medium text-sm">Backup Data</h3>
              <p className="text-xs text-muted-foreground mb-2">Simpan semua data siswa dan transaksi ke dalam file .json</p>
              <Button onClick={handleBackup} disabled={isExporting} variant="outline" className="w-full sm:w-auto">
                <Download className="mr-2 h-4 w-4" /> {isExporting ? 'Proses Backup...' : 'Download Backup'}
              </Button>
            </div>
            
            <div className="pt-4 border-t border-border space-y-2">
              <h3 className="font-medium text-sm text-destructive">Restore Data</h3>
              <p className="text-xs text-muted-foreground mb-2">Kembalikan data dari file backup .json. Ini akan menimpa data saat ini.</p>
              <div className="flex items-center gap-2">
                <Label htmlFor="restore-file" className="cursor-pointer inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 w-full sm:w-auto">
                  <Upload className="mr-2 h-4 w-4" /> {isImporting ? 'Proses Restore...' : 'Upload File Backup'}
                </Label>
                <input 
                  id="restore-file" 
                  type="file" 
                  accept=".json" 
                  className="hidden" 
                  onChange={handleRestore}
                  disabled={isImporting}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
