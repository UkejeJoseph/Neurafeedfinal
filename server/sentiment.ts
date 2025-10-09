interface SentimentResult {
  label: string;
  confidence: number;
  emotion?: string;
}

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function analyzeSentiment(text: string): Promise<SentimentResult> {
  const SENTIMENT_URL = "https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest";
  const EMOTION_URL = "https://api-inference.huggingface.co/models/j-hartmann/emotion-english-distilroberta-base";
  
  if (!process.env.HF_API_KEY) {
    throw new Error("HF_API_KEY not configured");
  }

  const maxRetries = 3;
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(SENTIMENT_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: text }),
      });

      if (response.status === 503) {
        console.log(`Model loading (attempt ${attempt}/${maxRetries})...`);
        if (attempt < maxRetries) {
          await sleep(2000 * attempt);
          continue;
        }
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Hugging Face API error (attempt ${attempt}):`, response.status, errorText);
        lastError = new Error(`Sentiment analysis failed: ${response.status}`);
        
        if (attempt < maxRetries && (response.status === 503 || response.status === 500)) {
          await sleep(1000 * attempt);
          continue;
        }
        
        if (response.status === 404 || response.status === 401) {
          break;
        }
        
        continue;
      }

      const result = await response.json();
      
      if (result.error && result.error.includes('loading')) {
        console.log(`Model still loading (attempt ${attempt}/${maxRetries})...`);
        if (attempt < maxRetries) {
          await sleep(3000);
          continue;
        }
      }
      
      if (!Array.isArray(result) || result.length === 0) {
        throw new Error("Invalid response from sentiment API");
      }

      const sentiments = result[0];
      const topSentiment = sentiments.reduce((prev: any, current: any) => 
        (prev.score > current.score) ? prev : current
      );

      const sentimentLabelRaw = (topSentiment.label || '').toLowerCase();
      const label = sentimentLabelRaw === 'positive' ? 'Positive' : 
                    sentimentLabelRaw === 'negative' ? 'Negative' : 'Neutral';

      // Attempt emotion classification (best-effort)
      try {
        const emotionResp = await fetch(EMOTION_URL, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.HF_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ inputs: text }),
        });

        if (emotionResp.ok) {
          const emotionResult = await emotionResp.json();
          if (Array.isArray(emotionResult) && emotionResult.length > 0) {
            const emotionsArr = emotionResult[0];
            const topEmotion = emotionsArr.reduce((prev: any, cur: any) => (prev.score > cur.score ? prev : cur));
            const emotionName = String(topEmotion.label || '').toLowerCase();
            return {
              label,
              confidence: topSentiment.score,
              emotion: emotionName.charAt(0).toUpperCase() + emotionName.slice(1),
            };
          }
        }
      } catch (_e) {
        // ignore emotion errors, fall back to sentiment-only
      }

      return {
        label,
        confidence: topSentiment.score,
      };
    } catch (error: any) {
      console.error(`Attempt ${attempt} failed:`, error.message);
      lastError = error;
      if (attempt < maxRetries) {
        await sleep(1000 * attempt);
      }
    }
  }

  console.warn("All Hugging Face API attempts failed, using fallback sentiment analysis");
  
  const lowerText = text.toLowerCase();
  const positiveWords = ['great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'best', 'awesome', 'good', 'happy', 'perfect'];
  const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'worst', 'hate', 'poor', 'disappointed', 'frustrat', 'issue', 'problem'];
  
  let positiveCount = 0;
  let negativeCount = 0;
  
  positiveWords.forEach(word => {
    if (lowerText.includes(word)) positiveCount++;
  });
  
  negativeWords.forEach(word => {
    if (lowerText.includes(word)) negativeCount++;
  });
  
  let label = 'Neutral';
  let confidence = 0.5;
  
  if (positiveCount > negativeCount) {
    label = 'Positive';
    confidence = Math.min(0.5 + (positiveCount * 0.15), 0.95);
  } else if (negativeCount > positiveCount) {
    label = 'Negative';
    confidence = Math.min(0.5 + (negativeCount * 0.15), 0.95);
  }
  
  return {
    label,
    confidence,
    emotion: label === 'Positive' ? 'Joy' : label === 'Negative' ? 'Sadness' : 'Neutral',
  };
}
