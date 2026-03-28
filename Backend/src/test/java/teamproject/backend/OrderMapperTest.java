package teamproject.backend;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import org.junit.jupiter.api.Test;

import teamproject.backend.dto.CustomerOrderDTO;
import teamproject.backend.model.CustomerOrder;
import teamproject.backend.model.ItemGroup;
import teamproject.backend.model.MenuItem;
import teamproject.backend.model.OrderStatus;
import teamproject.backend.model.User;
import teamproject.backend.service.OrderMapper;
import teamproject.backend.service.ServiceMenu;

public class OrderMapperTest {

  @Test
  void orderToDto_mapsOrderFieldsCorrectly() {
    ServiceMenu serviceMenu = new ServiceMenu(null, null, null);
    OrderMapper orderMapper = new OrderMapper(serviceMenu);

    MenuItem menuItem = new MenuItem();
    menuItem.setId(5L);
    menuItem.setName("Toast");
    menuItem.setPrice(new BigDecimal("4.50"));
    ItemGroup group = new ItemGroup();
    group.setName("Breakfast");
    menuItem.setItemGroup(group);

    CustomerOrder order = new CustomerOrder(7);
    order.setId(11L);
    order.setStatus(OrderStatus.PLACED);
    order.setPaid(false);
    order.setUser(new User());
    order.addItem(menuItem, 2);

    CustomerOrderDTO dto = orderMapper.orderToDto(order);

    assertNotNull(dto);
    assertEquals(7, dto.getTableNumber());
    assertEquals(OrderStatus.PLACED, dto.getStatus());
    assertEquals(new BigDecimal("9.00"), dto.getTotalPrice());
    assertEquals(1, dto.getItems().size());
    assertEquals(2, dto.getItems().get(0).getMenuItemQuantity());
  }
}
