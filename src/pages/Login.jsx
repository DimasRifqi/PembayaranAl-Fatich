import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Lock } from 'lucide-react';
import { db } from '@/db/db';

export function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const admin = await db.admins.where('username').equals(username).first();
      
      if (admin && admin.password === password) {
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('loggedInAdmin', JSON.stringify({ name: admin.name, role: admin.role, username: admin.username }));
        navigate('/');
      } else {
        setError('Username atau Password tidak valid.');
      }
    } catch (err) {
      console.error(err);
      setError('Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl border-t-4 border-t-primary">
        <CardHeader className="text-center space-y-2 pb-6">
          <div className="w-16 h-16 bg-primary rounded-full mx-auto flex items-center justify-center mb-2 shadow-lg shadow-primary/30">
            <Lock className="h-8 w-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold text-primary">Admin Panel</CardTitle>
          <CardDescription>Sistem Pembayaran SPP Al Fatich</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-muted-foreground">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-12"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-muted-foreground">Password Akses</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 tracking-widest text-lg"
                  required
                />
              </div>
              {error && <p className="text-destructive text-sm text-center font-medium">{error}</p>}
            </div>
            <Button type="submit" className="w-full h-12 text-lg" disabled={isLoading}>
              {isLoading ? 'Memeriksa...' : 'Masuk Sistem'}
            </Button>
            <p className="text-xs text-center text-muted-foreground mt-4">
              Silakan login menggunakan kredensial yang terdaftar.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
