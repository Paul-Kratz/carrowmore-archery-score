import { fireEvent, render, screen } from "@testing-library/react";
import { TrendsPage } from "./TrendsPage";
import { IShootChartData } from "@/models";

const mockPush = jest.fn();

jest.mock("@/fonts/oswald", () => ({ oswald: { className: "oswald" } }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("next/dynamic", () => ({ __esModule: true, default: () => () => <p>Trend chart</p> }));

beforeEach(() => {
  jest.clearAllMocks();
});

const chartData = [{ id: "shoot-1" }] as IShootChartData[];

it("renders the trends chart when data exists", () => {
  render(<TrendsPage chartData={chartData} />);
  expect(screen.getByRole("heading", { name: "Trends" })).toBeInTheDocument();
  expect(screen.getByText("Trend chart")).toBeInTheDocument();
});

it("shows an empty state with a way back to setup when there is no data", () => {
  render(<TrendsPage chartData={[]} />);
  expect(screen.getByText("No trends yet")).toBeInTheDocument();
  expect(screen.queryByText("Trend chart")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "New shoot" }));
  expect(mockPush).toHaveBeenCalledWith("/");
});

it("offers no back control; the header brand links home instead", () => {
  render(<TrendsPage chartData={chartData} />);
  expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /In the Forest/ })).toHaveAttribute("href", "/");
});
