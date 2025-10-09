// Simple test script to verify API fixes
const testFeedback = async () => {
  try {
    console.log('Testing public feedback API...');
    
    const response = await fetch('http://localhost:5000/api/public-feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Test User',
        email: 'test@example.com',
        feedback: 'This is a test feedback message to verify the API is working correctly.'
      })
    });

    if (response.ok) {
      console.log('✅ API test successful!');
      const result = await response.text();
      console.log('Response length:', result.length);
    } else {
      console.log('❌ API test failed:', response.status, response.statusText);
      const error = await response.text();
      console.log('Error:', error);
    }
  } catch (error) {
    console.log('❌ Network error:', error.message);
  }
};

// Test metrics API
const testMetrics = async () => {
  try {
    console.log('Testing metrics API...');
    
    const response = await fetch('http://localhost:5000/api/metrics', {
      method: 'GET',
    });

    if (response.ok) {
      console.log('✅ Metrics API successful!');
      const result = await response.json();
      console.log('Metrics:', result);
    } else {
      console.log('❌ Metrics API failed:', response.status, response.statusText);
    }
  } catch (error) {
    console.log('❌ Network error:', error.message);
  }
};

// Run tests
console.log('Starting API tests...');
testFeedback().then(() => {
  console.log('\n---\n');
  return testMetrics();
}).then(() => {
  console.log('\nTests completed!');
}).catch(console.error);
