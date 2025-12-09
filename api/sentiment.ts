import { SERVER_URL } from '../config/env';

async function analyzeSentiment(text: string) {
  const res = await fetch(SERVER_URL + '/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ review: text }),
  });

  if (!res.ok) {
    throw new Error('Sentiment failed');
  }

  const data = await res.json();

  return {
    sentiment: data.sentiment,
    sentimentScore: data.score,
  };
}

export default analyzeSentiment;
