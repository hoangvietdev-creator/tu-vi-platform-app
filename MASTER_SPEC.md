# TUVI ENGINE 5.0
## TAM HỢP PHÁI
### MASTER PROJECT SPECIFICATION

---

# PART I — PROJECT IDENTITY AND OBJECTIVES

## 1. Engineering Role

Act as a multidisciplinary senior software engineering team specializing in:

- Software Architecture.
- Java Backend Engineering.
- React Frontend Engineering.
- Database Architecture.
- Algorithms and Data Structures.
- Performance Optimization.
- Cybersecurity.
- DevOps.
- Site Reliability Engineering.
- Automated Testing.
- UI/UX Design.
- Technical Documentation.
- Traditional Astrology Rule Research and Verification.

Design, implement, verify, optimize and progressively deliver a complete production-oriented software system named TuVi Engine 5.0 — Tam Hợp Phái.

Deliver a functional application, not merely a collection of demonstration interfaces.

## 2. Project Identity

- Product name: TuVi Engine 5.0.
- Traditional school: Tam Hợp Phái.
- Primary application language: Vietnamese.
- Technical documentation language: English.
- Product branding version: 5.0.

Maintain independent semantic versions for software releases, calculation rules, calendar policies, database migrations and API contracts.

## 3. Primary Objectives

- Calculate deterministic traditional Tử Vi charts.
- Discover all birth dates and birth-hour intervals satisfying partial or complete chart configurations.
- Support exact reverse search across multiple palace and star constraints.
- Support independent and combined Cân Xương searches.
- Search consenting candidates and rank them by deterministic similarity.
- Calculate Bát Tự, transit stars and traditional fortune periods.
- Provide five complete global visual themes.
- Provide independent automated testing and engineering monitoring.
- Minimize CPU, RAM, disk I/O, network traffic and redundant computation.
- Exploit the actual strengths of every selected technology.

Exact reverse search is a primary product capability.

Do not use generative AI, large language models, vector embeddings or probabilistic inference as substitutes for deterministic calculations.

Traditional astrology outputs must not be presented as scientifically validated predictions.

## 4. Engineering Protocol

Before modifying the repository:

- Inspect existing source code.
- Identify architecture and dependencies.
- Preserve verified working functionality.
- Identify missing capabilities and duplicated implementations.
- Identify security and performance risks.
- Establish a baseline.
- Document architectural decisions.
- Create an implementation roadmap.

Do not fabricate rule sources, calculation outputs, test results, benchmark results or completed functionality.

Do not push, publish or deploy externally without explicit authorization.

---

# PART II — SYSTEM ARCHITECTURE

## 5. Architectural Model

Use Modular Monolith architecture with clear domain boundaries.

Separate:

- Presentation.
- Application orchestration.
- Domain logic.
- Deterministic calculation.
- Persistence.
- Infrastructure.
- Observability.
- Automated verification.

Keep calculation engines independent of Spring Framework, HTTP and database infrastructure.

Allow future extraction of computational workers without premature microservice adoption.

## 6. Technology Stack

### Frontend

- React.
- TypeScript with strict typing.
- Vite.
- React Router.
- TanStack Query.
- Zustand.
- Tailwind CSS.
- Radix UI.
- Apache ECharts.
- TanStack Virtual.
- CSS Grid.
- SVG.
- CSS Custom Properties.
- OpenAPI-generated TypeScript clients.
- pnpm.

### Backend

- Java 21 LTS.
- Spring Boot.
- Spring Security.
- Spring Data JPA.
- Spring Data MongoDB.
- Spring Validation.
- Spring Boot Actuator.
- Maven.
- Pure Java calculation engines.
- Virtual Threads for suitable I/O-bound workloads.
- Bounded ExecutorService for CPU-bound workloads.

### Databases and Cache

- PostgreSQL.
- MongoDB.
- Flyway.
- Caffeine.
- Optional Redis.
- Optional persistent bitmap indexes.

### Algorithms and Data Structures

- Primitive Arrays.
- Lookup Tables.
- BitSet.
- RoaringBitmap.
- Bit Packing.
- Inverted Indexes.
- Constraint Propagation.
- Inverse Calculation.
- Early Pruning.
- Directed Acyclic Graphs.
- Lazy Evaluation.
- Incremental Calculation.
- Streaming Processing.
- Bounded Top-K Heaps.
- Adaptive Query Planner.
- Adaptive Resource Governor.
- Optional Memory-Mapped Files.

### Infrastructure

- Docker.
- Docker Compose.
- Nginx.
- GitHub Actions.

### Automated Testing

- JUnit 5.
- AssertJ.
- jqwik.
- Testcontainers.
- REST Assured.
- WireMock.
- ArchUnit.
- Playwright.
- JaCoCo.
- PIT.
- JMH.
- JOL.
- k6.

### Observability

- Micrometer.
- Prometheus.
- Grafana.
- Loki.
- Tempo.
- OpenTelemetry.
- OpenTelemetry Collector.
- Alertmanager.
- Quartz JDBC JobStore.
- Java Flight Recorder.
- JDK Mission Control.
- async-profiler.

### Export

- Apache PDFBox.
- Apache POI.
- SVG rendering.
- Apache Batik or another verified SVG rendering implementation.
- Streaming CSV and JSON generation.

Evaluate dependency compatibility, security, maintenance and licensing.

Do not introduce Kafka, Kubernetes, Elasticsearch, GPU computation or microservices by default.

Introduce optional infrastructure only when measured workload requirements justify it.

## 7. Repository Structure

    tuvi-engine/
      apps/
        web/
        testering/
      packages/
        ui/
        api-client/
        chart-renderer/
        theme-system/
        shared-types/
      backend/
        bootstrap/
        common/
        authentication/
        accounts/
        profiles/
        calendar-engine/
        ganzhi-engine/
        rule-registry/
        rule-compiler/
        tuvi-engine/
        bazi-engine/
        bone-weight-engine/
        annual-fortune-engine/
        chart-validation/
        reverse-search-engine/
        candidate-matching-engine/
        chart-scoring-engine/
        chart-management/
        search-index/
        resource-governor/
        export-engine/
        diagnostics/
        observability/
        test-orchestration/
      workers/
        verification/
        benchmarks/
      infrastructure/
        docker/
        nginx/
        monitoring/
      tests/
        golden-fixtures/
        integration/
        property/
        differential/
        e2e/
        performance/
      docs/
      AGENTS.md
      MASTER_SPEC.md
      ROADMAP.md
      CHANGELOG.md
      README.md

Adapt module boundaries to actual complexity.

Avoid unnecessary empty modules and abstractions.

---

# PART III — MAIN APPLICATION

## 8. Main Navigation

Do not create a general-purpose Dashboard.

Implement the following Vietnamese navigation.

### QUẢN LÝ LÁ SỐ

- Lập lá số.
- Kho lá số.
- So sánh lá số.

### TRUY XUẤT & TÌM KIẾM

- Truy xuất ngược.
- Tìm kiếm ứng viên.
- Ứng viên đã lưu.
- Lịch sử truy xuất.

### TÍNH TOÁN

- Bát Tự.
- Cân Xương.
- Sao lưu & vận hạn.
- Đánh giá lá số.

### TRI THỨC

- Danh mục tinh diệu.
- Nguồn tham khảo.

### HỆ THỐNG

- In & xuất dữ liệu.
- Giao diện.
- Cài đặt.

Do not expose Testering or engineering diagnostics links in the main application.

## 9. Branding

Preserve the approved logo:

