import { Outlet } from 'react-router';
import { Header } from './next-header';
export default function NextLayout() {
  return (
    <main className="gov-app flex h-full min-h-0 flex-col">
      <Header />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="gov-page flex min-h-full flex-col">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
