import { useEffect, useState } from 'react';
import ExamDDayCounter from './components/ExamDDayCounter';
import './App.css';

export default function App() {
  const [message, setMessage] = useState('불러오는 중...');

  useEffect(() => {
    fetch('/api/hello')
      .then((res) => res.json())
      .then((data: { message: string }) => setMessage(data.message))
      .catch(() => setMessage('백엔드에 연결할 수 없습니다. bootRun을 확인하세요.'));
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>📚 AI 스터디 플래너</h1>
        <p className="app-status">{message}</p>
      </header>
      <ExamDDayCounter />
    </div>
  );
}
