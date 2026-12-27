package in.noobius.notes.web;

import in.noobius.notes.security.UserPrincipal;
import in.noobius.notes.service.WorkspaceService;
import in.noobius.notes.web.dto.WorkspaceDtos.WorkspacePutRequest;
import in.noobius.notes.web.dto.WorkspaceDtos.WorkspaceResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workspace")
public class WorkspaceController {

  private final WorkspaceService workspaceService;

  public WorkspaceController(WorkspaceService workspaceService) {
    this.workspaceService = workspaceService;
  }

  @GetMapping
  WorkspaceResponse load(@AuthenticationPrincipal UserPrincipal principal) {
    return workspaceService.load(principal.id());
  }

  @PutMapping
  WorkspaceResponse save(
      @AuthenticationPrincipal UserPrincipal principal, @RequestBody WorkspacePutRequest body) {
    return workspaceService.merge(principal.id(), body == null ? null : body.data());
  }
}