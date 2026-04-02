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
import teamproject.backend.dto.UserDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.User;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.repository.ItemGroupRepository;
import teamproject.backend.repository.MenuItemRepository;
import teamproject.backend.repository.UserRepository;
import teamproject.backend.service.CustomerDashboardService;
import teamproject.backend.service.OrderMapper;
import teamproject.backend.service.ServiceMenu;

@ExtendWith(MockitoExtension.class)
public class CustomerDashboardServiceTest {

  @Mock
  private MenuItemRepository menuItemRepo;

  @Mock
  private ItemGroupRepository itemGroupRepo;

  @Mock
  private CustomerOrderRepository customerOrderRepo;

  @Mock
  private UserRepository userRepository;

  private CustomerDashboardService customerDashboardService;

  @BeforeEach
  void setUp() {
    customerDashboardService = new CustomerDashboardService(
        menuItemRepo,
        itemGroupRepo,
        customerOrderRepo,
        new OrderMapper(new ServiceMenu(null, null, null)),
        userRepository
    );
  }

  @Test
  void getCurrentOrders_returnsOrdersForLoggedInUser() {
    HttpSession session = new MockHttpSession();
    session.setAttribute("USER_ID", 2L);

    CustomerOrder order = new CustomerOrder(3);
    order.setId(27L);
    when(customerOrderRepo.findByUserId(2L)).thenReturn(Arrays.asList(order));

    var result = customerDashboardService.getCurrentOrders(session);

    assertEquals(1, result.size());
    assertEquals(27L, result.get(0).getId());
  }

  @Test
  void getCurrentOrders_throwsWhenUserNotLoggedIn() {
    assertThrows(ResponseStatusException.class,
        () -> customerDashboardService.getCurrentOrders(null));
  }

  @Test
  void updateUser_updatesAndReturnsDto() {
    User user = new User();
    user.setId(8L);
    user.setEmail("old@example.com");
    user.setFirstName("Old");
    user.setlastName("Name");
    when(userRepository.findById(8L)).thenReturn(Optional.of(user));

    UserDTO update = new UserDTO();
    update.setEmail("new@example.com");
    update.setFirstName("New");
    update.setlastName("Person");
    update.setRole(user.getRole());

    UserDTO result = customerDashboardService.updateUser(8L, update);

    assertEquals("new@example.com", result.getEmail());
    assertEquals("New", result.getFirstName());
    assertEquals("Person", result.getlastName());
  }

  @Test
  void updateUser_throwsWhenUserNotFound() {
    when(userRepository.findById(99L)).thenReturn(Optional.empty());
    assertThrows(ResponseStatusException.class,
        () -> customerDashboardService.updateUser(99L, new UserDTO()));
  }
}
