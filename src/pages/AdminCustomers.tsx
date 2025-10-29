import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Customer, UserService } from '@/lib/api';

const AdminCustomers = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!isAuthenticated || !isAdmin) return;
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
  }, [isAuthenticated, isAdmin, toast]);

  return (
    <AdminLayout title="Customers" description="View all registered customers">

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
    </AdminLayout>
  );
};

export default AdminCustomers;
