import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { Leaf, Sparkles, Coffee, HeartPulse } from "lucide-react";

const categories = [
  {
    icon: Coffee,
    name: "Herbal Teas",
    description: "Premium organic tea blends for wellness",
    count: 24,
  },
  {
    icon: Sparkles,
    name: "Spices & Powders",
    description: "Natural spices and healing powders",
    count: 18,
  },
  {
    icon: HeartPulse,
    name: "Supplements",
    description: "Health supplements from nature",
    count: 32,
  },
  {
    icon: Leaf,
    name: "Superfoods",
    description: "Nutrient-rich natural superfoods",
    count: 15,
  },
];

const Categories = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pt-20">
        <div className="bg-gradient-to-r from-primary/20 to-secondary/20 py-16">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Product Categories</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Browse our carefully organized collection of herbal products
            </p>
          </div>
        </div>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {categories.map((category, index) => (
                <Card
                  key={index}
                  className="p-8 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2 cursor-pointer border-2 border-transparent hover:border-primary/20"
                >
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/10 rounded-full mb-6">
                    <category.icon className="w-10 h-10 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{category.name}</h3>
                  <p className="text-muted-foreground mb-4">{category.description}</p>
                  <span className="text-sm text-primary font-medium">
                    {category.count} Products
                  </span>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Categories;
