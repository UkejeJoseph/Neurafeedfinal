// Test script for AI Sentiment Response Email Feature
const testAISentimentEmail = async () => {
  try {
    console.log('🧩 Testing AI Sentiment Response Email Feature...\n');
    
    const testData = {
      name: "Joseph Ukeje",
      email: "ukejejoseph1@gmail.com", 
      feedback: "The app crashes often when I send money."
    };

    console.log('📤 Sending request to /api/ai-sentiment-email');
    console.log('Request data:', testData);
    console.log('');

    const response = await fetch('http://localhost:5001/api/ai-sentiment-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    console.log(`📥 Response Status: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Success! Response:', JSON.stringify(result, null, 2));
      
      if (result.success) {
        console.log('\n🎯 Feature Test Results:');
        console.log(`   Sentiment: ${result.sentiment}`);
        console.log(`   Confidence: ${result.confidence}`);
        console.log(`   Message: ${result.message}`);
        console.log('\n📧 Email should have been sent to:', testData.email);
      }
    } else {
      const error = await response.text();
      console.log('❌ Error Response:', error);
    }
  } catch (error) {
    console.log('❌ Network Error:', error.message);
    console.log('Make sure the server is running on port 5001');
  }
};

// Run the test
testAISentimentEmail();
