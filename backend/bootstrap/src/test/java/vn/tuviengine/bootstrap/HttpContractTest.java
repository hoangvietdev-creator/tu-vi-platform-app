package vn.tuviengine.bootstrap;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("standalone")
class HttpContractTest {
    @Autowired MockMvc http;

    @Test
    void looksUpLeapMonthWithoutCredentials() throws Exception {
        http.perform(
                        post("/api/v1/calendar/lookup")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                            {"date":"2023-03-22","time":"23:30"}
                            """))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.day.lunarDate.leap").value(true))
                .andExpect(
                        jsonPath("$.interval.startInclusive").value("2023-03-22T23:00:00+07:00"));
    }

    @Test
    void returnsProblemForInvalidDates() throws Exception {
        http.perform(
                        post("/api/v1/calendar/lookup")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                            {"date":"1989-01-01"}
                            """))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        http.perform(
                        post("/api/v1/calendar/lookup")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").isNotEmpty());
    }

    @Test
    void returnsCalculatedNatalChartAndExplicitLeapMonthState() throws Exception {
        http.perform(
                        post("/api/v1/charts/natal")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                            {"date":"1998-06-15","time":"12:30","gender":"MALE"}
                            """))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.chart.palaces.length()").value(12))
                .andExpect(jsonPath("$.chart.lifeBranch").value(0))
                .andExpect(jsonPath("$.chart.napAm").value("Thành Đầu Thổ"));
        http.perform(
                        post("/api/v1/charts/natal")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                            {"lunarDate":{"year":2023,"month":2,"day":1,"leap":true},"time":"12:30","gender":"MALE"}
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.day.lunarDate.leap").value(true))
                .andExpect(jsonPath("$.chart").isEmpty());
    }

    @Test
    void rejectsUnknownSearchStarsWithStructuredError() throws Exception {
        http.perform(
                        post("/api/v1/charts/search")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
                            {"from":"2025-01-01","through":"2025-02-01","mode":"ALL",
                             "conditions":[{"branch":0,"kind":"STAR","value":"unknown"}]}
                            """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").exists());
    }

    @Test
    void exportsWholeCalendarQueryDespitePageLimitAndCursor() throws Exception {
        var result =
                http.perform(
                                post("/api/v1/calendar/search/export")
                                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                                        .param(
                                                "query",
                                                """
                            {"from":"2025-01-01","through":"2025-04-30","after":"2025-03-01","limit":1}
                            """))
                        .andExpect(status().isOk())
                        .andExpect(
                                header().string(
                                                "Content-Disposition",
                                                "attachment; filename=\"tuvi-lich.csv\""))
                        .andReturn();
        var csv = result.getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        org.assertj.core.api.Assertions.assertThat(csv.lines()).hasSize(121);
        org.assertj.core.api.Assertions.assertThat(csv).contains("2025-01-01", "2025-04-30");
    }

    @Test
    void exportsNatalRatHourAsTwoWindowsAndRejectsInvalidFilters() throws Exception {
        var result =
                http.perform(
                                post("/api/v1/charts/search/export")
                                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                                        .param(
                                                "query",
                                                """
                            {"from":"2025-01-29","through":"2025-01-29","hourBranch":0,"gender":"MALE","mode":"ALL",
                             "conditions":[],"weight":{"accepted":[34]}}
                            """))
                        .andExpect(status().isOk())
                        .andReturn();
        var csv = result.getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        org.assertj.core.api.Assertions.assertThat(csv.lines()).hasSize(3);
        org.assertj.core.api.Assertions.assertThat(csv)
                .contains("2025-01-29T00:00+07:00", "2025-01-29T23:00+07:00");
        http.perform(
                        post("/api/v1/charts/search/export")
                                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                                .param("query", "{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void protectsTesteringAndItsAssets() throws Exception {
        for (String route :
                new String[] {
                    "/api/testering",
                    "/api/testering/index.html",
                    "/api/testering/health",
                    "/api/v1/internal/diagnostics/health"
                }) {
            http.perform(get(route)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    @WithMockUser(authorities = "USER")
    void deniesEngineeringEndpointsToOrdinaryUser() throws Exception {
        http.perform(get("/api/testering")).andExpect(status().isForbidden());
        http.perform(get("/api/v1/internal/diagnostics/health")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = "OBSERVABILITY_VIEWER")
    void makesEngineeringMetricsAvailableToEngineers() throws Exception {
        http.perform(get("/api/testering/health"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/api/testering/index.html"));
        http.perform(get("/api/v1/internal/diagnostics/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.heapBytes").isNumber());
    }
}
