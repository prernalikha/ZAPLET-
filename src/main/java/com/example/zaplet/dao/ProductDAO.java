
package com.example.zaplet.dao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

import javax.sql.DataSource;

import org.springframework.stereotype.Repository;

import com.example.zaplet.model.Product;

@Repository
public class ProductDAO {

    private final DataSource dataSource;

    public ProductDAO(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public List<Product> getAllProducts() throws SQLException {

        List<Product> products = new ArrayList<>();

        String sql = """
                SELECT
                    product_id,
                    product_name,
                    category_id,
                    price,
                    unit,
                    description,
                    brand,
                    pack_quantity,
                    pack_unit,
                    protein_per_100g
                FROM products
                ORDER BY product_name, pack_quantity, price
                """;

        try (
                Connection connection = dataSource.getConnection();
                PreparedStatement statement =
                        connection.prepareStatement(sql);
                ResultSet resultSet = statement.executeQuery()
        ) {

            while (resultSet.next()) {

                double proteinValue =
                        resultSet.getDouble("protein_per_100g");

                Double protein = resultSet.wasNull()
                        ? null
                        : proteinValue;

                Product product = new Product(
                        resultSet.getInt("product_id"),
                        resultSet.getString("product_name"),
                        resultSet.getInt("category_id"),
                        resultSet.getDouble("price"),
                        resultSet.getString("unit"),
                        resultSet.getString("description"),
                        resultSet.getString("brand"),
                        resultSet.getDouble("pack_quantity"),
                        resultSet.getString("pack_unit"),
                        protein
                );

                products.add(product);
            }
        }

        return products;
    }
}
