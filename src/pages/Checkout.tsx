import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAddress } from '@/contexts/AddressContext';
import { toast } from '@/hooks/use-toast';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RazorpayPayment from '@/components/RazorpayPayment';
import {
  CreditCard,
  Truck,
  Wallet,
  Plus,
  MapPin,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle,
  WifiOff,
  Shield,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PaymentService } from '@/lib/api';

type RazorpayCtor = new (options: Record<string, unknown>) => {
  on: (event: string, handler: (resp: unknown) => void) => void;
  open: () => void;
};

const Checkout = () => {
  const { items, total, clearCart, isOnline, isUpdating } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    addresses,
    selectedAddress,
    selectAddress,
    addAddress,
    deleteAddress,
    loading: addressLoading
  } = useAddress();

  const [paymentMethod, setPaymentMethod] = useState('online');
  const [paymentStatus, setPaymentStatus] = useState('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    phoneNumber: '',
  });

  // ✅ Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      toast({
        title: 'Authentication Required',
        description: 'Please login to continue with checkout',
        variant: 'destructive',
      });
      navigate('/auth');
    }
  }, [isAuthenticated, navigate]);

  // Pre-fill form if address is selected
  useEffect(() => {
    if (selectedAddress) {
      setFormData({
        fullName: selectedAddress.fullName,
        address: selectedAddress.address,
        city: selectedAddress.city,
        state: selectedAddress.state,
        country: selectedAddress.country,
        pincode: selectedAddress.pincode,
        phoneNumber: selectedAddress.phoneNumber,
      });
      setShowAddressForm(false);
    }
  }, [selectedAddress]);

  // Show form if no addresses exist
  useEffect(() => {
    if (!addressLoading && addresses.length === 0) {
      setShowAddressForm(true);
    }
  }, [addressLoading, addresses]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSaveAddress = async () => {
    // ✅ Validate all fields
    if (!formData.fullName || !formData.address || !formData.city ||
        !formData.state || !formData.pincode || !formData.phoneNumber) {
      toast({
        title: 'Incomplete Information',
        description: 'Please fill all address fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      await addAddress(formData);
      toast({
        title: 'Address saved',
        description: 'Your address has been saved successfully',
      });
      setShowAddressForm(false);
    } catch (error: any) {
      toast({
        title: 'Failed to save address',
        description: error?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this address?')) {
      return;
    }

    try {
      await deleteAddress(id);
      toast({
        title: 'Address deleted',
        description: 'Address has been removed',
      });
    } catch (error: any) {
      toast({
        title: 'Failed to delete address',
        description: error?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    // ✅ Check authentication
    if (!isAuthenticated) {
      toast({
        title: 'Login required',
        description: 'Please log in to place an order',
        variant: 'destructive',
      });
      navigate('/auth');
      return;
    }

    // ✅ Check if online
    if (!isOnline) {
      toast({
        title: 'Offline',
        description: 'Please check your internet connection',
        variant: 'destructive',
      });
      return;
    }

    // ✅ Check cart
    if (items.length === 0) {
      toast({
        title: 'Cart is empty',
        description: 'Add items to cart before checkout',
        variant: 'destructive',
      });
      return;
    }

    // ✅ Validate address
    if (!formData.fullName || !formData.address || !formData.city ||
        !formData.state || !formData.pincode || !formData.phoneNumber) {
      toast({
        title: 'Address required',
        description: 'Please provide complete delivery address',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    setPaymentStatus('loading');
    try {
      const amountPaise = Math.max(1, Math.round(total * 100));
      const cartItems = items.map(i => ({
        id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        image: i.image,
        category: i.category
      }));
      const userShipping = { ...formData, paymentMethod };

      // ✅ COD Order Path
      if (paymentMethod === 'cod') {
        const res = await PaymentService.cod({
          amount: amountPaise,
          orderItems: cartItems,
          userShipping
        });

        await clearCart(); // ✅ Clear cart from backend

        toast({
          title: 'Order placed successfully!',
          description: `Order ID: ${res?.order?.orderId || res?.orderId || 'N/A'}. We will contact you for delivery`,
        });

        navigate('/orders');
        return;
      }

      // ✅ Online payment path (Razorpay)
      setPaymentStatus('processing');
      
      // Load Razorpay script if not already loaded
      if (!(window as any).Razorpay) {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);
        
        // Wait for script to load
        await new Promise((resolve) => {
          script.onload = resolve;
        });
      }
      
      // Initialize Razorpay payment
       const response = await PaymentService.checkout({
         amount: amountPaise,
         cartItems: items.map(item => ({
           productId: item.id,
           quantity: item.quantity,
           price: item.price
         })),
         userShipping: {
           fullName: formData.fullName,
           address: formData.address,
           city: formData.city,
           state: formData.state,
           pincode: formData.pincode,
           phoneNumber: formData.phoneNumber
         }
       });
      
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: amountPaise,
        currency: "INR",
        name: "Artisan Marketplace",
        description: "Purchase from Artisan Marketplace",
        order_id: response.orderId,
         handler: async function(razorpayResponse: any) {
           try {
             // Verify payment with backend
             const result = await PaymentService.verify({
               orderId: response.orderId,
               paymentId: razorpayResponse.razorpay_payment_id,
               signature: razorpayResponse.razorpay_signature,
               amount: amountPaise,
               orderItems: items.map(item => ({
                 productId: item.id,
                 quantity: item.quantity,
                 price: item.price
               })),
               userShipping: {
                 fullName: formData.fullName,
                 address: formData.address,
                 city: formData.city,
                 state: formData.state,
                 pincode: formData.pincode,
                 phoneNumber: formData.phoneNumber
               }
             });
            
            await clearCart();
            setPaymentStatus('success');
            setLastOrderId(result.orderId);
            
            toast({
              title: 'Payment successful',
              description: `Order ID: ${result.orderId}`,
              variant: 'default'
            });
            
            // Short delay to show success state before redirecting
            setTimeout(() => navigate('/orders'), 3000);
          } catch (error) {
            handlePaymentError(error);
          }
        },
        prefill: {
          name: formData.fullName,
          contact: formData.phoneNumber,
        },
        theme: {
          color: "#3399cc"
        },
        modal: {
          ondismiss: function() {
            setIsSubmitting(false);
            setPaymentStatus('idle');
          }
        }
      };
      
      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', handlePaymentError);
      rzp.open();
      
      function handlePaymentError(error: any) {
        setPaymentStatus('error');
        console.error('Payment failed:', error);
        toast({
          title: 'Payment failed',
          description: error.description || 'Payment was not completed',
          variant: 'destructive'
        });
        setIsSubmitting(false);
        setPaymentStatus('idle');
      }
    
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
      if (paymentStatus !== 'success') {
        setIsSubmitting(false);
        setPaymentStatus('idle');
      }
    }
  };

  // State for tracking the last order ID
  const [lastOrderId, setLastOrderId] = useState<string>('');

  // Payment confirmation component
  const PaymentConfirmation = ({ orderId }: { orderId: string }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-card p-6 rounded-lg shadow-lg max-w-md w-full animate-in fade-in slide-in-from-bottom-10">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold">Payment Successful!</h2>
          <p className="text-muted-foreground">
            Your order has been placed successfully. You will be redirected to your orders page.
          </p>
          <p className="font-medium">Order ID: {orderId}</p>
          <Button 
            variant="hero" 
            className="w-full mt-4"
            onClick={() => navigate('/orders')}
          >
            View My Orders
          </Button>
        </div>
      </div>
    </div>
  );

  // ✅ Empty cart state
  if (items.length === 0) {
    return (
        <div className="min-h-screen bg-gradient-to-b from-background to-muted">
          <Navbar />
          <div className="container mx-auto px-4 pt-32 pb-16 text-center">
            <div className="max-w-md mx-auto space-y-6 animate-fade-in">
              <div className="h-24 w-24 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Truck className="h-12 w-12 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-bold">Your cart is empty</h2>
              <p className="text-muted-foreground">
                Add some items to your cart before proceeding to checkout
              </p>
              <Button onClick={() => navigate('/products')} variant="hero" size="lg">
                Continue Shopping
              </Button>
            </div>
          </div>
          <Footer />
        </div>
    );
  }

  // ✅ Calculate additional charges
  const shippingCost = total >= 500 ? 0 : 50;
  const taxAmount = total * 0.05; // 5% tax
  const finalTotal = total + shippingCost + taxAmount;

  return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted">
        <Navbar />
        <div className="container mx-auto px-4 pt-32 pb-16">
          {/* ✅ Header with back button */}
          <div className="mb-8">
            <Button
                variant="ghost"
                onClick={() => navigate(-1)}
                className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <h1 className="text-4xl font-bold text-center animate-fade-in">
              {t('checkout.title')}
            </h1>
            <p className="text-center text-muted-foreground mt-2">
              Complete your purchase securely
            </p>
          </div>

          {/* ✅ Offline Warning */}
          {!isOnline && (
              <div className="mb-6 p-4 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-400 flex items-center gap-2 animate-fade-in">
                <WifiOff className="h-5 w-5 flex-shrink-0" />
                <span>You're offline. Please connect to the internet to complete your order.</span>
              </div>
          )}

          {/* ✅ Cart updating warning */}
          {isUpdating && (
              <div className="mb-6 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 flex items-center gap-2 animate-fade-in">
                <Loader2 className="h-5 w-5 flex-shrink-0 animate-spin" />
                <span>Cart is updating. Please wait before placing order.</span>
              </div>
          )}

          <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* ✅ Delivery Address Section */}
              <Card className="animate-fade-in shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" />
                      {t('checkout.delivery')}
                    </CardTitle>
                    {!showAddressForm && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAddressForm(true)}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          New Address
                        </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Saved Addresses */}
                  {!showAddressForm && addresses.length > 0 && (
                      <div className="space-y-3">
                        <Label>Saved Addresses</Label>
                        {addresses.map((addr) => (
                            <div
                                key={addr._id}
                                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                                    selectedAddress?._id === addr._id
                                        ? 'border-primary bg-primary/5'
                                        : 'border-border hover:border-primary/50'
                                }`}
                                onClick={() => selectAddress(addr)}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex items-start gap-3 flex-1">
                                  <div className="mt-1">
                                    {selectedAddress?._id === addr._id ? (
                                        <CheckCircle className="h-5 w-5 text-primary" />
                                    ) : (
                                        <MapPin className="h-5 w-5 text-muted-foreground" />
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-semibold">{addr.fullName}</p>
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      Phone: {addr.phoneNumber}
                                    </p>
                                  </div>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (addr._id) handleDeleteAddress(addr._id);
                                    }}
                                    className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                        ))}
                      </div>
                  )}

                  {/* Address Form */}
                  {showAddressForm && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="fullName">{t('checkout.fullName')}</Label>
                            <Input
                                id="fullName"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleInputChange}
                                placeholder="Enter your full name"
                                required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phoneNumber">Phone Number</Label>
                            <Input
                                id="phoneNumber"
                                name="phoneNumber"
                                value={formData.phoneNumber}
                                onChange={handleInputChange}
                                placeholder="10-digit mobile number"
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
                              placeholder="House no., Building name, Street"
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
                                placeholder="City"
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
                                placeholder="State"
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
                                placeholder="6-digit PIN"
                                required
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="country">Country</Label>
                          <Input
                              id="country"
                              name="country"
                              value={formData.country}
                              onChange={handleInputChange}
                              required
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                              type="button"
                              variant="default"
                              onClick={handleSaveAddress}
                              disabled={addressLoading}
                          >
                            {addressLoading ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Saving...
                                </>
                            ) : (
                                'Save Address'
                            )}
                          </Button>
                          {addresses.length > 0 && (
                              <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => setShowAddressForm(false)}
                              >
                                Cancel
                              </Button>
                          )}
                        </div>
                      </div>
                  )}
                </CardContent>
              </Card>

              {/* ✅ Payment Method Section */}
              <Card className="animate-fade-in shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-primary" />
                    {t('checkout.payment')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="p-4 border-2 rounded-lg bg-primary/5 border-primary">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    <div>
                      <p className="font-semibold">Razorpay Payment</p>
                      <p className="text-xs text-muted-foreground">Credit/Debit/UPI/Net Banking</p>
                    </div>
                  </div>
                  <CheckCircle className="h-5 w-5 text-primary" />
                </div>
              </div>
                </CardContent>
              </Card>
            </div>

            {/* ✅ Order Summary Section */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24 animate-fade-in shadow-lg">
                <CardHeader>
                  <CardTitle>{t('checkout.orderSummary')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Items List */}
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {items.map((item) => (
                        <div key={item.id} className="flex gap-3 pb-3 border-b">
                          <img
                              src={item.image}
                              alt={item.name}
                              className="w-12 h-12 rounded object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium line-clamp-1">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              ₹{item.price} × {item.quantity}
                            </p>
                          </div>
                          <span className="text-sm font-semibold">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </span>
                        </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Price Breakdown */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Subtotal ({items.length} items)
                    </span>
                      <span>₹{total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className={shippingCost === 0 ? 'text-green-600 dark:text-green-400 font-semibold' : ''}>
                      {shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}
                    </span>
                    </div>
                    {total < 500 && (
                        <div className="flex items-start gap-2 p-2 rounded bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 text-xs">
                          <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
                          <span>Add ₹{(500 - total).toFixed(2)} more for FREE shipping!</span>
                        </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tax (5%)</span>
                      <span>₹{taxAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <Separator />

                  {/* Total */}
                  <div className="flex justify-between font-bold text-lg pt-2">
                    <span>Total:</span>
                    <span className="text-primary">₹{finalTotal.toFixed(2)}</span>
                  </div>

                  {/* Place Order Button */}
                  <Button
                      type="submit"
                      className="w-full"
                      variant={paymentStatus === 'success' ? 'success' : paymentStatus === 'error' ? 'destructive' : 'hero'}
                      size="lg"
                      disabled={isSubmitting || addressLoading || !isOnline || isUpdating}
                  >
                    {isSubmitting && paymentStatus === 'loading' && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Initializing Payment...
                        </>
                    )}
                    {isSubmitting && paymentStatus === 'processing' && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing Payment...
                        </>
                    )}
                    {isSubmitting && paymentStatus === 'idle' && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing...
                        </>
                    )}
                    {paymentStatus === 'success' && 'Payment Successful!'}
                    {paymentStatus === 'error' && 'Payment Failed - Try Again'}
                    {!isSubmitting && paymentStatus === 'idle' && (
                        <>
                          {t('checkout.placeOrder')}
                          <span className="ml-2">→</span>
                        </>
                    )}
                  </Button>

                  {/* Security Badge */}
                  <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-2">
                    <Shield className="h-4 w-4" />
                    <span>Secure & Encrypted Payment</span>
                  </div>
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