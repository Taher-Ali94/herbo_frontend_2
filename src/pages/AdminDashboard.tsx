
import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PaymentService, ProductService, UserService } from '@/lib/api';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { 
  Users, 
  Package,
  DollarSign, 
  Clock,
  AlertCircle
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';


const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0, // revenue in paise
    totalProducts: 0,
    totalUsers: 0,
    recentOrders: [],
    ordersByStatus: [
      { name: 'Paid', value: 0 },
      { name: 'Processing', value: 0 },
      { name: 'Shipped', value: 0 },
      { name: 'Delivered', value: 0 },
      { name: 'Failed', value: 0 }
    ],
    salesByMonth: Array.from({ length: 12 }).map((_, i) => ({ name: new Date(0, i).toLocaleString('default', { month: 'short' }), sales: 0 }))
  });

  const COLORS = ['#0088FE', '#8884d8', '#00C49F', '#82ca9d', '#ff8042'];
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch orders / products / users — accept both array or { orders/users/products: [...] }
        const ordersRaw = await PaymentService.all();
        const orderArray = Array.isArray(ordersRaw)
            ? ordersRaw
            : (ordersRaw?.orders ?? []);

        const productsRaw = await ProductService.all();
        const productArray = Array.isArray(productsRaw)
            ? productsRaw
            : (productsRaw?.products ?? []);

        const usersRaw = await UserService.allCustomers();
        const userArray = Array.isArray(usersRaw)
            ? usersRaw
            : (usersRaw?.users ?? []);

        // Calculate total revenue (paise)
        const revenue = orderArray.reduce((total, order) => {
          const status = (order.payStatus || '').toLowerCase();
          return (status === 'paid' || status === 'delivered')
              ? total + (order.amount || 0)
              : total;
        }, 0);

        // Count orders by status — accept both 'created' and 'processing' as processing states
        const ordersByStatus = [
          { name: 'Paid', value: orderArray.filter(o => (o.payStatus || '').toLowerCase() === 'paid').length },
          { name: 'Processing', value: orderArray.filter(o => {
              const s = (o.payStatus || '').toLowerCase();
              return s === 'created' || s === 'processing' || s === 'cod' && (o.payStatus === 'created'); // optional: include cod? remove if undesired
            }).length },
          { name: 'Shipped', value: orderArray.filter(o => (o.payStatus || '').toLowerCase() === 'shipped').length },
          { name: 'Delivered', value: orderArray.filter(o => (o.payStatus || '').toLowerCase() === 'delivered').length },
          { name: 'Failed', value: orderArray.filter(o => (o.payStatus || '').toLowerCase() === 'failed').length }
        ];

        // Sales by month (paise) for current year
        const currentYear = new Date().getFullYear();
        const salesByMonth = Array.from({ length: 12 }).map((_, index) => {
          const monthOrders = orderArray.filter(order => {
            const od = order.orderDate ? new Date(order.orderDate) : null;
            if (!od || Number.isNaN(od.getTime())) return false;
            const s = (order.payStatus || '').toLowerCase();
            return od.getFullYear() === currentYear
                && od.getMonth() === index
                && (s === 'paid' || s === 'delivered');
          });

          const monthRevenue = monthOrders.reduce((sum, order) => sum + (order.amount || 0), 0); // paise
          return {
            name: new Date(currentYear, index).toLocaleString('default', { month: 'short' }),
            sales: monthRevenue
          };
        });

        setStats(prev => ({
          ...prev,
          totalOrders: orderArray.length,
          totalRevenue: revenue,
          totalProducts: productArray.length,
          totalUsers: userArray.length,
          recentOrders: orderArray.slice(0, 5),
          ordersByStatus,
          salesByMonth
        }));

        setError(null);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        setError('Failed to load dashboard data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);


  const formatCurrency = (amount: number) => {
    // amount expected in paise
    return `₹${(amount / 100).toFixed(2)}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <AdminLayout title="Dashboard" description="Overview of your store's performance">
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-[120px]" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    From {stats.totalOrders} orders
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-[60px]" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats.totalProducts}</div>
                  <p className="text-xs text-muted-foreground">
                    In your inventory
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-[60px]" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  <p className="text-xs text-muted-foreground">
                    Registered accounts
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-[60px]" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {stats.ordersByStatus.find(s => s.name === 'Processing')?.value || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Awaiting fulfillment
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales Chart */}
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Monthly Sales</CardTitle>
            </CardHeader>
            <CardContent className="h-[300px]">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Skeleton className="h-full w-full" />
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <AlertCircle className="mr-2 h-4 w-4" />
                  Failed to load chart data
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.salesByMonth}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis tickFormatter={(value) => `₹${(value/100).toFixed(0)}`} />
                    <Tooltip formatter={(value: number) => [`₹${(value/100).toFixed(2)}`, 'Sales']} />
                    <Bar dataKey="sales" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Order Status Chart */}
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Orders by Status</CardTitle>
            </CardHeader>
            <CardContent className="h-[300px]">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Skeleton className="h-full w-full" />
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <AlertCircle className="mr-2 h-4 w-4" />
                  Failed to load chart data
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    {/** filter data for pie slice rendering and map cells accordingly */}
                    {(() => {
                      const filtered = stats.ordersByStatus.filter(item => item.value > 0);
                      return (
                        <>
                          <Pie
                            data={filtered}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          >
                            {filtered.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => [value, 'Orders']} />
                          <Legend />
                        </>
                      );
                    })()}
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {Array(5).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-6 text-muted-foreground">
                <AlertCircle className="mr-2 h-4 w-4" />
                Failed to load recent orders
              </div>
            ) : stats.recentOrders.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                No recent orders found
              </div>
            ) : (
              <div className="space-y-4">
                {stats.recentOrders.map((order) => (
                  <div key={order._id || order.orderId} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium">{order.orderId}</p>
                      <p className="text-sm text-muted-foreground">{formatDate(order.orderDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(order.amount || 0)}</p>
                      <p className={`text-sm ${
                        (order.payStatus || '').toLowerCase() === 'paid' || (order.payStatus || '').toLowerCase() === 'delivered' 
                          ? 'text-green-500' 
                          : (order.payStatus || '').toLowerCase() === 'failed' 
                            ? 'text-red-500' 
                            : 'text-amber-500'
                      }`}>
                        {(order.payStatus || '').charAt(0).toUpperCase() + ((order.payStatus || '').slice(1))}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
