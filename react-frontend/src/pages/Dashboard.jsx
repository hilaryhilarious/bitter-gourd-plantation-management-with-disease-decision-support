import DashboardAnalytics from "../components/DashboardAnalytics";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { attrs } from "../services/api";
import {
  Badge,
  DateText,
  Empty,
  ErrorBox,
  Loading,
  PageTitle,
} from "../components/UI";

export default function Dashboard() {
  const state = useApi("dashboard");
  const summary = state.data?.data?.attributes;
  return (
    <>
      <PageTitle
        title="Analytics dashboard"
        description="Status, activities, observations and recorded harvests for assigned plantations"
        action={
          <Link className="button" to="/classifications">
            Analyze a leaf
          </Link>
        }
      />
      <p className="record-date">
        Live records ·{" "}
        {new Date().toLocaleDateString(undefined, {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}
      </p>
      <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
      {state.loading ? (
        <Loading />
      ) : (
        summary && (
          <>
            <div className="stats-grid document-stats">
              {[
                ["Active plantations", summary.plantations?.active],
                ["Leaf analyses", summary.classifications?.total],
                ["Planned activities", summary.activities?.planned],
                [
                  "Harvest recorded",
                  `${Number(summary.harvests?.totalQuantityKg || 0).toLocaleString()} kg`,
                ],
              ].map(([title, value]) => (
                <div className="stat-card" key={title}>
                  <span>{title}</span>
                  <strong>{value ?? "—"}</strong>
                </div>
              ))}
            </div>
            <DashboardAnalytics summary={summary} />
          </>
        )
      )}
    </>
  );
}
