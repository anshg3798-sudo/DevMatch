import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'

// An open tab may reference route files from a previous deployment.
class RouteLoadBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main role="alert" className="min-h-screen bg-zinc-950 p-8 text-white">
        <h1 className="text-2xl font-bold">This page couldn’t load</h1>
        <p className="my-4">Check your connection and reload to get the latest version of DevMatch.</p>
        <button
          type="button"
          className="rounded-lg bg-indigo-700 px-5 py-3 font-semibold hover:bg-indigo-600"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </main>
    )
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouteLoadBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </RouteLoadBoundary>
  </StrictMode>,
)
