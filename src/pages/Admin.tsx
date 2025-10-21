import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ProductService } from "@/lib/api";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, BarChart3, Package } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  stock: number;
}

const Admin = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image_url: "",
    stock: "",
  });
  const [uploading, setUploading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const authCtx = useAuth();

  useEffect(() => {
    const { isAuthenticated, isAdmin: authIsAdmin } = authCtx;
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }

    if (!authIsAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have admin privileges. Contact support if you need access.",
        variant: "destructive",
      });
      navigate('/');
      return;
    }

    setIsAdmin(true);
    setLoading(false);
  }, [navigate, toast, authCtx]);

  useEffect(() => {
    if (isAdmin) {
      fetchProducts();
    }
  }, [isAdmin]);

  const fetchProducts = async () => {
    try {
      const res = await ProductService.all();
      const list = (res?.products || res || []) as unknown[];
      const productsData = list.map((p) => {
        const r = p as Record<string, unknown>;
        return {
          id: String((r as Record<string, unknown>)['_id'] ?? r['id'] ?? ''),
          name: String(r['title'] ?? ''),
          description: String(r['description'] ?? ''),
          price: Number(r['price'] ?? 0),
          category: String(r['category'] ?? ''),
          image_url: String((r['imgSrc'] ?? '') as string),
          stock: Number(r['qty'] ?? 0),
        } as Product;
      }) as Product[];
      setProducts(productsData);
    } catch (error: unknown) {
      console.error('Error fetching products:', error);
      const message = (error && typeof error === 'object' && 'message' in error)
        ? String((error as { message?: unknown }).message)
        : 'Failed to fetch products';
      toast({
        title: "Error",
        description: `Failed to fetch products${message ? `: ${message}` : ''}`,
        variant: "destructive",
      });
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);

    try {
      const priceNum = parseFloat(formData.price);
      const stockNum = parseInt(formData.stock);
      if (isNaN(priceNum) || priceNum < 0 || isNaN(stockNum) || stockNum < 0) {
        toast({
          title: 'Invalid input',
          description: 'Please enter valid non-negative numbers for price and stock.',
          variant: 'destructive',
        });
        return;
      }

      const payload = {
        title: formData.name.trim(),
        description: formData.description.trim(),
        price: priceNum,
        category: formData.category.trim(),
        imgSrc: formData.image_url.trim(),
        qty: stockNum,
      };

      if (editingProduct) {
        await ProductService.update(editingProduct.id, payload);
        toast({
          title: "Success",
          description: "Product updated successfully",
        });
      } else {
        await ProductService.create(payload);
        toast({
          title: "Success",
          description: "Product added successfully",
        });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchProducts();
    } catch (error: unknown) {
      console.error('Error saving product:', error);
      const message = (error && typeof error === 'object' && 'message' in error)
        ? String((error as { message?: unknown }).message)
        : '';
      toast({
        title: "Error",
        description: (editingProduct ? "Failed to update product" : "Failed to add product") + (message ? `: ${message}` : ''),
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const confirmed = window.confirm('Are you sure you want to delete this product? This action cannot be undone.');
      if (!confirmed) return;
      await ProductService.remove(id);
      toast({
        title: "Success",
        description: "Product deleted successfully",
      });
      fetchProducts();
    } catch (error: unknown) {
      console.error('Error deleting product:', error);
      const message = (error && typeof error === 'object' && 'message' in error)
        ? String((error as { message?: unknown }).message)
        : '';
      toast({
        title: "Error",
        description: message ? `Failed to delete product: ${message}` : "Failed to delete product",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      category: "",
      image_url: "",
      stock: "",
    });
    setImageFile(null);
    setImagePreview("");
    setEditingProduct(null);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      category: product.category,
      image_url: product.image_url,
      stock: product.stock.toString(),
    });
    setImagePreview(product.image_url);
    setImageFile(null);
    setIsDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) return null;

  const totalRevenue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);

  return (
    <div className="min-h-screen bg-background pt-24 pb-12">
      <div className="container mx-auto px-4">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-4xl font-bold text-foreground mb-2">{t('admin.title')}</h1>
          <p className="text-muted-foreground">{t('admin.manageProducts')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="animate-scale-in glass-morphism hover-scale">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('admin.totalProducts')}
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{products.length}</div>
            </CardContent>
          </Card>

          <Card className="animate-scale-in glass-morphism hover-scale" style={{ animationDelay: '0.1s' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t('admin.totalRevenue')}
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{totalRevenue.toFixed(2)}</div>
            </CardContent>
          </Card>

          <Card className="animate-scale-in glass-morphism hover-scale" style={{ animationDelay: '0.2s' }}>
            <CardHeader>
              <CardTitle className="text-sm font-medium">{t('admin.analytics')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                <BarChart3 className="mr-2 h-4 w-4" />
                View Details
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="animate-fade-in glass-morphism">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('admin.productList')}</CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm} className="hover-scale">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('admin.addProduct')}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingProduct ? t('admin.editProduct') : t('admin.addProduct')}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">{t('admin.name')}</label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">{t('admin.description')}</label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">{t('admin.price')}</label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">{t('admin.stock')}</label>
                      <Input
                        type="number"
                        value={formData.stock}
                        onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">{t('admin.category')}</label>
                    <Input
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Product Image URL</label>
                    <Input
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1" disabled={uploading}>
                      {uploading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Saving...
                        </>
                      ) : (
                        t('admin.save')
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      className="flex-1"
                    >
                      {t('admin.cancel')}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>{t('admin.name')}</TableHead>
                    <TableHead>{t('admin.category')}</TableHead>
                    <TableHead>{t('admin.price')}</TableHead>
                    <TableHead>{t('admin.stock')}</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                      </TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell>{product.category}</TableCell>
                      <TableCell>₹{product.price}</TableCell>
                      <TableCell>{product.stock}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => openEditDialog(product)}
                            className="hover-scale"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="destructive"
                            onClick={() => handleDelete(product.id)}
                            className="hover-scale"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Admin;