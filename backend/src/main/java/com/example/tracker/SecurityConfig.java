package com.example.tracker;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class SecurityConfig {
  @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(); }

  @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
    // CSRF off: stateless API, credentials are sent explicitly with each request
    return http.csrf(c -> c.disable())
      .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      .authorizeHttpRequests(a -> a.requestMatchers("/api/register").permitAll().anyRequest().authenticated())
      .httpBasic(b -> b.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
      .build();
  }

  @Bean UserDetailsService users(UserRepo repo) {
    return name -> repo.findByUsername(name)
      .map(u -> User.withUsername(u.username).password(u.password).roles(u.role).build())
      .orElseThrow(() -> new UsernameNotFoundException(name));
  }

  @Bean CommandLineRunner seedAdmin(UserRepo repo, PasswordEncoder enc, @Value("${ADMIN_PASSWORD:}") String pw) {
    return args -> {
      if (pw.isBlank() || repo.findByUsername("admin").isPresent()) return;
      var u = new AppUser();
      u.username = "admin"; u.password = enc.encode(pw); u.role = "ADMIN";
      repo.save(u);
    };
  }
}
