import { useEffect, useMemo, useState } from 'react';
import { analyze, content, type Status } from '../engine';
import { Home } from './Home';
import { Method } from './Method';
import { Result } from './Result';

interface View {
  phone: string;
  status: Status;
}

type Route = 'app' | 'method';
const METHOD_HASH = '#/method';
const routeFromHash = (): Route => (window.location.hash === METHOD_HASH ? 'method' : 'app');
const historyState = () => (window.history.state ?? null) as { view?: string; from?: string } | null;

/**
 * เบอร์อยู่ใน state ของ React เท่านั้น: ไม่ใส่ใน URL / history state / localStorage / cookie
 * เส้นทางมีแค่ 2 อย่าง: หน้าหลัก (หน้ากรอก/ผลลัพธ์) กับ "วิธีคำนวณ" (#/method ซึ่งไม่มีเบอร์)
 * - ปุ่มย้อนกลับของเบราว์เซอร์: ผลลัพธ์ -> หน้าแรก · วิธีคำนวณ -> กลับที่เดิม (ผลลัพธ์ยังอยู่ ไม่ต้องกรอกใหม่)
 */
export default function App() {
  const [view, setView] = useState<View | null>(null);
  const [route, setRoute] = useState<Route>(routeFromHash);
  const analysis = useMemo(() => (view ? analyze(view.phone, view.status, content) : null), [view]);

  useEffect(() => {
    const sync = () => {
      const next = routeFromHash();
      setRoute(next);
      // กลับไปรายการประวัติที่ไม่ใช่ "ผลลัพธ์" = กลับหน้าแรก (ล้างเบอร์) · ไปมาระหว่างวิธีคำนวณกับผลลัพธ์ ไม่ล้าง
      if (next === 'app' && historyState()?.view !== 'result') setView(null);
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  function show(phone: string, status: Status) {
    window.history.pushState({ view: 'result' }, '');
    setView({ phone, status });
    window.scrollTo(0, 0);
  }

  function back() {
    if (historyState()?.view === 'result') window.history.back();
    else setView(null);
  }

  function openMethod() {
    window.history.pushState({ from: 'app' }, '', METHOD_HASH);
    setRoute('method');
    window.scrollTo(0, 0);
  }

  function closeMethod() {
    if (historyState()?.from === 'app') {
      window.history.back();
    } else {
      // เปิดมาที่ลิงก์ #/method ตรงๆ ไม่มีหน้าก่อนหน้าให้ย้อน: ล้าง hash แล้วไปหน้าแรก
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setRoute('app');
      window.scrollTo(0, 0);
    }
  }

  if (route === 'method') return <Method onBack={closeMethod} />;
  return analysis ? <Result analysis={analysis} onBack={back} onOpenMethod={openMethod} /> : <Home onSubmit={show} onOpenMethod={openMethod} />;
}
