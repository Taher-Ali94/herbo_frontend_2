import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CartItem from './CartItem';

const CartDrawer = () => {
  const { items, total, isCartOpen, toggleCart } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleCheckout = () => {
    toggleCart();
    navigate('/checkout');
  };

  return (
    <Sheet open={isCartOpen} onOpenChange={toggleCart}>
      <SheetContent className="w-full sm:max-w-lg animate-slide-in-right">
        <SheetHeader>
          <SheetTitle className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-primary" />
            {t('cart.title')}
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col h-full pt-6">
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center space-y-4 animate-fade-in">
              <ShoppingBag className="h-24 w-24 text-muted-foreground/30" />
              <div className="text-center space-y-2">
                <p className="text-lg font-semibold text-muted-foreground">
                  {t('cart.empty')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t('cart.emptyDesc')}
                </p>
              </div>
              <Button onClick={toggleCart} variant="outline" className="mt-4">
                {t('cart.continueShopping')}
              </Button>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                {items.map((item) => (
                  <CartItem key={item.id} item={item} />
                ))}
              </div>

              <div className="border-t pt-4 space-y-4 mt-4">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>{t('cart.subtotal')}:</span>
                  <span className="text-primary">₹{total.toFixed(2)}</span>
                </div>
                <Button
                  onClick={handleCheckout}
                  className="w-full"
                  size="lg"
                  variant="hero"
                >
                  {t('cart.checkout')}
                </Button>
                <Button
                  onClick={toggleCart}
                  variant="outline"
                  className="w-full"
                >
                  {t('cart.continueShopping')}
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CartDrawer;
