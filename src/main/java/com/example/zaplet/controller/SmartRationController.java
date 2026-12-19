
package com.example.zaplet.controller;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.zaplet.service.SmartRationService;
import com.example.zaplet.service.SmartRationService.Requirement;

@RestController
@RequestMapping("/api/smart-ration")
@CrossOrigin
public class SmartRationController {

    private final SmartRationService smartRationService;

    public SmartRationController(
            SmartRationService smartRationService
    ) {
        this.smartRationService = smartRationService;
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generatePlan(
            @RequestBody PlanRequest request
    ) throws SQLException {

        if (request == null
                || request.getBudget() <= 0
                || request.getRequirements() == null
                || request.getRequirements().isEmpty()) {

            return ResponseEntity.badRequest().body(
                    Map.of(
                            "error",
                            "Enter a valid budget and at least one grocery item."
                    )
            );
        }

        try {
            Map<String, Object> result =
                    smartRationService.generatePlan(
                            request.getBudget(),
                            request.getRequirements()
                    );

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest().body(
                    Map.of("error", exception.getMessage())
            );
        }
    }

    public static class PlanRequest {

        private double budget;
        private List<Requirement> requirements;

        public double getBudget() {
            return budget;
        }

        public void setBudget(double budget) {
            this.budget = budget;
        }

        public List<Requirement> getRequirements() {
            return requirements;
        }

        public void setRequirements(List<Requirement> requirements) {
            this.requirements = requirements;
        }
    }
}
