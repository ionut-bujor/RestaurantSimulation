package teamproject.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Service;

@Service
public class PricingService {

  private static final BigDecimal PERCENT = BigDecimal.valueOf(100);
  private static final BigDecimal TARGET_MARGIN = BigDecimal.valueOf(60);
  private static final BigDecimal MIN_PRICE_FACTOR = BigDecimal.valueOf(0.4);


  public BigDecimal calculateMarginPercent(BigDecimal sellingPrice, BigDecimal costPrice) {

    if (sellingPrice == null || costPrice == null ||
        sellingPrice.compareTo(BigDecimal.ZERO) <= 0) {
      return BigDecimal.ZERO;
    }

    BigDecimal profit = sellingPrice.subtract(costPrice);
    
    // returns the margin %, which is doing ((selling - cost) / selling) * 100
    return profit.divide(sellingPrice, 4, RoundingMode.HALF_UP).multiply(PERCENT);
  }

  // true if margin < 60%. Use for manager dashboard.
  public boolean isBelowTarget(BigDecimal marginPercent) {
    return marginPercent.compareTo(TARGET_MARGIN) < 0;
  }

  // Calculates the minimum price needed to for 60% margin. Just price >= cost / 0.4
  public BigDecimal calculateMinimumPriceForTarget(BigDecimal costPrice) {

    if (costPrice == null) {
      return BigDecimal.ZERO;
    }

    return costPrice.divide(MIN_PRICE_FACTOR, 2, RoundingMode.HALF_UP);
  }

  public BigDecimal calculateProfit(BigDecimal sellingPrice, BigDecimal costPrice) {
    if (sellingPrice == null || costPrice == null) {
      return BigDecimal.ZERO;
    }
    return sellingPrice.subtract(costPrice);
  }
}