package com.example.zaplet.controller;

import javax.sql.DataSource;
import java.sql.Connection;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {

    private final DataSource dataSource;

    public TestController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/api/test-db")
    public String testDatabase() {
        try (Connection connection = dataSource.getConnection()) {
            return connection.isValid(3)
                    ? "ZAPLET DATABASE CONNECTED SUCCESSFULLY!"
                    : "DATABASE CONNECTION FAILED!";
        } catch (Exception e) {
            return "ERROR: " + e.getMessage();
        }
    }
}