import { usePlantationSearchParams } from "../context/PlantationScope";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { ErrorBox, PageTitle } from "../components/UI";
import MonitoringTable, { SummaryCards } from "../components/MonitoringTable";

export default function PlantationRecords() {
  const [,, plantation] = usePlantationSearchParams();
  const state = useApi("dashboard");
  const a = state.data?.data?.attributes;
  const activityCount = a?.activities
    ? Object.entries(a.activities)
        .filter(([key]) => key !== "overdue")
        .reduce((total, [, value]) => total + Number(value), 0)
    : undefined;
  return (
    <>
      <PageTitle
        title="Plantation records"
        description="Inspect analyses, observations, activities and harvests"
      />
      <p className="record-date">
        Live records ·{" "}
        {new Date().toLocaleDateString(undefined, {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}
      </p>
      <ErrorBox>{state.error}</ErrorBox>
      <SummaryCards
        items={[
          ["Analyses", a?.classifications?.total, "leaf"],
          ["Manual observations", a?.observations?.totalRecords, "document"],
          ["Activities", activityCount, "check-circle"],
          ["Harvest entries", a?.harvests?.totalRecords, "box"],
        ]}
      />
      <div className="record-module-links">
        {[
          ["classifications", "Leaf analyses"],
          ["observations", "Manual observations"],
          ["activities", "Farm activities"],
          ["harvests", "Harvest records"],
          ["advisor", "Maintenance advisor"],
        ].map(([to, title]) => (
          <Link className="button secondary small" to={`/${to}${plantation ? `?plantation=${encodeURIComponent(plantation)}` : ""}`} key={to}>
            {title}
          </Link>
        ))}
      </div>
      <MonitoringTable />
    </>
  );
}
