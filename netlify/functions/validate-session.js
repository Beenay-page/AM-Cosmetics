const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'mini-shop-project',
  });
}

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const cookies = event.headers.cookie || '';
  const sessionCookie = cookies.split(';').find(c => c.trim().startsWith('session='));

  if (!sessionCookie) {
    return {
      statusCode: 401,
      body: JSON.stringify({ error: 'No session cookie' }),
    };
  }

  const cookieValue = sessionCookie.split('=')[1];

  try {
    // Verify the session cookie
    const decodedClaims = await admin.auth().verifySessionCookie(cookieValue, true);
    return {
      statusCode: 200,
      body: JSON.stringify({ valid: true, uid: decodedClaims.uid }),
    };
  } catch (error) {
    console.error('Error verifying session cookie:', error);
    return {
      statusCode: 401,
      body: JSON.stringify({ error: 'Invalid session' }),
    };
  }
};
