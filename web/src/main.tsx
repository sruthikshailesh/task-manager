import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import ConfigError from './components/ConfigError'
import './index.css'

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root element #root was not found in index.html.')
}

const root = createRoot(container)

async function start() {
  try {
    const [{ default: App }, { AuthProvider }] = await Promise.all([
      import('./App'),
      import('./context/AuthContext'),
    ])

    root.render(
      <StrictMode>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </StrictMode>,
    )
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'The application could not start.'
    root.render(
      <StrictMode>
        <ConfigError message={message} />
      </StrictMode>,
    )
  }
}

void start()
