import React, { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { Search, Printer, Download } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function Invoice() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const invoiceRef = useRef(null);

  // Advanced search: search by NIS or Student Name across payments
  const searchResults = useLiveQuery(
    async () => {
      if (searchTerm.length < 3) return [];
      
      const students = await db.students
        .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.nis.includes(searchTerm))
        .toArray();
      
      if (students.length === 0) return [];
      
      const studentIds = students.map(s => s.id);
      
      const payments = await db.payments
        .where('student_id')
        .anyOf(studentIds)
        .toArray();
        
      // Attach student data to payments for display
      return payments.map(p => ({
        ...p,
        student: students.find(s => s.id === p.student_id)
      })).sort((a, b) => new Date(b.date) - new Date(a.date)); // Sort latest first
    },
    [searchTerm]
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:space-y-0">
      <div className="flex justify-between items-center print:hidden">
        <h1 className="text-3xl font-bold tracking-tight">Invoice Pembayaran</h1>
      </div>

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Cari Transaksi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Masukkan Nama atau NIS Siswa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
            
            {searchResults && searchResults.length > 0 && searchTerm.length >= 3 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-50 max-h-80 overflow-y-auto">
                {searchResults.map(payment => (
                  <div
                    key={payment.id}
                    className="p-3 hover:bg-accent cursor-pointer border-b border-border last:border-0 flex justify-between items-center"
                    onClick={() => {
                      setSelectedPayment(payment);
                      setSearchTerm('');
                    }}
                  >
                    <div>
                      <div className="font-semibold">{payment.student.name}</div>
                      <div className="text-xs text-muted-foreground">Pembayaran SPP - {payment.month} {payment.academic_year}</div>
                    </div>
                    <div className="text-sm font-medium text-primary">
                      {new Date(payment.date).toLocaleDateString('id-ID')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedPayment && (
        <div className="flex flex-col items-center">
          <div className="w-full flex justify-end gap-2 mb-4 print:hidden">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4" /> Cetak (PDF)
            </Button>
          </div>
          
          {/* INVOICE CARD */}
          <Card className="w-full max-w-3xl" ref={invoiceRef} id="printable-invoice">
            <CardContent className="p-8 sm:p-12">
              <div className="flex justify-between items-start border-b pb-8">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center">
                    <span className="text-primary-foreground font-bold text-2xl">AF</span>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-primary">Yayasan Pendidikan Al Fatich</h2>
                    <p className="text-muted-foreground text-sm">Jl. Benowo Krajan Surabaya</p>
                    <p className="text-muted-foreground text-sm">Telp: (031) 1234567 | Email: info@alfatich.sch.id</p>
                  </div>
                </div>
                <div className="text-right">
                  <h1 className="text-3xl font-bold tracking-tight mb-2">INVOICE</h1>
                  <p className="text-sm text-muted-foreground">No: INV/AF/{new Date(selectedPayment.date).getFullYear()}/{selectedPayment.id}</p>
                  <p className="text-sm text-muted-foreground">Tanggal: {new Date(selectedPayment.date).toLocaleDateString('id-ID')}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 py-8">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">DITERIMA DARI:</p>
                  <p className="font-bold text-lg">{selectedPayment.student.name}</p>
                  <p className="text-sm">NIS: {selectedPayment.student.nis}</p>
                  <p className="text-sm">Kelas: {selectedPayment.student.level} {selectedPayment.student.class}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-muted-foreground mb-2">PENANGGUNG JAWAB:</p>
                  <p className="font-bold">{selectedPayment.admin_name || 'Admin Utama'}</p>
                  <p className="text-sm">Metode: {selectedPayment.method}</p>
                </div>
              </div>

              <div className="border rounded-lg overflow-hidden mb-8">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left p-4 font-semibold">Deskripsi</th>
                      <th className="text-center p-4 font-semibold">Tahun Ajaran</th>
                      <th className="text-right p-4 font-semibold">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t">
                      <td className="p-4">Pembayaran SPP Bulan {selectedPayment.month}</td>
                      <td className="text-center p-4">{selectedPayment.academic_year}</td>
                      <td className="text-right p-4 font-medium">Rp {selectedPayment.nominal.toLocaleString('id-ID')}</td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-primary/5 border-t">
                    <tr>
                      <td colSpan={2} className="text-right p-4 font-bold">Total Lunas</td>
                      <td className="text-right p-4 font-bold text-lg text-primary">Rp {selectedPayment.paid_amount.toLocaleString('id-ID')}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex justify-between items-end mt-12">
                <div className="flex items-center gap-4">
                  <QRCodeSVG 
                    value={`INV/AF/${new Date(selectedPayment.date).getFullYear()}/${selectedPayment.id} - ${selectedPayment.student.name}`}
                    size={80}
                  />
                  <div className="text-xs text-muted-foreground max-w-[200px]">
                    Scan QR Code ini untuk memvalidasi keaslian dokumen pembayaran.
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-sm mb-16">Penerima,</p>
                  <p className="font-bold border-b border-dashed pb-1 px-4">{selectedPayment.admin_name || 'Admin Utama'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Global Print Styles inject */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-invoice, #printable-invoice * {
            visibility: visible;
          }
          #printable-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}} />
    </div>
  );
}