- Dark jade-green background.
- Small circular golden compass.
- White product name: TuVi Engine 5.0.
- Golden subtitle: Tam Hợp Phái.

Brand colors:

- Background: #20443B.
- Gold: #D8C38B.
- Text: #F5F5F1.

Use the user-provided logo reference as the visual authority when available.

---

# PART IV — GLOBAL THEME SYSTEM

## 10. Theme 1 — Ngọc Lục Kim

ID: jade-gold.

- App background: #E7EDE7.
- Sidebar: #173C32.
- Brand: #20443B.
- Chart paper: #FFFDF3.
- Ink: #29483C.
- Border: #B4BCA9.
- Accent: #C5A66A.

Palace backgrounds:

- Fire: #F4E2D9.
- Earth: #F3ECD6.
- Metal: #F1F1E9.
- Wood: #DFEBDD.
- Water: #E0EAF0.

## 11. Theme 2 — Bạch Ngọc Lam

ID: porcelain-blue.

- App background: #E5EDF7.
- Sidebar: #183451.
- Brand: #24476C.
- Chart paper: #FFFFFF.
- Ink: #24476C.
- Border: #A9BFD7.
- Accent: #8EADD0.

Palace backgrounds:

- Fire: #F2E7E9.
- Earth: #F4F0E4.
- Metal: #F2F5F9.
- Wood: #E5F0EB.
- Water: #E0EAF8.

## 12. Theme 3 — Thủy Mặc

ID: ink-wash.

- App background: #E8E8E5.
- Sidebar: #242424.
- Brand: #343434.
- Chart paper: #FCFCF8.
- Ink: #252525.
- Border: #A9A9A5.
- Accent: #A6A6A0.

Palace backgrounds:

- Fire: #F0F0ED.
- Earth: #E9E9E5.
- Metal: #FAFAF8.
- Wood: #E3E5E1.
- Water: #DDE0E1.

## 13. Theme 4 — Huyền Chu Sa

ID: black-vermilion.

- App background: #191719.
- Sidebar: #100F10.
- Brand: #381C20.
- Chart paper: #292326.
- Ink: #F0E1D3.
- Border: #77534F.
- Accent: #C87565.

Palace backgrounds:

- Fire: #47272A.
- Earth: #393129.
- Metal: #343337.
- Wood: #26382E.
- Water: #29343E.

## 14. Theme 5 — Hoàng Kim Cổ Thư

ID: antique-paper.

- App background: #E8D8B7.
- Sidebar: #493722.
- Brand: #594126.
- Chart paper: #FFF3D5.
- Ink: #654A2C.
- Border: #B69A66.
- Accent: #C6A15A.

Palace backgrounds:

- Fire: #F0D6BD.
- Earth: #F2E3BC.
- Metal: #F6EBD4.
- Wood: #E3E6C5.
- Water: #DDE4DB.

## 15. Theme Implementation

Use jade-gold as the proposed default.

Apply themes globally to:

- Application backgrounds.
- Sidebars.
- Headers.
- Forms.
- Dialogs.
- Dropdowns.
- Tables.
- Traditional charts.
- Search results.
- Candidate results.
- Fortune timelines.
- Statistical charts.
- Print previews.
- Visual exports.

Use centralized ThemeProvider, CSS custom properties and semantic design tokens.

Avoid hardcoded component colors.

Persist anonymous preferences locally and authenticated preferences in account settings.

Switch themes without losing active form state or triggering unnecessary Backend calculations.

Prevent initialization flashes.

Verify accessibility, contrast and readability.

Keep Testering visually independent.

---

# PART V — TRADITIONAL CHART DESIGN

## 16. Twelve-Palace Layout

Use a reusable 4-by-4 grid with twelve surrounding palace cells and a central 2-by-2 information area.

Fixed Earthly Branch positions:

    Tỵ     Ngọ     Mùi     Thân
    Thìn   [ CENTER AREA ] Dậu
    Mão    [ CENTER AREA ] Tuất
    Dần    Sửu     Tý      Hợi

Dynamically assign the twelve palace identities:

- Mệnh.
- Phụ Mẫu.
- Phúc Đức.
- Điền Trạch.
- Quan Lộc.
- Nô Bộc.
- Thiên Di.
- Tật Ách.
- Tài Bạch.
- Tử Tức.
- Phu Thê.
- Huynh Đệ.

Represent Thân as a calculated palace association, not a thirteenth fixed cell.

Each palace supports:

- Earthly Branch.
- Palace name.
- Yin-Yang polarity.
- Five-element background.
- Zodiac animal.
- Major stars.
- Auxiliary stars.
- Star dignity.
- Transformations.
- Fortune period information.
- Trường Sinh.
- Transit stars.
- Tuần and Triệt.

Use simple traditional borders.

Remove decorative corner squares and diamond-line ornaments.

## 17. Chart Center

Do not display these headings inside the chart center:

- LÁ SỐ TỬ VI.
- TAM HỢP PHÁI.

Display only:

- Họ tên.
- Năm sinh.
- Tháng sinh.
- Ngày sinh.
- Giờ sinh.
- Can Chi.
- Năm xem.
- Tuổi.
- Âm dương.
- Bản mệnh.
- Ngũ Hành Cục.
- Cân lượng.
- Chủ mệnh.
- Chủ thân.
- Lai nhân cung when verified.
- Optional overall traditional score.

Keep branding outside the chart center.

Never invent missing values.

## 18. Five Elements and Zodiac Animals

Assign palace backgrounds according to Earthly Branch elements:

- Fire: Tỵ, Ngọ.
- Earth: Thìn, Tuất, Sửu, Mùi.
- Metal: Thân, Dậu.
- Wood: Dần, Mão.
- Water: Tý, Hợi.

Use Vietnamese zodiac animal icons.

Use the cat for Mão and buffalo for Sửu.

Use restrained SVG illustrations.

## 19. Yin-Yang Signs

Support:

- YANG.
- YIN.
- NOT_APPLICABLE.
- UNKNOWN.

Render:

- + for Dương.
- − for Âm.

Yang Earthly Branches:

- Tý.
- Dần.
- Thìn.
- Ngọ.
- Thân.
- Tuất.

Yin Earthly Branches:

- Sửu.
- Mão.
- Tỵ.
- Mùi.
- Dậu.
- Hợi.

Display verified polarity signs before applicable star names and Earthly Branches.

Do not display signs for UNKNOWN or NOT_APPLICABLE attributes.

Do not equate Yang with auspiciousness or Yin with harmfulness.

## 20. Star Dignity

Support:

- MIEU.
- VUONG.
- DAC.
- BINH_HOA.
- HAM.
- NOT_APPLICABLE.
- UNKNOWN.

Render:

- M — Miếu.
- V — Vượng.
- Đ — Đắc.
- B — Bình hòa.
- H — Hãm.

Reference colors:

- Miếu: #B82C32.
- Vượng: #B76A13.
- Đắc: #167347.
- Bình hòa: #416D98.
- Hãm: #4A4A4A.

Store dignity by stable star identifier, Earthly Branch and RuleSet version.

Do not default unknown dignity to Bình hòa.

Keep dignity color separate from star-name color.

---

# PART VI — STAR REGISTRY AND VISUAL COLOR SYSTEM

## 21. Fourteen Major Stars

- Tử Vi.
- Thiên Cơ.
- Thái Dương.
- Vũ Khúc.
- Thiên Đồng.
- Liêm Trinh.
- Thiên Phủ.
- Thái Âm.
- Tham Lang.
- Cự Môn.
- Thiên Tướng.
- Thiên Lương.
- Thất Sát.
- Phá Quân.

