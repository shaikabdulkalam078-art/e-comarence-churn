import { ArrowLeft, ArrowRight, Building2, ChartNoAxesCombined, HeartHandshake, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CompanyComingSoon() {
  return (
    <main className="cq-coming-page">
      <header className="cq-landing-nav"><Link className="cq-brand" to="/"><span className="cq-brand-mark"><Building2 size={18} /></span><span><strong>CHURNIQ</strong><small>COMPANY MODULE</small></span></Link><Link className="cq-back-link" to="/"><ArrowLeft size={15} /> Back to main home</Link></header>
      <section className="cq-coming-content">
        <span className="cq-coming-icon"><UsersRound size={25} /></span>
        <div className="cq-eyebrow"><span className="cq-eyebrow-line" /> EMPLOYEE ATTRITION INTELLIGENCE</div>
        <span className="cq-coming-tag">COMING SOON</span>
        <h1>Make work a place<br />people <em>want to stay.</em></h1>
        <p>The Company module will help teams understand workforce patterns, explore attrition risk, and shape thoughtful retention strategies. It’s planned as the next chapter of this project.</p>
        <div className="cq-coming-features"><span><ChartNoAxesCombined size={17} /> Workforce insights</span><span><HeartHandshake size={17} /> Retention strategies</span></div>
        <Link to="/" className="cq-primary-button">Back to CHURNIQ <ArrowRight size={16} /></Link>
        <small>THIS MODULE IS A PLACEHOLDER — NO EMPLOYEE DATA OR PREDICTIONS ARE AVAILABLE.</small>
      </section>
      <div className="cq-coming-orb one" /><div className="cq-coming-orb two" />
    </main>
  );
}
