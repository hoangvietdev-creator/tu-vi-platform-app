import { useState } from 'react'
import { NavLink } from 'react-router'
import { branches } from './api'
import { stems, yearPair } from './annual-rules'
import { normalizeName } from './catalog'

const groups = [
  [
    'Mệnh lý học',
    'Tử Vi Đẩu Số | 紫微斗數 | /;Bát Tự – Tứ Trụ | 八字四柱 | /bat-tu;Cân Xương Tính Số | 稱骨算命 | /can-xuong;Hà Lạc Lý Số | 河洛理數;Thiết Bản Thần Số | 鐵板神數;Thiệu Tử Thần Số | 邵子神數;Lộc Mệnh Pháp | 祿命法;Thất Chính Tứ Dư | 七政四餘 | /thien-van',
  ],
  [
    'Tam Thức',
    'Thái Ất Thần Số | 太乙神數 | /nghien-cuu/lab?method=TAKE_TONG_ZONG_YEAR;Kỳ Môn Độn Giáp | 奇門遁甲 | /nghien-cuu/lab?method=QI_MEN;Đại Lục Nhâm | 大六壬 | /nghien-cuu/lab?method=DA_LIU_REN',
  ],
  [
    'Dịch học và tượng số học',
    'Lục Hào Nạp Giáp | 六爻納甲 | /luc-hao;Mai Hoa Dịch Số | 梅花易數;Tiểu Lục Nhâm | 小六壬;Hoàng Cực Kinh Thế | 皇極經世;Tiên Thiên Dịch Số | 先天易數;Hậu Thiên Dịch Số | 後天易數;Hỏa Châu Lâm | 火珠林;Kinh Phòng Dịch | 京房易;Hà Đồ | 河圖 | #ha-do;Lạc Thư | 洛書 | #lac-thu;Thái Huyền Kinh | 太玄經',
  ],
  [
    'Phong thủy lý khí',
    'Bát Trạch | 八宅;Huyền Không Phi Tinh | 玄空飛星 | /huyen-khong;Huyền Không Đại Quái | 玄空大卦;Huyền Không Lục Pháp | 玄空六法;Tam Hợp Phong Thủy | 三合風水;Tam Nguyên Phong Thủy | 三元風水;Cửu Cung Phi Tinh | 九宮飛星;Cửu Tinh Khí Học | 九星氣學;Nhị Thập Tứ Sơn | 二十四山 | #son;Thất Thập Nhị Long | 七十二龍;Bách Nhị Thập Phân Kim | 百二十分金;Thước Lỗ Ban | 魯班尺',
  ],
  [
    'Niên vận và hạn số',
    'Cửu Diệu Niên Hạn | 九曜年限 | /van-han;Bát Hạn | 八限 | /van-han;Thập Nhị Vận Niên | 年運;Tam Tai | 三災 | /tuoi-lam-nha;Thái Tuế | 太歲 | /van-han;Kim Lâu | 金樓 | /tuoi-lam-nha;Hoang Ốc | 荒屋 | /tuoi-lam-nha;Trường Sinh Thập Nhị Cung | 長生十二宮 | /;Đại Vận | 大運 | /bat-tu;Tiểu Vận | 小運 | /van-han;Lưu Niên | 流年 | /van-han;Lưu Nguyệt | 流月;Lưu Nhật | 流日;Lưu Thời | 流時',
  ],
  [
    'Lịch pháp phương Đông',
    'Âm Dương Lịch | 陰陽曆 | /truy-xuat;Thiên Can | 天干 | #can-chi;Địa Chi | 地支 | #dia-chi;Lục Thập Hoa Giáp | 六十甲子 | #can-chi;Nạp Âm Ngũ Hành | 納音五行 | /bat-tu;Nhị Thập Tứ Tiết Khí | 二十四節氣 | /bat-tu;Thất Thập Nhị Hậu | 七十二候;Tam Nguyên Cửu Vận | 三元九運;Ngũ Vận Lục Khí | 五運六氣;Sóc Vọng | 朔望;Nhuận Nguyệt | 閏月 | /truy-xuat;Thập Nhị Thời Thần | 十二時辰 | /truy-xuat',
  ],
  [
    'Trạch nhật học',
    'Nhị Thập Bát Tú | 二十八宿;Thập Nhị Kiến Trừ | 十二建除;Hoàng Đạo – Hắc Đạo | 黃道–黑道;Thần Sát Trạch Nhật | 神煞擇日;Đổng Công Trạch Nhật | 董公擇日;Lục Diệu | 六曜;Chính Ngũ Hành Trạch Nhật | 正五行擇日;Đấu Thủ Trạch Nhật | 斗首擇日;Ô Thố Thái Dương Trạch Nhật | 烏兔太陽擇日;Thiên Tinh Trạch Nhật | 天星擇日',
  ],
  [
    'Âm Dương – Ngũ Hành',
    'Âm Dương | 陰陽 | #can-chi;Ngũ Hành Sinh Khắc | 五行生剋 | /van-han;Ngũ Hành Vượng Tướng Hưu Tù Tử | 旺相休囚死;Thiên Can Hợp Hóa và Xung Khắc | 天干合化;Địa Chi Lục Hợp | 六合 | #dia-chi;Địa Chi Tam Hợp | 三合 | #dia-chi;Địa Chi Tam Hội | 三會 | #dia-chi;Địa Chi Lục Xung | 六沖 | #dia-chi;Địa Chi Hình, Hại, Phá | 刑害破',
  ],
  [
    'Thiên văn và tinh mệnh cổ truyền',
    'Tam Viên | 三垣;Thập Nhị Thứ | 十二次;Thập Nhị Phân Dã | 十二分野;Thất Chính | 七政;Tứ Dư | 四餘',
  ],
  ['Tính danh học phương Đông', 'Ngũ Cách Phẫu Tượng | 五格剖象'],
] as const

