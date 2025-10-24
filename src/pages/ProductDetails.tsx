import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ProductService, Product } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import productImage from '@/assets/product-herbs.jpg';

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;

      try {
        const data = await ProductService.get(id);
        setProduct(data);
      } catch (error) {
        console.error('Error fetching product:', error);
        setError('Failed to load product');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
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
            <img src={product.imgSrc || productImage} alt={product.title} className="w-full h-[400px] object-cover" />
          </Card>
          <Card>
            <CardContent className="p-6 space-y-4">
              <h1 className="text-3xl font-bold">{product.title}</h1>
              <div className="text-muted-foreground">Category: {product.category}</div>
              <div className="text-2xl font-bold text-primary">₹{product.price}</div>
              <p className="text-sm leading-relaxed">{product.description}</p>
              <div className="flex gap-2 pt-4">
                <Button
                  variant="hero"
                  onClick={() =>
                    addToCart({
                      id: product._id,
                      name: product.title,
                      price: product.price,
                      image: product.imgSrc || productImage,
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
