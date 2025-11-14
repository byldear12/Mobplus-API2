/**
 * Cloudflare Worker - SMS PIN API
 *
 * Endpoints:
 * - GET/POST /send - Send PIN code
 * - GET/POST /verify - Verify PIN code
 */

export default {
  async fetch(request, env, ctx) {
    // Parse URL
    const url = new URL(request.url);
    const path = url.pathname;

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleCORS(request, env);
    }

    // Validate origin
    const originCheck = validateOrigin(request, env);
    if (!originCheck.allowed) {
      return jsonResponse(
        { stateCode: 1, msg: 'Origin not allowed' },
        { status: 403 }
      );
    }

    // Only allow GET and POST requests
    if (request.method !== 'GET' && request.method !== 'POST') {
      return jsonResponse(
        { stateCode: 1, msg: 'Method not allowed. Use GET or POST.' },
        { status: 405, origin: originCheck.origin }
      );
    }

    // Route handling
    try {
      if (path === '/send' || path === '/send/') {
        return await handleSend(request, env, originCheck.origin);
      } else if (path === '/verify' || path === '/verify/') {
        return await handleVerify(request, env, originCheck.origin);
      } else {
        return jsonResponse(
          { stateCode: 1, msg: 'Endpoint not found' },
          { status: 404, origin: originCheck.origin }
        );
      }
    } catch (error) {
      console.error('Worker error:', error);
      return jsonResponse(
        { stateCode: 1, msg: 'Internal server error' },
        { status: 500, origin: originCheck.origin }
      );
    }
  }
};

/**
 * Handle /send endpoint
 */
async function handleSend(request, env, origin) {
  const startTime = Date.now();

  try {
    // Parse parameters (support both GET and POST)
    const params = await getRequestParams(request);
    const { msisdn, offer_id, cid } = params;

    // Log request (hide sensitive info)
    console.log('Send PIN request:', {
      msisdn: msisdn ? msisdn.substring(0, 6) + '***' : undefined,
      offer_id,
      cid,
      method: request.method
    });

    // Validate required parameters
    if (!msisdn || !offer_id) {
      return jsonResponse(
        { stateCode: 1, msg: 'Missing required parameters: msisdn or offer_id' },
        { status: 400, origin }
      );
    }

    // Validate environment variables
    if (!env.API_TOKEN || !env.AFF_ID) {
      console.error('Missing environment variables: API_TOKEN or AFF_ID');
      return jsonResponse(
        { stateCode: 1, msg: 'Server configuration error' },
        { status: 500, origin }
      );
    }

    // Build third-party API URL
    const apiUrl = `https://m.bolo2vas97.click/c/pin/${offer_id}/${env.AFF_ID}`;
    const queryParams = new URLSearchParams({
      msisdn: msisdn,
      token: env.API_TOKEN
    });

    // Add optional cid parameter
    if (cid) {
      queryParams.append('cid', cid);
    }

    // Call third-party API
    const apiResponse = await fetch(`${apiUrl}?${queryParams.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Cloudflare-Worker/1.0'
      }
    });

    // Parse response
    const data = await apiResponse.json();

    // Log response time
    const responseTime = Date.now() - startTime;
    console.log('Send PIN response:', {
      stateCode: data.stateCode,
      responseTime: `${responseTime}ms`,
      success: data.stateCode === 0
    });

    // Return response with appropriate status code
    const httpStatus = data.stateCode === 0 ? 200 : 400;
    return jsonResponse(data, { status: httpStatus, origin });

  } catch (error) {
    console.error('Send PIN error:', error.message);
    return jsonResponse(
      { stateCode: 1, msg: error.message || 'Internal server error' },
      { status: 500, origin }
    );
  }
}

/**
 * Handle /verify endpoint
 */
async function handleVerify(request, env, origin) {
  const startTime = Date.now();

  try {
    // Parse parameters (support both GET and POST)
    const params = await getRequestParams(request);
    const { txid, pin, offer_id, msisdn, cid } = params;

    // Log request
    console.log('Verify PIN request:', {
      txid,
      pin: pin ? '***' : undefined,
      offer_id,
      method: request.method
    });

    // Validate required parameters
    if (!txid || !pin) {
      return jsonResponse(
        { stateCode: 1, msg: 'Missing required parameters: txid or pin' },
        { status: 400, origin }
      );
    }

    // Validate environment variables
    if (!env.API_TOKEN) {
      console.error('Missing environment variable: API_TOKEN');
      return jsonResponse(
        { stateCode: 1, msg: 'Server configuration error' },
        { status: 500, origin }
      );
    }

    // Build third-party API URL
    const apiUrl = 'https://m.bolo2vas97.click/c/pin/verify';
    const queryParams = new URLSearchParams({
      txid: txid,
      pin: pin,
      token: env.API_TOKEN
    });

    // Call third-party API
    const apiResponse = await fetch(`${apiUrl}?${queryParams.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Cloudflare-Worker/1.0'
      }
    });

    // Parse response
    const data = await apiResponse.json();

    // Log response time
    const responseTime = Date.now() - startTime;
    console.log('Verify PIN response:', {
      stateCode: data.stateCode,
      responseTime: `${responseTime}ms`,
      success: data.stateCode === 0
    });

    // Return response with appropriate status code
    const httpStatus = data.stateCode === 0 ? 200 : 400;
    return jsonResponse(data, { status: httpStatus, origin });

  } catch (error) {
    console.error('Verify PIN error:', error.message);
    return jsonResponse(
      { stateCode: 1, msg: error.message || 'Internal server error' },
      { status: 500, origin }
    );
  }
}

