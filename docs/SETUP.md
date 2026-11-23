# Local setup

**You need:** Node.js 20 or newer, npm, and a free Supabase project.

1. Unzip the project and open a terminal in its folder.
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill in at least:
   - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

   See [ENVIRONMENT.md](ENVIRONMENT.md) for every variable.
4. Create the database. In Supabase → **SQL Editor**, run each file in `supabase/migrations/` **in number order** (001 → 010). Or use the Supabase CLI: `supabase link` then `supabase db push`.
5. In Supabase → **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000`.
   - Add the redirect URL `http://localhost:3000/auth/confirm`.
6. `npm run dev` and open http://localhost:3000.
7. Register an account, confirm the email, and finish onboarding.
8. **Make yourself Super Admin.** Copy your user ID from Supabase → Authentication → Users, then run in the SQL editor:
   ```sql
   insert into public.user_roles (user_id, role) values ('<your user id>', 'super_admin');
   ```
   Then open `/admin/login`.
9. Check the "Launch readiness" panel in **Admin → Settings**. It lists anything still missing.

### Useful commands
| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and run |
| `npm run typecheck` | TypeScript check (needs `npm install`) |
| `npm run test:db` | Database security tests on a local PostgreSQL ([TESTING.md](TESTING.md)) |

### Optional features
- **AI tools:** set `AI_PROVIDER` and `AI_API_KEY`.
- **Google sign-in:** see [DEPLOYMENT.md](DEPLOYMENT.md#google-sign-in).
- **Payments:** see [PAYMENTS.md](PAYMENTS.md).
