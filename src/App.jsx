import { useMemo, useState } from 'react'
import './App.css'
import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'

// Lightweight plane icon
function createPlaneIcon(angleDeg = 0, status = 'scheduled') {
  const color = status === 'active' ? '#4f9cff' : status === 'cancelled' ? '#ff6b6b' : '#a0aec0'
  const glow = status === 'active' ? '0 0 8px rgba(79,156,255,0.75)' : '0 0 6px rgba(160,174,192,0.5)'
  return new L.DivIcon({
    className: 'plane-icon',
    html:
      `<div style="transform: translate(-50%, -50%) rotate(${angleDeg}deg); color:${color}; font-size:28px; text-shadow: ${glow};">✈️</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

// Rough geocode of many airports so we can synthesize lots of flights
const airportToLatLng = {
  BNE: { lat: -27.3842, lng: 153.1175 }, // Brisbane
  SYD: { lat: -33.9399, lng: 151.1753 }, // Sydney
  MEL: { lat: -37.669, lng: 144.841 }, // Melbourne
  PER: { lat: -31.9403, lng: 115.9672 }, // Perth
  HKG: { lat: 22.308, lng: 113.9185 }, // Hong Kong
  DXB: { lat: 25.2532, lng: 55.3657 }, // Dubai
  KJA: { lat: 56.1729, lng: 92.4933 }, // Krasnoyarsk
  CFS: { lat: -30.3206, lng: 153.1167 }, // Coffs Harbour
  MKY: { lat: -21.1717, lng: 149.1797 }, // Mackay
  TSV: { lat: -19.2564, lng: 146.766 }, // Townsville
  BDB: { lat: -24.9039, lng: 152.318 }, // Bundaberg
  ROK: { lat: -23.3819, lng: 150.475 }, // Rockhampton
  GLT: { lat: -23.8697, lng: 151.223 }, // Gladstone
  CNS: { lat: -16.8858, lng: 145.7553 }, // Cairns
  HND: { lat: 35.5494, lng: 139.7798 }, // Tokyo Haneda
  PKX: { lat: 39.5099, lng: 116.4108 }, // Beijing Daxing
  CBR: { lat: -35.3069, lng: 149.195 }, // Canberra
  ADL: { lat: -34.9382, lng: 138.537 }, // Adelaide
  THG: { lat: -24.4939, lng: 150.5761 }, // Thangool
  GAH: { lat: -25.6144, lng: 151.6197 }, // Gayndah
  KNX: { lat: -15.777, lng: 128.707 }, // Kununurra
  HCQ: { lat: -18.2339, lng: 127.6697 }, // Halls Creek
  BME: { lat: -17.95, lng: 122.233 }, // Broome
  ISA: { lat: -20.6639, lng: 139.4889 }, // Mount Isa
  IST: { lat: 41.2753, lng: 28.7519 }, // Istanbul (LTFM)
  AER: { lat: 43.4499, lng: 39.9566 }, // Sochi (URSS)
  SVO: { lat: 55.9726, lng: 37.4146 }, // Sheremetyevo
  LED: { lat: 59.8061, lng: 30.3086 }, // Pulkovo
  TOF: { lat: 56.3803, lng: 85.2083 }, // Tomsk
  OVB: { lat: 55.0126, lng: 82.6507 }, // Tolmachevo
  DYU: { lat: 38.5433, lng: 68.825 }, // Dushanbe
  HKT: { lat: 8.1132, lng: 98.316 }, // Phuket
  VKO: { lat: 55.5915, lng: 37.2615 }, // Vnukovo
  DEL: { lat: 28.5562, lng: 77.100 }, // Delhi
  TPE: { lat: 25.0797, lng: 121.234 }, // Taipei TPE
  KHH: { lat: 22.5771, lng: 120.35 }, // Kaohsiung
  PVG: { lat: 31.1443, lng: 121.8083 }, // Shanghai PVG
  NGB: { lat: 29.8267, lng: 121.4619 }, // Ningbo
  DAC: { lat: 23.8433, lng: 90.3978 }, // Dhaka
  KUL: { lat: 2.7456, lng: 101.71 }, // Kuala Lumpur
  MNL: { lat: 14.5086, lng: 121.0198 }, // Manila
  HAN: { lat: 21.2142, lng: 105.804 }, // Hanoi
  HUI: { lat: 16.4015, lng: 107.703 }, // Hue Phu Bai
  SGN: { lat: 10.8188, lng: 106.6518 }, // Saigon
  BKK: { lat: 13.690, lng: 100.750 }, // Bangkok
  SIN: { lat: 1.3644, lng: 103.9915 }, // Singapore
  CGK: { lat: -6.1256, lng: 106.6559 }, // Jakarta
  DOH: { lat: 25.2736, lng: 51.6081 }, // Doha
  LHR: { lat: 51.4700, lng: -0.4543 }, // London Heathrow
  CDG: { lat: 49.0097, lng: 2.5479 }, // Paris CDG
  FRA: { lat: 50.0379, lng: 8.5622 }, // Frankfurt
  AMS: { lat: 52.3105, lng: 4.7683 }, // Amsterdam
  JFK: { lat: 40.6413, lng: -73.7781 }, // New York JFK
  LAX: { lat: 33.9416, lng: -118.4085 }, // Los Angeles
  SFO: { lat: 37.6213, lng: -122.379 }, // San Francisco
  YYZ: { lat: 43.6777, lng: -79.6248 }, // Toronto
  GRU: { lat: -23.4356, lng: -46.4731 }, // Sao Paulo
  EZE: { lat: -34.8222, lng: -58.5358 }, // Buenos Aires
  JNB: { lat: -26.1337, lng: 28.242 }, // Johannesburg
  NBO: { lat: -1.3192, lng: 36.9278 }, // Nairobi
}

// Place sample JSON here for this demo
const sample = { pagination: { limit: 100, offset: 0, count: 100, total: 177306 }, data: [] }

function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function generateSyntheticFlights(count = 250) {
  const iatas = Object.keys(airportToLatLng)
  const statuses = ['active', 'scheduled', 'unknown']
  const airlines = ['Qantas', 'Emirates', 'Cathay Pacific', 'United', 'Virgin Australia', 'Singapore Airlines', 'Qatar Airways']
  const flights = []
  for (let i = 0; i < count; i++) {
    let dep = randomItem(iatas)
    let arr = randomItem(iatas)
    if (arr === dep) arr = randomItem(iatas)
    const number = String(100 + Math.floor(Math.random() * 9000))
    const airline = randomItem(airlines)
    const status = randomItem(statuses)
    flights.push({
      flight_date: '2025-09-23',
      flight_status: status,
      departure: { airport: dep, iata: dep, scheduled: new Date().toISOString() },
      arrival: { airport: arr, iata: arr, scheduled: new Date(Date.now() + 2*3600e3).toISOString() },
      airline: { name: airline },
      flight: { number, iata: airline.slice(0,2).toUpperCase() + number },
    })
  }
  return { data: flights }
}

// For brevity, we will fetch the JSON from a window-global if present
// You can paste the full JSON into window.SAMPLE_FLIGHTS in index.html to avoid bundling huge constants

function normalizeFlights(raw) {
  // Case 1: aviationstack-like { data: [...] }
  if (Array.isArray(raw?.data)) {
    const list = raw.data
    return list
      .map((f, idx) => {
        const depIata = f?.departure?.iata || undefined
        const arrIata = f?.arrival?.iata || undefined
        const depPos = depIata && airportToLatLng[depIata]
        const arrPos = arrIata && airportToLatLng[arrIata]
        let latlng = depPos || arrPos || undefined
        if (depPos && arrPos && f.flight_status === 'active') {
          latlng = { lat: (depPos.lat + arrPos.lat) / 2, lng: (depPos.lng + arrPos.lng) / 2 }
        }
        const bearing = depPos && arrPos ? computeBearing(depPos, arrPos) : 0
        return {
          id: `${idx}-${f?.flight?.iata || f?.flight?.icao || f?.flight?.number || 'NA'}`,
          status: f?.flight_status || 'unknown',
          airline: f?.airline?.name || 'Unknown Airline',
          code: f?.flight?.iata || f?.flight?.icao || f?.flight?.number || '—',
          departureIata: depIata,
          arrivalIata: arrIata,
          departureAirport: f?.departure?.airport || '—',
          arrivalAirport: f?.arrival?.airport || '—',
          scheduledDep: f?.departure?.scheduled || '—',
          scheduledArr: f?.arrival?.scheduled || '—',
          latlng,
          bearing,
          depPos,
          arrPos,
        }
      })
      .filter(f => !!f.latlng)
  }

  // Case 2: OpenSky-like { states: [...] } where each state is an array
  if (Array.isArray(raw?.states)) {
    return raw.states
      .map((s, idx) => {
        const lon = s?.[5]
        const lat = s?.[6]
        if (typeof lon !== 'number' || typeof lat !== 'number') return null
        const track = typeof s?.[10] === 'number' ? s[10] : 0
        const callsign = (s?.[1] || '').trim()
        const icao24 = s?.[0]
        return {
          id: `${idx}-${callsign || icao24 || 'NA'}`,
          status: 'active',
          airline: s?.[2] || 'Unknown',
          code: callsign || icao24 || '—',
          departureIata: undefined,
          arrivalIata: undefined,
          departureAirport: '—',
          arrivalAirport: '—',
          scheduledDep: '—',
          scheduledArr: '—',
          latlng: { lat, lng: lon },
          bearing: track,
          depPos: undefined,
          arrPos: undefined,
        }
      })
      .filter(Boolean)
  }

  // Case 3: Raw array of states
  if (Array.isArray(raw)) {
    return raw
      .map((s, idx) => {
        const lon = s?.[5]
        const lat = s?.[6]
        if (typeof lon !== 'number' || typeof lat !== 'number') return null
        const track = typeof s?.[10] === 'number' ? s[10] : 0
        const callsign = (s?.[1] || '').trim()
        const icao24 = s?.[0]
        return {
          id: `${idx}-${callsign || icao24 || 'NA'}`,
          status: 'active',
          airline: s?.[2] || 'Unknown',
          code: callsign || icao24 || '—',
          departureIata: undefined,
          arrivalIata: undefined,
          departureAirport: '—',
          arrivalAirport: '—',
          scheduledDep: '—',
          scheduledArr: '—',
          latlng: { lat, lng: lon },
          bearing: track,
          depPos: undefined,
          arrPos: undefined,
        }
      })
      .filter(Boolean)
  }

  // Fallback: nothing parsable
  return []
}

// Bearing calculation (degrees) from point A to B
function computeBearing(a, b) {
  const toRad = (x) => (x * Math.PI) / 180
  const toDeg = (x) => (x * 180) / Math.PI
  const φ1 = toRad(a.lat)
  const φ2 = toRad(b.lat)
  const Δλ = toRad(b.lng - a.lng)
  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  let θ = Math.atan2(y, x)
  θ = (toDeg(θ) + 360) % 360
  return θ
}

// Great-circle interpolation (simple) to draw smooth arcs
function buildGreatCircle(a, b, segments = 64) {
  const toRad = (x) => (x * Math.PI) / 180
  const toDeg = (x) => (x * 180) / Math.PI
  const φ1 = toRad(a.lat), λ1 = toRad(a.lng)
  const φ2 = toRad(b.lat), λ2 = toRad(b.lng)
  const Δφ = φ2 - φ1
  const Δλ = λ2 - λ1
  const d = 2 * Math.asin(Math.sqrt(Math.sin(Δφ/2)**2 + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)**2))
  if (d === 0) return [[a.lat, a.lng], [b.lat, b.lng]]
  const coords = []
  for (let i = 0; i <= segments; i++) {
    const f = i / segments
    const A = Math.sin((1 - f) * d) / Math.sin(d)
    const B = Math.sin(f * d) / Math.sin(d)
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2)
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2)
    const z = A * Math.sin(φ1) + B * Math.sin(φ2)
    const φi = Math.atan2(z, Math.sqrt(x*x + y*y))
    const λi = Math.atan2(y, x)
    coords.push([toDeg(φi), toDeg(λi)])
  }
  return coords
}

function App() {
  const rawProvided = (window)?.SAMPLE_FLIGHTS || sample
  // Use only the provided data (no synthetic augmentation)
  const flights = useMemo(() => normalizeFlights(rawProvided), [rawProvided])
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [showRoutes, setShowRoutes] = useState(true)
  const [theme, setTheme] = useState('light') // 'light' | 'dark'
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [map, setMap] = useState(null)
  const filtered = flights.filter(f => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      f.code?.toLowerCase().includes(q) ||
      f.airline?.toLowerCase().includes(q) ||
      f.departureIata?.toLowerCase().includes(q) ||
      f.arrivalIata?.toLowerCase().includes(q)
    )
  })
  const center = filtered[0]?.latlng || { lat: 10, lng: 20 }
  const bounds = filtered.length
    ? filtered.reduce((acc, f) => {
        const pt = [f.latlng.lat, f.latlng.lng]
        if (!acc) return L.latLngBounds([pt, pt])
        acc.extend(pt)
        return acc
      }, null)
    : null
  const tileUrl = theme === 'dark'
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
  const tileAttr = theme === 'dark'
    ? '&copy; OpenStreetMap contributors, © CARTO'
    : '&copy; OpenStreetMap contributors, © CARTO'

  return (
    <div className="app">
      <div className="mobile-toggle">
        <button onClick={() => setSidebarOpen(s => !s)}>{sidebarOpen ? 'Hide' : 'Show'} Sidebar</button>
      </div>
      <aside className={`sidebar ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="sidebar-head">
          <h1>Flight Dashboard</h1>
          <div className="subtitle">Search and browse flights comfortably.</div>
          <div className="filters">
            <input
              placeholder="Search (e.g. VA600, Emirates, BNE)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="filters" style={{ marginTop: 0 }}>
            <button onClick={() => setShowRoutes(s => !s)} style={{ padding: '8px 10px', background:'#132040', border:'1px solid #23324f', color:'#dbe2f2', borderRadius:8 }}>
              {showRoutes ? 'Hide Routes' : 'Show Routes'}
            </button>
            <button onClick={() => setTheme(t => (t === 'light' ? 'dark' : 'light'))} style={{ padding: '8px 10px', background:'#132040', border:'1px solid #23324f', color:'#dbe2f2', borderRadius:8 }}>
              Theme: {theme}
            </button>
          </div>
        </div>
        <div className="flight-list">
          {filtered.map((f) => (
            <div
              key={f.id}
              className={`flight-card ${activeId === f.id ? 'active' : ''}`}
              onClick={() => setActiveId(f.id)}
            >
              <div className="flight-title">
                <span>{f.code}</span>
                <span className={`status-chip ${f.status}`}>{f.status}</span>
              </div>
              <div className="flight-meta">
                <div className="airline">{f.airline}</div>
                <div className="route">{f.departureIata} → {f.arrivalIata}</div>
                <div className="time">STD {new Date(f.scheduledDep).toLocaleString()} · STA {new Date(f.scheduledArr).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      </aside>
      <div className={`map-wrap ${sidebarOpen ? '' : 'full'}`}>
        <MapContainer whenCreated={setMap} center={[25.2532, 55.3657]} zoom={7} scrollWheelZoom style={{ height: '100%', width: '100%' }} renderer={L.canvas()}>
          <TileLayer attribution={tileAttr} url={tileUrl} />
          {/* Auto-fit button */}
          {bounds && (
            <div className="leaflet-top leaflet-right" style={{ padding: 10 }}>
              <div className="leaflet-control" style={{ background:'#0e1730', border:'1px solid #23324f', borderRadius:8, padding:6 }}>
                <button onClick={(e) => {
                  e.preventDefault()
                  if (map && bounds) {
                    map.fitBounds(bounds, { padding: [60,60] })
                  }
                }} style={{ padding:'6px 10px', background:'#132040', color:'#dbe2f2', border:'1px solid #23324f', borderRadius:6 }}>Auto-fit</button>
              </div>
            </div>
          )}
          {showRoutes && filtered.map((f) => {
            if (!f.depPos || !f.arrPos) return null
            const route = buildGreatCircle(f.depPos, f.arrPos, 64)
            const color = f.status === 'active' ? '#4f9cff' : f.status === 'cancelled' ? '#ff6b6b' : '#8a98b3'
            return (
              <Polyline key={`r-${f.id}`} positions={route} pathOptions={{ color, opacity: 0.6, weight: 2 }} />
            )
          })}
          {filtered.map((f) => (
            <Marker key={f.id} position={[f.latlng.lat, f.latlng.lng]} icon={createPlaneIcon(f.bearing, f.status)} eventHandlers={{
              click: () => setActiveId(f.id)
            }}>
              <Popup>
                <div style={{ minWidth: 180 }}>
                  <strong>{f.code}</strong> · {f.airline}
                  <div>{f.departureAirport} ({f.departureIata}) → {f.arrivalAirport} ({f.arrivalIata})</div>
                  <div>Status: {f.status}</div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
        <div className="legend">✈️ Active shown near route midpoint. Others at departure airport.</div>
      </div>
    </div>
  )
}

export default App
