
package com.example.zaplet.service;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.example.zaplet.dao.ProductDAO;
import com.example.zaplet.model.Product;
import com.example.zaplet.service.SmartRationService.Requirement;

@Service
public class GymModeService {

    private final SmartRationService smartRationService;
    private final ProductDAO productDAO;

    public GymModeService(
            SmartRationService smartRationService,
            ProductDAO productDAO
    ) {
        this.smartRationService = smartRationService;
        this.productDAO = productDAO;
    }

    // EXISTING MANUAL GYM PLANNER
    public Map<String, Object> generatePlan(
            double budget,
            List<Requirement> requirements,
            String goal,
            String foodPreference,
            String focus
    ) throws SQLException {

        if (goal == null || goal.isBlank()
                || foodPreference == null || foodPreference.isBlank()) {
            throw new IllegalArgumentException(
                    "Please select your fitness goal and food preference."
            );
        }

        Map<String, Object> plan =
                smartRationService.generatePlan(budget, requirements);

        Map<String, Object> result = new LinkedHashMap<>(plan);

        result.put("goal", goal);
        result.put("foodPreference", foodPreference);
        result.put("focus", focus == null ? "" : focus);

        return result;
    }

    // NEW AUTOMATIC GROCERY SUGGESTIONS
    public Map<String, Object> generateAutomaticPlan(
            double budget,
            String goal,
            String foodPreference,
            String focus
    ) throws SQLException {

        if (budget <= 0) {
            throw new IllegalArgumentException(
                    "Please enter a valid budget."
            );
        }

        if (goal == null || goal.isBlank()
                || foodPreference == null || foodPreference.isBlank()) {
            throw new IllegalArgumentException(
                    "Please select your goal and food preference."
            );
        }

        String selectedFocus =
                focus == null || focus.isBlank()
                        ? "Balanced mix"
                        : focus;

        List<Product> catalogue = productDAO.getAllProducts();

        List<Product> candidates = new ArrayList<>();

        for (Product product : catalogue) {
            if (isFoodProduct(product)) {
                candidates.add(product);
            }
        }

        candidates.sort(
                Comparator
                        .comparingDouble(
                                (Product product) ->
                                        getProductScore(product, selectedFocus)
                        )
                        .reversed()
                        .thenComparingDouble(Product::getPrice)
        );

        List<Map<String, Object>> selectedItems =
                new ArrayList<>();

        Set<String> selectedNames = new HashSet<>();
        Map<Integer, Integer> categoryCounts = new LinkedHashMap<>();

        double totalCost = 0;
        int maximumProducts = 6;

        // First pass: prefer variety across product categories.
        for (Product product : candidates) {

            if (selectedItems.size() >= maximumProducts) {
                break;
            }

            String productName =
                    product.getProductName().trim().toLowerCase(Locale.ROOT);

            if (selectedNames.contains(productName)) {
                continue;
            }

            int categoryId = product.getCategoryId();

            if (categoryCounts.getOrDefault(categoryId, 0) >= 2) {
                continue;
            }

            double productPrice = product.getPrice();

            if (productPrice <= 0
                    || totalCost + productPrice > budget) {
                continue;
            }

            selectedItems.add(createPlanItem(product));

            selectedNames.add(productName);
            categoryCounts.put(
                    categoryId,
                    categoryCounts.getOrDefault(categoryId, 0) + 1
            );

            totalCost += productPrice;
        }

        // Second pass: fill remaining slots if the budget allows.
        if (selectedItems.size() < 4) {

            for (Product product : candidates) {

                if (selectedItems.size() >= maximumProducts) {
                    break;
                }

                String productName =
                        product.getProductName().trim().toLowerCase(Locale.ROOT);

                if (selectedNames.contains(productName)) {
                    continue;
                }

                double productPrice = product.getPrice();

                if (productPrice <= 0
                        || totalCost + productPrice > budget) {
                    continue;
                }

                selectedItems.add(createPlanItem(product));
                selectedNames.add(productName);
                totalCost += productPrice;
            }
        }

        double remainingBudget = budget - totalCost;

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("budget", budget);
        result.put("totalCost", totalCost);
        result.put("remainingBudget", remainingBudget);
        result.put("items", selectedItems);
        result.put("missingRequirements", new ArrayList<>());
        result.put("unselectedRequirements", new ArrayList<>());
        result.put("goal", goal);
        result.put("foodPreference", foodPreference);
        result.put("focus", selectedFocus);
        result.put("automatic", true);

        if (selectedItems.isEmpty()) {
            result.put(
                    "message",
                    "No catalogue products could fit within this budget. Try a higher budget."
            );
        } else if (selectedItems.size() < 4) {
            result.put(
                    "message",
                    "Only " + selectedItems.size()
                            + " products fit within your budget. You can review these suggestions."
            );
        } else {
            result.put(
                    "message",
                    "Your grocery suggestions are ready. Review and edit them before adding anything to your cart."
            );
        }

        if ("Includes meat/fish".equalsIgnoreCase(foodPreference)) {
            result.put(
                    "preferenceNote",
                    "Meat and fish products are not currently available in the ZAPLET catalogue. Suggestions show available catalogue foods only."
            );
        } else if ("Eggetarian".equalsIgnoreCase(foodPreference)) {
            result.put(
                    "preferenceNote",
                    "Eggs are not currently available in the ZAPLET catalogue. Suggestions show other available catalogue foods."
            );
        } else {
            result.put("preferenceNote", "");
        }

        return result;
    }