const luoShu = [4, 9, 2, 3, 5, 7, 8, 1, 6]
const heTu = [
  ['Bắc', 'Thủy', 1, 6],
  ['Nam', 'Hỏa', 2, 7],
  ['Đông', 'Mộc', 3, 8],
  ['Tây', 'Kim', 4, 9],
  ['Giữa', 'Thổ', 5, 10],
]
const compassNames =
  'Tý Quý Sửu Cấn Dần Giáp Mão Ất Thìn Tốn Tỵ Bính Ngọ Đinh Mùi Khôn Thân Canh Dậu Tân Tuất Càn Hợi Nhâm'.split(
    ' ',
  )
const combinationGroups = [
  [
    'Lục Hợp',
    [
      [0, 1],
      [2, 11],
      [3, 10],
      [4, 9],
      [5, 8],
      [6, 7],
    ],
  ],
  [
    'Tam Hợp',
    [
      [0, 4, 8],
      [1, 5, 9],
      [2, 6, 10],
      [3, 7, 11],
    ],
  ],
  [
    'Tam Hội',
    [
      [2, 3, 4],
      [5, 6, 7],
      [8, 9, 10],
      [11, 0, 1],
    ],
  ],
  [
    'Lục Xung',
    [
      [0, 6],
      [1, 7],
      [2, 8],
      [3, 9],
      [4, 10],
      [5, 11],
    ],
  ],
] as const

