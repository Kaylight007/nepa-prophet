// Screen 5 — About: how it works, honesty note, Govern explanation, roadmap.
import { Link } from 'react-router-dom';
import { Layers, Droplets, Trash2, CloudRain, Fuel, Radio } from 'lucide-react';
import { PageHeader, NotOfficial } from '../components/ui.jsx';

const STEPS = [
  { title: 'Report', text: 'When light comes or goes, tap Light On or Light Off for your area. No account, no name — just an anonymous random ID on your device.' },
  { title: 'We pool it', text: 'Reports are grouped by area and by hour, in Lagos time (WAT). The newest reports set the live status; the last 7 days set the pattern and reliability.' },
  { title: 'You plan', text: 'Each area gets a plain forecast like “Light likely 6:00–10:00 pm today” with a tip — only when there are enough reports to say it with confidence.' },
];

const HONESTY = [
  { title: 'Sample data is labelled.', text: 'The board starts with 30 days of generated sample reports, marked “Sample data”. They show how the app works and are not real statistics.' },
  { title: 'Areas are approximate.', text: 'Outages follow feeders and transformers, not neighbourhood names, so two streets in one area can have different supply.' },
  { title: 'Community estimate, not official.', text: 'Nothing here comes from the electricity company. It is what residents report.' },
  { title: 'Confidence is shown every time.', text: 'Every forecast says how many reports it is based on. With fewer than 10 reports or under 3 days, we show “Early estimate — not enough reports yet” and no time window.' },
];

const ROADMAP = [
  { icon: Layers, title: 'Finer areas', text: 'Street and transformer level, not just neighbourhoods.' },
  { icon: Droplets, title: 'Water', text: 'When the public tap is running.' },
  { icon: Trash2, title: 'Waste', text: 'Missed refuse collection.' },
  { icon: CloudRain, title: 'Flooding', text: 'Roads to avoid after rain.' },
  { icon: Fuel, title: 'Fuel queues', text: 'Which stations are selling and how long the line is.' },
];

export default function About() {
  return (
    <div>
      <PageHeader
        kicker="About NEPA Prophet"
        title="How e dey work"
        lede="In Ilorin, nobody knows when light will come. NEPA Prophet pools what neighbours see, so you can stop guessing and start planning."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        <section className="card p-5 lg:p-6" aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-[17px] leading-6 font-semibold text-ink">Three steps</h2>
          <ol className="mt-4 space-y-4" data-testid="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start">
                <span className="tnum mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-line bg-brand-tint text-[13px] font-semibold text-brand-dark">{i + 1}</span>
                <p className="text-[15px] leading-6 text-ink-2"><strong className="font-semibold text-ink">{s.title}.</strong> {s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="card p-5 lg:p-6" aria-labelledby="honest-title">
          <h2 id="honest-title" className="text-[17px] leading-6 font-semibold text-ink">Honesty note</h2>
          <ul className="mt-4 space-y-3">
            {HONESTY.map((h) => (
              <li key={h.title} className="border-l-2 border-line-strong pl-3 text-[15px] leading-6 text-ink-2">
                <strong className="font-semibold text-ink">{h.title}</strong> {h.text}
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5 lg:p-6" aria-labelledby="gov-title">
          <h2 id="gov-title" className="text-[17px] leading-6 font-semibold text-ink">Govern: for people who run the grid</h2>
          <p className="mt-3 text-[15px] leading-6 text-ink-2">
            The “Worst areas this week” list on the board ranks areas by the lowest share of hours with light over the last 7 days, with confidence and report counts beside each one. A DisCo or a state team could use it to see where supply is worst and where complaints are piling up — without anyone filing a form.
          </p>
        </section>

        <section className="card p-5 lg:p-6" aria-labelledby="road-title">
          <h2 id="road-title" className="text-[17px] leading-6 font-semibold text-ink">Roadmap</h2>
          <ul className="mt-3 divide-y divide-line" data-testid="roadmap">
            {ROADMAP.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start py-3">
                <Icon size={18} className="mr-3 mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-[15px] leading-6 text-ink-2"><strong className="font-semibold text-ink">{title}</strong> — {text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 flex flex-wrap">
        <Link to="/report" className="btn btn-primary mr-3 mb-3"><Radio size={18} aria-hidden="true" /><span>Report light now</span></Link>
        <Link to="/" className="btn btn-secondary mb-3">Back to the board</Link>
      </div>
      <NotOfficial className="mt-2" />
    </div>
  );
}
