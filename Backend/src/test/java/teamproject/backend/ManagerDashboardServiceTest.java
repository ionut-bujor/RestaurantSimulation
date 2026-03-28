package teamproject.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Arrays;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import teamproject.backend.dto.ManagerPricingDTO;
import teamproject.backend.model.MenuItem;
import teamproject.backend.repository.MenuItemRepository;
import teamproject.backend.service.ManagerDashboardService;
import teamproject.backend.service.PricingService;

@ExtendWith(MockitoExtension.class)
public class ManagerDashboardServiceTest {

  @Mock
  private MenuItemRepository menuItemRepository;

  @InjectMocks
  private ManagerDashboardService managerDashboardService;

  @BeforeEach
  void setUp() {
    managerDashboardService = new ManagerDashboardService(menuItemRepository, new PricingService());
  }

  @Test
  void getPricingData_returnsPricingDtos() {
    MenuItem item = new MenuItem();
    item.setId(100L);
    item.setName("Tea");
    item.setPrice(new BigDecimal("5.00"));
    item.setCostPrice(new BigDecimal("2.00"));
    when(menuItemRepository.findAll()).thenReturn(Arrays.asList(item));

    var result = managerDashboardService.getPricingData();

    assertEquals(1, result.size());
    ManagerPricingDTO dto = result.get(0);
    assertEquals(100L, dto.getId());
    assertEquals(new BigDecimal("3.00"), dto.getProfitAmount());
    assertEquals(new BigDecimal("60.0000"), dto.getMarginPercentage());
  }
}
