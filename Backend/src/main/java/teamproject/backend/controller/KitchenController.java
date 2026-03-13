package teamproject.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.Role;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.security.RequireRole;
import teamproject.backend.service.OrderService;

/**
 * This is the controller for the kitchen dashboard.
 */
@RestController
@RequestMapping("/api/v1/kitchenDashboard")
public class KitchenController {

  private final CustomerOrderRepository customerOrderRepository;
  private final OrderService orderService;

  public KitchenController(CustomerOrderRepository customerOrderRepository,
      OrderService orderService) {
    this.customerOrderRepository = customerOrderRepository;
    this.orderService = orderService;
  }

  

  /**
   * Change an order from PREPARING to READY.
   */
  @PostMapping("/readyOrder/{id}")
  @RequireRole({Role.KITCHEN})
  public ResponseEntity<CustomerOrderDTO> readyOrder(@PathVariable Long id) {
    CustomerOrder order = customerOrderRepository.findById(id)
        .orElseThrow(() -> new RuntimeException("Order not found"));

    order.setStatus(OrderStatus.READY);
    customerOrderRepository.save(order);

    return ResponseEntity.ok(orderService.getOrderById(id));
  }
}