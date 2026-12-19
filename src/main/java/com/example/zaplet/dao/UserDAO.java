
package com.example.zaplet.dao;

import com.example.zaplet.model.User;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class UserDAO {

    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserDAO(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    // SIGNUP
    public boolean registerUser(User user) {

        String checkSql = "SELECT COUNT(*) FROM users WHERE email = ?";

        Integer count = jdbcTemplate.queryForObject(
                checkSql,
                Integer.class,
                user.getEmail()
        );

        if (count != null && count > 0) {
            return false;
        }

        String hashedPassword =
                passwordEncoder.encode(user.getPassword());

        String sql = """
                INSERT INTO users (name, email, password_hash)
                VALUES (?, ?, ?)
                """;

        jdbcTemplate.update(
                sql,
                user.getName(),
                user.getEmail(),
                hashedPassword
        );

        return true;
    }

    // LOGIN
    public User loginUser(String email, String password) {

        String sql = """
                SELECT user_id, name, email, password_hash
                FROM users
                WHERE email = ?
                """;

        List<User> users = jdbcTemplate.query(sql, (rs, rowNum) -> {

            User user = new User();

            user.setUserId(rs.getInt("user_id"));
            user.setName(rs.getString("name"));
            user.setEmail(rs.getString("email"));
            user.setPassword(rs.getString("password_hash"));

            return user;

        }, email);

        if (users.isEmpty()) {
            return null;
        }

        User user = users.get(0);

        if (passwordEncoder.matches(password, user.getPassword())) {
            user.setPassword(null);
            return user;
        }

        return null;
    }
}

