package teamproject.backend.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import teamproject.backend.dto.ManagerPricingDTO;
import teamproject.backend.model.MenuItem;
import teamproject.backend.repository.MenuItemRepository;

/**
 * Provides manager dashboard pricing data for menu items.
 */
@Service
public class ManagerDashboardService {

  private final MenuItemRepository menuItemRepository;
  private final PricingService pricingService;

  public ManagerDashboardService(MenuItemRepository menuItemRepository,
      PricingService pricingService) {
    this.menuItemRepository = menuItemRepository;
    this.pricingService = pricingService;
  }

  /**
   * Builds pricing analysis data for all menu items.
   *
   * @return a list of pricing analysis DTOs
   */
  public List<ManagerPricingDTO> getPricingData() {
    List<MenuItem> menuItems = menuItemRepository.findAll();
    List<ManagerPricingDTO> pricingData = new ArrayList<>();

    for (MenuItem item : menuItems) {
      pricingData.add(mapToPricingDto(item));
    }

    return pricingData;
  }

  private ManagerPricingDTO mapToPricingDto(MenuItem item) {
    BigDecimal sellingPrice = item.getPrice();
    BigDecimal costPrice = item.getCostPrice();
    BigDecimal marginPercentage = pricingService.calculateMarginPercent(sellingPrice, costPrice);

    ManagerPricingDTO dto = new ManagerPricingDTO();
    dto.setId(item.getId());
    dto.setItemName(item.getName());
    dto.setSellingPrice(sellingPrice);
    dto.setCostPrice(costPrice);
    dto.setProfitAmount(pricingService.calculateProfit(sellingPrice, costPrice));
    dto.setMarginPercentage(marginPercentage);
    dto.setBelow60(pricingService.isBelowTarget(marginPercentage));
    dto.setSuggestedMinimumPrice(pricingService.calculateMinimumPriceForTarget(costPrice));

    return dto;
  }
}