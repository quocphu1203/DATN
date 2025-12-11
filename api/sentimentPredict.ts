import { SERVER_URL } from '../config/env';

export type SentimentPredictResponse = {
  sentiment: 'positive' | 'neutral' | 'negative';
  sentimentScore: number; // map từ "score" của server
  rating?: number;
};

export const predictSentimentFromText = async (text: string) => {
  const res = await fetch(`${SERVER_URL}/predict`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ review: text }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || 'Predict sentiment failed');
  }

  const data = await res.json();

  // Server trả về { review, score, sentiment }, chuyển về format dùng trong app
  return {
    sentiment: data.sentiment,
    sentimentScore: data.score,
    rating: data.rating,
  } as SentimentPredictResponse;
};
