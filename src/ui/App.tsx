import { useEffect, useMemo, useState } from 'react';
import { analyze, content, type Status } from '../engine';
import { Home } from './Home';
import { Result } from './Result';

interface View {
  phone: string;
  status: Status;
}

/**
 * เบอร์อยู่ใน state ของ React เท่านั้น: ไม่ใส่ใน URL / history state / localStorage / cookie
 * ปุ่มย้อนกลับของเบราว์เซอร์กลับหน้าแรกได้ผ่าน history entry เปล่า (ไม่มีเบอร์)
 */
export default function App() {
  const [view, setView] = useState<View | null>(null);
  const analysis = useMemo(() => (view ? analyze(view.phone, view.status, content) : null), [view]);

  useEffect(() => {
    const onPop = () => {
      setView(null);
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function show(phone: string, status: Status) {
    window.history.pushState({ view: 'result' }, '');
    setView({ phone, status });
    window.scrollTo(0, 0);
  }

  function back() {
    if ((window.history.state as { view?: string } | null)?.view === 'result') window.history.back();
    else setView(null);
  }

  return analysis ? <Result analysis={analysis} onBack={back} /> : <Home onSubmit={show} />;
}
