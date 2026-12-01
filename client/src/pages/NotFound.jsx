import { Link } from '../lib/router.jsx'
import { Page, buttonClass } from '../components/ui.jsx'

export default function NotFound() {
  return (
    <Page title="Page not found" intro="That address does not match anything here.">
      <Link to="/" className={buttonClass()}>Go home</Link>
    </Page>
  )
}
