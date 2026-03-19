package teamproject.backend.dto;

import java.math.BigDecimal;

public class ManagerPricingDTO {
  private Long id;
  private String itemName;
  private BigDecimal sellingPrice;
  private BigDecimal costPrice;
  private BigDecimal profitAmount;
  private BigDecimal marginPercentage;
  private boolean below60;
  private BigDecimal suggestedMinimumPrice;

  public Long getId() {
    return id;
  }

  public void setId(Long id) {
    this.id = id;
  }

  public String getItemName() {
    return itemName;
  }

  public void setItemName(String itemName) {
    this.itemName = itemName;
  }

  public BigDecimal getSellingPrice() {
    return sellingPrice;
  }

  public void setSellingPrice(BigDecimal sellingPrice) {
    this.sellingPrice = sellingPrice;
  }

  public BigDecimal getCostPrice() {
    return costPrice;
  }

  public void setCostPrice(BigDecimal costPrice) {
    this.costPrice = costPrice;
  }

  public BigDecimal getProfitAmount() {
    return profitAmount;
  }

  public void setProfitAmount(BigDecimal profitAmount) {
    this.profitAmount = profitAmount;
  }

  public BigDecimal getMarginPercentage() {
    return marginPercentage;
  }

  public void setMarginPercentage(BigDecimal marginPercentage) {
    this.marginPercentage = marginPercentage;
  }

  public boolean isBelow60() {
    return below60;
  }

  public void setBelow60(boolean below60) {
    this.below60 = below60;
  }

  public BigDecimal getSuggestedMinimumPrice() {
    return suggestedMinimumPrice;
  }

  public void setSuggestedMinimumPrice(BigDecimal suggestedMinimumPrice) {
    this.suggestedMinimumPrice = suggestedMinimumPrice;
  }
}