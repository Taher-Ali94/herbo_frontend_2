import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heart, ShoppingCart, Eye } from "lucide-react";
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
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Featured Products
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover our carefully curated selection of premium herbal products
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <Card
              key={product.id}
              className="group overflow-hidden hover:shadow-xl transition-all duration-300"
            >
              <div className="relative overflow-hidden aspect-square">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                  <Button
                    size="icon"
                    variant="glass"
                    className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300"
                  >
                    <Eye className="h-5 w-5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="glass"
                    className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 delay-75"
                  >
                    <Heart className="h-5 w-5" />
                  </Button>
                </div>
                <span className="absolute top-3 right-3 bg-primary text-primary-foreground text-xs px-3 py-1 rounded-full">
                  {product.category}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">
                  {product.name}
                </h3>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-primary">
                    ₹{product.price}
                  </span>
                  <Button size="sm" className="gap-2">
                    <ShoppingCart className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button variant="hero" size="lg">
            View All Products
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ProductGrid;
