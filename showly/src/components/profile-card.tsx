import { auth } from "@clerk/nextjs/server";
import { createAuthedClient } from "@/lib/supabase-server";
import { createProfile } from "@/app/dashboard/actions";

export default async function ProfileCard() {
  const { userId, getToken } = auth();
  if (!userId) return null;

  const token = await getToken({ template: "supabase" });
  if (!token) {
    return (
      <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
        Create a <strong>supabase</strong> JWT template in your Clerk dashboard
        to enable authenticated database queries.
      </div>
    );
  }

  const supabase = createAuthedClient(token);

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .maybeSingle();

  return (
    <div className="rounded-2xl border border-gray-200 p-6">
      <h2 className="text-lg font-semibold">Profile</h2>
      {error ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <p className="mb-1 font-semibold">Supabase error:</p>
            <code className="block whitespace-pre-wrap">{error.message}</code>
          </div>
          <p className="text-sm text-red-600">
            Run this SQL in your Supabase SQL Editor:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-gray-900 p-4 text-xs text-green-400">
{`DROP TABLE IF EXISTS profiles;

CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (id = auth.jwt()->>'sub');

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (id = auth.jwt()->>'sub');

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (id = auth.jwt()->>'sub')
  WITH CHECK (id = auth.jwt()->>'sub');`}
          </pre>
        </div>
      ) : profile ? (
        <div className="mt-3 space-y-2 text-sm">
          <p>
            <span className="text-gray-400">Email:</span> {profile.email}
          </p>
          {profile.full_name && (
            <p>
              <span className="text-gray-400">Name:</span> {profile.full_name}
            </p>
          )}
          <p>
            <span className="text-gray-400">Joined:</span>{" "}
            {new Date(profile.created_at).toLocaleDateString()}
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-gray-500">
            No profile record yet. Click below to create one using your Clerk
            account details.
          </p>
          <form action={createProfile}>
            <button
              type="submit"
              className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 active:scale-[0.98]"
            >
              Create Profile
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
