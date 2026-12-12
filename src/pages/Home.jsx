import { ArrowDownRight, ArrowRight, BarChart3, Building2, Leaf, ShieldCheck, Sparkles, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <main className="cq-landing">
      <header className="cq-landing-nav">
        <Link className="cq-brand" to="/"><span className="cq-brand-mark"><Leaf size={19} /></span><span><strong>CHURNIQ</strong><small>RETENTION INTELLIGENCE</small></span></Link>
        <div className="cq-landing-nav-right"><span className="cq-nav-caption"><span /> PORTFOLIO PROJECT</span><a href="#solutions">Explore solutions <ArrowDownRight size={15} /></a></div>
      </header>
      <section className="cq-landing-hero">
        <div className="cq-hero-copy">
          <div className="cq-eyebrow"><span className="cq-eyebrow-line" /> CUSTOMER RETENTION, REIMAGINED</div>
          <h1>Understand churn.<br /><em>Retain customers.</em><br />Grow business.</h1>
          <p>An intelligent platform for customer and employee churn prediction—turning everyday signals into stronger relationships.</p>
          <a className="cq-primary-button" href="#solutions">Explore the platform <ArrowRight size={17} /></a>
          <div className="cq-proof-row"><span><ShieldCheck size={15} /> Built for clarity</span><span><Sparkles size={15} /> Demo-powered insights</span></div>
        </div>
        <div className="cq-hero-visual" aria-label="Customer retention insights preview">
          <div className="cq-orbit cq-orbit-one" /><div className="cq-orbit cq-orbit-two" />
          <div className="cq-visual-glow" />
          <div className="cq-insight-window">
            <div className="cq-insight-head"><span className="cq-mini-mark"><Leaf size={13} /></span><span>RETENTION OVERVIEW</span><b>DEMO</b></div>
            <div className="cq-insight-value"><strong>Customer signals</strong><span>Simple, explainable insights</span></div>
            <div className="cq-signal-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="cq-insight-legend"><span><i /> Returning</span><span><i /> Needs attention</span></div>
            <div className="cq-insight-foot"><span>DEMO DATA · NOT A LIVE MODEL</span><ArrowRight size={14} /></div>
          </div>
          <div className="cq-float-card cq-float-top"><span className="cq-float-icon"><UsersRound size={15} /></span><span><strong>Customer-first</strong><small>Insights with context</small></span></div>
          <div className="cq-float-card cq-float-bottom"><span className="cq-float-icon gold"><BarChart3 size={15} /></span><span><strong>Actionable signals</strong><small>Built for better follow-ups</small></span></div>
        </div>
      </section>
      <section className="cq-solutions" id="solutions">
        <div className="cq-section-title"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> SOLUTIONS</div><h2>One platform. Two possibilities.</h2></div><p>Choose an experience to explore the platform.</p></div>
        <div className="cq-solution-grid">
          <Link to="/supermarket" className="cq-solution-card cq-solution-live">
            <div className="cq-solution-top"><span className="cq-solution-icon"><Leaf size={22} /></span><span className="cq-availability available"><i /> AVAILABLE NOW</span></div>
            <span className="cq-solution-kicker">CUSTOMER CHURN PREDICTION</span>
            <h3>Supermarket</h3>
            <p>Understand shopping behaviour, identify customers at risk, and bring them back with personalized offers.</p>
            <span className="cq-solution-action">Explore Supermarket <ArrowRight size={16} /></span>
            <span className="cq-card-glow" />
          </Link>
          <Link to="/company" className="cq-solution-card cq-solution-live">
            <div className="cq-solution-top"><span className="cq-solution-icon company"><Building2 size={21} /></span><span className="cq-availability available"><i /> AVAILABLE NOW</span></div>
            <span className="cq-solution-kicker">CUSTOMER CHURN PREDICTION</span>
            <h3>Company</h3>
            <p>Manage customers across industries, predict churn, personalize retention actions, and grow recurring revenue.</p>
            <span className="cq-solution-action">Explore Company <ArrowRight size={16} /></span>
            <span className="cq-card-glow" />
          </Link>
        </div>
      </section>
      <footer className="cq-landing-footer"><Link className="cq-brand" to="/"><span className="cq-brand-mark"><Leaf size={16} /></span><span><strong>CHURNIQ</strong><small>RETENTION INTELLIGENCE</small></span></Link><span>Thoughtful insights. Stronger relationships.</span><span>PORTFOLIO DEMONSTRATION · 2026</span></footer>
    </main>
  );
}
