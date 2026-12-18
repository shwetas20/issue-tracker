package com.example.tracker;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:test", "spring.datasource.username=sa", "spring.datasource.password="})
@AutoConfigureMockMvc
class ApiTest {
  @Autowired MockMvc mvc;

  @Test void anonymousIsRejected() throws Exception {
    mvc.perform(get("/api/issues")).andExpect(status().isUnauthorized());
  }

  @Test @WithMockUser("asha") void createsAnIssue() throws Exception {
    mvc.perform(post("/api/issues").contentType("application/json").content("{\"title\":\"Login fails\"}"))
      .andExpect(status().isCreated()).andExpect(jsonPath("$.createdBy").value("asha"));
  }
}
