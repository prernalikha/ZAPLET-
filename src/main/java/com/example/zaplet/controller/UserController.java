
package com.example.zaplet.controller;

import com.example.zaplet.dao.UserDAO;
import com.example.zaplet.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class UserController {

    private final UserDAO userDAO;

    public UserController(UserDAO userDAO) {
        this.userDAO = userDAO;
    }

    // SIGNUP API
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody User user) {

        if (user.getName() == null || user.getName().isBlank()
                || user.getEmail() == null || user.getEmail().isBlank()
                || user.getPassword() == null || user.getPassword().length() < 8) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Enter valid details. Password must be at least 8 characters.")
            );
        }

        try {
            boolean registered = userDAO.registerUser(user);

            if (!registered) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(
                        Map.of("message", "Email is already registered.")
                );
            }

            return ResponseEntity.ok(
                    Map.of("message", "Account created successfully!")
            );

        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(
                    Map.of("message", "Signup failed. Please try again.")
            );
        }
    }

    // LOGIN API
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {

        String email = request.get("email");
        String password = request.get("password");

        if (email == null || email.isBlank()
                || password == null || password.isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Email and password are required.")
            );
        }

        try {
            User user = userDAO.loginUser(email, password);

            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                        Map.of("message", "Invalid email or password.")
                );
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Login successful!",
                    "userId", user.getUserId(),
                    "name", user.getName(),
                    "email", user.getEmail()
            ));

        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(
                    Map.of("message", "Login failed. Please try again.")
            );
        }
    }
}
