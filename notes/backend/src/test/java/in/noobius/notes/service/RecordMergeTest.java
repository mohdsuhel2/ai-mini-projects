package in.noobius.notes.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RecordMergeTest {

  @Test
  void keepsNewerRecordByUpdatedAt() {
    var merged =
        RecordMerge.mergeRecordLists(
            List.of(Map.of("id", "a", "title", "old", "updatedAt", 1L)),
            List.of(Map.of("id", "a", "title", "new", "updatedAt", 2L)));
    assertThat(merged).hasSize(1);
    assertThat(merged.getFirst().get("title")).isEqualTo("new");
  }
}