package teamproject.backend.service;

import jakarta.servlet.http.HttpSession;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderItem;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.User;
import teamproject.backend.repository.CustomerOrderRepository;

/**
 * This class holds the business logic for the waiter dashboard.
 */
@Service
public class WaiterDashboardService {
  private final CustomerOrderRepository orderRepository;
  private final OrderMapper orderMapper;
  private final ServiceUser userService;

  /**
   * This constructs the waiter dashboard.
   *
   * @param orderRepository this holds every order that has been stored.
   * @param orderMapper this maps order objects to orderDTOs.
   */
  public WaiterDashboardService(CustomerOrderRepository orderRepository, OrderMapper orderMapper,
      ServiceUser userService) {
    this.orderRepository = orderRepository;
    this.orderMapper = orderMapper;
    this.userService = userService;
  }

  /**
   * This method fetches orders by their table.
   *
   * @param tableNumber the table we are getting orders for.
   * @return a list of orders by their table.
   */
  @Transactional(readOnly = true)
  public List<CustomerOrderDTO> getOrderByTable(int tableNumber) {
    return orderRepository.findByTableNumber(tableNumber).stream().map(orderMapper::orderToDto)
        .collect(Collectors.toList());
  }

  /**
   * This is the business logic where the order status changes to preparing.
   *
   * @param id The id we will confirm orders for.
   * @return A list of orders with their orders confirmed.
   */
  @Transactional
  public CustomerOrderDTO confirmOrder(Long id) {
    CustomerOrder order = orderRepository.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
            "The Order number: " + id + " cannot be found."));
    if (order.getStatus() != OrderStatus.PLACED) {
      throw new ResponseStatusException(HttpStatus.CONFLICT,
          "Order " + id + " has already been confirmed.");
    }
    order.setStatus(OrderStatus.PREPARING);
    CustomerOrder confirmedOrder = orderRepository.save(order);
    return orderMapper.orderToDto(confirmedOrder);
  }

  /**
   * This updates the quantity of an order, removing it if it is equal to or below zero.
   *
   * @param orderId The id of the order we are editing.
   * @param menuItemId The id of the item we are editing.
   * @param quantityDelta The amount we are changing the quantity by.
   * @return The updated customerOrderDTO.
   */
  @Transactional
  public CustomerOrderDTO updateOrder(Long orderId, Long menuItemId, int quantityDelta) {
    CustomerOrder order = orderRepository.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
            "The Order number: " + orderId + " cannot be found."));
    if (order.getStatus() != OrderStatus.PLACED) {
      throw new ResponseStatusException(HttpStatus.CONFLICT,
          "You cannot make edits to this order.");
    }
    OrderItem target =
        order.getItems().stream().filter(oi -> oi.getMenuItem().getId().equals(menuItemId))
            .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                "Menu Item: " + menuItemId + " not found in order."));
    int newQty = target.getQuantity() + quantityDelta;
    if (newQty > 0) {
      target.setQuantity(newQty);
    } else {
      order.getItems().remove(target);
    }
    CustomerOrder saved = orderRepository.save(order);
    return orderMapper.orderToDto(saved);
  }

  /**
   * This changes an order status to delivered.
   *
   * @param id The id of the order.
   * @return The order with a delivered status.
   */
  @Transactional
  public CustomerOrderDTO deliverOrder(Long id) {
    CustomerOrder order = orderRepository.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
            "The Order number: " + id + " cannot be found."));
    if (order.getStatus() != OrderStatus.READY) {
      throw new ResponseStatusException(HttpStatus.CONFLICT,
          "Order " + id + " is not ready for delivery.");
    }
    order.setStatus(OrderStatus.DELIVERED);
    CustomerOrder delivered = orderRepository.save(order);
    return orderMapper.orderToDto(delivered);
  }

  /**
   * This cancels an order only if its Enum is PLACED.
   *
   * @param id The id of the order.
   */
  @Transactional
  public void cancelOrder(Long id) {
    CustomerOrder order = orderRepository.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
            "The Order number: " + id + " cannot be found."));
    if (order.getStatus() != OrderStatus.PLACED) {
      throw new ResponseStatusException(HttpStatus.CONFLICT,
          "Order " + id + " can no longer be cancelled.");
    }
    orderRepository.delete(order);
  }

  /**
   * This returns a list of orders that have not been assigned to a waiter.
   *
   * @return A list of unassigned orders as DTOs.
   */
  @Transactional(readOnly = true)
  public List<CustomerOrderDTO> getUnassignedTables() {
    return orderRepository.findUnassignedOrders().stream().map(orderMapper::orderToDto)
        .collect(Collectors.toList());
  }

  /**
   * This assigns an order to the currently logged in waiter.
   *
   * @param orderId The id of the order to assign.
   * @param session The current HTTP session.
   */
  @Transactional
  public void assignOrder(Long orderId, HttpSession session) {
    CustomerOrder order = orderRepository.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
            "The Order number: " + orderId + " cannot be found."));
    order.setWaiter(userService.getCurrentUser(session));
    orderRepository.save(order);
  }

  /**
   * This returns all orders assigned to the currently logged in waiter.
   *
   * @param session The current HTTP session.
   * @return A list of orders assigned to the current waiter.
   */
  @Transactional(readOnly = true)
  public List<CustomerOrderDTO> getMyTables(HttpSession session) {
    User waiter = userService.getCurrentUser(session);
    return orderRepository.findOrdersByWaiter(waiter).stream().map(orderMapper::orderToDto)
        .collect(Collectors.toList());
  }


  /**
   * Unassigns the waiter from an order by setting the waiter field to null.
   *
   * @param orderId The id of the order to unassign.
   * @throws ResponseStatusException 404 if the order cannot be found.
   */
  @Transactional
  public void unassignOrder(Long orderId) {
    CustomerOrder order = orderRepository.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
            "The Order number: " + orderId + " cannot be found."));
    order.setWaiter(null);
    orderRepository.save(order);
  }
}