/**
 * Get request parameters from GET query string or POST body
 */
async function getRequestParams(request) {
  const method = request.method.toUpperCase();

  if (method === 'GET') {
    // Parse query parameters
    const url = new URL(request.url);
    const params = {};
    for (const [key, value] of url.searchParams) {
      params[key] = value;
    }
    return params;
  } else if (method === 'POST') {
    // Parse JSON body
    try {
      return await request.json();
    } catch (error) {
      console.error('Failed to parse JSON body:', error);
      return {};
    }
  }

  return {};
}

/**
 * Validate request origin
 */
function validateOrigin(request, env) {
  const origin = request.headers.get('Origin');

  // Check if CORS is disabled (for testing)
  const disableCorsCheck = env.DISABLE_CORS_CHECK === 'true' || env.DISABLE_CORS_CHECK === '1';
  if (disableCorsCheck) {
    console.log('⚠️ CORS check is DISABLED - allowing all origins');
    return { allowed: true, origin: '*' };
  }

  const allowedOrigins = env.ALLOWED_ORIGINS || '*';

  // Allow all origins if set to '*'
  if (allowedOrigins === '*') {
    return { allowed: true, origin: '*' };
  }

  // Check if origin is in allowed list
  const originList = allowedOrigins.split(',').map(o => o.trim());

  if (!origin) {
    // Allow requests without Origin header (like direct API calls)
    return { allowed: true, origin: null };
  }

  const isAllowed = originList.includes(origin);
  return { allowed: isAllowed, origin: isAllowed ? origin : null };
}

/**
 * Handle CORS preflight requests
 */
function handleCORS(request, env) {
  const origin = request.headers.get('Origin');
  const allowedOrigins = env.ALLOWED_ORIGINS || '*';

  // Determine allowed origin
  let allowOrigin = '*';
  if (allowedOrigins !== '*') {
    const originList = allowedOrigins.split(',').map(o => o.trim());
    if (origin && originList.includes(origin)) {
      allowOrigin = origin;
    } else {
      allowOrigin = originList[0] || '*';
    }
  } else if (origin) {
    allowOrigin = origin;
  }

  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    }
  });
}

/**
 * Create JSON response with CORS headers
 */
function jsonResponse(data, options = {}) {
  const { status = 200, origin = null } = options;

  const headers = {
    'Content-Type': 'application/json',
  };

  // Add CORS headers
  if (origin === '*') {
    headers['Access-Control-Allow-Origin'] = '*';
  } else if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }

  return new Response(JSON.stringify(data), {
    status,
    headers
  });
}