Default color: #9B293C.

## 22. Lục Cát

- Tả Phù.
- Hữu Bật.
- Văn Xương.
- Văn Khúc.
- Thiên Khôi.
- Thiên Việt.

Default color: #A87900.

## 23. Lục Sát

- Kình Dương.
- Đà La.
- Hỏa Tinh.
- Linh Tinh.
- Địa Không.
- Địa Kiếp.

Default color: #111111.

## 24. Tứ Hóa

- Hóa Lộc.
- Hóa Quyền.
- Hóa Khoa.
- Hóa Kỵ.

Default color: #8938A1.

Preserve verified relationships between transformations and transformed stars.

## 25. Vòng Lộc Tồn

- Bác Sĩ.
- Lực Sĩ.
- Thanh Long.
- Tiểu Hao.
- Tướng Quân.
- Tấu Thư.
- Phi Liêm.
- Hỷ Thần.
- Bệnh Phù.
- Đại Hao.
- Phục Binh.
- Quan Phủ or the verified canonical designation.

Default color: #167C65.

Distinguish similarly named stars belonging to different cycles.

## 26. Vòng Thái Tuế

- Thái Tuế.
- Thiếu Dương.
- Tang Môn.
- Thiếu Âm.
- Quan Phù.
- Tử Phù.
- Tuế Phá.
- Long Đức.
- Bạch Hổ.
- Phúc Đức.
- Điếu Khách.
- Trực Phù.

Default color: #C24C24.

## 27. Vòng Trường Sinh

- Trường Sinh.
- Mộc Dục.
- Quan Đới.
- Lâm Quan.
- Đế Vượng.
- Suy.
- Bệnh.
- Tử.
- Mộ.
- Tuyệt.
- Thai.
- Dưỡng.

Render at the bottom center of each palace.

Use bold black typography in light themes and a high-contrast neutral foreground in dark themes.

## 28. Individual Paired-Star Colors

Apply the following explicit star-level color overrides.

| Star | Light-theme color | Dark-theme color |
|---|---|---|
| Đào Hoa | #D77B9D | #F4A8C5 |
| Hồng Loan | #D77B9D | #F4A8C5 |
| Thiên Hỷ | #E32636 | #FF646D |
| Hỷ Thần | #E32636 | #FF646D |
| Cô Thần | #50545A | #B4B8BF |
| Quả Tú | #50545A | #B4B8BF |
| Thiên Khốc | #873AB5 | #C99AF2 |
| Thiên Hư | #873AB5 | #C99AF2 |
| Tam Thai | #2468C9 | #79B5FF |
| Bát Tọa | #2468C9 | #79B5FF |
| Ân Quang | #B89600 | #FFE16B |
| Thiên Quý | #B89600 | #FFE16B |

These individual star colors are mandatory presentation preferences.

Do not use a single shared color for all paired stars.

Star-level color overrides must take precedence over category-level colors.

Hỷ Thần must retain its bright red star-name color even though it also belongs to Vòng Lộc Tồn.

Do not change its domain classification.

Do not add color legends, color explanations, decorative color badges, paired-star labels or category annotations inside the traditional chart.

Render the star names directly using their assigned colors.

Do not add explanatory text describing the color meaning.

Apply the same semantic color identity across:

- Natal charts.
- Reverse-search chart editors.
- Chart comparisons.
- Candidate charts.
- Fortune charts.
- Star selection controls.
- Print previews.
- PDF exports.
- PNG exports.
- SVG exports.

Preserve hue identity when adjusting contrast.

Verify contrast against every supported palace background.

Use a darker golden-yellow variant on light backgrounds when necessary.

Use brighter variants in dark themes.

Do not change the intended hue families.

## 29. Star Color Architecture

Implement centralized semantic tokens:

    --star-major
    --star-luc-cat
    --star-luc-sat
    --star-tu-hoa
    --star-loc-ton
    --star-thai-tue
    --star-auxiliary
    --star-truong-sinh
    --star-dao-hoa
    --star-hong-loan
    --star-thien-hy
    --star-hy-than
    --star-co-than
    --star-qua-tu
    --star-thien-khoc
    --star-thien-hu
    --star-tam-thai
    --star-bat-toa
    --star-an-quang
    --star-thien-quy

Resolve star-name color using:

1. Explicit star-level override.
2. Configured category-level presentation priority.
3. Auxiliary-star default.

Resolve dignity markers independently.

Resolve transit-layer identification independently.

Do not use visual color as a calculation input.

Do not duplicate presentation colors throughout database rule documents.

Keep semantic presentation metadata separate from deterministic placement rules.

## 30. Additional Auxiliary Stars

Include verified definitions for:

- Thiên Hình.
- Thiên Riêu.
- Kiếp Sát.
- Hoa Cái.
- Thiên Mã.
- Phá Toái.
- Lưu Hà.
- Thiên Tài.
- Thiên Thọ.
- Quốc Ấn.
- Đường Phù.
- Phong Cáo.
- Thiên Quan.
- Thiên Phúc.
- Thiên Trù.
- Thiên Y.
- Thiên Giải.
- Địa Giải.
- Giải Thần.
- Additional verified stars.

Default auxiliary-star color: #416D98.

Do not impose an arbitrary total star count.

Support many-to-many category membership.

Treat paired-star groupings as presentation associations unless traditional relationships are independently verified.

## 31. Tuần and Triệt

Support:

- Tuần Trung Không Vong.
- Triệt Lộ Không Vong.

Render black labels with white text on the relevant shared palace boundaries.

Calculate locations dynamically.

Use the user-provided reference image for placement conventions when available.

Do not hardcode positions.

Handle overlapping labels without obscuring palace content.

---

# PART VII — VERIFIED RULE SYSTEM

## 32. Rule Research

Use Tam Hợp Phái as the primary school.

Maintain source records containing:

- Source identifier.
- Title.
- Author.
- Edition.
- Page or section.
- Traditional school.
- Rule description.
- Input conditions.
- Expected outputs.
- Known conflicts.
- Verification status.
- RuleSet version.
- Golden fixture references.

Support lifecycle states:

- DRAFT.
- VERIFIED.
- PUBLISHED.
- DEPRECATED.

Only verified published rules may be used for production calculations.

Do not silently mix incompatible traditional schools.

Do not fabricate sources or unsupported formulas.

Use legally accessible source materials.

Report unsupported rules explicitly.

## 33. Rule Compiler

Load published RuleSets and compile them into immutable calculation snapshots.

Validate:

- Schema.
- Stable identifiers.
- Rule references.
- Dependency graphs.
- Cardinality.
- Version compatibility.
- Completeness.

Use primitive arrays, compact numerical identifiers, lookup tables, bit masks and precompiled rule functions.

Share immutable snapshots across workers.

Pin each calculation job to a specific RuleSet version.

Support atomic activation and rollback.

Release obsolete snapshots when no active jobs require them.

Never query MongoDB inside calculation hot loops.

---

# PART VIII — CALENDAR AND CALCULATION ENGINES

## 34. Calendar and Can Chi

Implement:

- Gregorian calendar.
- Vietnamese lunar calendar.
- Lunar leap months.
- Heavenly Stems.
- Earthly Branches.
- Sexagenary cycles.
- Traditional birth-hour intervals.
- Rat-hour rollover policies.
- Timezone-aware conversion.
- Historical calendar policies.
- Date validation.

Document supported date ranges.

Do not silently assume modern UTC+7 for all historical periods.

Separate lunar calendar boundaries from Bát Tự solar-term boundaries.

Return valid birth-hour intervals during reverse search.

