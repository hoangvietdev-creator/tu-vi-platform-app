package vn.tuviengine.bootstrap;

import io.micrometer.core.instrument.MeterRegistry;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.actuate.health.HealthEndpoint;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.time.Instant;

@Controller
@RequestMapping("/api/testering")
class TesteringRoutes {
    @GetMapping({"", "/", "/health", "/checks"})
    String home() {
        return "forward:/api/testering/index.html";
    }

    @Configuration(proxyBeanMethods = false)
    static class Assets implements WebMvcConfigurer {
        private final String directory;

        Assets(@Value("${tuvi.testering.directory:apps/testering/dist}") String directory) {
            this.directory = directory;
        }

        @Override
        public void addResourceHandlers(ResourceHandlerRegistry registry) {
            String location = Path.of(directory).toAbsolutePath().normalize().toUri().toString();
            registry.addResourceHandler("/api/testering/**")
                    .addResourceLocations(location.endsWith("/") ? location : location + "/")
                    .setCacheControl(CacheControl.noStore());
        }
    }
}

@Controller
@RequestMapping("/api/v1/internal/diagnostics")
class DiagnosticsController {
    private final MeterRegistry metrics;
    private final HealthEndpoint health;

    DiagnosticsController(MeterRegistry metrics, HealthEndpoint health) {
        this.metrics = metrics;
        this.health = health;
    }

    @GetMapping("/health")
    @ResponseBody
    Snapshot snapshot() {
        return new Snapshot(
                Instant.now(),
                health.health().getStatus().getCode(),
                gauge("process.uptime"),
                gauge("process.cpu.usage"),
                sum("jvm.memory.used", "area", "heap"),
                gauge("jvm.threads.live"));
    }

    private Double gauge(String metric) {
        var gauge = metrics.find(metric).gauge();
        return gauge == null || !Double.isFinite(gauge.value()) ? null : gauge.value();
    }

    private Double sum(String metric, String key, String value) {
        var gauges = metrics.find(metric).tag(key, value).gauges();
        return gauges.isEmpty() ? null : gauges.stream().mapToDouble(gauge -> gauge.value()).sum();
    }

    record Snapshot(
            Instant observedAt,
            String status,
            Double uptimeSeconds,
            Double cpuFraction,
            Double heapBytes,
            Double liveThreads) {}
}
