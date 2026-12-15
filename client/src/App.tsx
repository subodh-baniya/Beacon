import { MotionConfig } from 'motion/react'
import AppRoutes from './routes/AppRoutes'
import { ToastProvider } from './context/ToastProvider'


function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </MotionConfig>
  )
}

export default App
