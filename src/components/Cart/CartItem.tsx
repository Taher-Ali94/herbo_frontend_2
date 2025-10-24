import { Minus, Plus, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart, CartItem as CartItemType } from '@/contexts/CartContext';
import { useState } from 'react';

interface CartItemProps {
  item: CartItemType;
}

const CartItem = ({ item }: CartItemProps) => {
  const { updateQuantity, removeFromCart, isUpdating } = useCart();
  const [localQuantity, setLocalQuantity] = useState(item.quantity);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleQuantityChange = (newQuantity: number) => {
    if (newQuantity < 1) return;
    setLocalQuantity(newQuantity);
    updateQuantity(item.id, newQuantity);
  };

  const handleRemove = async () => {
    setIsRemoving(true);
    await removeFromCart(item.id);
    // No need to setIsRemoving(false) as component will unmount
  };

  const itemTotal = item.price * item.quantity;

  return (
      <div
          className={`flex gap-4 p-3 rounded-lg border bg-card transition-all duration-200 ${
              isRemoving ? 'opacity-50 scale-95' : 'hover:shadow-md'
          }`}
      >
        {/* Product Image */}
        <div className="relative flex-shrink-0">
          <img
              src={item.image}
              alt={item.name}
              className="w-20 h-20 object-cover rounded-md"
          />
          {item.category && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full text-[10px] font-semibold">
            {item.category}
          </span>
          )}
        </div>

        {/* Product Details */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <h4 className="font-semibold text-sm text-foreground line-clamp-2 mb-1">
              {item.name}
            </h4>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-primary">₹{item.price}</span>
              <span>×</span>
              <span>{localQuantity}</span>
            </div>
          </div>

          {/* Quantity Controls & Remove */}
          <div className="flex items-center justify-between mt-2">
            {/* Quantity Adjuster */}
            <div className="flex items-center gap-1 border rounded-md">
              <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleQuantityChange(localQuantity - 1)}
                  disabled={localQuantity <= 1 || isUpdating || isRemoving}
              >
                <Minus className="h-3 w-3" />
              </Button>
              <span className="w-8 text-center text-sm font-semibold">
              {localQuantity}
            </span>
              <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleQuantityChange(localQuantity + 1)}
                  disabled={localQuantity >= 99 || isUpdating || isRemoving}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>

            {/* Item Total & Remove Button */}
            <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-primary">
              ₹{itemTotal.toFixed(2)}
            </span>
              <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                  onClick={handleRemove}
                  disabled={isRemoving || isUpdating}
                  title="Remove item"
              >
                {isRemoving ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                    <Trash2 className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
  );
};

export default CartItem;