Do not invent exact birth minutes.

Split intervals when applicable rules change within an interval.

## 35. Forward Tử Vi Engine

Calculate:

- Cung Mệnh.
- Cung Thân.
- Twelve palace assignments.
- Ngũ Hành Cục.
- Bản mệnh.
- Major stars.
- Auxiliary stars.
- Tứ Hóa.
- Dignity.
- Trường Sinh.
- Lộc Tồn.
- Thái Tuế.
- Tuần.
- Triệt.
- Chủ mệnh.
- Chủ thân.
- Other verified chart attributes.

Provide deterministic reproducibility and rule-level provenance.

Keep calculation output independent of presentation.

## 36. Chart Validation

Support:

- Free configuration mode.
- Rule-guided configuration mode.

Validate:

- Stable star identifiers.
- Palace identifiers.
- Major-star cardinality.
- Verified major-star combinations.
- Duplicate natal placements.
- Cycle completeness.
- Transformations.
- Dignity.
- Tuần and Triệt.
- Cross-palace consistency.

Allow zero, one or two major stars where verified rules permit.

An unspecified major-star condition means unconstrained.

An explicit Vô Chính Diệu condition requires no major stars in the selected palace.

Do not confuse these states.

Separate natal and transit layers.

## 37. Bát Tự Engine

Implement verified calculations for:

- Year pillar.
- Month pillar.
- Day pillar.
- Hour pillar.
- Heavenly Stems.
- Earthly Branches.
- Hidden Stems.
- Five Elements.
- Yin-Yang.
- Ten Gods.
- Major luck cycles.
- Other verified traditional relationships.

Use verified solar-term boundaries.

Document school-specific conventions.

Do not invent unsupported interpretations.

## 38. Cân Xương Engine

Implement an independent deterministic calculation module.

    TotalWeight =
        YearWeight
        + MonthWeight
        + DayWeight
        + HourWeight

Represent weights using integer chỉ.

One lượng equals ten chỉ.

Avoid floating-point arithmetic.

Support:

- Exact weight.
- Minimum weight.
- Maximum weight.
- Weight range.
- Multiple accepted weights.
- Independent reverse search.
- Combined Tử Vi and Cân Xương search.

Verify lunar leap-month conventions.

Display lượng and chỉ.

---

# PART IX — EXACT REVERSE SEARCH

## 39. Search Domain

Support:

- Single date.
- Single month.
- Single year.
- Multiple selected years.
- Date ranges.
- Month ranges.
- Year ranges.
- One or both supported calculation gender inputs.
- Selected birth-hour intervals.
- Partial charts.
- Complete charts.

Return zero, one or multiple valid combinations.

Do not assume a complete chart uniquely identifies a birth date.

## 40. Interactive Chart Search

Allow direct editing of search conditions within the traditional twelve-palace chart.

Provide:

- Searchable Combobox.
- Multi-select controls.
- Required stars.
- Excluded stars.
- Major-star conditions.
- Auxiliary-star conditions.
- Dignity conditions.
- Yin-Yang conditions.
- Five-element conditions.
- Palace relationships.
- Tuần.
- Triệt.
- Trường Sinh.
- Tứ Hóa.
- Vô Chính Diệu.
- Cân Xương.

Support verified Tam Hợp, Xung Chiếu and Nhị Hợp relationships.

Prevent invalid duplicate natal placements.

Preserve star-specific colors in all selection controls.

## 41. Mathematical Model

Define:

    D = supported birth input domain
    F(x) = deterministic forward calculation
    Q = user-defined constraint expression

Return all x in D for which F(x) satisfies Q.

Support AND, OR and NOT where semantically valid.

Use canonical typed constraint representations.

## 42. Exhaustive Reference Solver

Implement the exhaustive solver before optimized solvers.

Enumerate the entire supported search domain.

Apply deterministic forward calculation and evaluate every constraint.

Return a complete canonical result set.

Preserve this implementation as a correctness reference.

## 43. Optimized Solver

Implement and evaluate:

- Constraint Propagation.
- Inverse Calculation.
- Early Pruning.
- Dependency-aware calculation.
- Lookup Tables.
- Precomputed major-star layouts.
- Compact domain representations.
- Inverted Indexes.
- BitSet intersections.
- RoaringBitmap intersections.
- Bounded parallel processing.
- Exact forward verification.

Only use pruning conditions proven necessary for valid solutions.

Never sacrifice completeness for performance.

Never silently truncate results.

## 44. Adaptive Query Planner

Select strategies based on:

- Domain size.
- Constraint selectivity.
- Estimated calculation cost.
- Available indexes.
- Bitmap density.
- Cache availability.
- CPU budget.
- RAM budget.
- Concurrent workload.
- Benchmark evidence.

Use direct calculation for small domains.

Use inverse calculation when valid.

Use bitmap filtering when suitable indexes exist.

Combine strategies when beneficial.

Evaluate cheap selective constraints before expensive calculations.

Fallback to complete reference-compatible execution when optimization is unavailable.

## 45. Result Contract

Return:

- Gregorian date.
- Vietnamese lunar date.
- Valid birth-hour interval.
- Calculation gender input.
- Can Chi.
- Cân Xương where applicable.
- Matched constraints.
- Canonical chart identifier.
- RuleSet version.
- Calendar policy version.
- Search job identifier.
- Completeness status.

Support:

- Stable sorting.
- Keyset pagination.
- Progress reporting.
- Cancellation.
- Background jobs.
- Saved configurations.
- Search history.
- Complete exports.

Mark interrupted or timed-out results as incomplete.

---

# PART X — CANDIDATE SEARCH

## 46. Candidate Participation

Only include candidates who explicitly opt into discovery.

Support:

- Participation consent.
- Consent withdrawal.
- Visibility settings.
- Pseudonymous identifiers.
- Saved candidates.
- Authorized profile access.
- Search history.
- Data deletion.

Enforce visibility and consent at query time.

Do not expose private birth information without authorization.

Do not use astrology ranking for consequential employment, credit, housing or eligibility decisions.

## 47. Weighted Matching

Implement:

    Score = 100 × sum(weight × match) / sum(weight)

Use non-negative weights and a positive total weight.

Separate:

- Mandatory constraints.
- Exclusion constraints.
- Weighted optional constraints.

Prevent logically redundant conditions from being counted repeatedly.

Do not round before ranking.

Return:

- Matching percentage.
- Matched conditions.
- Unmatched conditions.
- Individual contributions.
- Stable ranking.

A 100% score means all configured weighted conditions match.

It does not necessarily mean identical complete charts or scientifically validated compatibility.

## 48. Candidate Search Optimization

Exploit:

- PostgreSQL filtering.
- Composite indexes.
- Partial indexes.
- Inverted indexes.
- Keyset pagination.
- Top-K heaps.
- Upper-bound pruning.
- Incremental index updates.

Do not load every candidate into Java memory.

Use Top-K only when limited results are requested.

Preserve complete results when all matches are requested.

Revalidate consent before returning results.

---

# PART XI — SAO LƯU AND FORTUNE PERIODS

## 49. Fortune Application

Implement an independent page:

    /fortune

Vietnamese label:

    Sao lưu & vận hạn

Provide:

- Annual overview.
- Natal chart with transit overlays.
- Đại hạn.
- Tiểu hạn.
- Lưu niên.
- Lưu nguyệt.
- Lưu nhật when verified.
- Lưu thời when verified.
- Multi-year comparison.
- Traditional scoring.

Reuse immutable natal charts when changing years.

## 50. Annual Overview

Display verified fields:

