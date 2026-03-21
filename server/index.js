const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const cors = require('cors')

const app = express()
const PORT = 3001

app.use(cors({ origin: 'http://localhost:5173', methods: ['GET', 'POST'] }))
app.use(express.json())

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000
})

let robotState = {
  position: { x: 0, y: 0.5, z: 0 },
  rotation: { y: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  angularVelocity: 0,
  speed: 0,
  isMoving: false,
  mode: 'manual',
  status: 'idle',
  battery: 100,
  timestamp: Date.now(),
  connectedClients: 0
}

io.on('connection', (socket) => {
  robotState.connectedClients++
  console.log('Client connected: ' + socket.id + ' (Total: ' + robotState.connectedClients + ')')
  socket.emit('robotState', robotState)

  socket.on('command', (data) => {
    switch (data.type) {
      case 'move':
        robotState.speed = Math.max(-5, Math.min(5, data.linear || 0))
        robotState.angularVelocity = data.angular || 0
        robotState.isMoving = (data.linear !== 0 || data.angular !== 0)
        robotState.status = robotState.isMoving ? 'moving' : 'idle'
        robotState.velocity = {
          x: robotState.speed * Math.sin(robotState.rotation.y),
          y: 0,
          z: robotState.speed * Math.cos(robotState.rotation.y)
        }
        break
      case 'stop':
        robotState.velocity = { x: 0, y: 0, z: 0 }
        robotState.angularVelocity = 0
        robotState.speed = 0
        robotState.isMoving = false
        robotState.status = 'idle'
        break
      case 'reset':
        robotState.position = { x: 0, y: 0.5, z: 0 }
        robotState.rotation = { y: 0 }
        robotState.velocity = { x: 0, y: 0, z: 0 }
        robotState.angularVelocity = 0
        robotState.speed = 0
        robotState.isMoving = false
        robotState.mode = 'manual'
        robotState.status = 'idle'
        robotState.battery = 100
        break
      case 'setMode':
        robotState.mode = data.mode
        break
      case 'navigate':
        robotState.mode = 'autonomous'
        robotState.status = 'planning'
        io.emit('planPath', { start: robotState.position, goal: data.goal, algorithm: data.algorithm || 'astar' })
        break
      case 'setPosition':
        if (data.position) robotState.position = data.position
        if (data.rotation) robotState.rotation = data.rotation
        break
    }
    robotState.timestamp = Date.now()
    io.emit('robotState', robotState)
  })

  socket.on('sensorData', (data) => {
    io.emit('telemetry', { timestamp: Date.now(), sensors: data, robotState: robotState })
  })

  socket.on('pathResult', (data) => {
    io.emit('pathFound', data)
    robotState.status = data.found ? 'navigating' : 'error'
    io.emit('robotState', robotState)
  })

  socket.on('positionUpdate', (data) => {
    if (data.position) robotState.position = data.position
    if (data.rotation) robotState.rotation = data.rotation
    if (data.velocity) robotState.velocity = data.velocity
  })

  socket.on('navigationUpdate', (data) => {
    if (data.arrived) {
      robotState.status = 'idle'
      robotState.isMoving = false
      robotState.speed = 0
      robotState.velocity = { x: 0, y: 0, z: 0 }
      robotState.angularVelocity = 0
    }
    io.emit('robotState', robotState)
  })

  socket.on('disconnect', (reason) => {
    robotState.connectedClients = Math.max(0, robotState.connectedClients - 1)
    console.log('Disconnected: ' + socket.id + ' (' + reason + ')')
  })
})

var PHYSICS_DT = 1 / 60

setInterval(function () {
  if (robotState.isMoving) {
    robotState.position.x += robotState.velocity.x * PHYSICS_DT
    robotState.position.z += robotState.velocity.z * PHYSICS_DT
    robotState.rotation.y += robotState.angularVelocity * PHYSICS_DT
    if (robotState.rotation.y > Math.PI) robotState.rotation.y -= 2 * Math.PI
    if (robotState.rotation.y < -Math.PI) robotState.rotation.y += 2 * Math.PI
    robotState.velocity = {
      x: robotState.speed * Math.sin(robotState.rotation.y),
      y: 0,
      z: robotState.speed * Math.cos(robotState.rotation.y)
    }
    robotState.position.x = Math.max(-14, Math.min(14, robotState.position.x))
    robotState.position.z = Math.max(-14, Math.min(14, robotState.position.z))
    robotState.battery = Math.max(0, robotState.battery - 0.005)
    if (robotState.battery <= 0) {
      robotState.isMoving = false
      robotState.speed = 0
      robotState.velocity = { x: 0, y: 0, z: 0 }
      robotState.angularVelocity = 0
      robotState.status = 'error'
    }
  }
  robotState.timestamp = Date.now()
}, PHYSICS_DT * 1000)

setInterval(function () {
  io.emit('robotState', robotState)
}, 1000 / 30)

app.get('/', function (req, res) {
  res.json({ name: 'Robot Digital Twin Server', status: 'running', clients: robotState.connectedClients })
})

app.get('/api/status', function (req, res) {
  res.json(robotState)
})

app.get('/api/health', function (req, res) {
  res.json({ status: 'healthy', uptime: Math.floor(process.uptime()), clients: robotState.connectedClients })
})

app.post('/api/reset', function (req, res) {
  robotState.position = { x: 0, y: 0.5, z: 0 }
  robotState.rotation = { y: 0 }
  robotState.velocity = { x: 0, y: 0, z: 0 }
  robotState.speed = 0
  robotState.isMoving = false
  robotState.battery = 100
  robotState.status = 'idle'
  io.emit('robotState', robotState)
  res.json({ message: 'Robot reset', state: robotState })
})

server.listen(PORT, function () {
  console.log('')
  console.log('===========================================')
  console.log('  Robot Digital Twin Server')
  console.log('  Running on http://localhost:' + PORT)
  console.log('  WebSocket: Ready')
  console.log('===========================================')
  console.log('')
})