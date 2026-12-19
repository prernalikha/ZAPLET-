
package com.example.zaplet.controller;

import com.example.zaplet.dao.CartDAO;
import com.example.zaplet.model.CartItem;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartDAO cartDAO;

    public CartController(CartDAO cartDAO) {
        this.cartDAO = cartDAO;
    }

    @GetMapping
    public List<CartItem> getCart(
            @RequestParam String sessionId,
            @RequestParam(required = false) Integer userId) {

        validateSession(sessionId);
        validateUserId(userId);

        return cartDAO.getCart(userId, sessionId);
    }

    @PostMapping("/items")
    public String addItem(@RequestBody CartRequest request) {

        validateSession(request.sessionId());
        validateUserId(request.userId());

        if (request.productId() <= 0 || request.quantity() <= 0) {
            throw new IllegalArgumentException(
                "Invalid product or quantity"
            );
        }

        cartDAO.addItem(
            request.userId(),
            request.sessionId(),
            request.productId(),
            request.quantity()
        );

        return "Item added successfully";
    }

    @PutMapping("/items/{productId}")
    public String updateItem(
            @RequestBody CartRequest request,
            @PathVariable int productId) {

        validateSession(request.sessionId());
        validateUserId(request.userId());

        if (productId <= 0 || request.quantity() <= 0) {
            throw new IllegalArgumentException(
                "Invalid product or quantity"
            );
        }

        cartDAO.updateQuantity(
            request.userId(),
            request.sessionId(),
            productId,
            request.quantity()
        );

        return "Cart updated successfully";
    }

    @DeleteMapping("/items/{productId}")
    public String removeItem(
            @RequestParam String sessionId,
            @RequestParam(required = false) Integer userId,
            @PathVariable int productId) {

        validateSession(sessionId);
        validateUserId(userId);

        if (productId <= 0) {
            throw new IllegalArgumentException(
                "Invalid product ID"
            );
        }

        cartDAO.removeItem(userId, sessionId, productId);

        return "Item removed successfully";
    }

    private void validateSession(String sessionId) {
        try {
            UUID.fromString(sessionId);
        } catch (Exception e) {
            throw new IllegalArgumentException(
                "Invalid session ID"
            );
        }
    }

    private void validateUserId(Integer userId) {
        if (userId != null && userId <= 0) {
            throw new IllegalArgumentException(
                "Invalid user ID"
            );
        }
    }

    public record CartRequest(
        String sessionId,
        int productId,
        int quantity,
        Integer userId
    ) {}
}
