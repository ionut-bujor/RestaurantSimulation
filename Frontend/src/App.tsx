import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Menu from './pages/Menu'
import Auth from './pages/Auth'
import Register from './pages/Register'
import CustomerDashboard from './pages/CustomerDashboard'
import WaiterDashboard from './pages/WaiterDashboard'
import KitchenDashboard from './pages/KitchenDashboard'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import StripeSuccess from './pages/StripeSuccess'
import StripeCancel from './pages/StripeCancel'
import Management from './pages/Management'
import UserManagement from './pages/UserManagement'
import RestaurantManagement from './pages/RestaurantManagement'
import { useAuth } from './context/AuthContext'

const App: React.FC = () => {
  const { isWaiter, isKitchen, isManager } = useAuth();

  return (
    <Router>
      <Routes>
        <Route path='/' element={<Menu />} />
        <Route path='/portal' element={<Auth />} />
        <Route path='/register' element={<Register />} />
        <Route path='/checkout' element={<Checkout />} />
        <Route path='/order-confirmation' element={<OrderConfirmation />} />
        <Route path='/success' element={<StripeSuccess />} />
        <Route path='/cancel' element={<StripeCancel />} />
        <Route
          path='/dashboard'
          element={
            isKitchen() ? (
              <KitchenDashboard />
            ) : isWaiter() ? (
              <WaiterDashboard />
            ) : isManager() ? (
              <Navigate to='/management' replace />
            ) : (
              <CustomerDashboard />
            )
          }
        />
        <Route path='/kitchen-dashboard' element={<KitchenDashboard />} />
        <Route path='/waiter-dashboard' element={<WaiterDashboard />} />
        <Route path='/management' element={<Management />} />
        {/* <Route path='/management/restaurant' element={<RestaurantManagement />} /> */}
        <Route path='/management/users' element={<UserManagement />} />
        <Route path='/management/restaurant' element={<RestaurantManagement />} />
      </Routes>
    </Router>
  );
};

export default App;
