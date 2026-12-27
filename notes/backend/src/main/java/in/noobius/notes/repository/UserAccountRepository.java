package in.noobius.notes.repository;

import in.noobius.notes.domain.UserAccount;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
  Optional<UserAccount> findByPhone(String phone);

  boolean existsByPhone(String phone);
}