import { ArrowLeft, ArrowRight, BadgePercent, BarChart3, ClipboardList, Footprints, Heart, Lightbulb, ShoppingBag, UserRoundPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

const steps = [
  { number: '01', title: 'Customer registration', text: 'Capture only a customer’s name and phone number, then issue a demo ID.', icon: UserRoundPlus },
  { number: '02', title: 'Purchase tracking', text: 'Explore sample bills with item names, quantities, prices, and totals.', icon: ShoppingBag },
  { number: '03', title: 'Behaviour analysis', text: 'Summarize visit recency, purchase frequency, and spending patterns.', icon: Footprints },
  { number: '04', title: 'Churn estimation', text: 'Use plain-language demo rules to estimate a customer’s return risk.', icon: Lightbulb },
  { number: '05', title: 'Risk classification', text: 'Group demo scores into low, medium, and high risk categories.', icon: BarChart3 },
  { number: '06', title: 'Personalized offers', text: 'Prepare coupon previews that suit a shopper’s history and risk signals.', icon: BadgePercent },
  { number: '07', title: 'Customer retention', text: 'Use human review to turn useful signals into better customer care.', icon: Heart },
];

export default function SupermarketOverview() {
  return <div className="cq-content">
    <Link to="/supermarket" className="cq-back-link"><ArrowLeft size={15} /> Supermarket home</Link>
    <section className="cq-overview-hero"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> A SIMPLE, EXPLAINABLE WORKFLOW</div><h1>From a first visit to a lasting <em>relationship.</em></h1><p>CHURNIQ brings customer records, shopping history, and clear retention signals into one thoughtful supermarket experience.</p></div><div className="cq-overview-illustration"><ClipboardList size={34} /><span>DEMO WORKFLOW</span></div></section>
    <section className="cq-workflow-strip" aria-label="Customer retention process">{['Register customer', 'Record purchases', 'Analyse behaviour', 'Estimate churn', 'Recommend offers', 'Retain customers'].map((step, index) => <span key={step}><i>{String(index + 1).padStart(2, '0')}</i>{step}{index < 5 && <ArrowRight size={14} />}</span>)}</section>
    <section className="cq-overview-steps">{steps.map(({ number, title, text, icon: Icon }) => <article className="cq-overview-step" key={number}><span className="cq-step-icon"><Icon size={18} /></span><small>STEP {number}</small><h2>{title}</h2><p>{text}</p></article>)}</section>
    <div className="cq-demo-banner cq-demo-banner-warning"><span><Lightbulb size={16} /></span><div><strong>DEMO ESTIMATES ARE NOT MACHINE LEARNING</strong><small>This version uses understandable rule-based examples. Real model training, validation, and deployment are future work.</small></div></div>
    <div className="cq-overview-actions"><Link to="/supermarket/dashboard" className="cq-primary-button">Explore demo dashboard <ArrowRight size={15} /></Link><Link to="/supermarket/customers/new" className="cq-secondary-button"><UserRoundPlus size={15} /> Register a customer</Link></div>
  </div>;
}
