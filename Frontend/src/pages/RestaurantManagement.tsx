import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ManagementHeader from '../components/ManagementHeader';

const RestaurantManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <main>
      <ManagementHeader />
      
    </main>
  );
};

export default RestaurantManagement;