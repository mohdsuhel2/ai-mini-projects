package in.noobius.notes.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

final class WorkspaceDefaults {

  private WorkspaceDefaults() {}

  static Map<String, Object> emptyData() {
    var data = new HashMap<String, Object>();
    data.put("todos", new ArrayList<>());
    data.put("activities", new ArrayList<>());
    data.put("categories", new ArrayList<>());
    data.put("settings", new ArrayList<>());
    data.put("notes", new ArrayList<>());
    data.put("folders", new ArrayList<>());
    data.put("trips", new ArrayList<>());
    data.put("tripMembers", new ArrayList<>());
    data.put("tripExpenses", new ArrayList<>());
    return data;
  }
}