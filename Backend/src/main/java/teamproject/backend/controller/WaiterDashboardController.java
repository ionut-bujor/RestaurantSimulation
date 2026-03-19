package teamproject.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.dto.UpdateOrderItemDTO;
import teamproject.backend.model.Role;
import teamproject.backend.security.RequireRole;
import teamproject.backend.service.WaiterDashboardService;

/**
 * This class handles REST APIs for the waiter dashboard.
 */
@RestController
@RequestMapping("/api/v1/waiterDashboard")
public class WaiterDashboardController {

  private final WaiterDashboardService waiterDashboardService;

  /**
   * Constructor for the waiter dashboard.
   *
   * @param waiterDashboardService This attaches the service layer for waiterDashboard.
   */
  public WaiterDashboardController(WaiterDashboardService waiterDashboardService) {
    this.waiterDashboardService = waiterDashboardService;
  }

  /**
   * This returns orders based on their table number.
   *
   * @param tableNumber The table number we are using to get orders.
   * @return a response entity containing a list of orders.
   */
  @GetMapping("/table/{tableNumber}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<List<CustomerOrderDTO>> getOrderByTable(@PathVariable int tableNumber) {
    List<CustomerOrderDTO> orders = waiterDashboardService.getOrderByTable(tableNumber);
    return ResponseEntity.ok(orders);
  }

  /**
   * This changes the status of an order to preparing.
   */
  @PostMapping("/confirmOrder/{id}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<CustomerOrderDTO> confirmOrder(@PathVariable Long id) {
    CustomerOrderDTO updated = waiterDashboardService.confirmOrder(id);
    return ResponseEntity.ok(updated);
  }

  /**
   * This updates an order by changing an item's quantity.
   */
  @PostMapping("/orders/{orderId}/items/{menuItemId}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<CustomerOrderDTO> updateOrder(@PathVariable Long orderId,
      @PathVariable Long menuItemId, @RequestBody UpdateOrderItemDTO body) {
    CustomerOrderDTO updated =
        waiterDashboardService.updateOrder(orderId, menuItemId, body.getQuantityDelta());
    return ResponseEntity.ok(updated);
  }

  /**
   * This changes the status of an order to delivered.
   */
  @PostMapping("/deliverOrder/{id}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<CustomerOrderDTO> deliverOrder(@PathVariable Long id) {
    CustomerOrderDTO delivered = waiterDashboardService.deliverOrder(id);
    return ResponseEntity.ok(delivered);
  }

  /**
   * This allows a waiter to cancel an order.
   *
   * @param id The id of the order.
   * @return This doesnt return anything.
   */
  @DeleteMapping("/cancelOrder/{id}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<Void> cancelOrder(@PathVariable Long id) {
    waiterDashboardService.cancelOrder(id);
    return ResponseEntity.noContent().build();
  }

  /**
   * This returns a list of orders that have not been assigned to a waiter.
   *
   * @return A response entity containing a list of unassigned orders.
   */
  @GetMapping("/tables")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<List<CustomerOrderDTO>> getUnassignedTables() {
    List<CustomerOrderDTO> unassignedOrders = waiterDashboardService.getUnassignedTables();
    return ResponseEntity.ok(unassignedOrders);
  }

  /**
   * This assigns an order to the currently logged in waiter.
   *
   * @param orderId The id of the order to assign.
   * @param request The HTTP request containing the session.
   * @return A response entity with no content.
   */
  @PostMapping("/assign/{orderId}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<Void> assignTable(@PathVariable Long orderId, HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    waiterDashboardService.assignOrder(orderId, session);
    return ResponseEntity.ok().build();
  }

  /**
   * This returns all orders assigned to the currently logged in waiter.
   *
   * @param request The HTTP request containing the session.
   * @return A response entity containing a list of orders assigned to the current waiter.
   */
  @GetMapping("/myTables")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<List<CustomerOrderDTO>> getMyTables(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    List<CustomerOrderDTO> myTables = waiterDashboardService.getMyTables(session);
    return ResponseEntity.ok(myTables);
  }

  /*
   * This unassigns an order from the currently logged in waiter.
   */
  @PostMapping("/unassign/{orderId}")
  @RequireRole({Role.MANAGER, Role.WAITER})
  public ResponseEntity<Void> unassignTable(@PathVariable Long orderId) {
    waiterDashboardService.unassignOrder(orderId);
    return ResponseEntity.ok().build();
  }
}
