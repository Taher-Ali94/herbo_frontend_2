import { Leaf, Truck, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

const features = [
  {
    icon: Leaf,
    title: "100% Herbal Ingredients",
    description: "Sustainably sourced herbs and natural ingredients for your wellness.",
  },
  {
    icon: Truck,
    title: "Fast & Safe Delivery",
    description: "We deliver your herbal wellness products right to your doorstep.",
  },
  {
    icon: ShieldCheck,
    title: "Trusted Quality",
    description: "Every product meets our strict quality assurance standards.",
  },
];

const Features = () => {
  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Why Choose Herbomark?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            We're committed to bringing you the finest herbal products with transparency and care
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="p-8 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-primary/20"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-6">
                <feature.icon className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
