import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Menu from './pages/Menu'
import Auth from './pages/Auth'
import Register from './pages/Register'
import CustomerDashboard from './pages/CustomerDashboard'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import WaiterDashboard from './pages/WaiterDashboard'
import KitchenDashboard from './pages/KitchenDashboard'
import StripeSuccess from './pages/StripeSuccess'
import StripeCancel from './pages/StripeCancel'
import { useAuth } from './context/AuthContext'
import StripeSuccess from './pages/StripeSuccess'
import StripeCancel from './pages/StripeCancel'

const App: React.FC = () => {
  const { isWaiter, isKitchen } = useAuth();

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
            ) : (
              <CustomerDashboard />
            )
          }
        />
        <Route path='/kitchen-dashboard' element={<KitchenDashboard />} />
        <Route path='/' element={<Menu />}/>
        <Route path='/portal' element={<Auth />}/>
        <Route path='/register' element={<Register />}/>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/dashboard" element={<CustomerDashboard />} />
        <Route path="/success" element={<StripeSuccess />} />
        <Route path ="/cancel" element = {<StripeCancel/>} />

      </Routes>
    </Router>
  );
};

export default App;
