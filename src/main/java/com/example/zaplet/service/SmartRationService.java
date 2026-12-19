
package com.example.zaplet.service;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.example.zaplet.dao.ProductDAO;
import com.example.zaplet.model.Product;

@Service
public class SmartRationService {

    private final ProductDAO productDAO;

    public SmartRationService(ProductDAO productDAO) {
        this.productDAO = productDAO;
    }

    public Map<String, Object> generatePlan(
            double budget,
            List<Requirement> requirements
    ) throws SQLException {

        if (budget <= 0) {
            throw new IllegalArgumentException(
                    "Budget must be greater than zero."
            );
        }

        if (requirements == null || requirements.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please add at least one grocery requirement."
            );
        }

        List<Product> catalogue = productDAO.getAllProducts();

        List<RequirementOptions> eligibleRequirements =
                new ArrayList<>();

        List<Map<String, Object>> missingRequirements =
                new ArrayList<>();

        List<Map<String, Object>> selectedItems =
                new ArrayList<>();

        List<Map<String, Object>> unselectedRequirements =
                new ArrayList<>();

        // Find suitable variants for every requested product.
        for (Requirement requirement : requirements) {

            if (requirement == null
                    || requirement.getProductName() == null
                    || requirement.getProductName().trim().isEmpty()
                    || requirement.getQuantity() <= 0
                    || requirement.getUnit() == null
                    || requirement.getUnit().trim().isEmpty()) {

                Map<String, Object> missing = new HashMap<>();
                missing.put("message", "Invalid grocery requirement.");

                missingRequirements.add(missing);
                continue;
            }

            String productName = requirement.getProductName().trim();
            String unit = requirement.getUnit().trim();

            List<Product> matchingProducts = catalogue.stream()
                    .filter(p -> p.getProductName() != null
                            && p.getProductName().equalsIgnoreCase(productName))
                    .filter(p -> p.getPackQuantity() > 0
                            && p.getPrice() > 0)
                    .filter(p -> p.getPackUnit() != null)
                    .toList();

            List<Candidate> candidates = new ArrayList<>();

            for (Product product : matchingProducts) {

                int packs = calculatePacks(
                        requirement.getQuantity(),
                        unit,
                        product.getPackQuantity(),
                        product.getPackUnit()
                );

                if (packs <= 0) {
                    continue;
                }

                candidates.add(new Candidate(
                        product,
                        packs,
                        packs * product.getPrice()
                ));
            }

            if (candidates.isEmpty()) {

                Map<String, Object> missing = new HashMap<>();

                missing.put("productName", productName);
                missing.put("requiredQuantity",
                        requirement.getQuantity());
                missing.put("unit", unit);
                missing.put("message",
                        "No suitable product or pack variant found.");

                missingRequirements.add(missing);
                continue;
            }

            // Cheapest brand/pack first.
            candidates.sort(
                    Comparator.comparingDouble(
                                 Candidate::getTotalCost
                    )
            );

            eligibleRequirements.add(
                    new RequirementOptions(requirement, candidates)
            );
        }

        /*
         * Budget selection:
         * Cheapest complete requirements are selected first.
         */
        eligibleRequirements.sort(
                Comparator.comparingDouble(
                        option -> option.getCheapest().getTotalCost()
                )
        );

        double totalCost = 0;

        for (RequirementOptions option : eligibleRequirements) {

            Requirement requirement = option.getRequirement();

            Candidate cheapest = option.getCheapest();

            Product selectedProduct = cheapest.getProduct();

            double itemCost = cheapest.getTotalCost();

            if (totalCost + itemCost <= budget + 0.000001) {

                Map<String, Object> item = new HashMap<>();

                item.put("productId",
                        selectedProduct.getProductId());

                item.put("productName",
                        selectedProduct.getProductName());

                item.put("brand",
                        selectedProduct.getBrand());

                item.put("categoryId",
                        selectedProduct.getCategoryId());

                item.put("packQuantity",
                        selectedProduct.getPackQuantity());

                item.put("packUnit",
                        selectedProduct.getPackUnit());

                item.put("packsSelected",
                        cheapest.getPacksSelected());

                item.put("pricePerPack",
                        selectedProduct.getPrice());

                item.put("totalCost", itemCost);

                item.put("requiredQuantity",
                        requirement.getQuantity());

                item.put("requiredUnit",
                        requirement.getUnit());

                // Other brands and pack options for same product.
                List<Map<String, Object>> alternatives =
                        new ArrayList<>();

                for (Candidate candidate : option.getCandidates()) {

                    Product p = candidate.getProduct();

                    Map<String, Object> alternative =
                            new HashMap<>();

                    alternative.put("productId", p.getProductId());
                    alternative.put("brand", p.getBrand());
                    alternative.put("price", p.getPrice());

                    alternative.put("packQuantity",
                            p.getPackQuantity());

                    alternative.put("packUnit",
                            p.getPackUnit());

                    alternative.put("packsSelected",
                            candidate.getPacksSelected());

                    alternative.put("totalCost",
                            candidate.getTotalCost());

                    alternatives.add(alternative);
                }

                item.put("alternatives", alternatives);

                // No unrelated product substitutions.
                item.put("substitutes", new ArrayList<>());

                selectedItems.add(item);

                totalCost += itemCost;

            } else {

                Map<String, Object> unselected =
                        new HashMap<>();

                unselected.put("productName",
                        requirement.getProductName());

                unselected.put("requiredQuantity",
                        requirement.getQuantity());

                unselected.put("unit",
                        requirement.getUnit());

                unselected.put("cheapestAvailableCost",
                        itemCost);

                unselected.put("cheapestBrand",
                        selectedProduct.getBrand());

                unselected.put("productId",
                        selectedProduct.getProductId());

                unselected.put("message",
                        "This product could not fit within the remaining budget.");

                unselectedRequirements.add(unselected);
            }
        }