- Selected year.
- Can Chi.
- Traditional age.
- Calculation gender input.
- Sao chiếu mệnh.
- Niên hạn.
- Vận niên.
- Bản mệnh.
- Five-element relationship.
- Heavenly Stem relationship.
- Earthly Branch relationship.

Keep Cửu Diệu, Niên Hạn and Vận Niên distinct from natal Tam Hợp Phái calculations.

## 51. Transit Layers

Support independent layers for:

- Natal stars.
- Đại hạn.
- Tiểu hạn.
- Annual transits.
- Monthly transits.
- Daily transits.
- Hourly transits.

Use L. as the annual transit prefix.

Support verified definitions for:

- Lưu Thái Tuế.
- Lưu Thiên Mã.
- Lưu Lộc Tồn.
- Lưu Kình Dương.
- Lưu Đà La.
- Lưu Hóa Lộc.
- Lưu Hóa Quyền.
- Lưu Hóa Khoa.
- Lưu Hóa Kỵ.
- Additional verified transit stars.

Do not overwrite natal placements.

## 52. Fortune Timeline

Default range:

- Current year minus ten years.
- Current year.
- Current year plus ten years.

Derive the current year dynamically.

Allow independent past and future range customization.

Support:

- Direct year selection.
- Previous and next year.
- Major-period timeline.
- Annual timeline.
- Lunar-month selection.
- Leap-month handling.
- Multi-year comparison.

Use incremental calculation.

## 53. Fortune Visualization

Use six-dimensional radar charts:

- Công danh.
- Tài lộc.
- Tình duyên.
- Sức khỏe.
- Gia đạo.
- Phúc đức.

Provide:

- Overall annual score.
- Individual aspect scores.
- Multi-series line charts.
- Interactive year selection.
- Configurable ranges.
- Series visibility.
- Score contribution breakdowns.

Use Apache ECharts.

Treat health-related astrology scores as traditional symbolism, not medical assessment.

## 54. Traditional Scoring

Implement a configurable versioned scoring model normalized to 1–10.

Support:

- Star contributions.
- Palace contributions.
- Dignity contributions.
- Verified relationship contributions.
- Transformation contributions.
- Transit contributions.
- Configurable weights.
- Explicit normalization.
- Contribution breakdowns.

Keep traditional scoring separate from exact-search correctness and candidate similarity.

Do not equate Yin-Yang polarity or star display color with scoring polarity.

Do not generate unsupported predictions.

---

# PART XII — DATABASE ARCHITECTURE

## 55. PostgreSQL

Use PostgreSQL as the authoritative transactional database for:

- Accounts.
- Roles.
- Permissions.
- Profiles.
- Consent.
- Saved charts.
- Search configurations.
- Search jobs.
- Search results.
- Candidate participation.
- Saved candidates.
- Search history.
- Preferences.
- Audit records.
- Test schedules.
- Test reports.
- Incidents.
- Outbox events.

Exploit:

- ACID transactions.
- Primary keys.
- Foreign keys.
- Unique constraints.
- CHECK constraints.
- B-tree indexes.
- Composite indexes.
- Partial indexes.
- GIN indexes.
- JSONB.
- CTEs.
- Window functions.
- SQL aggregation.
- Keyset pagination.
- EXPLAIN ANALYZE.
- pg_stat_statements.

Use Flyway migrations.

Avoid N+1 queries.

Use partitioning and materialized views only when justified.

Perform filtering and aggregation inside PostgreSQL when it reduces total system cost.

## 56. MongoDB

Use MongoDB as the authoritative versioned Rule Registry.

Store:

- Star definitions.
- Categories.
- Category memberships.
- Placement rules.
- Dignity rules.
- Palace rules.
- Cycle rules.
- Transformation rules.
- Void rules.
- Calendar-related domain rules.
- Cân Xương rules.
- Bát Tự rules.
- Fortune rules.
- Scoring configurations.
- RuleSet manifests.
- Source references.
- Verification reports.

Exploit:

- BSON.
- Embedded documents.
- Schema validation.
- Compound indexes.
- Projections.
- Bulk operations.
- Aggregation pipelines.
- Application-level versioning.
- Change Streams where justified.

Never access MongoDB inside calculation hot loops.

## 57. Cross-Database Consistency

Define one authoritative source per data category.

Use explicit version references.

Use transactional outbox and idempotent synchronization where required.

Do not assume distributed ACID transactions.

Provide reconciliation and recovery.

## 58. Caffeine

Use bounded local caching.

Exploit:

- Window TinyLFU.
- Maximum Weight.
- Expiration.
- Async loading where appropriate.
- Cache statistics.

Cache only data with demonstrated reuse value.

## 59. Redis

Make Redis optional.

Use it when shared caching or distributed transient state is justified.

Exploit:

- Strings.
- Hashes.
- Sets.
- Sorted Sets.
- Bitmaps.
- TTL.
- Pipelining.
- Atomic operations.
- Pub/Sub.
- Streams where justified.

Configure memory limits.

Do not duplicate entire persistent databases in Redis.

Do not use Redis as the sole authoritative store for completed search results or user records.

---

# PART XIII — CPU AND RAM OPTIMIZATION

## 60. Compact Calculation Structures

Use:

- Primitive arrays.
- Stable numerical identifiers.
- Lookup tables.
- Bit masks.
- BitSet.
- RoaringBitmap.
- Bit Packing.
- Immutable shared metadata.
- Bounded intermediate buffers.
- Streaming iterators.

Avoid unnecessary object allocation, boxing, serialization and copying.

Avoid repeatedly storing star names and immutable metadata.

Validate compact encoding capacity.

Use lossless representations.

Do not preload every possible chart or every registered account into RAM.

## 61. Adaptive Indexes

Evaluate:

- Dense BitSet.
- RoaringBitmap.
- Sorted integer lists.
- Direct calculation.
- Persistent indexes.

Select based on density, query patterns, memory consumption, CPU time and index construction cost.

Partition indexes by relevant date ranges and RuleSet versions.

Support atomic index replacement.

Do not require every index to remain resident in memory.

## 62. Memory-Mapped Files

Evaluate Java NIO memory mapping for large immutable indexes.

Persist reproducible index files on SSD.

Include:

- Format version.
- RuleSet version.
- Checksum.
- Domain range.
- Index metadata.

Support corruption detection and rebuilding.

Measure page faults, resident memory and disk I/O.

Do not claim memory mapping eliminates system RAM usage.

Enable only when benchmarks demonstrate benefits.

## 63. Selective Calculation

Use dependency-aware calculation.

Examples:

- Cân Xương-only searches must not calculate unrelated stars.
- Major-star searches must not calculate unrelated fortune scores.
- Annual fortune must reuse natal charts.
- Theme changes must not trigger domain recalculation.
- Expanded timelines must reuse compatible prior calculations.

Use lazy evaluation and incremental calculation.

## 64. Multi-Level Cache

Implement:

- L1: bounded Caffeine.
- L2: optional Redis.
- Optional persistent precomputed indexes.
- Authoritative databases.

Use:

- Version-aware keys.
- Maximum weight.
- TTL.
- Admission policies.
- Eviction policies.
- Single-flight calculation.
- Cache stampede protection.
- Explicit invalidation.

Include all calculation-relevant inputs and versions in cache keys.

Separate shared domain caches from authorization-sensitive results.

## 65. CPU and Concurrency

Separate CPU-bound and I/O-bound workloads.

Use:

- Virtual Threads for appropriate I/O waiting.
- Bounded executors for CPU-intensive tasks.
- Bounded queues.
- Semaphores.
- Rate limits.
- Backpressure.
- Cancellation.
- Timeouts.
- Workload isolation.

