import { useState } from 'react'

export default function AlgorithmSelector({ onRunAlgorithm, onSetGoal, onFollowPath, onStopNavigation, result, pidGains, onPIDChange, isNavigating }) {
  pidGains = pidGains || { kp: 2, ki: 0.5, kd: 0.1 }
  isNavigating = isNavigating || false
  var [algo, setAlgo] = useState('astar')
  var [gx, setGx] = useState(8)
  var [gz, setGz] = useState(8)

  var b = { padding: '8px 14px', borderRadius: 6, border: 'none', color: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600 }

  return (
    <div style={{
      position: 'absolute', left: 10, bottom: 10, background: '#0d1117', borderRadius: 12,
      padding: 14, color: 'white', width: 260, fontFamily: "'Segoe UI', monospace",
      border: '1px solid #30363d', maxHeight: '70vh', overflowY: 'auto', zIndex: 10
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid #21262d' }}>
        <span style={{ fontSize: 18 }}>🗺️</span>
        <h3 style={{ margin: 0, color: '#58a6ff', fontSize: 14 }}>Path Planning</h3>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#8b949e', fontSize: 11, marginBottom: 6 }}>Algorithm</div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={function () { setAlgo('astar') }} style={Object.assign({}, b, { background: algo === 'astar' ? '#238636' : '#21262d', flex: 1 })}>⭐ A*</button>
          <button onClick={function () { setAlgo('dijkstra') }} style={Object.assign({}, b, { background: algo === 'dijkstra' ? '#238636' : '#21262d', flex: 1 })}>🔷 Dijkstra</button>
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#8b949e', fontSize: 11, marginBottom: 6 }}>Goal Position</div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <div style={{ flex: 1 }}>
            <label style={{ color: '#6e7681', fontSize: 10 }}>X:</label>
            <input type="number" value={gx} onChange={function (e) { setGx(parseFloat(e.target.value) || 0) }} style={{ width: '100%' }} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ color: '#6e7681', fontSize: 10 }}>Z:</label>
            <input type="number" value={gz} onChange={function (e) { setGz(parseFloat(e.target.value) || 0) }} style={{ width: '100%' }} />
          </div>
        </div>
        <button onClick={function () { onSetGoal({ x: gx, z: gz }) }} style={Object.assign({}, b, { background: '#da3633', width: '100%', marginBottom: 4 })}>🎯 Set Goal</button>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <button onClick={function () { onRunAlgorithm(algo) }} style={Object.assign({}, b, { background: '#1f6feb', flex: 1 })}>🔍 Find Path</button>
        <button onClick={onFollowPath} disabled={!(result && result.found) || isNavigating} style={Object.assign({}, b, { background: isNavigating ? '#6e7681' : '#238636', flex: 1, opacity: (!(result && result.found) || isNavigating) ? 0.5 : 1 })}>
          {isNavigating ? '⏳ Moving...' : '▶ Follow'}
        </button>
      </div>

      {isNavigating && (
        <button onClick={onStopNavigation} style={Object.assign({}, b, { background: '#da3633', width: '100%', marginBottom: 12 })}>⏹ Stop</button>
      )}

      {result && (
        <div style={{ padding: 10, background: '#161b22', borderRadius: 8, fontSize: 11, marginBottom: 12, border: '1px solid ' + (result.found ? '#238636' : '#da3633') }}>
          <div style={{ color: result.found ? '#3fb950' : '#f85149', fontWeight: 'bold', marginBottom: 6 }}>
            {result.found ? '✅ Path Found!' : '❌ No Path'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 12px' }}>
            <span style={{ color: '#8b949e' }}>Algorithm:</span><span style={{ color: '#d2a8ff' }}>{result.algorithm}</span>
            <span style={{ color: '#8b949e' }}>Iterations:</span><span style={{ color: '#79c0ff' }}>{result.iterations}</span>
            <span style={{ color: '#8b949e' }}>Distance:</span><span style={{ color: '#ffa657' }}>{result.distance === Infinity ? '∞' : (result.distance || 0).toFixed(2)} m</span>
            <span style={{ color: '#8b949e' }}>Time:</span><span style={{ color: '#7ee787' }}>{result.time} ms</span>
          </div>
        </div>
      )}

      <div style={{ paddingTop: 8, borderTop: '1px solid #21262d' }}>
        <h4 style={{ color: '#f0883e', margin: '0 0 8px', fontSize: 12 }}>🎛️ PID Control</h4>
        {[
          { k: 'kp', label: 'Kp', color: '#ff6b6b', max: 5 },
          { k: 'ki', label: 'Ki', color: '#4ecdc4', max: 2 },
          { k: 'kd', label: 'Kd', color: '#45b7d1', max: 2 }
        ].map(function (item) {
          return (
            <div key={item.k} style={{ marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 2 }}>
                <span style={{ color: '#8b949e' }}>{item.label}</span>
                <span style={{ color: item.color, fontWeight: 'bold' }}>{(pidGains[item.k] || 0).toFixed(2)}</span>
              </div>
              <input type="range" min="0" max={item.max} step="0.05" value={pidGains[item.k] || 0} onChange={function (e) { onPIDChange(item.k, parseFloat(e.target.value)) }} style={{ width: '100%' }} />
            </div>
          )
        })}
      </div>
    </div>
  )
}