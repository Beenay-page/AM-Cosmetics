const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'mini-shop-project',
  });
}

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  let idToken;
  try {
    const body = JSON.parse(event.body);
    idToken = body.idToken;
  } catch (error) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid request body' }),
    };
  }

  if (!idToken) {
    return {
      statusCode: 401,
      body: JSON.stringify({ error: 'No ID token provided' }),
    };
  }

  try {
    // Verify the ID token
    await admin.auth().verifyIdToken(idToken);

    // Create session cookie for 5 days
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days in milliseconds
    const sessionCookie = await admin.auth().createSessionCookie(idToken, { expiresIn });

    return {
      statusCode: 200,
      headers: {
        'Set-Cookie': `session=${sessionCookie}; HttpOnly; Secure; SameSite=Strict; Max-Age=${expiresIn / 1000}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ success: true }),
    };
  } catch (error) {
    console.error('Error creating session cookie:', error);
    return {
      statusCode: 401,
      body: JSON.stringify({ error: 'Invalid token' }),
    };
  }
};
