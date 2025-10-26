import React from 'react';

const TestApp = () => {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Herbomark Frontend Test</h1>
      <p>If you can see this, the React app is rendering correctly!</p>
      <div style={{ 
        backgroundColor: '#16a34a', 
        color: 'white', 
        padding: '10px', 
        borderRadius: '5px',
        marginTop: '20px'
      }}>
        ✅ Frontend is working!
      </div>
    </div>
  );
};

export default TestApp;
