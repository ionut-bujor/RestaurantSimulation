package teamproject.backend;

import java.util.Arrays;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;

import teamproject.backend.model.WaiterCall;
import teamproject.backend.repository.WaiterCallRepository;
import teamproject.backend.service.WaiterCallService;

@ExtendWith(MockitoExtension.class)
public class WaiterCallServiceTest {

  @Mock
  private WaiterCallRepository waiterCallRepository;

  @InjectMocks
  private WaiterCallService waiterCallService;

  @BeforeEach
  void setUp() {
    waiterCallService = new WaiterCallService(waiterCallRepository);
  }

  @Test
  void createCall_savesAndReturnsCall() {
    when(waiterCallRepository.save(any(WaiterCall.class)))
        .thenAnswer(invocation -> invocation.getArgument(0));

    WaiterCall result = waiterCallService.createCall(5, "Help");

    assertEquals(5, result.getTableNumber());
    assertEquals("Help", result.getNote());
    assertEquals("OPEN", result.getStatus());
  }

  @Test
  void listOpenCalls_delegatesToRepository() {
    WaiterCall openCall = new WaiterCall(3, "Need bread");
    when(waiterCallRepository.findByStatusOrderByCreatedAtAsc("OPEN"))
        .thenReturn(Arrays.asList(openCall));

    var result = waiterCallService.listOpenCalls();

    assertEquals(1, result.size());
    assertEquals("Need bread", result.get(0).getNote());
  }

  @Test
  void resolveCall_setsResolvedStatus() {
    WaiterCall call = new WaiterCall(2, "Please hurry");
    call.setId(19L);
    when(waiterCallRepository.findById(19L)).thenReturn(Optional.of(call));
    when(waiterCallRepository.save(call)).thenReturn(call);

    WaiterCall result = waiterCallService.resolveCall(19L);

    assertEquals("RESOLVED", result.getStatus());
  }

  @Test
  void resolveCall_throwsWhenCallNotFound() {
    when(waiterCallRepository.findById(100L)).thenReturn(Optional.empty());
    assertThrows(IllegalArgumentException.class, () -> waiterCallService.resolveCall(100L));
  }
}
