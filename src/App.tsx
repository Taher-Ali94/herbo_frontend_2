import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import { CartProvider } from "@/contexts/CartContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AddressProvider } from "@/contexts/AddressContext";


import Index from "./pages/Index";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Contact from "./pages/Contact";
import Orders from "./pages/Orders";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Checkout from "./pages/Checkout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProducts from "./pages/AdminProducts";
import AdminOrders from "./pages/AdminOrders";
import AdminCustomers from "./pages/AdminCustomers";
import ProductDetails from "./pages/ProductDetails";
import CartDrawer from "./components/Cart/CartDrawer";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter> {/* ✅ Router moved to the top */}
            <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
              <LanguageProvider>
                <AuthProvider>
                  <CartProvider>
                    <AddressProvider>
                      <TooltipProvider>
                        <Toaster />
                        <Sonner />

                        <CartDrawer />

                      <Routes>
                        <Route path="/" element={<Index />} />
                        <Route path="/products" element={<Products />} />
                        <Route path="/products/:id" element={<ProductDetails />} />
                        <Route path="/categories" element={<Categories />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/orders" element={<Orders />} />
                        <Route path="/auth" element={<Auth />} />
                        <Route path="/checkout" element={<Checkout />} />
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/orders" element={<AdminOrders />} />
                        <Route path="/admin/products" element={<AdminProducts />} />
                        <Route path="/admin/customers" element={<AdminCustomers />} />
                        <Route path="*" element={<NotFound />} />
                        </Routes>
                      </TooltipProvider>
                    </AddressProvider>
                  </CartProvider>
                </AuthProvider>
              </LanguageProvider>
            </ThemeProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </ErrorBoundary>
);

export default App;