export function EasternSystems() {
  const [filter, setFilter] = useState('')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [branch, setBranch] = useState(0)
  const [bearing, setBearing] = useState('0')
  const validYear = /^[1-9]\d{0,3}$/.test(year)
  const yearData = validYear ? yearPair(Number(year)) : null
  const validBearing = bearing !== '' && Number(bearing) >= 0 && Number(bearing) < 360
  const mountainIndex = validBearing ? Math.floor((Number(bearing) + 7.5) / 15) % 24 : -1

  return (
    <div className="platform-stack">
      <label className="catalog-search">
        Tìm hệ thống thuật số{' '}
        <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} />
      </label>
      <div className="systems-layout">
        {groups.map(([title, items]) => {
          const list = items
            .split(';')
            .map((entry) => entry.split(' | '))
            .filter(([name, han]) => normalizeName(name + ' ' + han).includes(normalizeName(filter)))
          return (
            list.length > 0 && (
              <section className="panel search-panel system-group" key={title}>
                <h2>{title}</h2>
                <ul>
                  {list.map(([name, han, path]) => (
                    <li key={name}>
                      <span>
                        {path?.startsWith('/') ? (
                          <NavLink to={path}>{name}</NavLink>
                        ) : path ? (
                          <a href={path}>{name}</a>
                        ) : (
                          name
                        )}{' '}
                        <small lang="zh-Hant">{han}</small>
                      </span>
                      {!path && <small>Chờ đối chiếu quy tắc</small>}
                    </li>
                  ))}
                </ul>
              </section>
            )
          )
        })}
      </div>
      <div className="systems-layout">
        <section id="can-chi" className="panel search-panel">
          <h2>Lục Thập Hoa Giáp</h2>
          <label>
            Năm theo chu kỳ Can Chi{' '}
            <input
              value={year}
              inputMode="numeric"
              onChange={(event) => setYear(event.target.value)}
              maxLength={4}
            />
          </label>
          {yearData ? (
            <output>
              {yearData.label} · {yearData.stem % 2 === 0 ? 'Dương' : 'Âm'} · Can {stems[yearData.stem]}
            </output>
          ) : (
            <p role="alert">Nhập năm từ 1 đến 9999.</p>
          )}
        </section>
        <section id="dia-chi" className="panel search-panel">
          <h2>Quan hệ Địa Chi</h2>
          <label>
            Địa chi{' '}
            <select value={branch} onChange={(event) => setBranch(Number(event.target.value))}>
              {branches.map((name, index) => (
                <option key={name} value={index}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <dl>
            {combinationGroups.map(([label, values]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {values
                    .find((group) => group.some((item) => item === branch))
                    ?.map((item) => branches[item])
                    .join(' · ')}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section id="ha-do" className="panel search-panel">
          <h2>Hà Đồ</h2>
          <table>
            <thead>
              <tr>
                <th>Phương</th>
                <th>Hành</th>
                <th>Cặp số</th>
              </tr>
            </thead>
            <tbody>
              {heTu.map(([direction, element, first, second]) => (
                <tr key={direction}>
                  <th scope="row">{direction}</th>
                  <td>{element}</td>
                  <td>
                    {first} · {second}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section id="lac-thu" className="panel search-panel">
          <h2>Lạc Thư</h2>
          <p>Nam ở trên. Tổng mỗi hàng, cột và đường chéo bằng 15.</p>
          <table className="luo-shu" aria-label="Ma phương Lạc Thư">
            <tbody>
              {[0, 3, 6].map((index) => (
                <tr key={index}>
                  {luoShu.slice(index, index + 3).map((value) => (
                    <td key={value}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section id="son" className="panel search-panel">
          <h2>Nhị Thập Tứ Sơn</h2>
          <label>
            Góc phương vị (0° là Bắc){' '}
            <input
              type="number"
              value={bearing}
              step="any"
              min={0}
              max={359.999}
              onChange={(event) => setBearing(event.target.value)}
            />
          </label>
          {mountainIndex >= 0 ? (
            <output>
              Sơn {compassNames[mountainIndex]} · tâm {mountainIndex * 15}°
            </output>
          ) : (
            <p role="alert">Nhập góc từ 0° đến dưới 360°.</p>
          )}
        </section>
      </div>
      <NavLink to="/nguon">Quy ước và nguồn tham khảo</NavLink>
    </div>
  )
}

export function EasternReference() {
  return (
    <section className="panel search-panel">
      <h2>Thuật số phương Đông</h2>
      <p>
        Hà Đồ dùng các cặp 1–6, 2–7, 3–8, 4–9 và 5–10 theo phương. Lạc Thư trình bày ma phương 3×3 với Nam ở
        trên. Địa chi dùng các nhóm hợp, hội và xung truyền thống.
      </p>
      <p>
        Nhị Thập Tứ Sơn chia phương vị thành các đoạn 15° theo chiều kim đồng hồ, lấy 0° ở tâm sơn Tý. Điểm
        đúng biên thuộc sơn kế tiếp theo chiều kim đồng hồ.
      </p>
      <p>
        <a href="https://ctext.org/book-of-changes/xi-ci-i">Hệ Từ Thượng</a> ·{' '}
        <a href="https://en.wikipedia.org/wiki/Lo_Shu_Square">Bảng số Lạc Thư</a> ·{' '}
        <a href="https://en.wikipedia.org/wiki/Feng_shui">Bàn phương hướng Lý khí</a>
      </p>
      <NavLink to="/thuat-so">Mở danh mục và công cụ</NavLink>
    </section>
  )
}
