import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { Users, CreditCard, AlertCircle, TrendingUp } from 'lucide-react';
import { AreaChart, Area, PieChart, Pie, Cell, Legend, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

const MONTHS = [
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'
];

export function Dashboard() {
  const students = useLiveQuery(() => db.students.toArray()) || [];
  const payments = useLiveQuery(() => db.payments.toArray()) || [];
  const allSettings = useLiveQuery(() => db.settings.toArray()) || [];
  
  const activeYearSetting = allSettings.find(s => s.key === 'active_academic_year');
  const activeYear = activeYearSetting?.value || '2025/2026';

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

  const stats = useMemo(() => {
    let totalSiswa = students.length;
    let pemasukanTahunIni = 0;
    let pembayaranBulanIni = 0;
    let totalTunggakan = 0;
    let tunggakanSiswaCount = 0;

    const jenjangCount = { TK: 0, SD: 0, SMP: 0, SMA: 0 };
    const monthlyData = MONTHS.reduce((acc, month) => {
      acc[month] = 0;
      return acc;
    }, {});

    // Current month identifier for "Bulan Ini"
    const currentMonthIndex = new Date().getMonth(); 
    // JS getMonth: 0=Jan, 1=Feb, ... 6=Jul. 
    // Map JS month to our academic month (July is start)
    const jsToMonthName = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const currentMonthName = jsToMonthName[currentMonthIndex];

    // Calculate students per jenjang and expected payments
    students.forEach(student => {
      if (jenjangCount[student.level] !== undefined) {
        jenjangCount[student.level] += 1;
      }
      
      if (student.academic_year === activeYear && student.status === 'Aktif') {
        const rate = getSppRate(student.level);
        // Find how many months they have paid for this year
        const studentPayments = payments.filter(p => p.student_id === student.id && p.academic_year === activeYear && p.status === 'Lunas');
        
        // Approximate arrears: Expected to pay up to current month.
        // Let's assume they should have paid all 12 months for simplicity, or up to the current month.
        // For a school system, usually they look at total unpaid months. 
        // Let's calculate total unpaid months up to current month.
        const currentMonthAcademicIdx = MONTHS.indexOf(currentMonthName);
        const monthsPassed = currentMonthAcademicIdx >= 0 ? currentMonthAcademicIdx + 1 : 1; 
        
        const paidCount = studentPayments.length;
        if (paidCount < monthsPassed) {
          totalTunggakan += (monthsPassed - paidCount) * rate;
          tunggakanSiswaCount += 1;
        }
      }
    });

    // Calculate payments
    payments.forEach(payment => {
      if (payment.academic_year === activeYear && payment.status === 'Lunas') {
        pemasukanTahunIni += payment.nominal;
        
        // Group for chart
        if (monthlyData[payment.month] !== undefined) {
          monthlyData[payment.month] += payment.nominal;
        }

        // Check if payment was made in the current actual month
        const paymentDate = new Date(payment.date);
        if (paymentDate.getMonth() === currentMonthIndex && paymentDate.getFullYear() === new Date().getFullYear()) {
          pembayaranBulanIni += payment.nominal;
        }
      }
    });

    const chartData = MONTHS.map(month => ({
      name: month.substring(0, 3), // Jul, Agu, Sep
      total: monthlyData[month]
    }));

    const jenjangData = [
      { name: 'SMA', count: jenjangCount.SMA, total: totalSiswa },
      { name: 'SMP', count: jenjangCount.SMP, total: totalSiswa },
      { name: 'SD', count: jenjangCount.SD, total: totalSiswa },
      { name: 'TK', count: jenjangCount.TK, total: totalSiswa },
    ];

    return {
      totalSiswa,
      pembayaranBulanIni,
      pemasukanTahunIni,
      totalTunggakan,
      tunggakanSiswaCount,
      chartData,
      jenjangData
    };
  }, [students, payments, activeYear, allSettings]);

  const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Siswa</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSiswa}</div>
            <p className="text-xs text-muted-foreground">Siswa terdaftar</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Pembayaran Bulan Ini</CardTitle>
            <CreditCard className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatRupiah(stats.pembayaranBulanIni)}</div>
            <p className="text-xs text-muted-foreground">Berdasarkan tanggal transaksi</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Estimasi Tunggakan</CardTitle>
            <AlertCircle className="w-4 h-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{formatRupiah(stats.totalTunggakan)}</div>
            <p className="text-xs text-muted-foreground">{stats.tunggakanSiswaCount} siswa belum lunas (hingga bulan ini)</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Pemasukan</CardTitle>
            <TrendingUp className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{formatRupiah(stats.pemasukanTahunIni)}</div>
            <p className="text-xs text-muted-foreground">Tahun Ajaran {activeYear}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Grafik Pemasukan per Bulan SPP</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted/50" />
                  <XAxis dataKey="name" className="text-xs" tickLine={false} axisLine={false} tickMargin={10} />
                  <YAxis 
                    className="text-xs" 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(value) => value >= 1000000 ? `Rp ${value / 1000000}M` : `Rp ${value}`}
                  />
                  <Tooltip 
                    cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4', fill: 'transparent' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 'bold' }}
                    formatter={(value) => formatRupiah(value)}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="total" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorTotal)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Siswa Per Jenjang</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col justify-center pb-8">
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.jenjangData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={5}
                    dataKey="count"
                    stroke="none"
                  >
                    {stats.jenjangData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    formatter={(value) => [`${value} Siswa`, 'Jumlah']}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
