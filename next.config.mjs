// Proxy /api và /webhooks sang Spring Boot: trình duyệt chỉ gọi cùng origin nên không cần CORS.
const backend = process.env.BACKEND_URL ?? "http://localhost:8080";
export default {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
};
