import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from '@/hooks/use-toast';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { CreditCard, Truck, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PaymentService } from '@/lib/api';

type RazorpayCtor = new (options: Record<string, unknown>) => {
  on: (event: string, handler: (resp: unknown) => void) => void;
  open: () => void;
};

const Checkout = () => {
  const { items, total, clearCart } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast({
        title: 'Login required',
        description: 'Please log in to place an order',
        variant: 'destructive',
      });
      navigate('/auth');
      return;
    }

    if (items.length === 0) {
      toast({
        title: 'Cart is empty',
        description: 'Add items to cart before checkout',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const amountPaise = Math.max(1, Math.round(total * 100));
      const cartItems = items.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity, image: i.image, category: i.category }));
      const userShipping = { ...formData, paymentMethod };

      if (paymentMethod === 'cod') {
        // Create COD order record on backend
        const res = await PaymentService.cod({ amount: amountPaise, orderItems: cartItems, userShipping });
        toast({
          title: 'Order placed (COD)',
          description: `Order ID: ${res?.order?.orderId || res?.orderId || 'N/A'} — we will contact you for delivery`,
        });
        clearCart();
        navigate('/orders');
        return;
      }

      // Online payment path (Razorpay)
      const loadRazorpay = () => new Promise<void>((resolve, reject) => {
        const W = window as unknown as { Razorpay?: RazorpayCtor };
        if (W.Razorpay) return resolve();
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Razorpay'));
        document.body.appendChild(script);
      });

      await loadRazorpay();
      const key = await PaymentService.key();
      const order = await PaymentService.checkout({ amount: amountPaise, cartItems, userShipping });

      const options: Record<string, unknown> = {
        key,
        amount: order.amount,
        currency: 'INR',
        order_id: order.orderId,
        name: 'Herbomark',
        description: 'Order payment',
        handler: async (response: unknown) => {
          try {
            const resp = (response ?? {}) as Record<string, unknown>;
            const paymentId = typeof resp['razorpay_payment_id'] === 'string' ? (resp['razorpay_payment_id'] as string) : '';
            const signature = typeof resp['razorpay_signature'] === 'string' ? (resp['razorpay_signature'] as string) : '';
            await PaymentService.verify({
              orderId: order.orderId,
              paymentId,
              signature,
              amount: order.amount,
              orderItems: cartItems,
              userShipping,
            });
            toast({ title: 'Payment successful', description: `Order ID: ${order.orderId}` });
            clearCart();
            navigate('/orders');
          } catch (err: unknown) {
            console.error('Payment verification failed:', err);
            const message = (err && typeof err === 'object' && 'message' in err)
              ? String((err as { message?: unknown }).message)
              : 'Please contact support';
            toast({ title: 'Payment verification failed', description: message, variant: 'destructive' });
          }
        },
        prefill: {
          name: formData.fullName,
          contact: formData.phone,
        },
        theme: {
          color: '#16a34a',
        },
      };

      const W = window as unknown as { Razorpay?: RazorpayCtor };
      const RZP = (W.Razorpay as RazorpayCtor);
      const rzp = new RZP(options);
      rzp.on('payment.failed', (resp: unknown) => {
        const desc = (resp && typeof resp === 'object' && 'error' in resp && typeof (resp as any).error?.description === 'string')
          ? (resp as any).error.description
          : 'Payment was not completed';
        toast({ title: 'Payment failed', description: desc, variant: 'destructive' });
      });
      rzp.open();
    } catch (error: unknown) {
      console.error('Checkout error:', error);
      const message = (error && typeof error === 'object' && 'message' in error)
        ? String((error as { message?: unknown }).message)
        : 'Unable to initiate checkout';
      toast({
        title: 'Checkout failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted">
        <Navbar />
        <div className="container mx-auto px-4 pt-32 pb-16 text-center">
          <h2 className="text-2xl font-bold mb-4">Your cart is empty</h2>
          <Button onClick={() => navigate('/products')} variant="hero">
            Continue Shopping
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 pb-16">
        <h1 className="text-4xl font-bold mb-8 text-center animate-fade-in">
          {t('checkout.title')}
        </h1>

        <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="animate-fade-in shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-primary" />
                  {t('checkout.delivery')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">{t('checkout.fullName')}</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">{t('checkout.phone')}</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">{t('checkout.address')}</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">{t('checkout.city')}</Label>
                    <Input
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">{t('checkout.state')}</Label>
                    <Input
                      id="state"
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pincode">{t('checkout.pincode')}</Label>
                    <Input
                      id="pincode"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="animate-fade-in shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-primary" />
                  {t('checkout.payment')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                  <div className="flex items-center space-x-2 p-4 border rounded-lg hover:bg-accent transition-colors">
                    <RadioGroupItem value="cod" id="cod" />
                    <Label htmlFor="cod" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Truck className="h-5 w-5" />
                        {t('checkout.cod')}
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 p-4 border rounded-lg hover:bg-accent transition-colors">
                    <RadioGroupItem value="card" id="card" />
                    <Label htmlFor="card" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        {t('checkout.card')}
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 p-4 border rounded-lg hover:bg-accent transition-colors">
                    <RadioGroupItem value="upi" id="upi" />
                    <Label htmlFor="upi" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Wallet className="h-5 w-5" />
                        {t('checkout.upi')}
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-24 animate-fade-in shadow-lg">
              <CardHeader>
                <CardTitle>{t('checkout.orderSummary')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.name} x {item.quantity}
                      </span>
                      <span className="font-semibold">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span className="text-primary">₹{total.toFixed(2)}</span>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  variant="hero"
                  size="lg"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Placing order...' : t('checkout.placeOrder')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
      <Footer />
    </div>
  );
};

export default Checkout;
