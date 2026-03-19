package teamproject.backend.service;

import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.dto.UserDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.User;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.repository.ItemGroupRepository;
import teamproject.backend.repository.MenuItemRepository;
import teamproject.backend.repository.UserRepository;

/**
 * Service class used to handle business logic for customer dashboard.
 */
@Service
public class CustomerDashboardService {

  private final MenuItemRepository menuItemRepo;
  private final ItemGroupRepository itemGroupRepo;
  private final CustomerOrderRepository customerOrderRepo;
  private final OrderMapper orderMapper;
  private final UserRepository userRepository;

  /**
   * Constructor used to inject the repositories.
   *
   * @param menuItemRepo menu item repo
   * @param itemGroupRepo item group repo
   * @param customerOrderRepo customer order repo
   * @param mapper order mapper used to convert order to dto
   * @param userRepository user repository
   */
  public CustomerDashboardService(MenuItemRepository menuItemRepo,
      ItemGroupRepository itemGroupRepo, CustomerOrderRepository customerOrderRepo,
      OrderMapper mapper, UserRepository userRepository) {
    this.menuItemRepo = menuItemRepo;
    this.itemGroupRepo = itemGroupRepo;
    this.customerOrderRepo = customerOrderRepo;
    this.orderMapper = mapper;
    this.userRepository = userRepository;
  }

  /**
   * Used to retrieve current orders (!paid and !delivered).
   * It returns the ones related to the user that is logged in.
   *
   * @param session session used to determine user logged in
   * @return all the orders related to the user
   */
  public List<CustomerOrderDTO> getCurrentOrders(HttpSession session) {
    if (session == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not logged in");
    }

    Long id = (Long) session.getAttribute("USER_ID");

    if (id == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User ID not found");
    }

    List<CustomerOrder> matchingOrders = customerOrderRepo.findByUserId(id);

    return matchingOrders.stream()
        .map(orderMapper::orderToDto)
        .toList();
  }

  /**
   * Updates a user's details.
   *
   * @param user_id the id of the user to update
   * @param userDTO the new user details
   * @return the updated user as a DTO
   */
  public UserDTO updateUser(Long user_id, UserDTO userDTO) {
    User user = userRepository.findById(user_id)
        .orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND, "User not found"));

    user.setFirstName(userDTO.getFirstName());
    user.setlastName(userDTO.getlastName());
    user.setEmail(userDTO.getEmail());
    user.setRole(userDTO.getRole());
    userRepository.save(user);

    UserDTO dto = new UserDTO();
    dto.setId(user.getId());
    dto.setFirstName(user.getFirstName());
    dto.setlastName(user.getlastName());
    dto.setEmail(user.getEmail());
    dto.setRole(user.getRole());
    return dto;
  }
}