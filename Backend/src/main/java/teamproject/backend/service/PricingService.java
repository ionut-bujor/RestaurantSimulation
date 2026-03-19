package teamproject.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Service;

/**
 * Provides pricing calculations for manager margin analysis.
 */
@Service
public class PricingService {

  private static final BigDecimal PERCENT = BigDecimal.valueOf(100);
  private static final BigDecimal TARGET_MARGIN = BigDecimal.valueOf(60);
  private static final BigDecimal MIN_PRICE_FACTOR = BigDecimal.valueOf(0.4);

  /**
   * Calculates profit margin percentage using
   * ((sellingPrice - costPrice) / sellingPrice) * 100.
   *
   * @param sellingPrice the selling price of the menu item
   * @param costPrice the internal cost price of the menu item
   * @return the profit margin percentage
   */
  public BigDecimal calculateMarginPercent(BigDecimal sellingPrice, BigDecimal costPrice) {

    if (sellingPrice == null || costPrice == null || sellingPrice.compareTo(BigDecimal.ZERO) <= 0) {
      return BigDecimal.ZERO;
    }

    BigDecimal profit = sellingPrice.subtract(costPrice);
    return profit.divide(sellingPrice, 4, RoundingMode.HALF_UP).multiply(PERCENT);
  }

  /**
   * Checks whether the calculated margin is below the required target.
   *
   * @param marginPercent the calculated margin percentage
   * @return true if the margin is below the target threshold
   */
  public boolean isBelowTarget(BigDecimal marginPercent) {
    return marginPercent.compareTo(TARGET_MARGIN) < 0;
  }

  /**
   * Calculates the minimum selling price required to meet a 60% margin.
   *
   * @param costPrice the internal cost price of the menu item
   * @return the minimum selling price required for the target margin
   */
  public BigDecimal calculateMinimumPriceForTarget(BigDecimal costPrice) {

    if (costPrice == null) {
      return BigDecimal.ZERO;
    }

    return costPrice.divide(MIN_PRICE_FACTOR, 2, RoundingMode.HALF_UP);
  }

  /**
   * Calculates the absolute profit amount for a menu item.
   *
   * @param sellingPrice the selling price of the menu item
   * @param costPrice the internal cost price of the menu item
   * @return the profit amount
   */
  public BigDecimal calculateProfit(BigDecimal sellingPrice, BigDecimal costPrice) {
    if (sellingPrice == null || costPrice == null) {
      return BigDecimal.ZERO;
    }
    return sellingPrice.subtract(costPrice);
  }
}