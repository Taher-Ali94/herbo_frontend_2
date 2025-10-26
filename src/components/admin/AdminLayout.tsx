import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Sidebar } from "./Sidebar";

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
}

export const AdminLayout = ({ children, title, description }: AdminLayoutProps) => {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!isAuthenticated) {
      toast({ 
        title: 'Login required', 
        description: 'Please log in as admin', 
        variant: 'destructive' 
      });
      navigate('/auth');
      return;
    }
    
    if (!isAdmin) {
      toast({ 
        title: 'Access denied', 
        description: "You don't have admin privileges.", 
        variant: 'destructive' 
      });
      navigate('/');
      return;
    }
  }, [isAuthenticated, isAdmin, navigate, toast]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-16">
        <div className="container mx-auto px-4 flex flex-col md:flex-row gap-6">
          <Sidebar />
          <main className="flex-1">
            <div className="mb-8">
              <h1 className="text-3xl font-bold">{title}</h1>
              {description && <p className="text-muted-foreground">{description}</p>}
            </div>
            {children}
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AdminLayout;