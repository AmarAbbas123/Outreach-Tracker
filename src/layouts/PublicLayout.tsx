import { Outlet } from 'react-router-dom'
import PublicNavbar from '../components/public/PublicNavbar'
import PublicFooter from '../components/public/PublicFooter'

export default function PublicLayout() {
  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      <PublicNavbar />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}

