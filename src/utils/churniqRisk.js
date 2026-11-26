const dayInMs = 86_400_000;

export function daysSincePurchase(customer) {
  const date = customer?.purchases?.[0]?.purchased_at;
  return date ? Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / dayInMs)) : null;
}

export function assessChurnRisk(customer) {
  const purchases = [...(customer?.purchases || [])].sort((a, b) => new Date(b.purchased_at) - new Date(a.purchased_at));
  const visits = customer?.visits || [];
  const days = daysSincePurchase({ ...customer, purchases });
  const totalSpent = purchases.reduce((sum, purchase) => sum + Number(purchase.final_amount || 0), 0);
  const averageBill = purchases.length ? totalSpent / purchases.length : 0;
  const newestWindow = purchases.filter((purchase) => {
    const age = (Date.now() - new Date(purchase.purchased_at).getTime()) / dayInMs;
    return age <= 30;
  }).length;
  const previousWindow = purchases.filter((purchase) => {
    const age = (Date.now() - new Date(purchase.purchased_at).getTime()) / dayInMs;
    return age > 30 && age <= 60;
  }).length;
  const frequencyChange = newestWindow - previousWindow;
  let score = 8;
  const reasons = [];

  if (days === null) {
    score += 37;
    reasons.push('There is no purchase history yet, so customer loyalty patterns are unknown.');
  } else if (days >= 60) {
    score += 62;
    reasons.push(`The last purchase was ${days} days ago, a long gap for this demo assessment.`);
  } else if (days >= 30) {
    score += 43;
    reasons.push(`It has been ${days} days since the last purchase.`);
  } else if (days >= 14) {
    score += 23;
    reasons.push(`The return gap is ${days} days and may be growing.`);
  } else {
    reasons.push('The customer purchased recently.');
  }

  if (purchases.length < 2) {
    score += 9;
    reasons.push('There are fewer than two bills to establish a reliable purchase rhythm.');
  } else if (frequencyChange < 0 && previousWindow > 0) {
    score += 14;
    reasons.push('Purchase activity is lower in the latest 30-day window than in the previous one.');
  } else if (newestWindow > previousWindow) {
    score -= 7;
    reasons.push('Recent purchase frequency is holding steady or improving.');
  }

  if (visits.length < 3) score += 5;
  if (averageBill > 0) reasons.push(`Average bill value is ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(averageBill)} across ${purchases.length} recorded bills.`);
  score = Math.max(5, Math.min(95, score));
  const level = score >= 65 ? 'High' : score >= 38 ? 'Medium' : 'Low';
  const action = level === 'High'
    ? 'Consider a personal check-in and a relevant comeback offer. Review it before sharing.'
    : level === 'Medium'
      ? 'Try a timely reminder or a small reward aligned with recent product interests.'
      : 'Recognize the customer’s loyalty and keep offers relevant, not excessive.';

  return {
    score,
    level,
    reasons,
    action,
    daysSinceLastPurchase: days,
    visitCount: visits.length,
    purchaseCount: purchases.length,
    totalSpent,
    averageBill,
    newestWindowPurchases: newestWindow,
    previousWindowPurchases: previousWindow,
    frequencyChange,
  };
}
