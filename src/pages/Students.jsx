import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const studentSchema = z.object({
  nis: z.string().min(1, 'NIS is required'),
  name: z.string().min(1, 'Name is required'),
  level: z.string().min(1, 'Level is required'),
  class: z.string().min(1, 'Class is required'),
  academic_year: z.string().min(1, 'Academic Year is required'),
  guardian_name: z.string().min(1, 'Guardian Name is required'),
  phone: z.string().min(1, 'Phone is required'),
  status: z.string().default('Aktif'),
});

export function Students() {
  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const students = useLiveQuery(() => db.students.toArray()) || [];
  const academicYears = useLiveQuery(() => db.academic_years.toArray()) || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      status: 'Aktif',
      academic_year: '2025/2026',
    },
  });

  const columns = [
    { accessorKey: 'nis', header: 'NIS' },
    { accessorKey: 'name', header: 'Nama Lengkap' },
    { accessorKey: 'level', header: 'Jenjang' },
    { accessorKey: 'class', header: 'Kelas' },
    { accessorKey: 'guardian_name', header: 'Nama Wali' },
    { accessorKey: 'phone', header: 'No HP' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
          row.original.status === 'Aktif' ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'
        }`}>
          {row.original.status}
        </span>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const student = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleEdit(student)}
            >
              <Edit className="h-4 w-4 text-secondary" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleDelete(student.id)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: students,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
  });

  const onSubmit = async (data) => {
    try {
      if (editingId) {
        await db.students.update(editingId, { ...data, updated_at: new Date() });
      } else {
        await db.students.add({ ...data, created_at: new Date(), updated_at: new Date() });
      }
      setIsDialogOpen(false);
      reset();
      setEditingId(null);
    } catch (error) {
      console.error('Failed to save student', error);
    }
  };

  const handleEdit = (student) => {
    setEditingId(student.id);
    Object.keys(student).forEach((key) => {
      if (key !== 'id' && key !== 'created_at' && key !== 'updated_at') {
        setValue(key, student[key]);
      }
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Yakin ingin menghapus siswa ini?')) {
      await db.students.delete(id);
      // Ideally delete related payments too
    }
  };

  const handleOpenNew = () => {
    setEditingId(null);
    reset();
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Data Siswa</h1>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0">
          <CardTitle>Daftar Siswa</CardTitle>
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari siswa..."
                value={globalFilter ?? ''}
                onChange={(e) => setGlobalFilter(e.target.value)}
                className="pl-8"
              />
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleOpenNew}>
                  <Plus className="mr-2 h-4 w-4" /> Tambah Siswa
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <form onSubmit={handleSubmit(onSubmit)}>
                  <DialogHeader>
                    <DialogTitle>{editingId ? 'Edit Siswa' : 'Tambah Siswa Baru'}</DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-2 gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="nis">NIS</Label>
                      <Input id="nis" {...register('nis')} />
                      {errors.nis && <span className="text-xs text-destructive">{errors.nis.message}</span>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="name">Nama Lengkap</Label>
                      <Input id="name" {...register('name')} />
                      {errors.name && <span className="text-xs text-destructive">{errors.name.message}</span>}
                    </div>
                    <div className="space-y-2">
                      <Label>Jenjang</Label>
                      <Select onValueChange={(v) => setValue('level', v)} defaultValue={editingId ? undefined : ""}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih Jenjang" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="TK">TK</SelectItem>
                          <SelectItem value="SD">SD</SelectItem>
                          <SelectItem value="SMP">SMP</SelectItem>
                          <SelectItem value="SMA">SMA</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.level && <span className="text-xs text-destructive">{errors.level.message}</span>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="class">Kelas</Label>
                      <Input id="class" {...register('class')} placeholder="Contoh: 1A, 10 MIPA" />
                      {errors.class && <span className="text-xs text-destructive">{errors.class.message}</span>}
                    </div>
                    <div className="space-y-2">
                      <Label>Tahun Ajaran</Label>
                      <Select onValueChange={(v) => setValue('academic_year', v)} defaultValue={editingId ? undefined : "2025/2026"}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih Tahun Ajaran" />
                        </SelectTrigger>
                        <SelectContent>
                          {academicYears.map(year => (
                            <SelectItem key={year.id} value={year.name}>{year.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.academic_year && <span className="text-xs text-destructive">{errors.academic_year.message}</span>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guardian_name">Nama Wali</Label>
                      <Input id="guardian_name" {...register('guardian_name')} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">No. HP Wali</Label>
                      <Input id="phone" {...register('phone')} />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select onValueChange={(v) => setValue('status', v)} defaultValue="Aktif">
                        <SelectTrigger>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Aktif">Aktif</SelectItem>
                          <SelectItem value="Nonaktif">Nonaktif</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                    <Button type="submit">Simpan</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    Tidak ada data siswa.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          
          <div className="flex items-center justify-end space-x-2 py-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
