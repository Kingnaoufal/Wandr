import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Onboarding from './pages/Onboarding';
import Discovery from './pages/Discovery';
import CreateProposal from './pages/CreateProposal';
import CreateReview from './pages/CreateReview';
import ProposalDetail from './pages/ProposalDetail';
import ReviewDetail from './pages/ReviewDetail';
import Community from './pages/Community';
import Profile from './pages/Profile';
import MyProposals from './pages/MyProposals';
import MyBookings from './pages/MyBookings';
import Navbar from './components/Navbar';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  return user ? children : <Navigate to="/" replace />;
}

function OnboardingRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/" replace />;
  if (user.isOnboardingComplete) return <Navigate to="/discover" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/" element={user ? <Navigate to="/discover" /> : <LandingPage />} />
        <Route path="/onboarding" element={<OnboardingRoute><Onboarding /></OnboardingRoute>} />
        <Route path="/discover" element={<PrivateRoute><Discovery /></PrivateRoute>} />
        <Route path="/proposals/create" element={<PrivateRoute><CreateProposal /></PrivateRoute>} />
        <Route path="/proposals/edit/:id" element={<PrivateRoute><CreateProposal /></PrivateRoute>} />
        <Route path="/proposals/:id" element={<PrivateRoute><ProposalDetail /></PrivateRoute>} />
        <Route path="/reviews/create" element={<PrivateRoute><CreateReview /></PrivateRoute>} />
        <Route path="/reviews/:id" element={<PrivateRoute><ReviewDetail /></PrivateRoute>} />
        <Route path="/community/:id" element={<PrivateRoute><Community /></PrivateRoute>} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/my-proposals" element={<PrivateRoute><MyProposals /></PrivateRoute>} />
        <Route path="/my-bookings" element={<PrivateRoute><MyBookings /></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
