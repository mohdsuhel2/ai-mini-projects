package in.noobius.notes;

import in.noobius.notes.security.SimplyNotesProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(SimplyNotesProperties.class)
public class SimplyNotesApplication {

  public static void main(String[] args) {
    SpringApplication.run(SimplyNotesApplication.class, args);
  }
}