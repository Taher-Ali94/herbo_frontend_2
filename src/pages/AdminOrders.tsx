import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PaymentRecord, PaymentService } from '@/lib/api';

const AdminOrders = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<PaymentRecord[]>([]);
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
    const fetchOrders = async () => {
      try {
        const data = await PaymentService.all();
        setOrders(Array.isArray(data) ? data : []);
      } catch (err: unknown) {
        console.error('Failed to load orders:', err);
        const message = (err && typeof err === 'object' && 'message' in err)
          ? String((err as { message?: unknown }).message)
          : 'Failed to load orders';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [isAuthenticated, isAdmin, navigate, toast]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16 container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Admin Orders</h1>
          <p className="text-muted-foreground">View all orders placed by users</p>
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
              <CardTitle>Orders ({orders.length})</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>User</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => (
                    <TableRow key={o._id || o.orderId}>
                      <TableCell className="font-medium">{o.orderId}</TableCell>
                      <TableCell>₹{(o.amount / 100).toFixed(2)}</TableCell>
                      <TableCell className="capitalize">{o.payStatus}</TableCell>
                      <TableCell>{o.orderDate ? new Date(o.orderDate).toLocaleString() : '-'}</TableCell>
                      <TableCell className="text-muted-foreground">{o.userId || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {orders.length === 0 && (
                <div className="text-center text-muted-foreground py-8">No orders found.</div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default AdminOrders;
