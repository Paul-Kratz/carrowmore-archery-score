import { TrendsPage } from "@/components/pages/TrendsPage";
import { getShootChartData } from "@/functions/getShootChartData";
import { auth } from "@/lib/auth";
import { IShootChartData } from "@/models";

export default async function Trends() {
  const session = await auth();

  if (!session?.user) {
    return <div className="p-4">Please log in to view your trends.</div>;
  }

  const chartData = (await getShootChartData(
    session.user.id as string,
  )) as IShootChartData[];

  return <TrendsPage chartData={chartData} />;
}
