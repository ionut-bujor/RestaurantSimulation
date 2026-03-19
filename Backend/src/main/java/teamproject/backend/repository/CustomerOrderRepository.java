package teamproject.backend.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.User;

/**
 * This is the repository that stores each customer order.
 */
public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {
  List<CustomerOrder> findByUserId(Long userId);

  List<CustomerOrder> findByTableNumber(int tableNumber);

  List<CustomerOrder> findByTableNumberAndStatus(int tableNumber, OrderStatus status);

  @Query("SELECT o FROM CustomerOrder o WHERE o.waiter IS NULL")
  List<CustomerOrder> findUnassignedOrders();

  @Query("SELECT o FROM CustomerOrder o WHERE o.waiter = :waiter")
  List<CustomerOrder> findOrdersByWaiter(@Param("waiter") User waiter);
}
