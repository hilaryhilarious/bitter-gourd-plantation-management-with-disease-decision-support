import { formatKg } from "../../services/batchDashboard.mjs";
import { Empty } from "../UI";

export default function BatchHarvestSummary({ rows, totals, unassigned }) {
  if (!totals.harvestCount) {
    return (
      <Empty title="No harvests recorded">
        Harvest totals will appear here once harvests are recorded for this
        plantation.
      </Empty>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Harvest production by planting batch</caption>
        <thead>
          <tr>
            <th scope="col">Planting batch</th>
            <th scope="col">Harvest records</th>
            <th scope="col">Latest harvest</th>
            <th scope="col">Total harvested</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.plotLabel}</th>
              <td>{row.harvestCount}</td>
              <td>{row.latestHarvest || "Not recorded"}</td>
              <td>{row.harvestCount ? formatKg(row.harvestKg) : "Not recorded"}</td>
            </tr>
          ))}
          {unassigned.count > 0 && (
            <tr>
              <th scope="row">No batch assigned</th>
              <td>{unassigned.count}</td>
              <td>—</td>
              <td>{formatKg(unassigned.kg)}</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Plantation total</th>
            <td>{totals.harvestCount}</td>
            <td></td>
            <td>
              <strong>{formatKg(totals.harvestKg)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
