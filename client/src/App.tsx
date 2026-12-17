import { MotionConfig } from 'motion/react'
import AppRoutes from './routes/AppRoutes'
import { ToastProvider } from './context/ToastProvider'
import { ThemeProvider } from './context/ThemeProvider'


function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
