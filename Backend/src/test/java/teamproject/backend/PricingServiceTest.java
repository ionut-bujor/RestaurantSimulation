package teamproject.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import teamproject.backend.service.PricingService;

public class PricingServiceTest {

  private final PricingService pricingService = new PricingService();

  @Test
  void calculateMarginPercent_returnsCorrectPercentage() {
    BigDecimal result = pricingService.calculateMarginPercent(new BigDecimal("10.00"),
        new BigDecimal("6.00"));

    assertEquals(new BigDecimal("40.0000"), result);
  }

  @Test
  void calculateMarginPercent_returnsZeroForInvalidValues() {
    assertEquals(BigDecimal.ZERO,
        pricingService.calculateMarginPercent(BigDecimal.ZERO, new BigDecimal("3.00")));
    assertEquals(BigDecimal.ZERO,
        pricingService.calculateMarginPercent(null, new BigDecimal("3.00")));
  }

  @Test
  void isBelowTarget_behavesCorrectly() {
    assertTrue(pricingService.isBelowTarget(new BigDecimal("50")));
    assertFalse(pricingService.isBelowTarget(new BigDecimal("60")));
  }

  @Test
  void calculateMinimumPriceForTarget_returnsExpectedPrice() {
    assertEquals(new BigDecimal("25.00"),
        pricingService.calculateMinimumPriceForTarget(new BigDecimal("10.00")));
  }

  @Test
  void calculateProfit_returnsDifferenceOrZero() {
    assertEquals(new BigDecimal("5.00"),
        pricingService.calculateProfit(new BigDecimal("8.00"), new BigDecimal("3.00")));
    assertEquals(BigDecimal.ZERO, pricingService.calculateProfit(null, new BigDecimal("3.00")));
  }
}
