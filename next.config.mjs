// Proxy /api sang Spring Boot: trình duyệt chỉ gọi cùng origin nên không cần CORS.
// Trên Vercel mặc định trỏ tới backend Render; local vẫn dùng localhost:8080.
const backend = process.env.BACKEND_URL
  ?? (process.env.VERCEL ? "https://savings-platform-gk01.onrender.com" : "http://localhost:8080");

export default {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
};
