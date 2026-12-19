
package com.example.zaplet.controller;

import com.example.zaplet.dao.OrderDAO;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderDAO orderDAO;

    public OrderController(OrderDAO orderDAO) {
        this.orderDAO = orderDAO;
    }

    /* CHECKOUT */

    @PostMapping("/checkout")
    public Map<String, Object> checkout(
            @RequestBody CheckoutRequest request) {

        validateSession(request.sessionId());
        validateUserId(request.userId());

        int orderId = orderDAO.placeOrder(
            request.userId(),
            request.sessionId()
        );

        return Map.of(
            "success", true,
            "message", "Order placed successfully!",
            "orderId", orderId
        );
    }

    /* ORDER HISTORY */

    @GetMapping("/history")
    public List<Map<String, Object>> getOrderHistory(
            @RequestParam String sessionId,
            @RequestParam(required = false) Integer userId) {

        validateSession(sessionId);
        validateUserId(userId);

        return orderDAO.getOrderHistory(userId, sessionId);
    }

    /* ORDER DETAILS */

    @GetMapping("/{orderId}/items")
    public List<Map<String, Object>> getOrderItems(
            @PathVariable int orderId,
            @RequestParam String sessionId,
            @RequestParam(required = false) Integer userId) {

        validateSession(sessionId);
        validateUserId(userId);

        if (orderId <= 0) {
            throw new IllegalArgumentException(
                "Invalid order ID"
            );
        }

        return orderDAO.getOrderItems(
            orderId,
            userId,
            sessionId
        );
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

    public record CheckoutRequest(
        String sessionId,
        Integer userId
    ) {}
}
