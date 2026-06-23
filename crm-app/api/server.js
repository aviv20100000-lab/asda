import('http').then(({ createServer }) => {
  createServer(async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    if (req.url === '/api/ocr' && req.method === 'POST') {
      // Import the OCR handler dynamically
      const { default: handler } = await import('./ocr.ts');

      // Convert Node.js request to Web API Request
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const request = new Request('http://localhost:3001/api/ocr', {
            method: 'POST',
            headers: req.headers,
            body: body || undefined,
          });

          const response = await handler(request);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
        } catch (error) {
          console.error('OCR error:', error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Server error' }));
        }
      });
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  }).listen(3001, () => {
    console.log('🚀 API Server listening on http://localhost:3001');
  });
});
