package teamproject.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.util.Arrays;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.service.KitchenDashboardService;
import teamproject.backend.service.OrderMapper;
import teamproject.backend.service.ServiceMenu;

@ExtendWith(MockitoExtension.class)
public class KitchenDashboardServiceTest {

  @Mock
  private CustomerOrderRepository orderRepository;

  private OrderMapper orderMapper;

  private KitchenDashboardService kitchenDashboardService;

  @BeforeEach
  void setUp() {
    orderMapper = new OrderMapper(new ServiceMenu(null, null, null));
    kitchenDashboardService = new KitchenDashboardService(orderRepository, orderMapper);
  }

  @Test
  void readyOrder_changesStatusToReady() {
    CustomerOrder order = new CustomerOrder(1);
    order.setId(34L);
    order.setStatus(OrderStatus.PREPARING);
    when(orderRepository.findById(34L)).thenReturn(Optional.of(order));
    when(orderRepository.save(order)).thenReturn(order);

    CustomerOrderDTO dto = kitchenDashboardService.readyOrder(34L);

    assertEquals(OrderStatus.READY, dto.getStatus());
  }

  @Test
  void readyOrder_throwsWhenNotPreparing() {
    CustomerOrder order = new CustomerOrder(1);
    order.setId(34L);
    order.setStatus(OrderStatus.PLACED);
    when(orderRepository.findById(34L)).thenReturn(Optional.of(order));

    assertThrows(ResponseStatusException.class, () -> kitchenDashboardService.readyOrder(34L));
  }

  @Test
  void getPreparingOrdersByTable_returnsMatchingOrders() {
    CustomerOrder order = new CustomerOrder(4);
    order.setStatus(OrderStatus.PREPARING);
    when(orderRepository.findByTableNumberAndStatus(4, OrderStatus.PREPARING))
        .thenReturn(Arrays.asList(order));

    var result = kitchenDashboardService.getPreparingOrdersByTable(4);

    assertEquals(1, result.size());
    assertEquals(4, result.get(0).getTableNumber());
  }
}
