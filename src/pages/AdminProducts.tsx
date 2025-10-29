// AdminProducts.tsx — updated to use `qty` (no `stock` or `featured`)
import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Product, ProductService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  MoreVertical,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

const ITEMS_PER_PAGE = 10;

const productSchema = z.object({
  title: z.string().min(3, { message: 'Title must be at least 3 characters' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters' }),
  price: z.coerce.number().positive({ message: 'Price must be positive' }),
  category: z.string().min(1, { message: 'Category is required' }),
  imgSrc: z.string().url({ message: 'Valid image URL is required' }),
  qty: z.coerce.number().int().nonnegative({ message: 'Quantity must be a non-negative integer' }),
});

type ProductFormValues = z.infer<typeof productSchema>;

const AdminProducts = () => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [formAction, setFormAction] = useState<'add' | 'edit'>('add');
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      title: '',
      description: '',
      price: 0,
      category: '',
      imgSrc: '',
      qty: 0,
    },
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);

      // backend may return: Product[] OR { products: Product[] } OR { data: Product[] }
      const raw = await ProductService.all();

      let productArray: Product[] = [];
      if (Array.isArray(raw)) {
        productArray = raw;
      } else if (raw && typeof raw === 'object') {
        // common nesting keys
        productArray = (raw ).products ?? (raw ).data ?? (raw).items ?? [];
        if (!Array.isArray(productArray)) productArray = [];
      } else {
        productArray = [];
      }

      // Optionally sort products by createdAt (if available) newest first
      if (productArray.length > 0 && (productArray[0] ).createdAt) {
        productArray = productArray.slice().sort((a, b) => {
          const ta = new Date((a).createdAt).getTime();
          const tb = new Date((b).createdAt).getTime();
          return tb - ta;
        });
      }

      setProducts(productArray);
      setFilteredProducts(productArray);

      const uniqueCategories = Array.from(
          new Set(productArray.map(p => p.category).filter(Boolean))
      );
      setCategories(uniqueCategories);

      setError(null);
    } catch (err: unknown) {
      console.error('Failed to load products:', err);
      const message = (err && typeof err === 'object' && 'message' in err)
          ? String((err as { message?: unknown }).message)
          : 'Failed to load products';
      setError(message);
      // keep previous product list instead of wiping it (optional)
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    let result = [...products];

    if (categoryFilter !== 'all') {
      result = result.filter(product => product.category === categoryFilter);
    }

    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      result = result.filter(product =>
        (product.title || '').toLowerCase().includes(lowerSearchTerm) ||
        (product.description || '').toLowerCase().includes(lowerSearchTerm) ||
        (product.category || '').toLowerCase().includes(lowerSearchTerm)
      );
    }

    setFilteredProducts(result);
    setCurrentPage(1);
  }, [products, categoryFilter, searchTerm]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleAddProduct = () => {
    setFormAction('add');
    form.reset({
      title: '',
      description: '',
      price: 0,
      category: '',
      imgSrc: '',
      qty: 0,
    });
    setIsAddDialogOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setFormAction('edit');
    setSelectedProduct(product);
    form.reset({
      title: product.title || '',
      description: product.description || '',
      price: (product.price as number) || 0,
      category: product.category || '',
      imgSrc: product.imgSrc || '',
      qty: typeof product.qty === 'number' ? product.qty : 0,
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteProduct = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteDialogOpen(true);
  };

  const onSubmit = async (values: ProductFormValues) => {
    try {
      setSubmitting(true);

      if (formAction === 'add') {
        // Create a properly structured payload
        const payload = {
          title: values.title,
          description: values.description,
          price: Number(values.price),
          category: values.category,
          imgSrc: values.imgSrc,
          qty: Number(values.qty)
        };
        const newProduct = await ProductService.create(payload);
        setProducts(prev => [...prev, newProduct]);
        toast({
          title: "Product added",
          description: `${values.title} has been added successfully`,
        });
        setIsAddDialogOpen(false);
      } else if (formAction === 'edit' && selectedProduct) {
        // Create a properly structured payload
        const payload = {
          title: values.title,
          description: values.description,
          price: Number(values.price),
          category: values.category,
          imgSrc: values.imgSrc,
          qty: Number(values.qty)
        };
        const updatedProduct = await ProductService.update(selectedProduct._id, payload);
        setProducts(prev =>
          prev.map(p => p._id === selectedProduct._id ? updatedProduct : p)
        );
        toast({
          title: "Product updated",
          description: `${values.title} has been updated successfully`,
        });
        setIsEditDialogOpen(false);
      }
    } catch (error) {
      console.error('Error saving product:', error);
      toast({
        title: "Operation failed",
        description: "Could not save product. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedProduct) return;

    try {
      setSubmitting(true);
      await ProductService.remove(selectedProduct._id);
      setProducts(prev => prev.filter(p => p._id !== selectedProduct._id));
      toast({
        title: "Product deleted",
        description: `${selectedProduct.title} has been deleted successfully`,
      });
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        title: "Delete failed",
        description: "Could not delete product. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (price?: number) => {
    if (typeof price !== 'number' || Number.isNaN(price)) return '—';
    return `₹${price.toFixed(2)}`;
  };

  return (
    <AdminLayout title="Products Management" description="Add, edit, and manage your product inventory">
      <div className="space-y-4">
        {/* Filters and search */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-1 gap-2 w-full md:w-auto">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <Button 
              variant="outline" 
              className="w-full md:w-auto"
              onClick={fetchProducts}
              disabled={loading}
            >
              {loading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </>
              )}
            </Button>
            <Button 
              className="w-full md:w-auto"
              onClick={handleAddProduct}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Products table */}
        {error ? (
          <Card className="p-6 bg-red-50 border-red-200 text-red-800">{error}</Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Image</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedProducts.length > 0 ? (
                      paginatedProducts.map((product) => (
                        <TableRow key={product._id}>
                          <TableCell>
                            {product.imgSrc ? (
                              <img 
                                src={product.imgSrc} 
                                alt={product.title} 
                                className="h-10 w-10 rounded object-cover"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                                <ImageIcon className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            <div>
                              <p>{product.title}</p>
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                {product.description}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>{product.category}</TableCell>
                          <TableCell>{formatPrice(product.price)}</TableCell>

                          {/* Qty value */}
                          <TableCell className="text-right">{typeof product.qty === 'number' ? product.qty : 0}</TableCell>

                          {/* Status */}
                          <TableCell>
                            {(product.qty || 0) > 0 ? (
                              <Badge>In stock</Badge>
                            ) : (
                              <Badge variant="destructive">Out of stock</Badge>
                            )}
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleEditProduct(product)}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteProduct(product)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          {loading ? 'Loading products...' : 'No products found'}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pagination */}
        {filteredProducts.length > ITEMS_PER_PAGE && (
          <Pagination className="mt-4">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageToShow;
                if (totalPages <= 5) {
                  pageToShow = i + 1;
                } else if (currentPage <= 3) {
                  pageToShow = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageToShow = totalPages - 4 + i;
                } else {
                  pageToShow = currentPage - 2 + i;
                }
                
                if (pageToShow > 0 && pageToShow <= totalPages) {
                  return (
                    <PaginationItem key={pageToShow}>
                      <PaginationLink
                        isActive={currentPage === pageToShow}
                        onClick={() => setCurrentPage(pageToShow)}
                      >
                        {pageToShow}
                      </PaginationLink>
                    </PaginationItem>
                  );
                }
                return null;
              })}
              
              {totalPages > 5 && currentPage < totalPages - 2 && (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              )}
              
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>

      {/* Add/Edit Product Dialog */}
      <Dialog 
        open={isAddDialogOpen || isEditDialogOpen} 
        onOpenChange={(open) => {
          if (formAction === 'add') {
            setIsAddDialogOpen(open);
          } else {
            setIsEditDialogOpen(open);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {formAction === 'add' ? 'Add New Product' : 'Edit Product'}
            </DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Product title" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price (₹)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          placeholder="0.00" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Product description" 
                        className="min-h-[100px]" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Select 
                          value={field.value}
                          onValueChange={(value) => {
                            if (value === "new") {
                              const newCategory = prompt("Enter new category name:");
                              if (newCategory && newCategory.trim()) {
                                if (!categories.includes(newCategory)) {
                                  setCategories(prev => [...prev, newCategory]);
                                }
                                field.onChange(newCategory);
                              }
                            } else {
                              field.onChange(value);
                            }
                          }} 
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                            <SelectItem value="new">+ Add New Category</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="qty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qty</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="imgSrc"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com/image.jpg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    if (formAction === 'add') {
                      setIsAddDialogOpen(false);
                    } else {
                      setIsEditDialogOpen(false);
                    }
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Product'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          
          {selectedProduct && (
            <div className="space-y-4">
              <p>
                Are you sure you want to delete <span className="font-medium">{selectedProduct.title}</span>?
                This action cannot be undone.
              </p>
              
              <DialogFooter>
                <Button 
                  variant="outline" 
                  onClick={() => setIsDeleteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  variant="destructive"
                  onClick={confirmDelete}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    'Delete Product'
                  )}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminProducts;
