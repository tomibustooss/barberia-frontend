import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import BarbersPage from './pages/BarbersPage.jsx';
import BranchesPage from './pages/BranchesPage.jsx';
import PromotionsPage from './pages/PromotionsPage.jsx';
import BookingPage from './pages/BookingPage.jsx';
import ClientAreaPage from './pages/ClientAreaPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="app-shell">
          <Navbar />
          <main>
            <Routes>
              {/* Rutas públicas */}
              <Route path="/" element={<HomePage />} />
              <Route path="/servicios" element={<ServicesPage />} />
              <Route path="/barberos" element={<BarbersPage />} />
              <Route path="/sucursales" element={<BranchesPage />} />
              <Route path="/promociones" element={<PromotionsPage />} />
              <Route path="/agendamiento" element={<BookingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/registro" element={<RegisterPage />} />

              {/* Rutas protegidas: requieren autenticación */}
              <Route
                path="/clientes"
                element={
                  <PrivateRoute>
                    <ClientAreaPage />
                  </PrivateRoute>
                }
              />

              {/* Ruta de administración: solo ADMIN */}
              <Route
                path="/administracion"
                element={
                  <PrivateRoute adminOnly>
                    <AdminPage />
                  </PrivateRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
