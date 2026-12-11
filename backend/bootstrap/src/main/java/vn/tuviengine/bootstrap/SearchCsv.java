package vn.tuviengine.bootstrap;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.io.IOException;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;

final class SearchCsv {
    private SearchCsv() {}

    static <T> T readQuery(String encoded, ObjectMapper mapper, Class<T> type) {
        if (encoded.length() > 8000)
            throw new IllegalArgumentException("Truy vấn xuất tệp quá dài.");
        try {
            T result = mapper.readValue(encoded, type);
            if (result != null) return result;
        } catch (JsonProcessingException invalid) {
            throw new IllegalArgumentException("Truy vấn xuất tệp không hợp lệ.");
        }
        throw new IllegalArgumentException("Truy vấn xuất tệp không hợp lệ.");
    }

    static PrintWriter open(HttpServletResponse response, String filename, String... headers)
            throws IOException {
        response.setContentType("text/csv");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setHeader("Content-Disposition", "attachment; filename=\"" + filename + "\"");
        response.setHeader("Cache-Control", "no-store");
        var output = response.getWriter();
        output.write('\uFEFF');
        row(output, (Object[]) headers);
        return output;
    }

    static String lunar(VietnameseCalendar.LunarDate lunar) {
        return "%d-%02d-%02d".formatted(lunar.year(), lunar.month(), lunar.day());
    }

    static void row(PrintWriter writer, Object... values) {
        for (int index = 0; index < values.length; index++) {
            if (index > 0) writer.write(',');
            writer.write('"');
            if (values[index] != null) writer.write(values[index].toString().replace("\"", "\"\""));
            writer.write('"');
        }
        writer.write("\r\n");
    }
}
