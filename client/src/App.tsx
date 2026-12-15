import { MotionConfig } from 'motion/react'
import AppRoutes from './routes/AppRoutes'

function App() {
  return (
    // Respect the user's reduced-motion preference for every animation.
    <MotionConfig reducedMotion="user">
      <AppRoutes />
    </MotionConfig>
  )
}

export default App
