import { Suspense, lazy, Component, ReactNode } from 'react'

const Spline = lazy(() =>
  import('@splinetool/react-spline').then(mod => ({ default: mod.default ?? mod }))
)

interface SplineSceneProps {
  scene: string
  className?: string
}

interface ErrorState { hasError: boolean }

class SplineErrorBoundary extends Component<{ children: ReactNode }, ErrorState> {
  state: ErrorState = { hasError: false }
  static getDerivedStateFromError(): ErrorState { return { hasError: true } }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <span className="text-white/20 text-sm">3D scene unavailable</span>
        </div>
      )
    }
    return this.props.children
  }
}

export function SplineScene({ scene, className }: SplineSceneProps) {
  return (
    <SplineErrorBoundary>
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center">
            <span className="loader" />
          </div>
        }
      >
        <Spline scene={scene} className={className} />
      </Suspense>
    </SplineErrorBoundary>
  )
}
