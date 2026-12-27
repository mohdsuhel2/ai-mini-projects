package in.noobius.notes.web.dto;

import java.util.Map;

public final class WorkspaceDtos {

  private WorkspaceDtos() {}

  public record WorkspaceResponse(Map<String, Object> data, long updatedAt) {}

  public record WorkspacePutRequest(Map<String, Object> data) {}
}