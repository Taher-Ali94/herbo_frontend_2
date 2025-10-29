import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAddress } from '@/contexts/AddressContext';
import { toast } from '@/hooks/use-toast';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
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
  Shield,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PaymentService } from '@/lib/api';

const Checkout = () => {
  const { items, total, clearCart, isUpdating } = useCart();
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

  // ✅ Calculate charges ONCE at component level
  const shippingCost = total >= 500 ? 0 : 50;
  const taxAmount = parseInt((total * 0.05).toFixed(2));
  const finalTotal = parseInt((total + shippingCost + taxAmount).toFixed(2));

  // Log for debugging
  useEffect(() => {
    console.log('💰 Payment Calculation:', {
      cartTotal: total,
      shippingCost,
      taxAmount,
      finalTotal
    });
  }, [total, shippingCost, taxAmount, finalTotal]);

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

  useEffect(() => {
    if (!addressLoading && addresses.length === 0) {
      setShowAddressForm(true);
    }
  }, [addressLoading, addresses]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSaveAddress = async () => {
    if (!formData.fullName || !formData.address || !formData.city ||
        !formData.state || !formData.country || !formData.pincode || !formData.phoneNumber) {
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
    } catch (error) {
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
    } catch (error) {
      toast({
        title: 'Failed to delete address',
        description: error?.response?.data?.message || 'Please try again',
        variant: 'destructive',
      });
    }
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
      // 🔧 Prepare shipping info with breakdown
      const userShipping = {
        fullName: formData.fullName,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        country: formData.country,
        pincode: formData.pincode,
        phoneNumber: formData.phoneNumber,
        paymentMethod,
        subtotal: total,
        shippingCost,
        taxAmount,
        finalTotal
      };

      // 🔧 Format items for backend
      const orderItems = items.map(item => ({
        productId: item.id,
        title: item.name,
        qty: item.quantity,
        price: item.price, // unit price
        imgSrc: item.image
      }));

      console.log('📦 Order Details:', {
        amount: finalTotal,
        orderItems,
        userShipping
      });

      // ✅ COD Order Path
      if (paymentMethod === 'cod') {
        console.log('💵 Processing COD order with amount:', finalTotal);

        const res = await PaymentService.cod({
          amount: finalTotal, // 🔧 Use finalTotal
          orderItems,
          userShipping
        });

        await clearCart();

        toast({
          title: 'Order placed successfully!',
          description: `Order ID: ${res?.order?.orderId || 'N/A'}. Total: ₹${finalTotal}`,
        });

        navigate('/orders');
        return;
      }

      // ✅ Online payment path (Razorpay)
      setPaymentStatus('processing');

      console.log('💳 Initiating Razorpay checkout with finalTotal:', finalTotal);

      // 🔧 Send finalTotal to checkout endpoint
      const orderResponse = await PaymentService.checkout({
        amount: finalTotal, // 🔧 CRITICAL: Use finalTotal here
        cartItems: orderItems,
        userShipping
      });

      console.log('✅ Checkout response:', orderResponse);

      const { orderId, amount: orderAmount } = orderResponse;

      console.log('📋 Razorpay Order Created:', {
        orderId,
        orderAmount,
        expectedAmount: finalTotal
      });

      // Get Razorpay key
      const razorpayKey = await PaymentService.key();

      if (!razorpayKey) {
        throw new Error('Failed to get Razorpay key');
      }

      const options = {
        key: razorpayKey,
        amount: orderAmount * 100, // Backend sends in rupees, Razorpay needs paise
        currency: "INR",
        name: "HerboMark",
        description: `Order for ${items.length} items`,
        order_id: orderId,
        handler: async function (response) {
          try {
            setPaymentStatus('verifying');

            console.log('🔐 Payment successful, verifying:', response);

            // 🔧 Send correct verification data
            const verifyData = {
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              amount: orderAmount, // 🔧 Use the amount from order response
              orderItems,
              userShipping
            };

            console.log('📤 Sending verification data:', verifyData);

            const verifyResponse = await PaymentService.verify(verifyData);

            console.log('✅ Verification response:', verifyResponse);

            if (verifyResponse.success) {
              setPaymentStatus('success');

              await clearCart();

              toast({
                title: 'Payment Successful!',
                description: `Order ID: ${verifyResponse?.orderConfirm?.orderId || 'N/A'} | Amount: ₹${finalTotal}`,
              });

              setTimeout(() => {
                navigate('/orders');
              }, 1500);
            } else {
              throw new Error('Payment verification failed');
            }
          } catch (error) {
            console.error('❌ Payment verification error:', error);
            setPaymentStatus('error');
            setIsSubmitting(false);

            toast({
              title: 'Payment verification failed',
              description: error?.response?.data?.message || 'Please contact support with your payment details',
              variant: 'destructive',
            });
          }
        },
        prefill: {
          name: formData.fullName,
          contact: formData.phoneNumber,
        },
        notes: {
          address: `${formData.address}, ${formData.city}`,
          shipping: `₹${shippingCost}`,
          tax: `₹${taxAmount}`,
          subtotal: `₹${total}`
        },
        theme: {
          color: "#10b981",
        },
        modal: {
          ondismiss: function() {
            console.log('🚫 Payment modal dismissed by user');
            setPaymentStatus('idle');
            setIsSubmitting(false);
            toast({
              title: 'Payment cancelled',
              description: 'You can try again when ready',
              variant: 'default',
            });
          }
        }
      };

      const rzp = new (window).Razorpay(options);

      rzp.on('payment.failed', function (response) {
        console.error('❌ Payment failed:', response.error);
        setPaymentStatus('error');
        setIsSubmitting(false);

        toast({
          title: 'Payment Failed',
          description: response.error.description || 'Please try again',
          variant: 'destructive',
        });
      });

      rzp.open();

    } catch (error) {
      console.error('❌ Checkout error:', error);
      setPaymentStatus('error');
      setIsSubmitting(false);

      const message = error?.response?.data?.message || error?.message || 'Unable to initiate checkout';

      toast({
        title: 'Checkout failed',
        description: message,
        variant: 'destructive',
      });
    }
  };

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

  return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted">
        <Navbar />
        <div className="container mx-auto px-4 pt-32 pb-16">
          <div className="mb-8">
            <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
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


          {isUpdating && (
              <div className="mb-6 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 flex items-center gap-2 animate-fade-in">
                <Loader2 className="h-5 w-5 flex-shrink-0 animate-spin" />
                <span>Cart is updating. Please wait before placing order.</span>
              </div>
          )}

          <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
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

            <div className="lg:col-span-1">
              <Card className="sticky top-24 animate-fade-in shadow-lg">
                <CardHeader>
                  <CardTitle>{t('checkout.orderSummary')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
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
                      {shippingCost === 0 ? 'FREE' : `₹${shippingCost.toFixed(2)}`}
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

                  <div className="flex justify-between font-bold text-lg pt-2">
                    <span>Total:</span>
                    <span className="text-primary">₹{finalTotal.toFixed(2)}</span>
                  </div>

                  <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={isSubmitting || addressLoading || isUpdating}
                  >
                    {paymentStatus === 'loading' && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Initializing Payment...
                        </>
                    )}
                    {paymentStatus === 'processing' && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Processing Payment...
                        </>
                    )}
                    {paymentStatus === 'verifying' && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verifying Payment...
                        </>
                    )}
                    {paymentStatus === 'success' && (
                        <>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Payment Successful!
                        </>
                    )}
                    {paymentStatus === 'error' && 'Payment Failed - Try Again'}
                    {paymentStatus === 'idle' && !isSubmitting && (
                        <>
                          Pay ₹{finalTotal.toFixed(2)}
                          <span className="ml-2">→</span>
                        </>
                    )}
                  </Button>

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