        double remainingBudget = budget - totalCost;

        boolean withinBudget =
                totalCost <= budget + 0.000001;

        boolean allRequirementsFulfilled =
                missingRequirements.isEmpty()
                && unselectedRequirements.isEmpty();

        Map<String, Object> result = new HashMap<>();

        result.put("budget", budget);
        result.put("totalCost", totalCost);
        result.put("remainingBudget", remainingBudget);

        result.put("withinBudget", withinBudget);
        result.put("budgetRespected", withinBudget);

        result.put("allRequirementsFulfilled",
                allRequirementsFulfilled);

        result.put("completePlan", allRequirementsFulfilled);

        result.put("items", selectedItems);

        result.put("missingRequirements",
                missingRequirements);

        result.put("unselectedRequirements",
                unselectedRequirements);

        result.put("budgetShortfall", 0);

        result.put("selectionStrategy",
                "MAXIMUM_REQUIREMENTS_WITHIN_BUDGET");

        if (!missingRequirements.isEmpty()) {

            result.put("message",
                    "Some requested products could not be found in the catalogue.");

        } else if (!unselectedRequirements.isEmpty()) {

            result.put("message",
                    "Affordable products have been selected. Some products could not fit within your budget.");

        } else {

            result.put("message",
                    "All requested products fit within your budget.");
        }

        return result;
    }

    /*
     * Calculates the number of packs required.
     * SmartRation quantity means number of packs.
     */
    private int calculatePacks(
            double requiredQuantity,
            String requiredUnit,
            double packQuantity,
            String packUnit
    ) {

        if (requiredQuantity <= 0 || packQuantity <= 0) {
            return 0;
        }

        // One requested unit = one complete product pack.
        if (requiredUnit != null
                && requiredUnit.trim().equalsIgnoreCase("pack")) {
            return (int) Math.ceil(requiredQuantity);
        }

        // Preserve support for other compatible measurement units.
        double convertedRequired = convertQuantity(
                requiredQuantity,
                requiredUnit,
                packUnit
        );

        if (convertedRequired <= 0) {
            return 0;
        }

        return (int) Math.ceil(
                convertedRequired / packQuantity - 0.000000001
        );
    }

    /*
     * Supported conversions: kg/g and litre/ml.
     */
    private double convertQuantity(
            double quantity,
            String fromUnit,
            String toUnit
    ) {

        if (fromUnit == null || toUnit == null) {
            return -1;
        }

        String from = fromUnit.trim().toLowerCase();
        String to = toUnit.trim().toLowerCase();

        if (from.equals(to)) {
            return quantity;
        }

        if (from.equals("kg") && to.equals("g")) {
            return quantity * 1000;
        }

        if (from.equals("g") && to.equals("kg")) {
            return quantity / 1000;
        }

        if (from.equals("l") && to.equals("ml")) {
            return quantity * 1000;
        }

        if (from.equals("ml") && to.equals("l")) {
            return quantity / 1000;
        }

        return -1;
    }

    private static class RequirementOptions {

        private final Requirement requirement;
        private final List<Candidate> candidates;

        public RequirementOptions(
                Requirement requirement,
                List<Candidate> candidates
        ) {
            this.requirement = requirement;
            this.candidates = candidates;
        }

        public Requirement getRequirement() {
            return requirement;
        }

        public List<Candidate> getCandidates() {
            return candidates;
        }

        public Candidate getCheapest() {
            return candidates.get(0);
        }
    }

    private static class Candidate {

        private final Product product;
        private final int packsSelected;
        private final double totalCost;

        public Candidate(
                Product product,
                int packsSelected,
                double totalCost
        ) {
            this.product = product;
            this.packsSelected = packsSelected;
            this.totalCost = totalCost;
        }

        public Product getProduct() {
            return product;
        }

        public int getPacksSelected() {
            return packsSelected;
        }

        public double getTotalCost() {
            return totalCost;
        }
    }

    public static class Requirement {

        private String productName;
        private double quantity;
        private String unit;

        public Requirement() {
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public double getQuantity() {
            return quantity;
        }

        public void setQuantity(double quantity) {
            this.quantity = quantity;
        }

        public String getUnit() {
            return unit;
        }

        public void setUnit(String unit) {
            this.unit = unit;
        }
    }
}
