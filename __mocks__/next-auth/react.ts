// Manual mock applied automatically to every suite (next-auth/react is
// ESM-only, which jest cannot require). Suites that assert on auth behaviour
// override this with their own jest.mock factory.
export const useSession = jest.fn(() => ({
  data: null,
  status: "unauthenticated",
  update: jest.fn(),
}));

export const signIn = jest.fn();
export const signOut = jest.fn();

export const SessionProvider = ({
  children,
}: {
  children?: React.ReactNode;
}) => children;
