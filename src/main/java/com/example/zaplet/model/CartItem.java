package com.example.zaplet.model;

public class CartItem {

    private int productId;
    private String productName;
    private double price;
    private String unit;
    private int quantity;

    public CartItem(int productId, String productName,
                    double price, String unit, int quantity) {
        this.productId = productId;
        this.productName = productName;
        this.price = price;
        this.unit = unit;
        this.quantity = quantity;
    }

    public int getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public double getPrice() {
        return price;
    }

    public String getUnit() {
        return unit;
    }

    public int getQuantity() {
        return quantity;
    }
}