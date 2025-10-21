import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProductService } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import productImage from '@/assets/product-herbs.jpg';

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  type ProductDetail = { id: string; name: string; description: string; price: number; category: string; image_url: string; stock: number };
  const [product, setProduct] = useState<ProductDetail | null>(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await ProductService.get(id || '');
        const raw = (res?.product ?? res) as Record<string, unknown>;
        const pid = String((raw['_id'] ?? raw['id'] ?? id ?? '').valueOf());
        const name = String((raw['title'] ?? raw['name'] ?? 'Product') as string);
        const description = String((raw['description'] ?? '—') as string);
        const priceNum = Number(raw['price'] ?? 0);
        const category = String((raw['category'] ?? 'General') as string);
        const img = (raw['imgSrc'] ?? raw['image'] ?? raw['image_url']) as string | undefined;
        const stockNum = Number(raw['qty'] ?? 0);
        setProduct({
          id: pid,
          name,
          description,
          price: isNaN(priceNum) ? 0 : priceNum,
          category,
          image_url: img || (productImage as unknown as string),
          stock: isNaN(stockNum) ? 0 : stockNum,
        });
      } catch (e: unknown) {
        const message = (e && typeof e === 'object' && 'message' in e)
          ? String((e as { message?: unknown }).message)
          : 'Failed to load product';
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetch();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="pt-32 container mx-auto px-4">
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="pt-32 container mx-auto px-4">
          <Card className="p-6 bg-red-50 border-red-200 text-red-800">{error || 'Product not found'}</Card>
          <div className="mt-4">
            <Button variant="outline" onClick={() => navigate('/products')}>Back to products</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pt-32 container mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8">
          <Card className="overflow-hidden">
            <img src={product.image_url} alt={product.name} className="w-full h-[400px] object-cover" />
          </Card>
          <Card>
            <CardContent className="p-6 space-y-4">
              <h1 className="text-3xl font-bold">{product.name}</h1>
              <div className="text-muted-foreground">Category: {product.category}</div>
              <div className="text-2xl font-bold text-primary">₹{product.price}</div>
              <p className="text-sm leading-relaxed">{product.description}</p>
              <div className="flex gap-2 pt-4">
                <Button
                  variant="hero"
                  onClick={() =>
                    addToCart({
                      id: `product-${product.id}`,
                      name: product.name,
                      price: product.price,
                      image: product.image_url,
                      category: product.category,
                    })
                  }
                >
                  Add to cart
                </Button>
                <Button variant="outline" onClick={() => navigate('/products')}>Continue shopping</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetails;
