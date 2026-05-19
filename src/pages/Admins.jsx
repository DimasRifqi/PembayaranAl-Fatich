import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Edit, Trash2, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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

const adminSchema = z.object({
  username: z.string().min(3, 'Username minimal 3 karakter'),
  name: z.string().min(3, 'Nama minimal 3 karakter'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  role: z.string().min(1, 'Role harus dipilih'),
});

export function Admins() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const admins = useLiveQuery(() => db.admins.toArray()) || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminSchema),
    defaultValues: {
      role: 'Staff Admin'
    }
  });

  const onSubmit = async (data) => {
    try {
      if (editingId) {
        // Prevent changing username if it conflicts
        const existing = await db.admins.where('username').equals(data.username).first();
        if (existing && existing.id !== editingId) {
          alert('Username sudah digunakan oleh admin lain.');
          return;
        }
        await db.admins.update(editingId, data);
      } else {
        const existing = await db.admins.where('username').equals(data.username).first();
        if (existing) {
          alert('Username sudah ada. Pilih username lain.');
          return;
        }
        await db.admins.add(data);
      }
      setIsDialogOpen(false);
      reset();
      setEditingId(null);
    } catch (error) {
      console.error('Failed to save admin', error);
      alert('Gagal menyimpan data admin.');
    }
  };

  const handleEdit = (admin) => {
    setEditingId(admin.id);
    setValue('username', admin.username);
    setValue('name', admin.name);
    setValue('password', admin.password);
    setValue('role', admin.role);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id, role) => {
    if (role === 'Super Admin') {
      const superAdminsCount = admins.filter(a => a.role === 'Super Admin').length;
      if (superAdminsCount <= 1) {
        alert('Tidak dapat menghapus Super Admin terakhir di sistem.');
        return;
      }
    }
    
    if (window.confirm('Yakin ingin menghapus admin ini?')) {
      await db.admins.delete(id);
    }
  };

  const handleOpenNew = () => {
    setEditingId(null);
    reset({ role: 'Staff Admin' });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Data Admin</h1>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Daftar Pengguna Sistem</CardTitle>
            <CardDescription>Kelola akses masuk ke aplikasi untuk admin dan staff.</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleOpenNew}>
                <Plus className="mr-2 h-4 w-4" /> Tambah Admin
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit(onSubmit)}>
                <DialogHeader>
                  <DialogTitle>{editingId ? 'Edit Data Admin' : 'Tambah Admin Baru'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username (Untuk Login)</Label>
                    <Input id="username" {...register('username')} placeholder="admin123" />
                    {errors.username && <span className="text-xs text-destructive">{errors.username.message}</span>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Nama Lengkap</Label>
                    <Input id="name" {...register('name')} placeholder="Nama Admin" />
                    {errors.name && <span className="text-xs text-destructive">{errors.name.message}</span>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" {...register('password')} placeholder="••••••••" />
                    {errors.password && <span className="text-xs text-destructive">{errors.password.message}</span>}
                  </div>
                  <div className="space-y-2">
                    <Label>Role Akses</Label>
                    <Select onValueChange={(v) => setValue('role', v)} defaultValue={editingId ? undefined : 'Staff Admin'}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih Role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Super Admin">Super Admin</SelectItem>
                        <SelectItem value="Staff Admin">Staff Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.role && <span className="text-xs text-destructive">{errors.role.message}</span>}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                  <Button type="submit">Simpan</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-4 font-medium">Nama Lengkap</th>
                  <th className="text-left p-4 font-medium">Username</th>
                  <th className="text-left p-4 font-medium">Role</th>
                  <th className="text-right p-4 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => (
                  <tr key={admin.id} className="border-t hover:bg-muted/50 transition-colors">
                    <td className="p-4 font-medium flex items-center gap-2">
                      {admin.role === 'Super Admin' && <ShieldCheck className="h-4 w-4 text-primary" />}
                      {admin.name}
                    </td>
                    <td className="p-4 text-muted-foreground">{admin.username}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        admin.role === 'Super Admin' ? 'bg-primary/10 text-primary' : 'bg-secondary/20 text-secondary-foreground'
                      }`}>
                        {admin.role}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(admin)}>
                          <Edit className="h-4 w-4 text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(admin.id, admin.role)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {admins.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-muted-foreground">Tidak ada data admin.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
