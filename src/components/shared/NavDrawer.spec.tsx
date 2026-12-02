import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NavDrawer } from "./NavDrawer";
import { Theme } from "@radix-ui/themes";

const mockPush = jest.fn();
const mockRefresh = jest.fn();
const mockSignOut = jest.fn();
const mockSessionUpdate = jest.fn();
const mockDeleteAccount = jest.fn();
const mockUpdateUsername = jest.fn();
const mockCookiesRemove = jest.fn();
let mockSessionName: string | null = "Paul";

jest.mock("@/fonts/oswald", () => ({ oswald: { className: "oswald" } }));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));
jest.mock("next-auth/react", () => ({
  useSession: () => ({
    data: { user: { id: "user-1", name: mockSessionName } },
    update: mockSessionUpdate,
  }),
  signOut: (...args: unknown[]) => mockSignOut(...args),
}));
jest.mock("js-cookie", () => ({
  __esModule: true,
  default: { remove: (...args: unknown[]) => mockCookiesRemove(...args) },
}));
jest.mock("@/hooks/queries", () => ({
  useDeleteAccount: () => ({
    mutateAsync: mockDeleteAccount,
    isPending: false,
  }),
  useUpdateUsername: () => ({
    mutateAsync: mockUpdateUsername,
    isPending: false,
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockSessionName = "Paul";
  mockSignOut.mockResolvedValue(undefined);
  mockDeleteAccount.mockResolvedValue(undefined);
});

const renderDrawer = () =>
  render(
    <Theme>
      <NavDrawer />
    </Theme>,
  );

const openDrawer = () => {
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
};

it("opens the drawer showing account, navigation and account actions", () => {
  renderDrawer();
  expect(screen.queryByText("History")).not.toBeInTheDocument();
  openDrawer();
  expect(screen.getByText("Paul")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Edit name" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "History" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Trends" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Delete account" }),
  ).toBeInTheDocument();
});

it("navigates to history and trends and closes the drawer", () => {
  renderDrawer();
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "History" }));
  expect(mockPush).toHaveBeenCalledWith("/history");
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "Trends" }));
  expect(mockPush).toHaveBeenCalledWith("/trends");
});

it("edits the username inline and refreshes the session", async () => {
  mockUpdateUsername.mockResolvedValue(undefined);
  mockSessionUpdate.mockResolvedValue(undefined);
  renderDrawer();
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "Edit name" }));
  const input = screen.getByRole("textbox", { name: "Name" });
  fireEvent.change(input, { target: { value: "Robin" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(mockUpdateUsername).toHaveBeenCalledWith({ name: "Robin" }),
  );
  await waitFor(() => expect(mockSessionUpdate).toHaveBeenCalled());
  expect(mockRefresh).toHaveBeenCalled();
});

it("logs out clearing the active shoot cookie", async () => {
  renderDrawer();
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
  await waitFor(() =>
    expect(mockSignOut).toHaveBeenCalledWith({ redirectTo: "/login" }),
  );
  expect(mockCookiesRemove).toHaveBeenCalledWith("active_shoot");
});

it("requires typing the user's name before account deletion", async () => {
  renderDrawer();
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  const confirmButton = screen.getByRole("button", { name: "Delete account" });
  expect(confirmButton).toBeDisabled();
  const input = screen.getByPlaceholderText("Paul");
  fireEvent.change(input, { target: { value: "wrong" } });
  expect(confirmButton).toBeDisabled();
  fireEvent.change(input, { target: { value: "paul" } });
  expect(confirmButton).toBeEnabled();
  fireEvent.click(confirmButton);
  await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalled());
  await waitFor(() =>
    expect(mockSignOut).toHaveBeenCalledWith({ redirectTo: "/login" }),
  );
});

it("falls back to the DELETE keyword when the user has no name", () => {
  mockSessionName = null;
  renderDrawer();
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  const confirmButton = screen.getByRole("button", { name: "Delete account" });
  const input = screen.getByPlaceholderText("DELETE");
  fireEvent.change(input, { target: { value: "delete" } });
  expect(confirmButton).toBeDisabled();
  fireEvent.change(input, { target: { value: "DELETE" } });
  expect(confirmButton).toBeEnabled();
});

it("surfaces an error and stays signed in when deletion fails", async () => {
  mockDeleteAccount.mockRejectedValue(new Error("boom"));
  renderDrawer();
  openDrawer();
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  const input = screen.getByPlaceholderText("Paul");
  fireEvent.change(input, { target: { value: "Paul" } });
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      "could not be deleted",
    ),
  );
  expect(mockSignOut).not.toHaveBeenCalled();
});
