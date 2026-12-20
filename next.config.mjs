/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const prismaFiles = ['./node_modules/.prisma/client/**/*', './node_modules/@prisma/client/**/*'];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Prisma (modo sin motor binario) carga un .wasm en tiempo de ejecución que el
  // rastreo de archivos de Next no detecta: sin esto, Vercel responde 500.
  outputFileTracingIncludes: {
    '/api/**/*': prismaFiles,
    '/visualizador': prismaFiles,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/visualizador', headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }] },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
      },
    ];
  },
};

export default nextConfig;
