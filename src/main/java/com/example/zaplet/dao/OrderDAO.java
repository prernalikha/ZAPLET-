
package com.example.zaplet.dao;

import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.sql.*;
import java.util.*;

@Repository
public class OrderDAO {

    private final DataSource dataSource;

    public OrderDAO(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    /* PLACE ORDER */

    public int placeOrder(String sessionId) {
        return placeOrder(null, sessionId);
    }

    public int placeOrder(Integer userId, String sessionId) {

        String cartSql;
        String clearCartSql;

        if (userId != null) {
            cartSql = """
                SELECT product_id, quantity, price
                FROM cart_items
                JOIN products USING (product_id)
                WHERE user_id = ?
                """;

            clearCartSql = """
                DELETE FROM cart_items
                WHERE user_id = ?
                """;
        } else {
            cartSql = """
                SELECT product_id, quantity, price
                FROM cart_items
                JOIN products USING (product_id)
                WHERE user_id IS NULL
                  AND guest_session_id = ?
                """;

            clearCartSql = """
                DELETE FROM cart_items
                WHERE user_id IS NULL
                  AND guest_session_id = ?
                """;
        }

        String orderSql = """
            INSERT INTO orders
            (user_id, total_amount, order_status, guest_session_id)
            VALUES (?, ?, 'Placed', ?)
            """;

        String itemSql = """
            INSERT INTO order_items
            (order_id, product_id, quantity, price)
            VALUES (?, ?, ?, ?)
            """;

        try (Connection con = dataSource.getConnection()) {

            con.setAutoCommit(false);

            try {
                double total = 0;

                try (PreparedStatement ps =
                         con.prepareStatement(cartSql)) {

                    if (userId != null) {
                        ps.setInt(1, userId);
                    } else {
                        ps.setString(1, sessionId);
                    }

                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            total += rs.getDouble("price")
                                   * rs.getInt("quantity");
                        }
                    }
                }

                if (total <= 0) {
                    throw new RuntimeException("Cart is empty");
                }

                int orderId;

                try (PreparedStatement ps = con.prepareStatement(
                        orderSql, Statement.RETURN_GENERATED_KEYS)) {

                    if (userId != null) {
                        ps.setInt(1, userId);
                        ps.setNull(3, Types.VARCHAR);
                    } else {
                        ps.setNull(1, Types.INTEGER);
                        ps.setString(3, sessionId);
                    }

                    ps.setDouble(2, total);
                    ps.executeUpdate();

                    try (ResultSet keys = ps.getGeneratedKeys()) {
                        if (!keys.next()) {
                            throw new SQLException(
                                "Order ID not generated"
                            );
                        }

                        orderId = keys.getInt(1);
                    }
                }

                try (PreparedStatement ps =
                         con.prepareStatement(itemSql);
                     PreparedStatement cart =
                         con.prepareStatement(cartSql)) {

                    if (userId != null) {
                        cart.setInt(1, userId);
                    } else {
                        cart.setString(1, sessionId);
                    }

                    try (ResultSet rs = cart.executeQuery()) {
                        while (rs.next()) {
                            ps.setInt(1, orderId);
                            ps.setInt(2, rs.getInt("product_id"));
                            ps.setInt(3, rs.getInt("quantity"));
                            ps.setDouble(4, rs.getDouble("price"));
                            ps.addBatch();
                        }
                    }

                    ps.executeBatch();
                }

                try (PreparedStatement ps =
                         con.prepareStatement(clearCartSql)) {

                    if (userId != null) {
                        ps.setInt(1, userId);
                    } else {
                        ps.setString(1, sessionId);
                    }

                    ps.executeUpdate();
                }

                con.commit();
                return orderId;

            } catch (Exception e) {
                con.rollback();
                throw e;

            } finally {
                con.setAutoCommit(true);
            }

        } catch (Exception e) {
            throw new RuntimeException(
                "Could not place order", e
            );
        }
    }

    /* GET ORDER HISTORY */

    public List<Map<String, Object>> getOrderHistory(
            String sessionId) {
        return getOrderHistory(null, sessionId);
    }

    public List<Map<String, Object>> getOrderHistory(
            Integer userId, String sessionId) {

        String sql;

        if (userId != null) {
            sql = """
                SELECT order_id, total_amount,
                       order_status, order_date
                FROM orders
                WHERE user_id = ?
                ORDER BY order_date DESC
                """;
        } else {
            sql = """
                SELECT order_id, total_amount,
                       order_status, order_date
                FROM orders
                WHERE user_id IS NULL
                  AND guest_session_id = ?
                ORDER BY order_date DESC
                """;
        }

        List<Map<String, Object>> orders = new ArrayList<>();

        try (Connection con = dataSource.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            if (userId != null) {
                ps.setInt(1, userId);
            } else {
                ps.setString(1, sessionId);
            }

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {

                    Map<String, Object> order = new HashMap<>();

                    order.put("orderId", rs.getInt("order_id"));
                    order.put("totalAmount",
                              rs.getDouble("total_amount"));
                    order.put("orderStatus",
                              rs.getString("order_status"));
                    order.put("orderDate",
                              rs.getTimestamp("order_date"));

                    order.put("deliverySteps", List.of(
                        "Order Placed",
                        "Packed",
                        "Out for Delivery",
                        "Delivered"
                    ));

                    orders.add(order);
                }
            }

        } catch (SQLException e) {
            throw new RuntimeException(
                "Could not load order history", e
            );
        }

        return orders;
    }

    /* GET INDIVIDUAL ORDER DETAILS */

    public List<Map<String, Object>> getOrderItems(
            int orderId, String sessionId) {
        return getOrderItems(orderId, null, sessionId);
    }

    public List<Map<String, Object>> getOrderItems(
            int orderId, Integer userId, String sessionId) {

        String sql;

        if (userId != null) {
            sql = """
                SELECT p.product_name, oi.quantity, oi.price,
                       (oi.quantity * oi.price) AS subtotal
                FROM order_items oi
                JOIN products p
                    ON oi.product_id = p.product_id
                JOIN orders o
                    ON oi.order_id = o.order_id
                WHERE o.order_id = ?
                  AND o.user_id = ?
                """;
        } else {
            sql = """
                SELECT p.product_name, oi.quantity, oi.price,
                       (oi.quantity * oi.price) AS subtotal
                FROM order_items oi
                JOIN products p
                    ON oi.product_id = p.product_id
                JOIN orders o
                    ON oi.order_id = o.order_id
                WHERE o.order_id = ?
                  AND o.user_id IS NULL
                  AND o.guest_session_id = ?
                """;
        }

        List<Map<String, Object>> items = new ArrayList<>();

        try (Connection con = dataSource.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, orderId);

            if (userId != null) {
                ps.setInt(2, userId);
            } else {
                ps.setString(2, sessionId);
            }

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {

                    Map<String, Object> item = new HashMap<>();

                    item.put("productName",
                             rs.getString("product_name"));
                    item.put("quantity",
                             rs.getInt("quantity"));
                    item.put("price",
                             rs.getDouble("price"));
                    item.put("subtotal",
                             rs.getDouble("subtotal"));

                    items.add(item);
                }
            }

        } catch (SQLException e) {
            throw new RuntimeException(
                "Could not load order details", e
            );
        }

        return items;
    }
}
