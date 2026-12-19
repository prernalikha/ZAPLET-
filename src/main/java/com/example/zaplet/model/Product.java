
package com.example.zaplet.model;

public class Product {

    private int productId;
    private String productName;
    private int categoryId;
    private double price;
    private String unit;
    private String description;
    private String brand;
    private double packQuantity;
    private String packUnit;
    private Double proteinPer100g;

    public Product() {
    }

    public Product(
            int productId,
            String productName,
            int categoryId,
            double price,
            String unit,
            String description,
            String brand,
            double packQuantity,
            String packUnit,
            Double proteinPer100g
    ) {
        this.productId = productId;
        this.productName = productName;
        this.categoryId = categoryId;
        this.price = price;
        this.unit = unit;
        this.description = description;
        this.brand = brand;
        this.packQuantity = packQuantity;
        this.packUnit = packUnit;
        this.proteinPer100g = proteinPer100g;
    }

    public int getProductId() {
        return productId;
    }

    public void setProductId(int productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public int getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(int categoryId) {
        this.categoryId = categoryId;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public double getPackQuantity() {
        return packQuantity;
    }

    public void setPackQuantity(double packQuantity) {
        this.packQuantity = packQuantity;
    }

    public String getPackUnit() {
        return packUnit;
    }

    public void setPackUnit(String packUnit) {
        this.packUnit = packUnit;
    }

    public Double getProteinPer100g() {
        return proteinPer100g;
    }

    public void setProteinPer100g(Double proteinPer100g) {
        this.proteinPer100g = proteinPer100g;
    }
}
