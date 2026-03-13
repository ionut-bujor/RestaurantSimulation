package teamproject.backend.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderStatus;

/**
 * This is the repository that stores each customer order.
 */
public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {
  List<CustomerOrder> findByUserId(Long userId);

  List<CustomerOrder> findByTableNumber(int tableNumber);

  List<CustomerOrder> findByTableNumberAndStatus(int tableNumber, OrderStatus status);

  CustomerOrder delete(Optional<CustomerOrder> byId);
}