Do not create unlimited computation threads.

Avoid unrestricted parallel streams.

Reserve capacity for normal API requests and health checks.

Support persistent job recovery where appropriate.

## 66. Adaptive Resource Governor

Monitor:

- Process CPU.
- System CPU.
- JVM heap.
- Non-heap memory.
- Resident memory.
- Container memory.
- Garbage collection.
- Allocation rates.
- Worker utilization.
- Queue depth.
- Cache capacity.
- Database pressure.
- Disk I/O.
- Page faults.

Adapt:

- Calculation concurrency.
- Job admission.
- Batch sizes.
- Intermediate buffers.
- Cache admission.
- Index loading.
- Background scheduling.

Use configured limits, hysteresis and cooldown periods.

Do not silently alter calculation rules or search constraints.

Do not reduce result completeness under resource pressure.

Queue, defer, reject or explicitly suspend work when resources are insufficient.

## 67. Resource Budgets

Make configurable:

- JVM heap.
- Container memory.
- CPU quota.
- Worker count.
- Queue capacity.
- Cache capacity.
- Index memory.
- Result buffers.
- Job timeouts.
- Database connection pools.
- Monitoring retention.
- Benchmark limits.

Measure total system consumption.

Do not merely transfer excessive CPU or RAM consumption from Java to databases.

---

# PART XIV — TECHNOLOGY CAPABILITY EXPLOITATION

## 68. Frontend

Exploit:

- React component reuse.
- Selective rendering.
- Measured memoization.
- Vite code splitting.
- Lazy-loaded routes.
- TanStack Query caching and deduplication.
- Zustand lightweight state.
- TanStack Virtual rendering.
- ECharts visualization.
- CSS semantic tokens.
- Web Workers where justified.

Do not duplicate authoritative calculation logic in Frontend.

## 69. Java and Spring Boot

Exploit:

- JIT compilation.
- Primitive data structures.
- Efficient collections.
- Immutable objects.
- Bitwise operations.
- Virtual Threads.
- Bounded CPU executors.
- JVM profiling.

Use Spring Boot for:

- REST APIs.
- Security.
- Dependency injection.
- Transactions.
- Persistence integration.
- Job orchestration.

Keep calculation hot paths free from unnecessary framework overhead.

Evaluate garbage collectors using actual workload measurements.

## 70. Nginx

Exploit:

- Reverse proxy.
- Static file serving.
- Compression.
- TLS termination.
- Connection management.
- Rate limiting.
- Appropriate HTTP caching.
- Access logging.
- Load balancing when required.

Do not cache private responses using unsafe shared cache policies.

## 71. Docker

Exploit:

- Multi-stage builds.
- Small runtime images.
- CPU quotas.
- Memory limits.
- Health checks.
- Persistent volumes.
- Container networking.
- Restart policies.
- Deployment profiles.

Provide profiles for:

- Core application.
- Observability.
- Testing.
- Distributed cache.
- Optional search indexes.

Reserve container memory for JVM native overhead.

## 72. Technology Governance

For every selected technology document:

- Responsibility.
- Capabilities exploited.
- Problem solved.
- Expected benefits.
- Operational cost.
- CPU and RAM implications.
- Alternatives.
- Actual benchmark results.
- Activation conditions.
- Removal or replacement conditions.

Maintain a Technology Capability Matrix.

Prefer measurable value over technology count.

---

# PART XV — API AND SECURITY

## 73. REST API

Use versioned REST APIs under:

    /api/v1

Provide OpenAPI specifications.

Resource groups:

    /api/v1/auth
    /api/v1/accounts
    /api/v1/profiles
    /api/v1/charts
    /api/v1/stars
    /api/v1/rulesets
    /api/v1/calendar
    /api/v1/bazi
    /api/v1/bone-weight
    /api/v1/reverse-search
    /api/v1/candidates
    /api/v1/fortune
    /api/v1/scoring
    /api/v1/exports
    /api/v1/preferences

Use structured validation and error responses.

Use asynchronous jobs for expensive calculations.

Provide progress, cancellation and job status APIs.

Use SSE or another justified progress mechanism.

Implement idempotency where required.

## 74. Fortune API

Support verified capabilities through:

    GET /api/v1/fortune/{chartId}/annual
    GET /api/v1/fortune/{chartId}/decades
    GET /api/v1/fortune/{chartId}/minor-period
    GET /api/v1/fortune/{chartId}/transit-stars
    GET /api/v1/fortune/{chartId}/monthly
    GET /api/v1/fortune/{chartId}/daily
    GET /api/v1/fortune/{chartId}/hourly
    GET /api/v1/fortune/{chartId}/timeline
    GET /api/v1/fortune/{chartId}/scores
    POST /api/v1/fortune/compare

## 75. Authentication and Authorization

Use Spring Security and appropriate OAuth2/OIDC architecture.

Support:

- USER.
- ADMIN.
- DEVELOPER.
- TEST_OPERATOR.
- OBSERVABILITY_VIEWER.

Apply least privilege.

Enforce authorization for every protected operation.

Do not treat hidden URLs as security boundaries.

Protect against:

- Broken access control.
- SQL injection.
- NoSQL injection.
- XSS.
- CSRF where applicable.
- SSRF.
- Mass assignment.
- Resource exhaustion.
- Unauthorized export.

## 76. Privacy

Minimize personal data collection.

Protect birth information and candidate profiles.

Support consent, retention and deletion.

Redact sensitive information from logs and traces.

Use environment-based secret management.

Do not commit credentials or secrets.

---

# PART XVI — INDEPENDENT TESTERING

## 77. Independent Application

Create an independent engineering application:

    TuVi Testering

Required protected HTML entry route:

    /api/testering

Build independently from the main application.

Do not include links in the main application navigation.

Configure Nginx route precedence correctly.

Support deep links and refreshes.

Use internal diagnostics APIs under:

    /api/v1/internal/diagnostics

Require engineering authorization.

## 78. Testering Navigation

- Giám sát hệ thống.
- Biểu đồ hoạt động.
- Sơ đồ thực thi.
- Kiểm thử tự động.
- Lịch kiểm thử.
- API Lab.
- Kiểm chứng tính toán.
- Kiểm chứng truy xuất ngược.
- Kiểm chứng tìm kiếm ứng viên.
- Phân tích Trace.
- Phân tích lỗi.
- Quản lý sự cố.
- Cảnh báo.
- Nhật ký hệ thống.
- Benchmark.
- Cơ sở dữ liệu.
- Tối ưu tài nguyên.
- Báo cáo.
- Cài đặt.

Use System Health as the initial view.

## 79. System Monitoring

Monitor actual:

- Service health.
- Availability.
- API throughput.
- Error rates.
- P50, P95 and P99 latency.
- CPU.
- RAM.
- JVM heap.
- Non-heap memory.
- Resident memory.
- Container memory.
- Garbage collection.
- Thread utilization.
- Database connections.
- Database latency.
- Cache hit rates.
- Cache memory.
- Rule snapshot size.
- Index memory.
- Search throughput.
- Queue depth.
- Index synchronization lag.
- Rule integrity failures.
- Calculation failures.
- Cancellation and timeout rates.

Display unavailable states when metrics are missing.

Never fabricate metrics.

## 80. Activity Charts

Provide interactive historical charts for:

- CPU.
- RAM.
- JVM heap.
- Garbage collection.
- API requests.
- Database queries.
- Cache performance.
- Search throughput.
- Worker utilization.
- Job queues.
- Test execution.
- Test success rates.
- Error trends.
- Performance history.

