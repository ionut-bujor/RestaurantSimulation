package teamproject.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import teamproject.backend.dto.CreateOrderRequest;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.dto.MenuItemDTO;
import teamproject.backend.model.Role;
import teamproject.backend.security.RequireRole;
import teamproject.backend.service.OrderService;

/**
 * This class handles POST requests.
 */
@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

  private final OrderService orderService;

  /**
   * This is the constructor for the controller.
   *
   * @param orderService This uses the Order Service class.
   */
  public OrderController(OrderService orderService) {
    this.orderService = orderService;
  }

  /**
   * This gets the order based on their id.
   *
   * @param id this is the given id.
   * @return this returns the order in JSON.
   */
  @GetMapping("/{id}")
  public ResponseEntity<CustomerOrderDTO> getOrder(@PathVariable Long id) {
    CustomerOrderDTO order = orderService.getOrderById(id);
    return ResponseEntity.ok(order);
  }

  /**
   * This gets all orders.
   *
   * @return all orders.
   */
  @GetMapping("/allOrders")
  public ResponseEntity<List<CustomerOrderDTO>> getAllOrders() {
    List<CustomerOrderDTO> orders = orderService.getAllOrders();
    return ResponseEntity.ok(orders);
  }

  /**
   * This allows customers to create an order.
   *
   * @param request This is used to get the customer's table number and id.
   * @return This returns the created order.
   */
  @PostMapping
  @RequireRole({Role.CUSTOMER})
  public ResponseEntity<CustomerOrderDTO> createOrder(@RequestBody CreateOrderRequest body,
      HttpServletRequest request) {

    HttpSession session = request.getSession(false);
    CustomerOrderDTO createdOrder = orderService.createOrder(body, session);
    return ResponseEntity.ok(createdOrder);
  }

  /**
   * This endpoint allows customers to add items to their order.
   *
   * @param orderId The id associated with the order.
   * @param itemDto The itemDTO that controls the item being added.
   * @param request Used to identify the logged-in user via session.
   * @return The order gets returned with updated quantities.
   */
  @PostMapping("/{orderId}/items")
  public ResponseEntity<CustomerOrderDTO> addItemsToOrder(@PathVariable Long orderId,
      @RequestBody MenuItemDTO itemDto,
      HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    CustomerOrderDTO updatedOrder =
        orderService.addItemToOrder(orderId, itemDto.getId(), itemDto.getQuantity(), session);
    return ResponseEntity.ok(updatedOrder);
  }

  /**
   * This endpoint allows customers to remove an item from their order.
   *
   * @param orderId The id associated with the order.
   * @param itemId The id of the menu item to remove from the order.
   * @param request Used to identify the logged-in user via session.
   * @return The order gets returned with updated items.
   */
  @DeleteMapping("/{orderId}/items/{itemId}")
  public ResponseEntity<CustomerOrderDTO> removeItemFromOrder(@PathVariable Long orderId,
      @PathVariable Long itemId,
      HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    CustomerOrderDTO updatedOrder =
        orderService.removeItemFromOrder(orderId, itemId, session);
    return ResponseEntity.ok(updatedOrder);
  }

  /**
   * Handles DELETE request to cancel an order by its ID.
   * Only the owner of the order can cancel it, and only if its status is PLACED.
   * If the order is already being prepared, a 409 CONFLICT is returned.
   *
   * @param orderId the ID of the order to cancel.
   * @param request the HTTP request used to retrieve the current session.
   * @return HTTP 200 with the cancelled order as a DTO if successful.
   */

  @DeleteMapping("/{orderId}")
  public ResponseEntity<CustomerOrderDTO> cancelOrder(@PathVariable Long orderId,
      HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    return ResponseEntity.ok(orderService.cancelOrder(orderId, session));
  }
}