    private boolean isFoodProduct(Product product) {

        if (product == null || product.getProductName() == null) {
            return false;
        }

        // Food categories only.
        // Personal care and household products are excluded.
        int categoryId = product.getCategoryId();

        return categoryId == 1
                || categoryId == 2
                || categoryId == 3
                || categoryId == 4
                || categoryId == 5
                || categoryId == 32
                || categoryId == 33
                || categoryId == 34
                || categoryId == 36;
    }

    private double getProductScore(
            Product product,
            String focus
    ) {

        int categoryId = product.getCategoryId();

        Double protein = product.getProteinPer100g();

        double proteinScore =
                protein == null ? 0 : protein;

        String selectedFocus =
                focus.toLowerCase(Locale.ROOT);

        if (selectedFocus.contains("protein")) {
            return proteinScore * 2
                    + (categoryId == 33 ? 8 : 0)
                    + (categoryId == 3 ? 5 : 0)
                    + (categoryId == 5 ? 3 : 0);
        }

        if (selectedFocus.contains("carbohydrate")) {
            return (categoryId == 32 ? 20 : 0)
                    + (categoryId == 2 ? 12 : 0)
                    + (categoryId == 4 ? 8 : 0)
                    + proteinScore * 0.1;
        }

        if (selectedFocus.contains("fat")) {
            return (categoryId == 34 ? 20 : 0)
                    + (categoryId == 5 ? 12 : 0)
                    + (categoryId == 3 ? 5 : 0);
        }

        // Balanced mix: favour a mix of food groups and
        // give a small preference to products with recorded protein data.
        return (categoryId == 1 ? 12 : 0)
                + (categoryId == 2 ? 12 : 0)
                + (categoryId == 3 ? 10 : 0)
                + (categoryId == 5 ? 10 : 0)
                + (categoryId == 32 ? 10 : 0)
                + (categoryId == 33 ? 12 : 0)
                + (categoryId == 34 ? 5 : 0)
                + proteinScore * 0.2;
    }

    private Map<String, Object> createPlanItem(Product product) {

        Map<String, Object> item = new LinkedHashMap<>();

        item.put("productId", product.getProductId());
        item.put("productName", product.getProductName());
        item.put("quantity", 1);
        item.put("packsSelected", 1);
        item.put("price", product.getPrice());
        item.put("pricePerPack", product.getPrice());
        item.put("packQuantity", product.getPackQuantity());
        item.put("packUnit", product.getPackUnit());
        item.put("subtotal", product.getPrice());
        item.put("totalCost", product.getPrice());

        if (product.getProteinPer100g() != null) {
            item.put(
                    "proteinPer100g",
                    product.getProteinPer100g()
            );
        }

        return item;
    }
}
