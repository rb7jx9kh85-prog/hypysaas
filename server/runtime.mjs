export function config() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const stripeKey = process.env.STRIPE_TEST_SECRET_KEY;
  return {
    supabaseUrl,
    supabaseKey,
    stripeKey: /^(sk|rk)_test_/.test(stripeKey ?? '') ? stripeKey : null,
  };
}
export const json = (data, status=200) => Response.json(data,{
  status,
  headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},
});
