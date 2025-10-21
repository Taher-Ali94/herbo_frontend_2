import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Customer, UserService } from '@/lib/api';

const AdminCustomers = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [users, setUsers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      toast({ title: 'Login required', description: 'Please log in as admin', variant: 'destructive' });
      navigate('/auth');
      return;
    }
    if (!isAdmin) {
      toast({ title: 'Access denied', description: "You don't have admin privileges.", variant: 'destructive' });
      navigate('/');
      return;
    }
    const fetchUsers = async () => {
      try {
        const data = await UserService.allCustomers();
        setUsers(Array.isArray(data) ? data : []);
      } catch (err: unknown) {
        console.error('Failed to load customers:', err);
        const message = (err && typeof err === 'object' && 'message' in err)
          ? String((err as { message?: unknown }).message)
          : 'Failed to load customers';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [isAuthenticated, isAdmin, navigate, toast]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16 container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Admin Customers</h1>
          <p className="text-muted-foreground">View all registered customers</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : error ? (
          <Card className="p-6 bg-red-50 border-red-200 text-red-800">{error}</Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Customers ({users.length})</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u._id || u.username}>
                      <TableCell className="font-medium">{u.username}</TableCell>
                      <TableCell>{Array.isArray(u.roles) ? u.roles.join(', ') : String(u.roles)}</TableCell>
                      <TableCell>{u.active === false ? 'Inactive' : 'Active'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {users.length === 0 && (
                <div className="text-center text-muted-foreground py-8">No customers found.</div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default AdminCustomers;
