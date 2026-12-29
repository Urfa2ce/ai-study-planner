import { useEffect, useState } from 'react'
import './App.css'

interface HelloResponse {
  message: string
}

const CONNECTION_ERROR_MESSAGE =
  '백엔드에 연결할 수 없습니다. bootRun을 확인하세요.'

function App() {
  const [message, setMessage] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    const controller = new AbortController()

    async function fetchHello() {
      try {
        const response = await fetch('/api/hello', {
          signal: controller.signal,
        })
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        const data: HelloResponse = await response.json()
        setMessage(data.message)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return
        }
        setError(CONNECTION_ERROR_MESSAGE)
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void fetchHello()

    return () => {
      controller.abort()
    }
  }, [])

  return (
    <main id="center">
      <h1>📚 AI 스터디 플래너</h1>
      {loading ? (
        <p>백엔드 응답을 불러오는 중입니다...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <p>{message}</p>
      )}
    </main>
  )
}

export default App
