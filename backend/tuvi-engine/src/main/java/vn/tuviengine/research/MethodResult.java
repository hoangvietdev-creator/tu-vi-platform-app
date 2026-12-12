package vn.tuviengine.research;

import java.util.List;
import java.util.Map;

public record MethodResult(List<Section> sections, List<String> trace, Map<String, String> facts) {
    public MethodResult {
        sections = List.copyOf(sections);
        trace = List.copyOf(trace);
        facts = java.util.Collections.unmodifiableMap(new java.util.TreeMap<>(facts));
    }

    public record Section(String title, List<Cell> cells) {}

    public record Cell(String id, String label, String value) {}
}
