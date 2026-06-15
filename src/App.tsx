import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import TryOn from './pages/TryOn'
import About from './pages/About'
import Checkout from './pages/Checkout'
import AuthPage from './pages/AuthPage'
import { ForgotPassword, ResetPassword, VerifyEmail } from './pages/PasswordFlows'
import Account from './pages/Account'
import Sidebar from './components/Sidebar'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import CartSidebar from './components/CartSidebar'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <div className="min-h-screen flex flex-col font-sans bg-background text-foreground selection:bg-accent selection:text-black">
          <Navbar />
          <Sidebar />
          <CartSidebar />

          {/* Layout wrapper shifting content to the right on desktop to fit the fixed sidebar */}
          <div className="flex-grow lg:pl-64 flex flex-col min-h-screen">
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/try-on" element={<TryOn />} />
                <Route path="/about" element={<About />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <Account />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </main>
            <Footer />
          </div>
        </div>
      </CartProvider>
    </AuthProvider>
  )
}

export default App
