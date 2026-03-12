import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Menu from './pages/Menu'
import Auth from './pages/Auth'
import Register from './pages/Register'
import CustomerDashboard from './pages/CustomerDashboard'
import WaiterDashboard from './pages/WaiterDashboard'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import { useAuth } from './context/AuthContext'
import StripeSuccess from './pages/StripeSuccess'
import StripeCancel from './pages/StripeCancel'

const App: React.FC = () => {
  const { isWaiter } = useAuth();

  return (
    <Router>
      <Routes>
        <Route path='/' element={<Menu />}/>
        <Route path='/portal' element={<Auth />}/>
        <Route path='/register' element={<Register />}/>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/dashboard" element={isWaiter() ? <WaiterDashboard /> : <CustomerDashboard />} />
        <Route path="/waiter-dashboard" element={<WaiterDashboard />} />
        <Route path="/success" element={<StripeSuccess />} />
        <Route path ="/cancel" element = {<StripeCancel/>} />

      </Routes>
    </Router>
  )

};

export default App;
