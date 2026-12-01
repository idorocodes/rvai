import { useEffect } from 'react'
import Layout from './components/Layout.jsx'
import Admin from './pages/Admin.jsx'
import Check from './pages/Check.jsx'
import Consent from './pages/Consent.jsx'
import Home from './pages/Home.jsx'
import MyData from './pages/MyData.jsx'
import NotFound from './pages/NotFound.jsx'
import Privacy from './pages/Privacy.jsx'
import Record from './pages/Record.jsx'
import { useRoute } from './lib/router.jsx'

const PAGES = {
  '/': [Home, 'Real Voice'],
  '/consent': [Consent, 'Permission'],
  '/record': [Record, 'Record'],
  '/check': [Check, 'Check a voice'],
  '/my-data': [MyData, 'My recordings'],
  '/privacy': [Privacy, 'Privacy'],
  '/admin': [Admin, 'Team'],
}

export default function App() {
  const path = useRoute()
  const [Current, title] = PAGES[path] ?? [NotFound, 'Not found']

  useEffect(() => {
    document.title = path === '/' ? title : `${title} · Real Voice`
  }, [path, title])

  return (
    <Layout path={path}>
      <Current key={path} />
    </Layout>
  )
}