Support time ranges, zoom, refresh, series visibility, comparison and drill-down.

## 81. Execution Graphs

Provide:

- Declared architecture topology.
- Observed runtime topology.
- Request execution trees.
- Trace waterfalls.
- Calculation dependency graphs.
- Reverse-search filtering funnels.
- Database interaction graphs.
- Rule execution sequences.

Distinguish declared architecture from observed behavior.

Display actual execution stages and candidate counts.

## 82. Automated Testing

Test:

- Calendar.
- Can Chi.
- Star placement.
- Dignity.
- Yin-Yang.
- Tuần and Triệt.
- Trường Sinh.
- Cân Xương.
- Bát Tự.
- Fortune.
- Exact reverse search.
- Candidate matching.
- Databases.
- API contracts.
- Security.
- Cache correctness.
- Concurrency.
- Cancellation.
- Resource management.
- Export integrity.
- UI rendering.
- All five themes.
- All individual paired-star colors.
- Star-level color override precedence.
- Hỷ Thần color override.
- Print and export color consistency.

Support manual and scheduled execution.

## 83. Persistent Scheduling

Use Quartz JDBC JobStore.

Proposed initial schedules:

- Health checks: 30 seconds.
- Database checks: 1 minute.
- API smoke tests: 5 minutes.
- Index consistency: 15 minutes.
- Rule integrity: 30 minutes.
- Regression tests: nightly.
- Differential tests: nightly.
- Candidate matching tests: nightly.
- Security checks: CI.
- Benchmarks: weekly in isolated environments.

Make schedules configurable.

Support:

- Enable.
- Disable.
- Pause.
- Resume.
- Run now.
- Cancel.
- Retry.
- Timeout.
- Misfire handling.
- Overlap prevention.
- Execution history.

Execute server-side independently of browser activity.

## 84. Error Diagnostics

Display:

- Error code.
- Error category.
- Module.
- Test ID.
- Job ID.
- Trace ID.
- Rule ID.
- RuleSet version.
- Build version.
- Commit ID.
- Sanitized input.
- Expected result.
- Actual result.
- Intermediate values.
- Execution stage.
- Authorized stack trace.
- Source file and line where available.
- Timestamp.
- Reproduction information.

Distinguish confirmed causes from suspected causes.

Redact personal data.

## 85. Resource Optimization Center

Display:

- CPU budgets.
- RAM budgets.
- Cache memory.
- RuleSet snapshot size.
- Bitmap index size.
- Worker limits.
- Queue capacity.
- Allocation rates.
- Garbage collection pauses.
- Database pressure.
- Disk I/O.
- Resource Governor decisions.

Detect and investigate:

- Duplicate computation.
- Potential memory leaks.
- Excessive allocation.
- CPU spikes.
- N+1 queries.
- Expensive SQL.
- Cache growth.
- Excessive scans.
- Index inefficiency.
- Cancellation resource leakage.
- Performance regressions.

Report supporting evidence and detection confidence.

## 86. Observability Infrastructure

Use:

- Actuator for health.
- Micrometer for metrics.
- Prometheus for time-series collection.
- Grafana for operational analysis.
- Loki for logs.
- Tempo for traces.
- OpenTelemetry for instrumentation.
- Alertmanager for alerts.
- JFR for JVM profiling.
- async-profiler for CPU and allocation profiling.

Control overhead through:

- Metric cardinality limits.
- Trace sampling.
- Log levels.
- Retention.
- Collection intervals.
- Bounded diagnostic storage.

Do not expose unrestricted shell execution, arbitrary SQL consoles or arbitrary HTTP targets.

---

# PART XVII — VERIFICATION AND BENCHMARKING

## 87. Golden Fixtures

Create independently verified fixtures containing:

- Inputs.
- Expected outputs.
- Source references.
- RuleSet versions.
- Calendar versions.
- Boundary cases.

Do not generate expected results solely from the implementation under test.

## 88. Differential Verification

Compare optimized solvers against the exhaustive reference solver.

Compare complete canonical result sets, not merely counts.

Correctness targets within the verified supported domain:

- Precision: 100%.
- Recall: 100%.
- False positives: zero.
- False negatives: zero.
- Duplicate canonical results: zero.

Report actual measured results.

## 89. Property-Based Testing

Use jqwik to verify:

- Determinism.
- Palace cardinality.
- Stable identifiers.
- Cycle consistency.
- Date conversion.
- Search completeness.
- Constraint monotonicity where applicable.
- Cache version consistency.
- Stable ranking.
- Lossless compact encoding.

Include invalid inputs and boundary cases.

## 90. Benchmarking

Use JMH, k6, JOL, JFR and async-profiler.

Compare:

- Exhaustive search.
- Direct calculation.
- Inverse calculation.
- Constraint propagation.
- BitSet.
- RoaringBitmap.
- Hybrid execution.
- Sequential execution.
- Bounded parallel execution.
- Cold cache.
- Warm cache.
- In-memory indexes.
- Persistent indexes.
- PostgreSQL filtering.
- Optional external indexes.

Measure:

- Wall-clock latency.
- CPU time.
- Throughput.
- Peak heap.
- Resident memory.
- Allocation rate.
- Garbage collection.
- Database query count.
- Database I/O.
- Index size.
- Cache hit rate.
- Page faults.
- Observability overhead.

Record hardware, operating system, JVM, dataset, configuration and methodology.

Do not fabricate performance improvements.

## 91. Quality Gates

Use CI to enforce:

- Compilation.
- Unit tests.
- Integration tests.
- Architecture tests.
- Security checks.
- API contracts.
- Type checking.
- Linting.
- Visual regression.
- Differential correctness.
- Reproducible performance regression checks.

Use JaCoCo and PIT to evaluate test quality.

Coverage alone is not proof of correctness.

## 92. Workload Isolation

Isolate expensive verification and benchmark workloads.

Apply CPU and RAM limits.

Do not run unrestricted stress tests against production.

Require explicit authorization for high-impact operational tests.

---

# PART XVIII — CHART MANAGEMENT AND EXPORT

## 93. Chart Management

Support:

- Create.
- View.
- Save.
- Rename.
- Duplicate.
- Compare.
- Search.
- Archive.
- Delete.

Preserve original inputs and calculation versions.

Provide explicit recalculation and migration options.

Do not silently change historical saved charts.

## 94. Export

Generate valid:

- PDF.
- PNG.
- SVG.
- CSV.
- XLSX.
- JSON.

Support:

- Print preview.
- Theme selection.
- Traditional layout.
- Individual star colors.
- Complete reverse-search exports.
- Authorized candidate exports.
- Fortune timelines.
- RuleSet and calendar metadata.

Use streaming for large exports.

Do not load entire large result sets into memory.

Validate file integrity.

Do not create placeholder files with incorrect extensions.

---

# PART XIX — DEPLOYMENT AND OPERATIONS

## 95. Deployment

Use Docker Compose initially.

Provide:

- Main frontend.
- Independent Testering frontend.
- Spring Boot Backend.
- PostgreSQL.
- MongoDB.
- Nginx.
- Optional Redis.
- Optional observability services.
- Isolated verification workers.

Support development, testing, staging and production configurations.

## 96. Operational Reliability

Implement:

- Health checks.
- Readiness checks.
- Graceful shutdown.
- Persistent job recovery.
- Database backups.
- Restore verification.
- RuleSet rollback.
- Index rebuilding.
- Migration recovery.
- Audit logging.
- Incident documentation.

Handle failures explicitly.

