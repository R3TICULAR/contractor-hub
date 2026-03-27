import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import NotificationToast from './components/NotificationToast';

import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import ContractorProfilePage from './pages/ContractorProfilePage';
import ListingDetailPage from './pages/ListingDetailPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ContractorDashboardPage from './pages/ContractorDashboardPage';
import InquiryThreadPage from './pages/InquiryThreadPage';
import ConsumerProfilePage from './pages/ConsumerProfilePage';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/contractors/:id" element={<ContractorProfilePage />} />
          <Route path="/listings/:id" element={<ListingDetailPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredRole="contractor">
                <ContractorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inquiries"
            element={
              <ProtectedRoute>
                <InquiryThreadPage />
              </ProtectedRoute>
            }
          />
          <Route path="/consumers/:id" element={<ConsumerProfilePage />} />
        </Routes>
        <NotificationToast />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>,
);
