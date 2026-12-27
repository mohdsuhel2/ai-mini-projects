package in.noobius.notes.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "user_workspace")
public class UserWorkspace {

  @Id
  @Column(name = "user_id", nullable = false)
  private UUID userId;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(nullable = false, columnDefinition = "jsonb")
  private Map<String, Object> snapshot;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  protected UserWorkspace() {}

  public UserWorkspace(UUID userId, Map<String, Object> snapshot, Instant updatedAt) {
    this.userId = userId;
    this.snapshot = snapshot;
    this.updatedAt = updatedAt;
  }

  public UUID getUserId() {
    return userId;
  }

  public Map<String, Object> getSnapshot() {
    return snapshot;
  }

  public Instant getUpdatedAt() {
    return updatedAt;
  }

  public void replace(Map<String, Object> snapshot, Instant updatedAt) {
    this.snapshot = snapshot;
    this.updatedAt = updatedAt;
  }
}