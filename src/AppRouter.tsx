import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Home from './features/centers/pages/Home';
import AppHome from './features/centers/pages/AppHome';
import CenterDetails from './features/centers/pages/CenterDetails';
import BookingPage from './features/bookings/pages/BookingPage';
import MyBookings from './features/bookings/pages/MyBookings';
import Profile from './features/profile/pages/Profile';
import SearchScreen from './features/search/pages/SearchScreen';
import MapScreen from './features/map/pages/MapScreen';
import BusinessDashboard from './features/business/pages/BusinessDashboard';
import ManageServices from './features/business/pages/ManageServices';
import ManageStaff from './features/business/pages/ManageStaff';
import BusinessSettings from './features/business/pages/BusinessSettings';
import PartnerOnboarding from './features/profile/pages/PartnerOnboarding';
import AdminPanel from './features/admin/pages/AdminPanel';
import EditProfile from './features/profile/pages/EditProfile';
import MyVehicles from './features/profile/pages/MyVehicles';
import AddVehicle from './features/profile/pages/AddVehicle';
import FavoritesPage from './features/profile/pages/FavoritesPage';
import VehicleDetails from './features/profile/pages/VehicleDetails';
import NotificationsSettings from './features/profile/pages/NotificationsSettings';
import Support from './features/profile/pages/Support';
import Notifications from './features/notifications/pages/Notifications';
import AuthScreen from './features/auth/pages/AuthScreen';
import SplashScreen from './components/SplashScreen';
import ChatList from './features/chat/pages/ChatList';
import ChatRoom from './features/chat/pages/ChatRoom';
import HeroDemo from './features/centers/pages/HeroDemo';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <SplashScreen />;
  if (!user) return <Navigate to="/auth" />;
  
  return <>{children}</>;
};

const BusinessProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isDemoMode } = useAuth();
  
  if (loading) return <SplashScreen />;
  if (!user && !isDemoMode) return <Navigate to="/auth" />;
  if (false && !isDemoMode && profile?.role !== "business_owner" && profile?.role !== "admin") {
    return <Navigate to="/" />;
  }
  
  return <>{children}</>;
};

const AdminProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isDemoMode } = useAuth();
  
  if (loading) return <SplashScreen />;
  if (!user && !isDemoMode) return <Navigate to="/auth" />;
  if (!isDemoMode && profile?.role !== 'admin') {
    return <Navigate to="/" />;
  }
  
  return <>{children}</>;
};

const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={<AuthScreen />} />
        
        <Route path="/" element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        } />

        <Route path="/app" element={
          <ProtectedRoute>
            <AppHome />
          </ProtectedRoute>
        } />
        
        <Route path="/center/:id" element={
          <ProtectedRoute>
            <CenterDetails />
          </ProtectedRoute>
        } />
        
        <Route path="/book/:centerId" element={
          <ProtectedRoute>
            <BookingPage />
          </ProtectedRoute>
        } />
        
        <Route path="/bookings" element={
          <ProtectedRoute>
            <MyBookings />
          </ProtectedRoute>
        } />
        
        <Route path="/search" element={
          <ProtectedRoute>
            <SearchScreen />
          </ProtectedRoute>
        } />
        
        <Route path="/profile" element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        } />

        <Route path="/map" element={
          <ProtectedRoute>
            <MapScreen />
          </ProtectedRoute>
        } />

        <Route path="/business" element={
          <BusinessProtectedRoute>
            <BusinessDashboard />
          </BusinessProtectedRoute>
        } />
        <Route path="/business/onboarding" element={<ProtectedRoute><PartnerOnboarding /></ProtectedRoute>} />
        <Route path="/admin" element={<AdminProtectedRoute><AdminPanel /></AdminProtectedRoute>} />
        <Route path="/business/services" element={<BusinessProtectedRoute><ManageServices /></BusinessProtectedRoute>} />
        <Route path="/business/staff" element={<BusinessProtectedRoute><ManageStaff /></BusinessProtectedRoute>} />
        <Route path="/business/settings" element={<BusinessProtectedRoute><BusinessSettings /></BusinessProtectedRoute>} />

        {/* Profile Routes */}
        <Route path="/profile/edit" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
        <Route path='/profile/favorites' element={<ProtectedRoute><FavoritesPage /></ProtectedRoute>} />
        <Route path="/profile/vehicles" element={<ProtectedRoute><MyVehicles /></ProtectedRoute>} />
        <Route path="/profile/vehicles/add" element={<ProtectedRoute><AddVehicle /></ProtectedRoute>} />
        <Route path="/profile/vehicles/:id" element={<ProtectedRoute><VehicleDetails /></ProtectedRoute>} />
        <Route path="/profile/notifications" element={<ProtectedRoute><NotificationsSettings /></ProtectedRoute>} />
        <Route path="/profile/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><ChatList /></ProtectedRoute>} />
        <Route path="/chat/:id" element={<ProtectedRoute><ChatRoom /></ProtectedRoute>} />
        <Route path="/hero-demo" element={<HeroDemo />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
