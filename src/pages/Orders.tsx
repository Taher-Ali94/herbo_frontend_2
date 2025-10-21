import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Package, Search, Truck, CheckCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { PaymentService, PaymentRecord } from "@/lib/api";

const Orders = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      if (!isAuthenticated) {
        toast({ title: 'Login required', description: 'Please log in to view your orders', variant: 'destructive' });
        navigate('/auth');
        return;
      }
      try {
        const data = await PaymentService.my();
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
    init();
  }, [isAuthenticated, navigate, toast]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pt-20">
        <div className="bg-gradient-to-r from-primary/20 to-secondary/20 py-16">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Your Orders</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              View and track your recent orders
            </p>
          </div>
        </div>

        <section className="py-20">
          <div className="container mx-auto px-4 max-w-4xl">
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : error ? (
              <Card className="p-6 bg-red-50 border-red-200 text-red-800">
                {error}
              </Card>
            ) : orders.length === 0 ? (
              <Card className="p-8 text-center">
                <h2 className="text-xl font-semibold mb-2">No orders yet</h2>
                <p className="text-muted-foreground mb-4">Start shopping to place your first order.</p>
                <Button variant="hero" onClick={() => navigate('/products')}>Browse Products</Button>
              </Card>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <Card key={o._id || o.orderId} className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Order ID</div>
                        <div className="font-semibold">{o.orderId}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Amount</div>
                        <div className="font-semibold">₹{(o.amount / 100).toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Status</div>
                        <div className="font-semibold capitalize">{o.payStatus}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Date</div>
                        <div className="font-semibold">{o.orderDate ? new Date(o.orderDate).toLocaleString() : '-'}</div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Orders;
