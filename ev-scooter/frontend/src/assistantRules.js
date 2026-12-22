export function matchModel(message, models) {
  const normalized = message.toLowerCase();
  return models.find((model) => {
    const name = model.name.toLowerCase();
    const slug = model.slug.toLowerCase().replaceAll('-', ' ');
    return normalized.includes(name) || normalized.includes(slug);
  }) || null;
}

export function classifyAssistantIntent(message, models = []) {
  const text = message.toLowerCase();
  const model = matchModel(text, models);
  if (model) return { type: 'model', model };

  if (/\b(book|booking|order|reserve|reservation|test ride|visit)\b/.test(text)) {
    return { type: 'booking' };
  }
  if (/\b(pay|payment|costs? after|online payment|charge)\b/.test(text)) {
    return { type: 'payment' };
  }
  if (/\b(where|location|address|showroom|branch|contact|open|hours)\b/.test(text)) {
    return { type: 'showroom' };
  }
  if (/\b(stock|available|availability|in stock)\b/.test(text)) {
    return { type: 'availability' };
  }
  if (/\b(warranty|insurance|delivery|deliver|charging|service|repair)\b/.test(text)) {
    return { type: 'unsupported-faq' };
  }
  if (/\b(range|km|distance|far)\b/.test(text)) {
    return { type: 'range' };
  }
  if (/\b(price|prices|cost|cheap|budget|under|below|₹|rupees?|lakh)\b/.test(text)) {
    return { type: 'price' };
  }
  if (/\b(compare|recommend|suggest|best|which)\b/.test(text)) {
    return { type: 'recommend' };
  }
  if (/\b(scooters?|models?|catalog|catalogue|products?)\b/.test(text)) {
    return { type: 'catalog' };
  }
  if (/^(hi|hello|hey|good morning|good afternoon)\b/.test(text.trim())) {
    return { type: 'greeting' };
  }
  return { type: 'unknown' };
}

export function getAssistantReply(intent, { models = [], branches = [], branchId = '' } = {}) {
  const branch = branches.find((item) => String(item.id) === String(branchId));
  const showroom = branch ? `${branch.name} in ${branch.city}` : 'the selected showroom';

  if (intent.type === 'greeting') {
    return { text: 'Hi! I can answer questions using Volt House showroom information, check scooter details and availability, or help submit a no-payment booking request.', suggestions: ['Browse scooters', 'Check availability', 'Book a test ride', 'Payment information'] };
  }
  if (intent.type === 'payment') {
    return { text: 'There is no online payment. This assistant submits a booking request only; it is not a confirmed purchase. If you decide to buy, payment is handled at the showroom.' };
  }
  if (intent.type === 'showroom') {
    return { text: `Your selected showroom is ${showroom}. The app does not have approved opening hours or phone contact details to share.` };
  }
  if (intent.type === 'unsupported-faq') {
    return { text: 'I don’t have verified Volt House information for that question yet. Please ask the showroom team so I don’t guess.' };
  }
  if (intent.type === 'model') {
    const { model } = intent;
    return {
      text: `${model.name}: estimated range ${model.rangeKm} km, top speed ${model.topSpeedKph} km/h, battery ${model.batteryKwh} kWh, starting price ${formatRupees(model.price)}, and ${model.availableCount} currently available at ${showroom}. Specifications and prices are indicative; confirm current details with the showroom.`,
      suggestions: model.availableCount > 0 ? [`Book ${model.name}`] : [],
    };
  }
  if (intent.type === 'availability') {
    if (!models.length) return { text: 'I can’t check stock right now because the scooter catalog is not available. Please try again shortly.' };
    return {
      text: `Current availability at ${showroom}:\n${models.map((model) => `${model.name}: ${model.availableCount} available`).join('\n')}`,
      suggestions: models.filter((model) => model.availableCount > 0).map((model) => `Book ${model.name}`),
    };
  }
  if (intent.type === 'range') {
    return {
      text: models.length
        ? `Estimated range in the current catalog:\n${models.map((model) => `${model.name}: ${model.rangeKm} km`).join('\n')}\nActual range varies with riding conditions.`
        : 'The scooter catalog is not available right now. Please try again shortly.',
      suggestions: models.filter((model) => model.availableCount > 0).map((model) => `Book ${model.name}`),
    };
  }
  if (intent.type === 'price') {
    const amount = parsePriceLimit(intent.message || '');
    const matches = amount ? models.filter((model) => Number(model.price) <= amount) : models;
    return {
      text: matches.length
        ? `Starting prices${amount ? ` at or below ${formatRupees(amount)}` : ''}:\n${matches.map((model) => `${model.name}: ${formatRupees(model.price)}`).join('\n')}\nPrices are indicative; confirm current on-road pricing with the showroom.`
        : 'No current scooter models match that price limit. You can ask for the full catalog or check again later.',
      suggestions: matches.filter((model) => model.availableCount > 0).map((model) => `Book ${model.name}`),
    };
  }
  if (intent.type === 'recommend' || intent.type === 'catalog') {
    return {
      text: models.length
        ? `Here are the current models:\n${models.map((model) => `${model.name} — ${model.rangeKm} km range, ${formatRupees(model.price)} starting price, ${model.availableCount} available`).join('\n')}\nTell me a model name for more details, or choose one to request a visit.`
        : 'The scooter catalog is not available right now. Please try again shortly.',
      suggestions: models.filter((model) => model.availableCount > 0).map((model) => `Book ${model.name}`),
    };
  }
  if (intent.type === 'booking') {
    return { text: 'I can help with a booking request for a showroom visit or test ride. No payment is taken and the showroom must confirm your request.', suggestions: ['Start a booking request'] };
  }
  return {
    text: 'I can help with scooter models, prices, estimated range, current availability, showroom location, payment information, and booking requests. I only use verified information available in this showroom app.',
    suggestions: ['Browse scooters', 'Check availability', 'Book a test ride', 'Payment information'],
  };
}

export function parsePriceLimit(message) {
  const text = message.toLowerCase().replaceAll(',', '');
  const match = text.match(/(?:under|below|less than|upto|up to|within)\s*(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(lakh| lakhs|l)?/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? Math.round(value * (match[2] ? 100000 : 1)) : null;
}

function formatRupees(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}
