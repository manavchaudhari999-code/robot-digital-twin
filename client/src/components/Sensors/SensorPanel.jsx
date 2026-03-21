import { useState, useEffect, useMemo } from 'react'

function Gauge({ label, value, unit, min, max, color }) {
  value = value || 0
  min = min || 0
  max = max || 100
  color = color || '#58a6ff'
  var pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
  return (
    <div style={{ background: '#161b22', borderRadius: 8, padding: '8px 10px', margin: 3, minWidth: 100, border: '1px solid #21262d' }}>
      <div style={{ color: '#8b949e', fontSize: 10, marginBottom: 2 }}>{label}</div>
      <div style={{ color: color, fontSize: 16, fontWeight: 'bold', fontFamily: 'monospace' }}>{value.toFixed(2)}</div>
      <div style={{ background: '#21262d', borderRadius: 3, height: 4, marginTop: 4, overflow: 'hidden' }}>
        <div style={{ background: color, width: pct + '%', height: '100%', borderRadius: 3, transition: 'width 0.15s' }} />
      </div>
      <div style={{ color: '#484f58', fontSize: 9, marginTop: 2 }}>{unit}</div>
    </div>
  )
}

function MiniChart({ data, color, label }) {
  data = data || []
  if (data.length < 2) return null
  var w = 180
  var h = 40
  var mx = Math.max.apply(null, data.map(Math.abs).concat([0.1]))
  var pts = data.map(function (v, i) {
    return (i / (data.length - 1)) * w + ',' + (h / 2 - (v / mx) * (h / 2 - 4))
  }).join(' ')
  return (
    <div style={{ marginBottom: 4 }}>
      <div style={{ color: '#6e7681', fontSize: 10, marginBottom: 2 }}>{label}: <span style={{ color: color }}>{data[data.length - 1].toFixed(3)}</span></div>
      <svg width={w} height={h} style={{ background: '#0d1117', borderRadius: 4 }}>
        <line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke="#21262d" strokeWidth="1" />
        <polyline fill="none" stroke={color} strokeWidth="1.5" points={pts} />
      </svg>
    </div>
  )
}

export default function SensorPanel({ imuData, encoderData, lidarData }) {
  var [hist, setHist] = useState({ accX: [], gyroY: [], lRPM: [], rRPM: [] })

  useEffect(function () {
    setHist(function (p) {
      return {
        accX: p.accX.slice(-60).concat([imuData && imuData.acceleration ? imuData.acceleration.x : 0]),
        gyroY: p.gyroY.slice(-60).concat([imuData && imuData.gyroscope ? imuData.gyroscope.y : 0]),
        lRPM: p.lRPM.slice(-60).concat([encoderData && encoderData.left ? encoderData.left.rpm : 0]),
        rRPM: p.rRPM.slice(-60).concat([encoderData && encoderData.right ? encoderData.right.rpm : 0])
      }
    })
  }, [imuData, encoderData])

  var lidarStats = useMemo(function () {
    if (!lidarData || lidarData.length === 0) return { hits: 0, minD: 0 }
    var hits = lidarData.filter(function (d) { return d.hit })
    var dists = hits.map(function (d) { return d.distance })
    return { hits: hits.length, minD: dists.length ? Math.min.apply(null, dists) : 0 }
  }, [lidarData])

  return (
    <div style={{
      position: 'absolute', right: 10, top: 10, background: '#0d1117', borderRadius: 12,
      padding: 14, color: 'white', width: 240, maxHeight: '92vh', overflowY: 'auto',
      fontFamily: "'Segoe UI', monospace", border: '1px solid #30363d', zIndex: 10
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #21262d' }}>
        <span style={{ fontSize: 18 }}>📡</span>
        <h3 style={{ margin: 0, color: '#58a6ff', fontSize: 14 }}>Sensor Telemetry</h3>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#3fb950', marginLeft: 'auto', animation: 'pulse 2s infinite' }} />
      </div>

      <h4 style={{ color: '#f0883e', margin: '0 0 6px', fontSize: 12 }}>🧭 IMU</h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <Gauge label="Roll" value={imuData && imuData.orientation ? imuData.orientation.roll : 0} unit="°" min={-180} max={180} color="#ff6b6b" />
        <Gauge label="Pitch" value={imuData && imuData.orientation ? imuData.orientation.pitch : 0} unit="°" min={-90} max={90} color="#4ecdc4" />
        <Gauge label="Yaw" value={imuData && imuData.orientation ? imuData.orientation.yaw : 0} unit="°" min={-180} max={180} color="#45b7d1" />
      </div>
      <MiniChart data={hist.accX} color="#ff6b6b" label="Accel X" />
      <MiniChart data={hist.gyroY} color="#ffd93d" label="Gyro Y" />

      <h4 style={{ color: '#f0883e', margin: '8px 0 6px', fontSize: 12 }}>⚙️ Encoders</h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <Gauge label="Left RPM" value={encoderData && encoderData.left ? encoderData.left.rpm : 0} unit="RPM" min={0} max={300} color="#96f550" />
        <Gauge label="Right RPM" value={encoderData && encoderData.right ? encoderData.right.rpm : 0} unit="RPM" min={0} max={300} color="#50d0f5" />
      </div>
      <Gauge label="Distance" value={encoderData ? encoderData.totalDistance || 0 : 0} unit="m" min={0} max={100} color="#d2a8ff" />
      <MiniChart data={hist.lRPM} color="#96f550" label="Left RPM" />

      <h4 style={{ color: '#f0883e', margin: '8px 0 6px', fontSize: 12 }}>🔴 LiDAR</h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <Gauge label="Hits" value={lidarStats.hits} unit="pts" min={0} max={180} color="#ff5722" />
        <Gauge label="Min Dist" value={lidarStats.minD} unit="m" min={0} max={10} color="#ffd93d" />
      </div>
    </div>
  )
}