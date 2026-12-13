# Annual overview and house age

The Vietnamese lunar year boundary dataset for this overview is generated from
LunarDate 2.0.1 for 1976–2050. The overlapping Tết dates are checked against the
verified civil-calendar month dataset. The natal, search and Bát Tự date
policies retain their own supported date range.

- **Cửu Diệu and Niên Hạn.** The gender-specific nine-star cycle and exact age
  rows are taken from [Lịch Ngày Tốt's lookup charts](https://lichngaytot.com/tu-vi/cach-tinh-sao-han-hang-nam-304-200278.html).
  The 1978 male fixture was cross-checked with its
  [2024 published table](https://lichngaytot.com/tu-vi/bang-sao-han-nam-2024-304-222333.html).
  Nominal age is the viewing lunar year minus the birth lunar year plus one.
  No niên hạn is invented for an age absent from the table.
- **Vận Niên.** `HOA_CAM_CHUONG_V1` uses the rule and examples supplied from
  *Thập niên 70 – Đoán mệnh sư*, section Hóa Cầm Chưởng. Compute
  `floorMod(birthBranch - targetBranch, 12)` and start at Ngưu Hồi Sơn for 0.
  Gender, time and heavenly stem are irrelevant to this step. The annual
  overview uses Tết boundaries already established for the Vietnamese lunar
  calendar. The supplied source does not resolve its year boundary, so Tết
  is an app convention for this profile. The branch-only calculator is independent
  of that convention. Fixtures include Giáp Thân 2004 viewed in Bính Ngọ 2026
  and Mậu Ngọ 1978 viewed in Giáp Thìn 2024, both Thố Lộng Nguyệt.
- **Relationships.** The nạp âm comparisons use the five-element generation and
  control cycles. Heavenly stems first check the five combining pairs and then
  their elements. Earthly branches check same branch, six clashes, three-way
  harmony, six combinations and six harms, in that order.
- **House age.** Tam Tai uses the three consecutive years assigned to each
  three-way branch group. Kim Lâu uses the remainders 1, 3, 6 and 8 when dividing
  nominal age by nine. Hoang Ốc advances through six palaces from the decade
  base plus the units digit. The house tool can evaluate the selected year and up to 50 following lunar year labels without computing future Tết dates. See the [Hoang Ốc explanation](https://lichngaytot.com/phong-thuy/han-hoang-oc-la-gi-284-217857.html)
  and [2022 comparison](https://lichngaytot.com/tu-vi/han-tam-tai-kim-lau-hoang-oc-2022-304-212954.html).

The six-axis chart is a custom presentation of the recorded major-star dignity
in Quan Lộc, Tài Bạch, Phu Thê, Tật Ách, Phụ Mẫu and Phúc Đức. Each axis uses the mean of available
dignities on an ordinal scale from 2 (Hãm) to 10 (Miếu). A Vô Chính Diệu palace uses the available major stars of the opposite palace,
with rated scores multiplied by 0.7 as a display convention. Axes without a
usable rating are omitted from the average. They are separate from the existing
user-defined weighted score and do not assert outcomes.
