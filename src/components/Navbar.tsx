import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, User, ShoppingCart, Moon, Sun, Menu, X, Languages, LogOut, Shield, Package, Users as UsersIcon, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { useCart } from "@/contexts/CartContext";
import { useLanguage, Language } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/herbomark-logo.jpg";

type UserProfileMenu = { full_name: string; email: string };

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileMenu | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const { theme, setTheme } = useTheme();
  const { user: authUser, isAuthenticated, logout, isAdmin: authIsAdmin } = useAuth();
  const { itemCount, toggleCart, total, isUpdating } = useCart();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: 'Logged Out',
        description: 'You have been successfully logged out',
      });
      navigate('/');
    } catch (error: unknown) {
      console.error('Error signing out:', error);
      const message = (error && typeof error === 'object' && 'message' in error)
          ? String((error as { message?: unknown }).message)
          : 'An unexpected error occurred during logout';
      toast({
        title: 'Logout failed',
        description: message,
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    if (authUser) {
      const fullName = (authUser?.name as string | undefined)
          || (authUser?.username as string | undefined)
          || (typeof authUser?.email === 'string' ? authUser.email.split('@')[0] : undefined)
          || 'User';
      const email = (authUser?.email as string | undefined)
          || (authUser?.username as string | undefined)
          || '';
      setUserProfile({ full_name: fullName, email });
      setIsAdmin(!!authIsAdmin);
    } else {
      setUserProfile(null);
      setIsAdmin(false);
    }
  }, [authUser, authIsAdmin]);

  const navLinks = [
    { name: t('nav.home'), path: "/" },
    { name: t('nav.products'), path: "/products" },
    { name: t('nav.contact'), path: "/contact" },
  ];

  const languages: { code: Language; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिंदी' },
    { code: 'mr', name: 'मराठी' },
    { code: 'gu', name: 'ગુજરાતી' },
  ];

  return (
      <nav
          className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
              isScrolled
                  ? "bg-card/98 backdrop-blur-xl shadow-lg border-b border-border/50"
                  : "bg-background/80 backdrop-blur-md border-b border-border/30"
          }`}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-2 group">
              <img
                  src={logo}
                  alt="Herbomark"
                  className="w-12 h-12 object-contain transition-transform group-hover:scale-110 animate-fade-in"
              />
              <span className="text-xl font-bold text-foreground hidden sm:block">Herbomark</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-8">
              {navLinks.map((link) => (
                  <Link
                      key={link.path}
                      to={link.path}
                      className="text-foreground/80 hover:text-primary transition-colors font-medium"
                  >
                    {link.name}
                  </Link>
              ))}
            </div>

            {/* Right Icons */}
            <div className="flex items-center space-x-2">
              {/* Language Selector */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="hover-scale">
                    <Languages className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="animate-scale-in">
                  <DropdownMenuLabel>Select Language</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {languages.map((lang) => (
                      <DropdownMenuItem
                          key={lang.code}
                          onClick={() => setLanguage(lang.code)}
                          className={language === lang.code ? 'bg-primary/10' : ''}
                      >
                        {lang.name}
                        {language === lang.code && (
                            <span className="ml-auto">✓</span>
                        )}
                      </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* User Menu */}
              {isAuthenticated ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="hover-scale gap-2">
                        <User className="h-5 w-5" />
                        {userProfile?.full_name && (
                            <span className="hidden md:inline text-sm">
                        {userProfile.full_name}
                      </span>
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="animate-scale-in w-56 bg-popover">
                      <DropdownMenuLabel>
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium">{userProfile?.full_name}</p>
                          <p className="text-xs text-muted-foreground">{userProfile?.email}</p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('/orders')}>
                        <Package className="mr-2 h-4 w-4" />
                        My Orders
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/wishlist')}>
                        <Heart className="mr-2 h-4 w-4" />
                        Wishlist
                      </DropdownMenuItem>
                      {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel className="text-xs text-muted-foreground">
                              Admin Panel
                            </DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => navigate('/admin')}>
                              <Shield className="mr-2 h-4 w-4" />
                              Dashboard
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate('/admin/orders')}>
                              <Package className="mr-2 h-4 w-4" />
                              Manage Orders
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate('/admin/customers')}>
                              <UsersIcon className="mr-2 h-4 w-4" />
                              Customers
                            </DropdownMenuItem>
                          </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleLogout} className="text-red-600 dark:text-red-400">
                        <LogOut className="mr-2 h-4 w-4" />
                        {t('nav.logout')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
              ) : (
                  <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => navigate('/auth')}
                      className="hover-scale"
                      title="Login / Sign Up"
                  >
                    <User className="h-5 w-5" />
                  </Button>
              )}

              {/* Cart Button with Enhanced Badge */}
              <Button
                  variant="ghost"
                  size="icon"
                  className="relative hover-scale"
                  onClick={toggleCart}
                  title={isAuthenticated ? "View Cart" : "Login to view cart"}
              >
                <ShoppingCart className="h-5 w-5" />
                {itemCount > 0 && isAuthenticated && (
                    <>
                  <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center animate-scale-in font-bold">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                      {isUpdating && (
                          <span className="absolute -bottom-1 -right-1 h-2 w-2 bg-blue-500 rounded-full animate-pulse" />
                      )}
                    </>
                )}
                {!isAuthenticated && (
                    <span className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full animate-pulse" />
                )}
              </Button>

              {/* Theme Toggle */}
              <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="hover-scale"
                  title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? (
                    <Sun className="h-5 w-5" />
                ) : (
                    <Moon className="h-5 w-5" />
                )}
              </Button>

              {/* Mobile Menu Toggle */}
              <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                {isMobileMenuOpen ? (
                    <X className="h-5 w-5" />
                ) : (
                    <Menu className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
              <div className="lg:hidden py-4 border-t border-border animate-slide-in">
                <div className="flex flex-col space-y-4">
                  {navLinks.map((link) => (
                      <Link
                          key={link.path}
                          to={link.path}
                          className="text-foreground/80 hover:text-primary transition-colors font-medium px-4 py-2 hover:bg-accent rounded-md"
                          onClick={() => setIsMobileMenuOpen(false)}
                      >
                        {link.name}
                      </Link>
                  ))}

                  {isAuthenticated && (
                      <>
                        <div className="border-t pt-4 mt-4">
                          <div className="px-4 mb-2 text-sm font-semibold text-muted-foreground">
                            Account
                          </div>
                          <Link
                              to="/orders"
                              className="flex items-center gap-2 text-foreground/80 hover:text-primary transition-colors font-medium px-4 py-2 hover:bg-accent rounded-md"
                              onClick={() => setIsMobileMenuOpen(false)}
                          >
                            <Package className="h-4 w-4" />
                            My Orders
                          </Link>
                          <Link
                              to="/wishlist"
                              className="flex items-center gap-2 text-foreground/80 hover:text-primary transition-colors font-medium px-4 py-2 hover:bg-accent rounded-md"
                              onClick={() => setIsMobileMenuOpen(false)}
                          >
                            <Heart className="h-4 w-4" />
                            Wishlist
                          </Link>
                        </div>

                        {/* Cart Summary in Mobile Menu */}
                        {itemCount > 0 && (
                            <div className="px-4 py-3 bg-primary/5 rounded-lg mx-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold">Cart Summary</span>
                                <span className="text-xs text-muted-foreground">{itemCount} items</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-lg font-bold text-primary">₹{total.toFixed(2)}</span>
                                <Button
                                    size="sm"
                                    onClick={() => {
                                      toggleCart();
                                      setIsMobileMenuOpen(false);
                                    }}
                                >
                                  View Cart
                                </Button>
                              </div>
                            </div>
                        )}
                      </>
                  )}
                </div>
              </div>
          )}
        </div>
      </nav>
  );
};

export default Navbar;