import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import { RouterProvider, useRouter } from '@/context/RouterContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { HomePage } from '@/pages/HomePage';
import { ShopPage } from '@/pages/ShopPage';
import { ProductPage } from '@/pages/ProductPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderConfirmationPage } from '@/pages/OrderConfirmationPage';
import { AdminPage } from '@/pages/AdminPage';
import { LoginPage } from '@/pages/LoginPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { AccountPage } from '@/pages/AccountPage';
import { usePageMeta } from '@/lib/metadata';

function RouteOutlet() {
  const { route } = useRouter();
  usePageMeta(route);

  switch (route.name) {
    case 'home': return <HomePage />;
    case 'shop': return <ShopPage category={route.category} />;
    case 'product': return <ProductPage slug={route.slug} />;
    case 'checkout': return <CheckoutPage />;
    case 'order-confirmation': return <OrderConfirmationPage orderNumber={route.orderNumber} confirmationToken={route.confirmationToken} />;
    case 'admin': return <AdminPage />;
    case 'login': return <LoginPage />;
    case 'reset-password': return <ResetPasswordPage />;
    case 'account': return <AccountPage />;
    default: return <HomePage />;
  }
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <CartProvider>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1"><RouteOutlet /></main>
            <Footer />
            <CartDrawer />
          </div>
        </CartProvider>
      </AuthProvider>
    </RouterProvider>
  );
}