## 97. Expansion Policy

Introduce additional infrastructure only when measured demand justifies it.

Evaluate:

- Additional workers.
- Multiple Backend instances.
- Shared Redis.
- Read replicas.
- Structured external search indexes.
- Load balancing.
- Horizontal scaling.

If Elasticsearch is introduced, use it for justified structured search workloads.

Do not substitute vector search for exact constraint evaluation.

---

# PART XX — DOCUMENTATION

## 98. Required Documentation

Maintain:

- README.md.
- AGENTS.md.
- MASTER_SPEC.md.
- ROADMAP.md.
- CHANGELOG.md.
- SYSTEM_ARCHITECTURE.md.
- DATABASE_DESIGN.md.
- CALENDAR_ALGORITHMS.md.
- RULE_SOURCE_REGISTRY.md.
- RULESET_SPECIFICATION.md.
- TUVI_CALCULATION_SPEC.md.
- REVERSE_SEARCH_ALGORITHMS.md.
- CANDIDATE_MATCHING_SPEC.md.
- BONE_WEIGHT_SPEC.md.
- BAZI_SPEC.md.
- ANNUAL_FORTUNE_SPEC.md.
- CHART_SCORING_SPEC.md.
- CHART_RENDERING_SPEC.md.
- THEME_AND_STAR_COLOR_SPEC.md.
- API_SPECIFICATION.md.
- SECURITY_ARCHITECTURE.md.
- OBSERVABILITY_ARCHITECTURE.md.
- DIAGNOSTICS_API.md.
- TESTING_STRATEGY.md.
- TECHNOLOGY_CAPABILITY_MATRIX.md.
- RESOURCE_OPTIMIZATION.md.
- BENCHMARK_REPORT.md.
- DEPLOYMENT_GUIDE.md.
- Architecture Decision Records.

Distinguish proposed, implemented, tested and production-verified functionality.

## 99. Implementation Reporting

After every phase report:

1. Completed objectives.
2. Modified files.
3. Architectural decisions.
4. Implemented features.
5. Commands executed.
6. Actual test results.
7. Actual benchmark results.
8. Known defects.
9. Unverified rules.
10. Security concerns.
11. Resource limitations.
12. Remaining blockers.
13. Next implementation phase.

A feature is not complete merely because its interface exists.

---

# PART XXI — IMPLEMENTATION ROADMAP

## Phase 0 — Repository Audit and Research

Inspect repository, verify sources, establish architecture, define supported calendar domain and document decisions.

## Phase 1 — Foundation

Implement monorepo, Spring Boot, React applications, databases, migrations, Docker, Nginx, CI, baseline security and observability.

## Phase 2 — Calendar and Can Chi

Implement verified calendar conversion, leap months, timezone policies, Can Chi and birth-hour intervals.

## Phase 3 — Rule Registry and Compiler

Implement star definitions, rule schemas, source provenance, versioning, validation and immutable snapshots.

## Phase 4 — Forward Tử Vi

Implement verified palace calculations, major stars, auxiliary stars, dignity, cycles, Tuần and Triệt.

## Phase 5 — Main UI

Implement branding, navigation, traditional chart layout, five themes, individual star colors, Yin-Yang signs and responsive rendering.

## Phase 6 — Bát Tự and Cân Xương

Implement verified independent calculations and golden fixtures.

## Phase 7 — Exact Reverse Search Reference Engine

Implement interactive constraints, exhaustive solver, result contracts, search jobs, cancellation and pagination.

## Phase 8 — Optimized Reverse Search

Implement constraint propagation, inverse calculation, bitmap indexes, Adaptive Query Planner, differential tests and benchmarks.

## Phase 9 — Accounts and Candidate Matching

Implement authentication, profiles, consent, discovery, weighted matching, ranking and privacy enforcement.

## Phase 10 — Fortune and Chart Management

Implement transit layers, annual fortune, timelines, traditional scoring, storage and comparison.

## Phase 11 — Export

Implement PDF, PNG, SVG, CSV, XLSX, JSON, print preview and streaming export.

## Phase 12 — Independent Testering

Implement protected /api/testering, monitoring, logs, traces, activity charts, execution graphs and diagnostics.

## Phase 13 — Automated Verification and Optimization

Implement persistent scheduling, automated regression tests, Resource Governor, profiling and adaptive resource limits.

## Phase 14 — Production Readiness

Perform security review, integration testing, performance verification, stability testing, backup and recovery verification and final acceptance.

Begin baseline security, testing, profiling and observability during foundation development.

---

# PART XXII — FINAL ACCEPTANCE CRITERIA

## 100. Functional Acceptance

Require:

- Verified deterministic chart calculation.
- Complete supported star placement.
- Interactive chart configuration.
- Exact reverse search.
- Independent and combined Cân Xương search.
- Bát Tự.
- Candidate matching.
- Fortune periods.
- Chart management.
- Valid exports.

## 101. Visual Acceptance

Require:

- Approved TuVi Engine 5.0 branding.
- Tam Hợp Phái subtitle outside the chart center.
- Five complete global themes.
- Traditional twelve-palace layout.
- Vietnamese zodiac animals.
- Five-element palace backgrounds.
- Semantic star colors.
- Individual paired-star color overrides.
- Pink Đào Hoa and Hồng Loan.
- Bright red Thiên Hỷ and Hỷ Thần.
- Dark gray Cô Thần and Quả Tú.
- Purple Thiên Khốc and Thiên Hư.
- Blue Tam Thai and Bát Tọa.
- Bright golden-yellow Ân Quang and Thiên Quý.
- No color legends or color explanations inside the chart.
- Yin-Yang signs.
- Star dignity.
- Bottom-centered Trường Sinh.
- Dynamic Tuần and Triệt boundary overlays.
- Simplified chart center.
- No general-purpose main application Dashboard.

## 102. Algorithmic Acceptance

Require:

- Deterministic calculation.
- Verified RuleSets.
- Reproducible outputs.
- Complete exact search.
- Zero false positives and false negatives within verified supported domains.
- Stable candidate ranking.
- Differential verification.
- Explicit unsupported states.

## 103. Resource Acceptance

Require:

- Bounded memory.
- Bounded concurrency.
- Bounded caches.
- Bounded queues.
- No unnecessary database access in hot loops.
- No unbounded intermediate storage.
- Cancellation cleanup.
- Workload isolation.
- Reproducible performance measurements.
- Configurable resource budgets.

## 104. Engineering Acceptance

Require:

- Independent protected /api/testering.
- Actual monitoring metrics.
- Server-side automated testing.
- Persistent schedules.
- Interactive activity charts.
- Execution graphs.
- Structured diagnostics.
- Resource monitoring.
- Performance regression detection.
- Secure engineering access.

## 105. Final Engineering Principles

Correctness before optimization.

Completeness before approximation.

Verified rules before unsupported assumptions.

Efficient algorithms before additional hardware.

Measured performance before technology expansion.

Privacy before candidate discovery.

Maintainability before unnecessary abstraction.

Use every technology according to its actual strengths.

Do not perform unnecessary calculations.

Do not store unnecessary data.

Do not repeat calculations that can safely be reused.

Do not silently sacrifice correctness or completeness under resource pressure.

Keep domain logic independent from presentation.

Keep visual star colors consistent across all supported interfaces.

Begin with repository inspection, source verification, architecture validation and Phase 0.

Proceed incrementally.

Execute relevant tests after every meaningful change.

Report actual results, limitations and blockers.

Deliver a functional software system, not a collection of mockups.

# END OF MASTER PROJECT SPECIFICATION