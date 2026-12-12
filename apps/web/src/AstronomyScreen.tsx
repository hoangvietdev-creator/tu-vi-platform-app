import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { HourInput } from './DateFields'
import { firstDate, lastDate } from './api'
import { sevenLuminaries } from './ephemeris'

export function AstronomyScreen() {
  const calculation = useMutation({
    mutationFn: ({ date, time }: { date: string; time: string }) => sevenLuminaries(date, time),
  })
  const result = calculation.data
  return (
    <section className="platform-stack">
      <Link to="/nghien-cuu">Tất cả phương pháp</Link>
      <form
        className="panel search-panel research-form"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          calculation.mutate({ date: String(form.get('date')), time: String(form.get('time')) })
        }}
      >
        <div className="research-date-inputs">
          <label>
            Ngày quan sát <input type="date" name="date" min={firstDate} max={lastDate} required />
          </label>
          <label>
            Giờ quan sát (UTC+7) <HourInput defaultValue="12:00" required />
          </label>
        </div>
        <button className="primary-button" disabled={calculation.isPending}>
          Tính vị trí Thất Chính
        </button>
      </form>
      {calculation.error && (
        <p className="error" role="alert">
          {calculation.error.message}
        </p>
      )}
      {result && (
        <section className="panel search-panel">
          <h2>Vị trí biểu kiến của Thất Chính</h2>
          <p>
            {result.date} · {result.time} (UTC+7) · Hoàng đạo theo ngày quan sát
          </p>
          <div className="table-scroll">
            <table aria-label="Vị trí Thất Chính">
              <thead>
                <tr>
                  <th>Thiên thể</th>
                  <th>Kinh độ</th>
                  <th>Vĩ độ</th>
                </tr>
              </thead>
              <tbody>
                {result.bodies.map(({ name, longitude, latitude }) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{longitude.toFixed(4)}°</td>
                    <td>{latitude.toFixed(4)}°</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Các bước tính</h3>
          <ol>
            <li>Đổi giờ dân sự Việt Nam sang UTC.</li>
            <li>
              Tính véc-tơ quan sát từ tâm Trái Đất, áp dụng hiệu chỉnh thời gian truyền ánh sáng và quang sai.
            </li>
            <li>Đổi sang kinh độ và vĩ độ hoàng đạo của ngày quan sát.</li>
          </ol>
        </section>
      )}
      <p className="research-refs">
        <a href="https://www.npmjs.com/package/astronomy-engine/v/2.1.19">Astronomy Engine 2.1.19</a> ·{' '}
        <a href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a>
      </p>
    </section>
  )
}
