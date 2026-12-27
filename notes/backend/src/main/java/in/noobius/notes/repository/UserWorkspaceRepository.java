package in.noobius.notes.repository;

import in.noobius.notes.domain.UserWorkspace;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserWorkspaceRepository extends JpaRepository<UserWorkspace, UUID> {}