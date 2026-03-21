import { OrbitControls, Grid, Sky, Stars } from '@react-three/drei'

export default function Scene({ children }) {
  return (
    <>
      <ambientLight intensity={0.4} color="#b0c4de" />
      <directionalLight position={[15, 20, 10]} intensity={1.2} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-far={50} shadow-camera-left={-20} shadow-camera-right={20}
        shadow-camera-top={20} shadow-camera-bottom={-20} />
      <pointLight position={[-10, 10, -10]} intensity={0.3} color="#ffd700" />
      <Sky distance={450000} sunPosition={[100, 50, 100]} inclination={0.6} azimuth={0.25} />
      <Stars radius={100} depth={50} count={1000} factor={4} fade speed={1} />
      <Grid args={[30, 30]} cellSize={1} cellThickness={0.5} cellColor="#1a3a5c"
        sectionSize={5} sectionThickness={1} sectionColor="#2d6a9f"
        fadeDistance={40} infiniteGrid={true} />
      <OrbitControls maxPolarAngle={Math.PI / 2.05} minPolarAngle={0.1}
        minDistance={3} maxDistance={35} enableDamping dampingFactor={0.05} />
      {children}
    </>
  )
}