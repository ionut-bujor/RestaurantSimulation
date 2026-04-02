package teamproject.backend;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import org.mockito.Mock;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpSession;
import teamproject.backend.dto.CreateOrderRequest;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.dto.OrderItemRequest;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.ItemGroup;
import teamproject.backend.model.MenuItem;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.User;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.repository.MenuItemRepository;
import teamproject.backend.repository.UserRepository;
import teamproject.backend.service.OrderMapper;
import teamproject.backend.service.OrderService;
import teamproject.backend.service.ServiceMenu;

@ExtendWith(MockitoExtension.class)
public class OrderServiceTest {

  @Mock
  private CustomerOrderRepository orderRepository;

  @Mock
  private MenuItemRepository menuItemRepository;

  @Mock
  private UserRepository userRepository;

  private OrderService orderService;

  @BeforeEach
  void setUp() {
    orderService = new OrderService(orderRepository, new OrderMapper(new ServiceMenu(null, null, null)),
        menuItemRepository, userRepository);
  }

  @Test
  void createOrder_savesOrderWhenSessionValid() {
    HttpSession session = new MockHttpSession();
    session.setAttribute("USER_ID", 42L);
    User user = new User();
    user.setId(42L);
    when(userRepository.findById(42L)).thenReturn(Optional.of(user));

    MenuItem menuItem = new MenuItem();
    menuItem.setId(55L);
    menuItem.setName("Coffee");
    menuItem.setPrice(new java.math.BigDecimal("2.50"));
    ItemGroup group = new ItemGroup();
    group.setName("Beverage");
    menuItem.setItemGroup(group);
    when(menuItemRepository.findById(55L)).thenReturn(Optional.of(menuItem));

    CreateOrderRequest request = new CreateOrderRequest();
    OrderItemRequest itemRequest = new OrderItemRequest();
    itemRequest.setID(55L);
    itemRequest.setQuantity(2);
    request.setItems(java.util.List.of(itemRequest));
    request.setTableNumber(12);

    when(orderRepository.save(any(CustomerOrder.class)))
        .thenAnswer(invocation -> invocation.getArgument(0));

    CustomerOrderDTO dto = orderService.createOrder(request, session);

    assertEquals(12, dto.getTableNumber());
    assertEquals(OrderStatus.PLACED, dto.getStatus());
  }

  @Test
  void createOrder_throwsWhenSessionMissing() {
    CreateOrderRequest request = new CreateOrderRequest();
    request.setTableNumber(1);
    assertThrows(ResponseStatusException.class, () -> orderService.createOrder(request, null));
  }

  @Test
  void addItemToOrder_throwsWhenOrderNotOwned() {
    HttpSession session = new MockHttpSession();
    session.setAttribute("USER_ID", 42L);
    User owner = new User();
    owner.setId(20L);
    CustomerOrder order = new CustomerOrder(3);
    order.setId(99L);
    order.setUser(owner);
    order.setStatus(OrderStatus.PLACED);
    when(orderRepository.findById(99L)).thenReturn(Optional.of(order));

    MenuItem menuItem = new MenuItem();
    menuItem.setId(5L);

    assertThrows(ResponseStatusException.class,
        () -> orderService.addItemToOrder(99L, 5L, 1, session));
  }

  @Test
  void removeItemFromOrder_throwsWhenOrderBecomesEmpty() {
    HttpSession session = new MockHttpSession();
    session.setAttribute("USER_ID", 42L);
    User user = new User();
    user.setId(42L);

    MenuItem item = new MenuItem();
    item.setId(5L);
    item.setName("Soup");
    item.setPrice(new java.math.BigDecimal("3.00"));

    CustomerOrder order = new CustomerOrder(7);
    order.setId(22L);
    order.setStatus(OrderStatus.PLACED);
    order.setUser(user);
    order.addItem(item, 1);

    when(orderRepository.findById(22L)).thenReturn(Optional.of(order));

    assertThrows(ResponseStatusException.class,
        () -> orderService.removeItemFromOrder(22L, 5L, session));
  }
}
