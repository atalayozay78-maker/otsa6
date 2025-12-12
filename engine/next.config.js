/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://s3.tradingview.com https://*.tradingview.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: https:",
              "connect-src 'self' https://s3.tradingview.com https://*.tradingview.com wss://*.tradingview.com",
              "frame-src 'self' https://s3.tradingview.com https://*.tradingview.com",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
