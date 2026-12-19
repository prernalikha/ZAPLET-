
package com.example.zaplet.dao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

import javax.sql.DataSource;

import org.springframework.stereotype.Repository;

import com.example.zaplet.model.CartItem;

@Repository
public class CartDAO {

    private final DataSource dataSource;

    public CartDAO(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    // GET CART
    public List<CartItem> getCart(String sessionId) {
        return getCart(null, sessionId);
    }

    public List<CartItem> getCart(Integer userId, String sessionId) {

        if (userId != null) {
            mergeGuestCart(userId, sessionId);
        }

        List<CartItem> cart = new ArrayList<>();

        String sql = """
            SELECT p.product_id, p.product_name, p.price,
                   p.unit, c.quantity
            FROM cart_items c
            JOIN products p ON c.product_id = p.product_id
            WHERE
                (c.user_id = ? AND ? IS NOT NULL)
                OR
                (c.guest_session_id = ? AND ? IS NULL)
            ORDER BY c.cart_item_id
            """;

        try (Connection con = dataSource.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            if (userId == null) {
                ps.setNull(1, Types.INTEGER);
                ps.setNull(2, Types.INTEGER);
            } else {
                ps.setInt(1, userId);
                ps.setInt(2, userId);
            }

            ps.setString(3, sessionId);

            if (userId == null) {
                ps.setNull(4, Types.INTEGER);
            } else {
                ps.setInt(4, userId);
            }

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    cart.add(new CartItem(
                        rs.getInt("product_id"),
                        rs.getString("product_name"),
                        rs.getDouble("price"),
                        rs.getString("unit"),
                        rs.getInt("quantity")
                    ));
                }
            }

        } catch (SQLException e) {
            throw new RuntimeException("Could not load cart", e);
        }

        return cart;
    }

    // ADD ITEM
    public void addItem(String sessionId, int productId, int quantity) {
        addItem(null, sessionId, productId, quantity);
    }

    public void addItem(
            Integer userId,
            String sessionId,
            int productId,
            int quantity) {

        String sql;

        if (userId != null) {
            sql = """
                INSERT INTO cart_items
                (user_id, product_id, quantity, guest_session_id)
                VALUES (?, ?, ?, NULL)
                ON DUPLICATE KEY UPDATE
                quantity = quantity + ?
                """;
        } else {
            sql = """
                INSERT INTO cart_items
                (user_id, product_id, quantity, guest_session_id)
                VALUES (NULL, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                quantity = quantity + ?
                """;
        }

        try (Connection con = dataSource.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            if (userId != null) {
                ps.setInt(1, userId);
                ps.setInt(2, productId);
                ps.setInt(3, quantity);
                ps.setInt(4, quantity);
            } else {
                ps.setInt(1, productId);
                ps.setInt(2, quantity);
                ps.setString(3, sessionId);
                ps.setInt(4, quantity);
            }

            ps.executeUpdate();

        } catch (SQLException e) {
            throw new RuntimeException("Could not add cart item", e);
        }
    }

    // UPDATE QUANTITY
    public void updateQuantity(
            String sessionId,
            int productId,
            int quantity) {

        updateQuantity(null, sessionId, productId, quantity);
    }

    public void updateQuantity(
            Integer userId,
            String sessionId,
            int productId,
            int quantity) {

        String sql = userId != null
                ? """
                  UPDATE cart_items
                  SET quantity = ?
                  WHERE user_id = ? AND product_id = ?
                  """
                : """
                  UPDATE cart_items
                  SET quantity = ?
                  WHERE guest_session_id = ? AND product_id = ?
                  """;

        try (Connection con = dataSource.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, quantity);

            if (userId != null) {
                ps.setInt(2, userId);
            } else {
                ps.setString(2, sessionId);
            }

            ps.setInt(3, productId);
            ps.executeUpdate();

        } catch (SQLException e) {
            throw new RuntimeException("Could not update cart", e);
        }
    }

    // REMOVE ITEM
    public void removeItem(String sessionId, int productId) {
        removeItem(null, sessionId, productId);
    }

    public void removeItem(
            Integer userId,
            String sessionId,
            int productId) {

        String sql = userId != null
                ? """
                  DELETE FROM cart_items
                  WHERE user_id = ? AND product_id = ?
                  """
                : """
                  DELETE FROM cart_items
                  WHERE guest_session_id = ? AND product_id = ?
                  """;

        try (Connection con = dataSource.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            if (userId != null) {
                ps.setInt(1, userId);
            } else {
                ps.setString(1, sessionId);
            }

            ps.setInt(2, productId);
            ps.executeUpdate();

        } catch (SQLException e) {
            throw new RuntimeException("Could not remove cart item", e);
        }
    }

    // MERGE GUEST CART INTO USER CART
    private void mergeGuestCart(Integer userId, String sessionId) {

        if (userId == null || sessionId == null) {
            return;
        }

        String insertSql = """
            INSERT INTO cart_items
            (user_id, product_id, quantity, guest_session_id)
            SELECT ?, guest.product_id, guest.quantity, NULL
            FROM cart_items AS guest
            WHERE guest.guest_session_id = ?
            ON DUPLICATE KEY UPDATE
            quantity = cart_items.quantity + VALUES(quantity)
            """;

        String deleteSql = """
            DELETE FROM cart_items
            WHERE guest_session_id = ?
            """;

        try (Connection con = dataSource.getConnection()) {

            con.setAutoCommit(false);

            try (PreparedStatement insert =
                         con.prepareStatement(insertSql);
                 PreparedStatement delete =
                         con.prepareStatement(deleteSql)) {

                insert.setInt(1, userId);
                insert.setString(2, sessionId);
                insert.executeUpdate();

                delete.setString(1, sessionId);
                delete.executeUpdate();

                con.commit();

            } catch (SQLException e) {
                con.rollback();
                throw e;
            }

        } catch (SQLException e) {
            throw new RuntimeException("Could not merge guest cart", e);
        }
    }
}
