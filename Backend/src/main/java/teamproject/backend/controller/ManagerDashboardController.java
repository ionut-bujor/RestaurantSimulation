package teamproject.backend.controller;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import teamproject.backend.dto.ManagerPricingDTO;
import teamproject.backend.model.Role;
import teamproject.backend.security.RequireRole;
import teamproject.backend.service.ManagerDashboardService;

/**
 * Exposes manager dashboard endpoints for pricing analysis.
 */
@RestController
@RequestMapping("/api/v1/manager-dashboard")
public class ManagerDashboardController {

  private final ManagerDashboardService managerDashboardService;

  public ManagerDashboardController(ManagerDashboardService managerDashboardService) {
    this.managerDashboardService = managerDashboardService;
  }

  @RequireRole({Role.MANAGER})
  @GetMapping("/pricing")
  public ResponseEntity<List<ManagerPricingDTO>> getPricingData() {
    return ResponseEntity.ok(managerDashboardService.getPricingData());
  }
}