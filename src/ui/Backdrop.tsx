/**
 * ฉากเต็มหน้าจอ (ติดจอขณะเลื่อน) ใช้เป็นพื้นหลังหน้าแรกและหน้าผลลัพธ์
 * ครอบด้วยม่านทองบางๆ ให้เข้ากับธีมสว่าง — ข้อความทั้งหมดต้องอยู่บนการ์ด .frost เสมอ ห้ามวางบนฉากตรงๆ
 */
export function Backdrop({ src, width = 960, height = 717 }: { src: string; width?: number; height?: number }) {
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      <img src={src} alt="" width={width} height={height} decoding="async" className="h-full w-full object-cover" />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(255,240,191,0.30) 0%, rgba(255,250,240,0.12) 55%, rgba(255,240,191,0.22) 100%)' }}
      />
    </div>
  );
}
