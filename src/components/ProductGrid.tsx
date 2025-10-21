import { Eye, Heart, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useEffect } from "react";
import { ProductService } from "@/lib/api";
import productImage from "@/assets/product-herbs.jpg";
import { useNavigate } from "react-router-dom";

const products = [
  {
    id: 1,
    name: "Organic Herbal Tea Blend",
    price: 299,
    category: "Tea",
    image: productImage,
  },
  {
    id: 2,
    name: "Natural Turmeric Powder",
    price: 199,
    category: "Spices",
    image: productImage,
  },
  {
    id: 3,
    name: "Ashwagandha Extract",
    price: 499,
    category: "Supplements",
    image: productImage,
  },
  {
    id: 4,
    name: "Moringa Leaf Powder",
    price: 349,
    category: "Superfoods",
    image: productImage,
  },
  {
    id: 5,
    name: "Green Tea Detox",
    price: 399,
    category: "Tea",
    image: productImage,
  },
  {
    id: 6,
    name: "Herbal Immunity Booster",
    price: 549,
    category: "Supplements",
    image: productImage,
  },
  {
    id: 7,
    name: "Organic Ginger Powder",
    price: 249,
    category: "Spices",
    image: productImage,
  },
  {
    id: 8,
    name: "Tulsi Holy Basil Tea",
    price: 279,
    category: "Tea",
    image: productImage,
  },
];

type ProductCard = { id: string; name: string; price: number; category: string; image_url: string };

const ProductGrid = () => {
  const { addToCart } = useCart();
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
          return { id, name, price, category, image_url: img || (productImage as unknown as string) };
        });
        setProducts(productsData);
      } catch (error: unknown) {
        console.error('Error fetching products:', error);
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
          {errorMsg && (
            <div className="max-w-2xl mx-auto mt-4 p-3 rounded border border-red-300 bg-red-50 text-red-700 text-sm">
              {errorMsg}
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
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                  <Button size="icon" variant="ghost" className="bg-white/90 hover:bg-white text-foreground hover-scale" onClick={() => navigate(`/products/${product.id}`)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="bg-white/90 hover:bg-white text-foreground hover-scale">
                    <Heart className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="bg-white/90 hover:bg-white text-foreground hover-scale"
                    onClick={() => addToCart({
                      id: `product-${product.id}`,
                      name: product.name,
                      price: product.price,
                      image: product.image_url || productImage,
                      category: product.category,
                    })}
                  >
                    <ShoppingCart className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <CardContent className="p-4 space-y-2">
                <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                  {product.name}
                </h3>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-2xl font-bold text-primary">
                    ₹{product.price}
                  </span>
                  <Button
                    variant="hero"
                    size="sm"
                    className="hover:scale-110 transition-transform"
                    onClick={() => addToCart({
                      id: `product-${product.id}`,
                      name: product.name,
                      price: product.price,
                      image: product.image_url || productImage,
                      category: product.category,
                    })}
                  >
                    {t('products.addToCart')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductGrid;
