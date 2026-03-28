package teamproject.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import jakarta.servlet.http.HttpSession;
import java.util.Arrays;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.web.server.ResponseStatusException;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderItem;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.MenuItem;
import teamproject.backend.model.User;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.service.OrderMapper;
import teamproject.backend.service.ServiceMenu;
import teamproject.backend.service.ServiceUser;
import teamproject.backend.service.WaiterDashboardService;

@ExtendWith(MockitoExtension.class)
public class WaiterDashboardServiceTest {

  @Mock
  private CustomerOrderRepository orderRepository;

  @Mock
  private ServiceUser userService;

  private WaiterDashboardService waiterDashboardService;

  @BeforeEach
  void setUp() {
    waiterDashboardService = new WaiterDashboardService(orderRepository,
        new OrderMapper(new ServiceMenu(null, null, null)), userService);
  }

  @Test
  void confirmOrder_setsOrderPreparing() {
    CustomerOrder order = new CustomerOrder(2);
    order.setId(45L);
    order.setStatus(OrderStatus.PLACED);
    when(orderRepository.findById(45L)).thenReturn(Optional.of(order));
    when(orderRepository.save(order)).thenReturn(order);

    CustomerOrderDTO result = waiterDashboardService.confirmOrder(45L);

    assertEquals(OrderStatus.PREPARING, result.getStatus());
  }

  @Test
  void confirmOrder_throwsWhenAlreadyConfirmed() {
    CustomerOrder order = new CustomerOrder(2);
    order.setId(45L);
    order.setStatus(OrderStatus.PREPARING);
    when(orderRepository.findById(45L)).thenReturn(Optional.of(order));

    assertThrows(ResponseStatusException.class, () -> waiterDashboardService.confirmOrder(45L));
  }

  @Test
  void updateOrder_removesItemWhenQuantityBecomesZero() {
    MenuItem item = new MenuItem();
    item.setId(58L);
    item.setName("Water");
    item.setPrice(new java.math.BigDecimal("1.00"));

    CustomerOrder order = new CustomerOrder(1);
    order.setId(99L);
    order.setStatus(OrderStatus.PLACED);
    order.addItem(item, 1);
    when(orderRepository.findById(99L)).thenReturn(Optional.of(order));
    when(orderRepository.save(order)).thenReturn(order);

    CustomerOrderDTO result = waiterDashboardService.updateOrder(99L, 58L, -1);

    assertEquals(0, result.getItems().size());
  }

  @Test
  void deliverOrder_setsOrderDelivered() {
    CustomerOrder order = new CustomerOrder(1);
    order.setId(7L);
    order.setStatus(OrderStatus.READY);
    when(orderRepository.findById(7L)).thenReturn(Optional.of(order));
    when(orderRepository.save(order)).thenReturn(order);

    CustomerOrderDTO result = waiterDashboardService.deliverOrder(7L);

    assertEquals(OrderStatus.DELIVERED, result.getStatus());
  }

  @Test
  void getUnassignedTables_returnsUnassignedOrders() {
    CustomerOrder openOrder = new CustomerOrder(1);
    when(orderRepository.findUnassignedOrders()).thenReturn(Arrays.asList(openOrder));

    var result = waiterDashboardService.getUnassignedTables();

    assertEquals(1, result.size());
  }
}