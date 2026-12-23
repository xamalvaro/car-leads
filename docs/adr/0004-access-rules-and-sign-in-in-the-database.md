# 0004: Access rules and sign-in live in the database
Status: replaced by 0005
Context: Leads hold shoppers' contact details, so one mistake in the site's code must not show a dealer someone else's leads. There is no hosted database or email service yet.
Decision: Postgres decides who sees what (row level security). The site always works as one limited role, and says who is signed in by handing over the session. Sign-in links and sessions are small tables of our own, not Supabase Auth, so everything runs and is tested on any Postgres.
Consequences: Forgetting a filter in the code shows nothing extra. The site can make sign-in links, so its database password still opens every lead: guard it like the leads themselves. Every new table needs an access rule, or nobody can read it. We look after the sign-in code ourselves; moving to Supabase Auth later would mean replacing `src/signIn` and the function `app.signed_in_user`.
