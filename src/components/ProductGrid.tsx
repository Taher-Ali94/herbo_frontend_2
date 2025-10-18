import { Eye, Heart, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/contexts/LanguageContext";
import productImage from "@/assets/product-herbs.jpg";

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

const ProductGrid = () => {
  const { addToCart } = useCart();
  const { t } = useLanguage();
  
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product, index) => (
            <Card
              key={index}
              className="group overflow-hidden hover:shadow-xl transition-all duration-300 animate-fade-in border-primary/20 hover:border-primary/50"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="relative overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-64 object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute top-2 right-2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-semibold">
                  {product.category}
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                  <Button size="icon" variant="ghost" className="bg-white/90 hover:bg-white text-foreground hover-scale">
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
                      image: product.image,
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
                      image: product.image,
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
