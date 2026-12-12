export async function sevenLuminaries(date: string, time: string) {
  const instant = new Date(`${date}T${time}:00+07:00`)
  if (!Number.isFinite(instant.getTime())) throw new Error('Ngày hoặc giờ quan sát không hợp lệ.')

  const { Body, Ecliptic, GeoVector } = await import('astronomy-engine')
  const bodies = [
    [Body.Sun, 'Mặt Trời'],
    [Body.Moon, 'Mặt Trăng'],
    [Body.Mercury, 'Thủy Tinh'],
    [Body.Venus, 'Kim Tinh'],
    [Body.Mars, 'Hỏa Tinh'],
    [Body.Jupiter, 'Mộc Tinh'],
    [Body.Saturn, 'Thổ Tinh'],
  ] as const

  return {
    date,
    time,
    bodies: bodies.map(([body, name]) => {
      const position = Ecliptic(GeoVector(body, instant, true))
      return { name, longitude: position.elon, latitude: position.elat }
    }),
  }
}
