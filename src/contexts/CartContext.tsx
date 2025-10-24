import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { CartService, TOKEN_STORAGE_KEY } from "@/lib/api";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
  isCartOpen: boolean;
  toggleCart: () => void;
  syncCart: () => Promise<void>;
  isOnline: boolean;
  isUpdating: boolean;
  isAuthenticated: boolean;
  pendingCartItem: Omit<CartItem, "quantity"> | null;
  setPendingCartItem: (item: Omit<CartItem, "quantity"> | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// ✅ Retry with exponential backoff for failed requests
const retryWithBackoff = async <T,>(
    fn: () => Promise<T>,
    maxRetries = 3,
    delay = 1000
): Promise<T> => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise((resolve) =>
          setTimeout(resolve, delay * Math.pow(2, i))
      );
    }
  }
  throw new Error("Max retries reached");
};

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingCartItem, setPendingCartItem] = useState<Omit<CartItem, "quantity"> | null>(null);

  const lastSyncRef = useRef<number>(0);
  const quantityTimeoutRef = useRef<{ [key: string]: NodeJS.Timeout }>({});
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const navigate = useNavigate();

  // ✅ Robust authentication check
  const checkAuth = useCallback(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const isAuth = !!token && token.length > 0;
    setIsAuthenticated(isAuth);
    return isAuth;
  }, []);

  // ✅ Handle authentication requirement - redirect to login
  const requireAuth = useCallback((action: string = "perform this action") => {
    toast({
      title: "Login Required",
      description: `Please login to ${action}`,
      variant: "default",
    });
    navigate("/auth");
    return false;
  }, [navigate]);

  // ✅ Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast({
        title: "Back Online",
        description: "Your connection has been restored",
      });
      if (checkAuth()) {
        syncCart();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast({
        title: "You're Offline",
        description: "Some features may be limited",
        variant: "destructive",
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // ✅ Monitor authentication changes and handle pending cart items
  useEffect(() => {
    const updateAuthState = () => {
      const authStatus = checkAuth();

      if (authStatus && isOnline) {
        // User just logged in - sync cart and add pending item if exists
        syncCart().then(() => {
          if (pendingCartItem) {
            toast({
              title: "Welcome back!",
              description: "Adding your item to cart...",
            });
            addToCart(pendingCartItem);
            setPendingCartItem(null);
          }
        });
      } else if (!authStatus) {
        // Clear cart and stop syncing when logged out
        setItems([]);
        if (syncIntervalRef.current) {
          clearInterval(syncIntervalRef.current);
          syncIntervalRef.current = null;
        }
      }
    };

    // Check initial auth state
    updateAuthState();

    const handleAuthChange = (e: CustomEvent) => {
      updateAuthState();
    };

    window.addEventListener("auth:token" as any, handleAuthChange);
    return () =>
        window.removeEventListener("auth:token" as any, handleAuthChange);
  }, [isOnline, pendingCartItem]);

  // ✅ Convert backend data to frontend format
  const formatBackendItems = (items: any[]): CartItem[] =>
      items.map((item) => {
        // Backend stores total price (price * qty), calculate unit price
        const unitPrice = item.price / item.qty;
        return {
          id: item.productId,
          name: item.title,
          price: unitPrice,
          image: item.imgSrc || "",
          quantity: item.qty,
          category: item.category || "",
        };
      });

  // ✅ Sync Cart from Backend (with authentication check)
  const syncCart = useCallback(async () => {
    if (!checkAuth()) {
      setItems([]);
      return;
    }

    if (!isOnline) {
      return;
    }

    if (isSyncing) return;

    // Prevent too frequent syncs (minimum 1 second between syncs)
    const now = Date.now();
    if (now - lastSyncRef.current < 1000) return;

    setIsSyncing(true);
    lastSyncRef.current = now;

    try {
      const response = await retryWithBackoff(() => CartService.get());

      if (response?.cart?.items) {
        const backendItems = formatBackendItems(response.cart.items);
        setItems(backendItems);
      } else {
        setItems([]);
      }
    } catch (error: any) {
      const status = error?.response?.status;

      if (status === 401 || status === 403) {
        // Authentication failed - clear everything
        setItems([]);
        setIsAuthenticated(false);
        localStorage.removeItem(TOKEN_STORAGE_KEY);

        toast({
          title: "Session Expired",
          description: "Please login again to continue",
          variant: "destructive",
        });
      } else if (status !== 404) {
        // 404 just means empty cart, don't show error
        console.error("Cart sync failed:", error);
      }
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, isOnline, checkAuth]);

  // ✅ Add To Cart (with authentication check and redirect)
  const addToCart = async (item: Omit<CartItem, "quantity">) => {
    if (!checkAuth()) {
      // Store the item user wants to add
      setPendingCartItem(item);
      return requireAuth("add items to cart");
    }

    if (!isOnline) {
      toast({
        title: "Offline",
        description: "Please check your internet connection",
        variant: "destructive",
      });
      return;
    }

    const existing = items.find((i) => i.id === item.id);
    const previousItems = [...items];

    // Optimistic UI update
    setItems((prev) =>
        existing
            ? prev.map((i) =>
                i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
            )
            : [...prev, { ...item, quantity: 1 }]
    );

    setIsUpdating(true);
    try {
      await retryWithBackoff(() =>
          CartService.add({
            productId: item.id,
            title: item.name,
            price: item.price,
            qty: 1,
            imgSrc: item.image,
          })
      );

      toast({
        title: existing ? "Updated Cart" : "Added to Cart",
        description: existing
            ? `${item.name} quantity increased`
            : `${item.name} added successfully`,
      });

      // Sync to get accurate backend state
      await syncCart();
    } catch (error: any) {
      // Rollback optimistic update
      setItems(previousItems);

      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        setIsAuthenticated(false);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setPendingCartItem(item);
        requireAuth("add items to cart");
      } else {
        toast({
          title: "Failed to Add Item",
          description: error?.response?.data?.message || "Could not add item to cart",
          variant: "destructive",
        });
      }
    } finally {
      setIsUpdating(false);
    }
  };

  // ✅ Remove From Cart (with authentication check)
  const removeFromCart = async (id: string) => {
    if (!checkAuth()) {
      return requireAuth("manage your cart");
    }

    const itemToRemove = items.find((item) => item.id === id);
    const previousItems = [...items];

    // Optimistic UI update
    setItems((prev) => prev.filter((item) => item.id !== id));

    setIsUpdating(true);
    try {
      await retryWithBackoff(() => CartService.remove(id));

      toast({
        title: "Removed from Cart",
        description: itemToRemove
            ? `${itemToRemove.name} removed successfully`
            : "Item removed",
      });

      await syncCart();
    } catch (error: any) {
      // Rollback optimistic update
      setItems(previousItems);

      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        setIsAuthenticated(false);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        requireAuth("manage your cart");
      } else {
        toast({
          title: "Failed to Remove Item",
          description: error?.response?.data?.message || "Could not remove item",
          variant: "destructive",
        });
      }
    } finally {
      setIsUpdating(false);
    }
  };

  // ✅ Update Quantity (Debounced, with authentication check)
  const updateQuantity = (id: string, quantity: number) => {
    if (!checkAuth()) {
      return requireAuth("update cart quantities");
    }

    if (quantity < 1) {
      removeFromCart(id);
      return;
    }

    const oldItem = items.find((item) => item.id === id);
    if (!oldItem) return;

    const previousItems = [...items];
    const diff = quantity - oldItem.quantity;

    // Clear existing timeout for this item
    if (quantityTimeoutRef.current[id]) {
      clearTimeout(quantityTimeoutRef.current[id]);
    }

    // Optimistic UI update
    setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );

    // Debounced backend update
    quantityTimeoutRef.current[id] = setTimeout(async () => {
      setIsUpdating(true);
      try {
        if (diff > 0) {
          // Increase quantity
          await retryWithBackoff(() =>
              CartService.add({
                productId: id,
                title: oldItem.name,
                price: oldItem.price,
                qty: diff,
                imgSrc: oldItem.image,
              })
          );
        } else {
          // Decrease quantity
          await retryWithBackoff(() =>
              CartService.decrease({ productId: id, qty: Math.abs(diff) })
          );
        }

        await syncCart();
      } catch (error: any) {
        // Rollback optimistic update
        setItems(previousItems);

        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          setIsAuthenticated(false);
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          requireAuth("update cart quantities");
        } else {
          toast({
            title: "Failed to Update Quantity",
            description: error?.response?.data?.message || "Could not update quantity",
            variant: "destructive",
          });
        }
      } finally {
        setIsUpdating(false);
      }

      delete quantityTimeoutRef.current[id];
    }, 600);
  };

  // ✅ Clear Cart (with authentication check)
  const clearCart = async () => {
    if (!checkAuth()) {
      return requireAuth("clear your cart");
    }

    const previousItems = [...items];

    // Optimistic UI update
    setItems([]);

    setIsUpdating(true);
    try {
      await retryWithBackoff(() => CartService.clear());

      toast({
        title: "Cart Cleared",
        description: "All items removed from cart",
      });
    } catch (error: any) {
      // Rollback optimistic update
      setItems(previousItems);

      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        setIsAuthenticated(false);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        requireAuth("clear your cart");
      } else {
        toast({
          title: "Failed to Clear Cart",
          description: error?.response?.data?.message || "Could not clear cart",
          variant: "destructive",
        });
      }
    } finally {
      setIsUpdating(false);
    }
  };

  // ✅ Toggle Cart (with authentication check and redirect)
  const toggleCart = () => {
    if (!checkAuth()) {
      return requireAuth("view your cart");
    }
    setIsCartOpen((prev) => !prev);
  };

  // Calculate totals
  const total = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // ✅ Initial sync on mount (if authenticated)
  useEffect(() => {
    if (checkAuth() && isOnline) {
      syncCart();
    }
  }, []);

  // ✅ Periodic sync when cart is open (every 30 seconds)
  useEffect(() => {
    if (!checkAuth() || !isCartOpen || !isOnline) {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      return;
    }

    // Start periodic sync
    syncIntervalRef.current = setInterval(() => {
      syncCart();
    }, 30000); // 30 seconds

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    };
  }, [isCartOpen, isOnline, checkAuth]);

  // ✅ Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(quantityTimeoutRef.current).forEach(clearTimeout);
    };
  }, []);

  // ✅ Show cart item count badge even when not authenticated (for UX)
  useEffect(() => {
    if (itemCount > 0 && isAuthenticated) {
      // Update page title with cart count
      document.title = `(${itemCount}) Herbomark - Your Cart`;
    } else {
      document.title = 'Herbomark - Natural Herbal Products';
    }

    return () => {
      document.title = 'Herbomark - Natural Herbal Products';
    };
  }, [itemCount, isAuthenticated]);

  return (
      <CartContext.Provider
          value={{
            items,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            total,
            itemCount,
            isCartOpen,
            toggleCart,
            syncCart,
            isOnline,
            isUpdating,
            isAuthenticated,
            pendingCartItem,
            setPendingCartItem,
          }}
      >
        {children}
      </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
};