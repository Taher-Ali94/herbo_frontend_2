import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ShoppingBag, LogIn, Loader2, WifiOff, AlertCircle, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CartItem from './CartItem';
import { useState } from 'react';

const CartDrawer = () => {
  const {
    items,
    total,
    isCartOpen,
    toggleCart,
    isAuthenticated,
    isUpdating,
    isOnline,
    clearCart
  } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isClearing, setIsClearing] = useState(false);

  const handleCheckout = () => {
    if (items.length === 0) {
      return;
    }
    toggleCart();
    navigate('/checkout');
  };

  const handleLogin = () => {
    toggleCart();
    navigate('/auth');
  };

  const handleClearCart = async () => {
    if (window.confirm('Are you sure you want to clear all items from your cart?')) {
      setIsClearing(true);
      await clearCart();
      setIsClearing(false);
    }
  };

  const savings = items.reduce((sum, item) => {
    // Calculate potential savings (example: 10% off original price)
    const originalPrice = item.price * 1.1;
    return sum + (originalPrice - item.price) * item.quantity;
  }, 0);

  return (
      <Sheet open={isCartOpen} onOpenChange={toggleCart}>
        <SheetContent className="w-full sm:max-w-lg flex flex-col animate-slide-in-right">
          <SheetHeader className="border-b pb-4">
            <SheetTitle className="text-2xl font-bold">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-6 w-6 text-primary" />
                <span>{t('cart.title')}</span>
                {isUpdating && (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground ml-auto" />
                )}
                {!isOnline && (
                    <span title="Offline" className="ml-auto">
                  <WifiOff className="h-4 w-4 text-orange-500" />
                </span>
                )}
              </div>
            </SheetTitle>
            {isAuthenticated && items.length > 0 && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{items.length} {items.length === 1 ? 'item' : 'items'}</span>
                  <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearCart}
                      disabled={isClearing || isUpdating}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                  >
                    {isClearing ? 'Clearing...' : 'Clear All'}
                  </Button>
                </div>
            )}
          </SheetHeader>

          {/* Offline Warning */}
          {!isOnline && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-400 text-sm">
                <WifiOff className="h-4 w-4 flex-shrink-0" />
                <span>You're offline. Cart updates will sync when you're back online.</span>
              </div>
          )}

          <div className="flex-1 flex flex-col overflow-hidden">
            {!isAuthenticated ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-4 animate-fade-in p-6">
                  <div className="relative">
                    <ShoppingBag className="h-24 w-24 text-muted-foreground/30" />
                    <div className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <LogIn className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-lg font-semibold text-foreground">
                      Login Required
                    </p>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      Sign in to save items to your cart and checkout securely
                    </p>
                  </div>
                  <div className="space-y-3 w-full max-w-sm">
                    <Button onClick={handleLogin} variant="hero" className="w-full" size="lg">
                      <LogIn className="mr-2 h-4 w-4" />
                      Login to Continue
                    </Button>
                    <div className="text-center text-xs text-muted-foreground">
                      Don't have an account?{' '}
                      <button
                          onClick={handleLogin}
                          className="text-primary hover:underline font-semibold"
                      >
                        Sign up free
                      </button>
                    </div>
                  </div>
                </div>
            ) : items.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-4 animate-fade-in p-6">
                  <ShoppingBag className="h-24 w-24 text-muted-foreground/30" />
                  <div className="text-center space-y-2">
                    <p className="text-lg font-semibold text-muted-foreground">
                      {t('cart.empty')}
                    </p>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      {t('cart.emptyDesc')}
                    </p>
                  </div>
                  <Button onClick={toggleCart} variant="outline" className="mt-4">
                    {t('cart.continueShopping')}
                  </Button>
                </div>
            ) : (
                <>
                  {/* Savings Banner */}
                  {savings > 0 && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 text-sm mb-3">
                        <Sparkles className="h-4 w-4 flex-shrink-0" />
                        <span>You're saving ₹{savings.toFixed(2)} on this order!</span>
                      </div>
                  )}

                  {/* Cart Items - Scrollable */}
                  <div className="flex-1 overflow-y-auto space-y-3 pr-2 pb-4">
                    {items.map((item) => (
                        <CartItem key={item.id} item={item} />
                    ))}
                  </div>

                  {/* Cart Summary */}
                  <div className="border-t pt-4 space-y-4 bg-background">
                    {/* Price Breakdown */}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal ({items.reduce((sum, item) => sum + item.quantity, 0)} items):</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Shipping:</span>
                        <span className="text-green-600 dark:text-green-400 font-semibold">
                      {total >= 500 ? 'FREE' : '₹50'}
                    </span>
                      </div>
                      {total < 500 && (
                          <div className="flex items-start gap-2 p-2 rounded bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 text-xs">
                            <AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
                            <span>Add ₹{(500 - total).toFixed(2)} more for FREE shipping!</span>
                          </div>
                      )}
                      <div className="flex justify-between items-center text-lg font-bold pt-2 border-t">
                        <span>Total:</span>
                        <span className="text-primary">
                      ₹{(total + (total >= 500 ? 0 : 50)).toFixed(2)}
                    </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2">
                      <Button
                          onClick={handleCheckout}
                          className="w-full"
                          size="lg"
                          variant="hero"
                          disabled={isUpdating || !isOnline}
                      >
                        {isUpdating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Updating...
                            </>
                        ) : (
                            <>
                              {t('cart.checkout')}
                              <span className="ml-2">→</span>
                            </>
                        )}
                      </Button>
                      <Button
                          onClick={toggleCart}
                          variant="outline"
                          className="w-full"
                      >
                        {t('cart.continueShopping')}
                      </Button>
                    </div>

                    {/* Security Badge */}
                    <div className="text-center text-xs text-muted-foreground pt-2">
                      🔒 Secure Checkout • 100% Safe & Encrypted
                    </div>
                  </div>
                </>
            )}
          </div>
        </SheetContent>
      </Sheet>
  );
};

export default CartDrawer;