import Link from "next/link";

import { auth } from "~/server/auth";
import { HydrateClient, api } from "~/trpc/server";

export default async function Home() {
  const session = await auth();
  const health = await api.health.ping();

  return (
    <HydrateClient>
      <div>Hello there!</div>
      <div>
        {health.ok ? (
          <p>Server is up and current time is {health.time}</p>
        ) : (
          <p> Server is down sadly. fix it </p>
        )}
      </div>
      <div>
        {session?.user ? (
          <div>
            <p>You are Signed in {session.user.name}</p>
            <Link
              className="bg-blue-500"
              href="http://localhost:3000/api/auth/signout"
            >
              Sign out
            </Link>
          </div>
        ) : (
          <div className="flex flex-row space-x-4">
            <p>you are currently not signed in</p>
            <Link
              className="bg-blue-500"
              href="http://localhost:3000/api/auth/signin"
            >
              login
            </Link>
          </div>
        )}
      </div>
    </HydrateClient>
  );
}
