import { ArrowRight, BadgePercent, BarChart3, ClipboardList, CreditCard, Footprints, UserRoundPlus, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  { icon: UserRoundPlus, title: 'Customer registration', text: 'Register with a name and phone number, then issue a unique market customer ID.' },
  { icon: CreditCard, title: 'Purchases and bills', text: 'Keep itemized receipts with product names, quantities, prices, discounts, and totals.' },
  { icon: Footprints, title: 'Visit analysis', text: 'Review recorded visit dates and understand how often customers return.' },
  { icon: BadgePercent, title: 'Personalized coupons', text: 'Use simple, transparent rules to suggest offers from actual purchase history.' },
  { icon: UsersRound, title: 'Retention insights', text: 'Spot long gaps between visits and plan thoughtful ways to bring customers back.' },
  { icon: BarChart3, title: 'Market analytics', text: 'See customer and sales activity from connected market records.' },
];

export default function OverviewPage() {
  return <main className="ci-landing ci-overview">
    <header className="ci-nav"><Link to="/" className="ci-logo"><span>CI</span><strong>ChurnIQ Market</strong></Link><nav><Link to="/">Home</Link><a href="#features">Overview</a><Link to="/admin">Dashboard</Link></nav></header>
    <section className="ci-overview-hero"><span className="ci-eyebrow">HOW IT WORKS</span><h1>A better way to know your regulars.</h1><p>Keep customer records, purchases, and visit history together. Use clear, human-reviewed insights to build lasting customer relationships.</p></section>
    <section className="ci-feature-grid" id="features">{features.map(({ icon: Icon, title, text }) => <article className="ci-feature-card" key={title}><span><Icon size={20} /></span><h2>{title}</h2><p>{text}</p></article>)}</section>
    <section className="ci-workflow"><span className="ci-eyebrow">A SIMPLE WORKFLOW</span><div>{['Register customer', 'Generate ID', 'Record purchases', 'Review visit history', 'Suggest an offer', 'Invite them back'].map((step, index) => <span key={step}>{index > 0 && <ArrowRight size={14} />}{step}</span>)}</div></section>
  </main>;
}
