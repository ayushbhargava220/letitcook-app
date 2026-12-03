// GET /api/geo -> {"country":"IN"}
// Vercel adds the visitor's country to every request; the pricing section uses it
// to show ₹49 (India, Razorpay) or $5 (everyone else, Paddle).
export function GET(request) {
  const country = request.headers.get('x-vercel-ip-country') || '';
  return new Response(JSON.stringify({ country }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'private, no-store',
    },
  });
}
