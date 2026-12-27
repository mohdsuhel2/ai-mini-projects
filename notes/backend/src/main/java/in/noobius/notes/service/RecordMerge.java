package in.noobius.notes.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

final class RecordMerge {

  private RecordMerge() {}

  /** Last write wins per record id, matching the Simply Notes backup merge rules. */
  static List<Map<String, Object>> mergeRecordLists(
      List<Map<String, Object>> existing, List<?> incoming) {
    Map<String, Map<String, Object>> byId = new HashMap<>();
    for (Map<String, Object> row : existing) {
      Object id = row.get("id");
      if (id != null) {
        byId.put(id.toString(), row);
      }
    }
    for (Object raw : incoming) {
      if (!(raw instanceof Map<?, ?> map)) {
        continue;
      }
      Map<String, Object> row = new HashMap<>();
      map.forEach((k, v) -> row.put(String.valueOf(k), v));
      Object id = row.get("id");
      if (id == null) {
        continue;
      }
      String key = id.toString();
      Map<String, Object> prior = byId.get(key);
      long incomingAt = updatedAt(row);
      long priorAt = prior == null ? 0 : updatedAt(prior);
      if (prior == null || incomingAt >= priorAt) {
        byId.put(key, row);
      }
    }
    return new ArrayList<>(byId.values());
  }

  private static long updatedAt(Map<String, Object> row) {
    Object value = row.get("updatedAt");
    if (value instanceof Number number) {
      return number.longValue();
    }
    return 0L;
  }
}