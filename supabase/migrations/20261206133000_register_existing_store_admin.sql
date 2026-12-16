/*
  Register the existing store operator without creating or changing an auth user.
  If the email is not present in auth.users, this migration intentionally does nothing.
*/

INSERT INTO public.store_admins (user_id, email)
SELECT id, email
FROM auth.users
WHERE lower(email) = lower('shaikharshad10@gmail.com')
LIMIT 1
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;
