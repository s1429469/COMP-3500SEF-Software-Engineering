package com.mu88.backend.business.repository;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class BusinessRepository {
    private final JdbcTemplate jdbc;

    public BusinessRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> list(String sql, Object... args) {
        var rows = jdbc.queryForList(sql, args);
        for (var row : rows) {
            row.replaceAll((name, value) -> {
                if (value instanceof java.sql.Timestamp timestamp) {
                    var local = timestamp.toLocalDateTime();
                    if (name.equalsIgnoreCase("slotDate") || name.equalsIgnoreCase("responseDue")
                            || name.equalsIgnoreCase("serviceDate")) return local.toLocalDate();
                    return local;
                }
                if (value instanceof java.sql.Date date) return date.toLocalDate();
                return value;
            });
        }
        return rows;
    }

    public Map<String, Object> one(String sql, Object... args) {
        List<Map<String, Object>> rows = list(sql, args);
        if (rows.isEmpty()) {
            throw new com.mu88.backend.business.service.BusinessFailure(404, "Record not found");
        }
        return rows.getFirst();
    }

    public long count(String sql, Object... args) {
        Long result = jdbc.queryForObject(sql, Long.class, args);
        return result == null ? 0 : result;
    }

    public int update(String sql, Object... args) {
        return jdbc.update(sql, statement -> bind(statement, args));
    }

    public long insert(String sql, String keyColumn, Object... args) {
        KeyHolder holder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, new String[]{keyColumn});
            bind(statement, args);
            return statement;
        }, holder);
        return holder.getKey().longValue();
    }

    private static void bind(java.sql.PreparedStatement statement, Object[] args) throws java.sql.SQLException {
        for (int i = 0; i < args.length; i++) {
            // Explicit null binding avoids Oracle's unsupported inferred type for COALESCE parameters.
            if (args[i] == null) statement.setNull(i + 1, java.sql.Types.VARCHAR);
            else if (args[i] instanceof byte[] bytes) statement.setBytes(i + 1, bytes);
            else statement.setObject(i + 1, args[i]);
        }
    }

    public byte[] bytes(String sql, Object... args) {
        return jdbc.queryForObject(sql, (result, index) -> result.getBytes(1), args);
    }

    public static Object value(Map<String, Object> row, String name) {
        for (var entry : row.entrySet()) {
            if (entry.getKey().equalsIgnoreCase(name)) return entry.getValue();
        }
        return null;
    }

    public static long id(Map<String, Object> row, String name) {
        Object value = value(row, name);
        return value == null ? 0 : ((Number) value).longValue();
    }

    public static String text(Map<String, Object> row, String name) {
        Object value = value(row, name);
        return value == null ? "" : value.toString();
    }
}
