import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Package, Search, Truck, CheckCircle } from "lucide-react";

const Orders = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pt-20">
        <div className="bg-gradient-to-r from-primary/20 to-secondary/20 py-16">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Track Your Order</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Enter your order ID to track your delivery status
            </p>
          </div>
        </div>

        <section className="py-20">
          <div className="container mx-auto px-4 max-w-4xl">
            <Card className="p-8 mb-12">
              <h2 className="text-2xl font-semibold mb-6">Track Your Order</h2>
              <div className="flex gap-4">
                <Input
                  placeholder="Enter your order ID (e.g., HBM123456)"
                  className="flex-1"
                />
                <Button variant="hero" className="gap-2">
                  <Search className="h-5 w-5" />
                  Track
                </Button>
              </div>
            </Card>

            <div className="space-y-6">
              <h3 className="text-xl font-semibold">Order Status Timeline</h3>
              
              <div className="space-y-4">
                <Card className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold">Order Confirmed</h4>
                      <p className="text-sm text-muted-foreground">
                        Your order has been confirmed and is being prepared
                      </p>
                    </div>
                    <span className="text-sm text-muted-foreground">2 days ago</span>
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <Package className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold">Order Packed</h4>
                      <p className="text-sm text-muted-foreground">
                        Your order has been carefully packed and ready to ship
                      </p>
                    </div>
                    <span className="text-sm text-muted-foreground">1 day ago</span>
                  </div>
                </Card>

                <Card className="p-6 border-primary/50">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <Truck className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold">Out for Delivery</h4>
                      <p className="text-sm text-muted-foreground">
                        Your order is on the way and will arrive soon
                      </p>
                    </div>
                    <span className="text-sm text-primary font-medium">Today</span>
                  </div>
                </Card>

                <Card className="p-6 opacity-50">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold">Delivered</h4>
                      <p className="text-sm text-muted-foreground">
                        Your order has been successfully delivered
                      </p>
                    </div>
                    <span className="text-sm text-muted-foreground">Pending</span>
                  </div>
                </Card>
              </div>
            </div>

            <Card className="p-6 mt-8 bg-primary/5">
              <h3 className="font-semibold mb-2">Need Help?</h3>
              <p className="text-muted-foreground">
                If you have any questions about your order, please{" "}
                <a href="/contact" className="text-primary hover:underline">
                  contact our support team
                </a>
                .
              </p>
            </Card>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Orders;
