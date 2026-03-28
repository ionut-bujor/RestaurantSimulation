package teamproject.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.stripe.param.checkout.SessionCreateParams;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.MenuItem;
import teamproject.backend.model.OrderItem;
import teamproject.backend.repository.CustomerOrderRepository;
import teamproject.backend.service.StripeService;

@ExtendWith(MockitoExtension.class)
public class StripeServiceTest {

  @Mock
  private CustomerOrderRepository customerOrderRepository;

  private StripeService stripeService;

  @BeforeEach
  void setUp() {
    stripeService = new StripeService(customerOrderRepository);
  }

  @Test
  void convertPriceIntoFormat_returnsCents() {
    assertEquals(12345L, stripeService.convertPriceIntoFormat(new BigDecimal("123.45")));
  }

  @Test
  void validateOrderItems_throwsWhenNameMissing() {
    CustomerOrder order = new CustomerOrder(1);
    MenuItem menuItem = new MenuItem();
    menuItem.setPrice(new BigDecimal("5.00"));
    OrderItem item = new OrderItem(order, menuItem, 1);
    assertThrows(Exception.class, () -> stripeService.validateOrderItems(item));
  }

  @Test
  void validateOrderItems_throwsWhenNegativeQuantity() {
    CustomerOrder order = new CustomerOrder(1);
    MenuItem menuItem = new MenuItem();
    menuItem.setPrice(new BigDecimal("5.00"));
    menuItem.setName("Pasta");
    OrderItem item = new OrderItem(order, menuItem, 0);
    assertThrows(Exception.class, () -> stripeService.validateOrderItems(item));
  }

  @Test
  void createResponseRedirect_includesOrderIdAndUrls() {
    SessionCreateParams.Builder builder = stripeService.createResponseRedirect(12L);
    SessionCreateParams params = builder.build();

    assertEquals("http://localhost:5173/success?session_id={CHECKOUT_SESSION_ID}",
        params.getSuccessUrl());
    assertEquals("http://localhost:5173/cancel", params.getCancelUrl());
    assertEquals("12", params.getMetadata().get("orderId"));
  }

  @Test
  void populateBuilderObject_addsLineItems() {
    CustomerOrder order = new CustomerOrder(4);
    MenuItem menuItem = new MenuItem();
    menuItem.setPrice(new BigDecimal("3.50"));
    menuItem.setName("Juice");
    OrderItem item = new OrderItem(order, menuItem, 2);
    order.getItems().add(item);
    SessionCreateParams.Builder builder = SessionCreateParams.builder().setMode(SessionCreateParams.Mode.PAYMENT)
        .setSuccessUrl("http://localhost:5173/success?session_id={CHECKOUT_SESSION_ID}")
        .setCancelUrl("http://localhost:5173/cancel")
        .putMetadata("orderId", "4");

    stripeService.populateBuilderObject(builder, order);
    SessionCreateParams params = builder.build();

    assertEquals(1, params.getLineItems().size());
    assertEquals(350L, params.getLineItems().get(0).getPriceData().getUnitAmount());
  }
}
