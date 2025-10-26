import { Eye, Heart, ShoppingCart, LogIn, Wifi, WifiOff, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useEffect } from "react";
import { ProductService } from "@/lib/api";
import productImage from "@/assets/product-herbs.jpg";
import { useNavigate } from "react-router-dom";

type ProductCard = {
  id: string;
  name: string;
  price: number;
  category: string;
  image_url: string;
};

const ProductGrid = () => {
  const { addToCart, updateQuantity, items, isAuthenticated, isOnline } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await ProductService.all();
        const list = (res?.products || res || []) as unknown[];
        const productsData: ProductCard[] = list.map((p) => {
          const r = p as Record<string, unknown>;
          const id = String((r as Record<string, unknown>)['_id'] ?? r['id'] ?? '');
          const name = String(r['title'] ?? r['name'] ?? 'Product');
          const price = Number(r['price'] ?? 0);
          const category = String(r['category'] ?? 'General');
          const img = (r['imgSrc'] ?? r['image'] ?? r['image_url']) as string | undefined;
          return {
            id,
            name,
            price,
            category,
            image_url: img || (productImage as unknown as string)
          };
        });
        setProducts(productsData);
      } catch (error: unknown) {
        const message = (error && typeof error === 'object' && 'message' in error)
            ? String((error as { message?: unknown }).message)
            : 'Failed to fetch products. Showing sample items.';
        setErrorMsg(message);
        // Fallback to hardcoded products if API fails
        setProducts([
          {
            id: '1',
            name: "Organic Herbal Tea Blend",
            price: 299,
            category: "Tea",
            image_url: productImage,
          },
          {
            id: '2',
            name: "Natural Turmeric Powder",
            price: 199,
            category: "Spices",
            image_url: productImage,
          },
          {
            id: '3',
            name: "Ashwagandha Extract",
            price: 499,
            category: "Supplements",
            image_url: productImage,
          },
          {
            id: '4',
            name: "Moringa Leaf Powder",
            price: 349,
            category: "Superfoods",
            image_url: productImage,
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handleAddToCart = (product: ProductCard) => {
    // addToCart now handles authentication check and redirect internally
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image_url || productImage,
      category: product.category,
    });
  };

  if (loading) {
    return (
        <section className="py-20 bg-gradient-to-b from-background to-muted">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 space-y-4 animate-fade-in">
              <h2 className="text-4xl md:text-5xl font-bold text-foreground">
                {t('products.title')}
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                {t('products.subtitle')}
              </p>
            </div>
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          </div>
        </section>
    );
  }

  return (
      <section className="py-20 bg-gradient-to-b from-background to-muted">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 space-y-4 animate-fade-in">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground">
              {t('products.title')}
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {t('products.subtitle')}
            </p>

            {/* Status Messages */}
            {errorMsg && (
                <div className="max-w-2xl mx-auto mt-4 p-3 rounded border border-red-300 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 text-sm">
                  {errorMsg}
                </div>
            )}

            {!isOnline && (
                <div className="max-w-2xl mx-auto mt-4 p-3 rounded border border-orange-300 bg-orange-50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400 text-sm flex items-center justify-center gap-2">
                  <WifiOff className="h-4 w-4" />
                  <span>You're offline - Cart features are limited</span>
                </div>
            )}

            {!isAuthenticated && isOnline && (
                <div className="max-w-2xl mx-auto mt-4 p-3 rounded border border-blue-300 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 text-sm">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <LogIn className="h-4 w-4" />
                    <span className="font-semibold">Login to unlock full features</span>
                  </div>
                  <p className="text-xs">
                    Create an account to add items to cart, track orders, and get personalized recommendations
                  </p>
                  <Button
                      onClick={() => navigate('/auth')}
                      variant="outline"
                      size="sm"
                      className="mt-3 text-blue-700 dark:text-blue-400 border-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/40"
                  >
                    Login / Sign Up
                  </Button>
                </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product, index) => (
                <Card
                    key={index}
                    className="group overflow-hidden hover:shadow-xl transition-all duration-300 animate-fade-in border-primary/20 hover:border-primary/50"
                    style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="relative overflow-hidden">
                    <img
                        src={product.image_url || productImage}
                        alt={product.name}
                        className="w-full h-64 object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute top-2 right-2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-semibold">
                      {product.category}
                    </div>

                    {/* Hover Overlay with Actions */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                      <Button
                          size="icon"
                          variant="ghost"
                          className="bg-white/90 hover:bg-white text-foreground hover-scale"
                          onClick={() => navigate(`/products/${product.id}`)}
                          title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                          size="icon"
                          variant="ghost"
                          className="bg-white/90 hover:bg-white text-foreground hover-scale"
                          title="Add to Wishlist"
                      >
                        <Heart className="h-4 w-4" />
                      </Button>
                      {isAuthenticated ? (
                        (() => {
                          const cartItem = items.find(item => item.id === product.id);
                          const quantity = cartItem ? cartItem.quantity : 0;
                          
                          return quantity > 0 ? (
                            <div className="flex items-center gap-1 bg-white/90 rounded-md px-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-foreground hover-scale"
                                onClick={() => updateQuantity(product.id, quantity - 1)}
                                title="Decrease Quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-5 text-center text-sm font-semibold text-foreground">
                                {quantity}
                              </span>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-foreground hover-scale"
                                onClick={() => handleAddToCart(product)}
                                title="Increase Quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="bg-white/90 hover:bg-white text-foreground hover-scale"
                              onClick={() => handleAddToCart(product)}
                              title="Add to Cart"
                            >
                              <ShoppingCart className="h-4 w-4" />
                            </Button>
                          );
                        })()
                      ) : (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-white/90 hover:bg-white text-foreground hover-scale"
                          onClick={() => handleAddToCart(product)}
                          title="Login to Add"
                        >
                          <LogIn className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <CardContent className="p-4 space-y-2">
                    <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {product.name}
                    </h3>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-2xl font-bold text-primary">
                        ₹{product.price}
                      </span>
                      {isAuthenticated ? (
                        (() => {
                          const cartItem = items.find(item => item.id === product.id);
                          const quantity = cartItem ? cartItem.quantity : 0;
                          
                          return quantity > 0 ? (
                            <div className="flex items-center gap-1 border rounded-md">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => updateQuantity(product.id, quantity - 1)}
                                disabled={quantity <= 0}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-8 text-center text-sm font-semibold">
                                {quantity}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => handleAddToCart(product)}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="hero"
                              size="sm"
                              className="hover:scale-110 transition-transform"
                              onClick={() => handleAddToCart(product)}
                            >
                              <ShoppingCart className="h-4 w-4 mr-1" />
                              {t('products.addToCart')}
                            </Button>
                          );
                        })()
                      ) : (
                        <Button
                          variant="hero"
                          size="sm"
                          className="hover:scale-110 transition-transform"
                          onClick={() => handleAddToCart(product)}
                        >
                          <LogIn className="h-4 w-4 mr-1" />
                          Login to Add
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
            ))}
          </div>

          {/* Additional Info for Non-Authenticated Users */}
          {!isAuthenticated && products.length > 0 && (
              <div className="mt-12 text-center">
                <div className="max-w-3xl mx-auto p-6 rounded-lg border border-primary/20 bg-card">
                  <h3 className="text-2xl font-bold mb-4">Why Create an Account?</h3>
                  <div className="grid md:grid-cols-3 gap-6 text-left">
                    <div className="space-y-2">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                        <ShoppingCart className="h-6 w-6 text-primary" />
                      </div>
                      <h4 className="font-semibold text-center">Easy Shopping</h4>
                      <p className="text-sm text-muted-foreground text-center">
                        Save items to cart and checkout anytime
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                        <Wifi className="h-6 w-6 text-primary" />
                      </div>
                      <h4 className="font-semibold text-center">Sync Across Devices</h4>
                      <p className="text-sm text-muted-foreground text-center">
                        Access your cart from any device
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                        <Heart className="h-6 w-6 text-primary" />
                      </div>
                      <h4 className="font-semibold text-center">Track Orders</h4>
                      <p className="text-sm text-muted-foreground text-center">
                        View order history and track deliveries
                      </p>
                    </div>
                  </div>
                  <Button
                      onClick={() => navigate('/auth')}
                      variant="hero"
                      size="lg"
                      className="mt-6"
                  >
                    Get Started - It's Free!
                  </Button>
                </div>
              </div>
          )}
        </div>
      </section>
  );
};

export default ProductGrid;