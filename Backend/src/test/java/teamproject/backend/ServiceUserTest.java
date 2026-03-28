package teamproject.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import jakarta.servlet.http.HttpSession;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import teamproject.backend.dto.UserDTO;
import teamproject.backend.model.Role;
import teamproject.backend.model.User;
import teamproject.backend.repository.UserRepository;
import teamproject.backend.service.ServiceUser;

@ExtendWith(MockitoExtension.class)
public class ServiceUserTest {

  @Mock
  private UserRepository userRepository;

  private BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

  @InjectMocks
  private ServiceUser serviceUser;

  @BeforeEach
  void setUp() {
    serviceUser = new ServiceUser(userRepository, passwordEncoder);
  }

  @Test
  void authenticateUser_returnsUserWhenPasswordMatches() {
    User stored = new User();
    stored.setEmail("test@example.com");
    stored.setPasswordHash(passwordEncoder.encode("secret"));
    when(userRepository.findByEmail("test@example.com")).thenReturn(stored);

    User result = serviceUser.authenticateUser("test@example.com", "secret");

    assertNotNull(result);
    assertEquals("test@example.com", result.getEmail());
  }

  @Test
  void authenticateUser_throwsWhenPasswordDoesNotMatch() {
    User stored = new User();
    stored.setEmail("test@example.com");
    stored.setPasswordHash(passwordEncoder.encode("secret"));
    when(userRepository.findByEmail("test@example.com")).thenReturn(stored);

    assertThrows(ResponseStatusException.class,
        () -> serviceUser.authenticateUser("test@example.com", "wrong"));
  }

  @Test
  void storeSession_andIsLoggedIn_behaveCorrectly() {
    HttpSession session = new MockHttpSession();
    User user = new User();
    user.setId(123L);
    user.setRole(Role.WAITER);

    serviceUser.storeSession(session, user);

    assertEquals(123L, session.getAttribute("USER_ID"));
    assertEquals(Role.WAITER, session.getAttribute("ROLE"));
    assertEquals(true, serviceUser.isLoggedIn(session));
  }

  @Test
  void getAllUsers_returnsMappedDtos() {
    User user = new User();
    user.setId(10L);
    user.setEmail("a@b.com");
    user.setRole(Role.MANAGER);
    user.setFirstName("Jane");
    user.setlastName("Doe");
    when(userRepository.findAll()).thenReturn(Arrays.asList(user));

    List<UserDTO> result = serviceUser.getAllUsers();

    assertEquals(1, result.size());
    assertEquals("a@b.com", result.get(0).getEmail());
    assertEquals(Role.MANAGER, result.get(0).getRole());
  }

  @Test
  void addUser_null_throwsBadRequest() {
    assertThrows(ResponseStatusException.class, () -> serviceUser.addUser(null));
  }

  @Test
  void removeUserByEmail_throwsWhenNotFound() {
    when(userRepository.findByEmail("missing@example.com")).thenReturn(null);
    assertThrows(IllegalArgumentException.class,
        () -> serviceUser.removeUserByEmail("missing@example.com"));
  }

  @Test
  void removeUserById_throwsWhenNotFound() {
    when(userRepository.existsById(99L)).thenReturn(false);
    assertThrows(IllegalArgumentException.class, () -> serviceUser.removeUserById(99L));
  }

  @Test
  void removeUser_throwsWhenSessionNotLoggedIn() {
    HttpSession session = new MockHttpSession();
    assertThrows(ResponseStatusException.class, () -> serviceUser.removeUser(session));
  }
}
