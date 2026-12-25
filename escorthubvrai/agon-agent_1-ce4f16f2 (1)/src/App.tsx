import { HashRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { handleGoogleRedirect } from './lib/googleAuth';
import Header from './components/Header';
import Footer from './components/Footer';
import Banner from './components/Banner';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Catalogue from './pages/Catalogue';
import PostAd from './pages/PostAd';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Admin from './pages/Admin';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';

handleGoogleRedirect();

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter>
          <div className="flex min-h-screen flex-col bg-ink">
            <Header />
            <Banner />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/catalogue" element={<Catalogue />} />
                <Route path="/poster" element={<PostAd />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/connexion" element={<Login />} />
                <Route path="/inscription" element={<Signup />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireRole="admin">
                      <Admin />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </HashRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
