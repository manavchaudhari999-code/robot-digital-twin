import { useEffect, useRef, useState, useCallback } from 'react'
import { io } from 'socket.io-client'

var SERVER_URL = 'http://localhost:3001'

export function useWebSocket() {
  var socketRef = useRef(null)
  var [connected, setConnected] = useState(false)
  var [robotState, setRobotState] = useState({
    position: { x: 0, y: 0.5, z: 0 },
    rotation: { y: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: 0,
    speed: 0,
    isMoving: false,
    mode: 'manual',
    status: 'idle',
    battery: 100
  })

  useEffect(function () {
    var socket = io(SERVER_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 20
    })
    socketRef.current = socket

    socket.on('connect', function () { setConnected(true) })
    socket.on('disconnect', function () { setConnected(false) })
    socket.on('connect_error', function () { setConnected(false) })
    socket.on('robotState', function (state) { setRobotState(state) })

    return function () { socket.disconnect() }
  }, [])

  var sendCommand = useCallback(function (cmd) {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('command', cmd)
    } else {
      var dt = 1 / 60
      if (cmd.type === 'move') {
        setRobotState(function (prev) {
          return {
            ...prev,
            position: {
              x: prev.position.x + (cmd.linear || 0) * Math.sin(prev.rotation.y) * dt,
              y: prev.position.y,
              z: prev.position.z + (cmd.linear || 0) * Math.cos(prev.rotation.y) * dt
            },
            rotation: { y: prev.rotation.y + (cmd.angular || 0) * dt },
            speed: cmd.linear || 0,
            angularVelocity: cmd.angular || 0,
            isMoving: true,
            status: 'moving'
          }
        })
      } else if (cmd.type === 'stop') {
        setRobotState(function (prev) {
          return { ...prev, speed: 0, angularVelocity: 0, isMoving: false, status: 'idle', velocity: { x: 0, y: 0, z: 0 } }
        })
      } else if (cmd.type === 'reset') {
        setRobotState({
          position: { x: 0, y: 0.5, z: 0 }, rotation: { y: 0 },
          velocity: { x: 0, y: 0, z: 0 }, angularVelocity: 0,
          speed: 0, isMoving: false, mode: 'manual', status: 'idle', battery: 100
        })
      }
    }
  }, [])

  var move = useCallback(function (l, a) { sendCommand({ type: 'move', linear: l, angular: a }) }, [sendCommand])
  var stop = useCallback(function () { sendCommand({ type: 'stop' }) }, [sendCommand])
  var reset = useCallback(function () { sendCommand({ type: 'reset' }) }, [sendCommand])
  var sendSensorData = useCallback(function (data) {
    if (socketRef.current && socketRef.current.connected) socketRef.current.emit('sensorData', data)
  }, [])

  return { connected: connected, robotState: robotState, move: move, stop: stop, reset: reset, sendCommand: sendCommand, sendSensorData: sendSensorData }
}