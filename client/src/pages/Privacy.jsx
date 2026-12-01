import { Page } from '../components/ui.jsx'

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL

// Draft wording. Make sure the server really does each of these, and review against Nigerian data protection law.
const SECTIONS = [
  ['What we collect', 'Your recordings, their length, the sentence you read, the languages you chose, your permissions and when you gave them. We do not ask for your name. Your voice can still identify you.'],
  ['Why', 'To build and test tools that estimate whether a voice is human or AI-generated.'],
  ['AI copies', 'We make AI copies of your voice only if you tick that permission. This may involve sending your recordings to a voice generation service.'],
  ['Voice checks', 'A clip you submit under Check a voice is used to produce the result and then deleted.'],
  ['Your choices', 'Delete one recording or everything from My recordings, using your contributor code. Deleting everything also withdraws your permission.'],
]

export default function Privacy() {
  return (
    <Page title="Privacy" intro="What happens to your voice, in plain words.">
      <div className="space-y-8">
        {SECTIONS.map(([title, text]) => (
          <section key={title}>
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="mt-2 max-w-prose text-muted">{text}</p>
          </section>
        ))}
        <section>
          <h2 className="text-xl font-bold">Contact</h2>
          <p className="mt-2 text-muted">
            {CONTACT ? <a className="text-indigo underline" href={`mailto:${CONTACT}`}>{CONTACT}</a> : 'Contact address not set yet.'}
          </p>
        </section>
      </div>
    </Page>
  )
}
