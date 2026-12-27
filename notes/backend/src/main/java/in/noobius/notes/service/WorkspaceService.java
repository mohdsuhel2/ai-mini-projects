package in.noobius.notes.service;

import in.noobius.notes.domain.UserWorkspace;
import in.noobius.notes.repository.UserWorkspaceRepository;
import in.noobius.notes.web.dto.WorkspaceDtos.WorkspaceResponse;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkspaceService {

  private final UserWorkspaceRepository workspaces;

  public WorkspaceService(UserWorkspaceRepository workspaces) {
    this.workspaces = workspaces;
  }

  @Transactional(readOnly = true)
  public WorkspaceResponse load(UUID userId) {
    UserWorkspace row =
        workspaces
            .findById(userId)
            .orElseGet(() -> new UserWorkspace(userId, WorkspaceDefaults.emptyData(), Instant.EPOCH));
    return new WorkspaceResponse(row.getSnapshot(), row.getUpdatedAt().toEpochMilli());
  }

  @Transactional
  public WorkspaceResponse merge(UUID userId, Map<String, Object> incoming) {
    UserWorkspace row =
        workspaces
            .findById(userId)
            .orElseGet(() -> new UserWorkspace(userId, WorkspaceDefaults.emptyData(), Instant.EPOCH));

    Map<String, Object> merged = mergeMaps(row.getSnapshot(), incoming == null ? Map.of() : incoming);
    Instant now = Instant.now();
    if (row.getUpdatedAt() == null || row.getUpdatedAt().equals(Instant.EPOCH)) {
      workspaces.save(new UserWorkspace(userId, merged, now));
    } else {
      row.replace(merged, now);
      workspaces.save(row);
    }
    return new WorkspaceResponse(merged, now.toEpochMilli());
  }

  @SuppressWarnings("unchecked")
  private Map<String, Object> mergeMaps(Map<String, Object> base, Map<String, Object> patch) {
    Map<String, Object> out = new HashMap<>(base == null ? Map.of() : base);
    for (String table : WorkspaceDefaults.emptyData().keySet()) {
      Object patchValue = patch.get(table);
      if (!(patchValue instanceof List<?> patchList)) {
        continue;
      }
      Object baseValue = out.get(table);
      List<Map<String, Object>> baseList =
          baseValue instanceof List<?> list
              ? list.stream().filter(Map.class::isInstance).map(m -> (Map<String, Object>) m).toList()
              : List.of();

      out.put(table, RecordMerge.mergeRecordLists(baseList, patchList));
    }
    return out;
  }
}