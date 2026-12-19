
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

import com.example.zaplet.service.GymModeService;
import com.example.zaplet.service.SmartRationService.Requirement;

@RestController
@RequestMapping("/api/gym-mode")
@CrossOrigin
public class GymModeController {

    private final GymModeService gymModeService;

    public GymModeController(GymModeService gymModeService) {
        this.gymModeService = gymModeService;
    }

    // EXISTING MANUAL GYM PLANNER
    @PostMapping("/generate")
    public ResponseEntity<?> generatePlan(
            @RequestBody GymPlanRequest request
    ) throws SQLException {

        if (request.getBudget() <= 0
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
                    gymModeService.generatePlan(
                            request.getBudget(),
                            request.getRequirements(),
                            request.getGoal(),
                            request.getFoodPreference(),
                            request.getFocus()
                    );

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", exception.getMessage())
            );
        }
    }

    // NEW AUTOMATIC GROCERY PLANNER
    @PostMapping("/generate-auto")
    public ResponseEntity<?> generateAutomaticPlan(
            @RequestBody GymPlanRequest request
    ) throws SQLException {

        if (request.getBudget() <= 0) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Enter a valid grocery budget.")
            );
        }

        try {
            Map<String, Object> result =
                    gymModeService.generateAutomaticPlan(
                            request.getBudget(),
                            request.getGoal(),
                            request.getFoodPreference(),
                            request.getFocus()
                    );

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", exception.getMessage())
            );
        }
    }

    public static class GymPlanRequest {

        private double budget;
        private List<Requirement> requirements;
        private String goal;
        private String foodPreference;
        private String focus;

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

        public String getGoal() {
            return goal;
        }

        public void setGoal(String goal) {
            this.goal = goal;
        }

        public String getFoodPreference() {
            return foodPreference;
        }

        public void setFoodPreference(String foodPreference) {
            this.foodPreference = foodPreference;
        }

        public String getFocus() {
            return focus;
        }

        public void setFocus(String focus) {
            this.focus = focus;
        }
    }
}
