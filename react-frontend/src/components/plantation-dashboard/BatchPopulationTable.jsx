import { Link } from "react-router-dom";
import { Empty } from "../UI";

const NOT_RECORDED = "Not recorded";
const show = (v) => (v === null || v === undefined ? NOT_RECORDED : v.toLocaleString());

export default function BatchPopulationTable({ rows, plantationId }) {
  if (!rows.length) {
    return (
      <Empty title="No planting batches yet">
        Create a planting batch for this plantation to start monitoring.
      </Empty>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Planting batch overview</caption>
        <thead>
          <tr>
            <th scope="col">Plot label</th>
            <th scope="col">Sowing date</th>
            <th scope="col">Transplant date</th>
            <th scope="col">Initial transplanted</th>
            <th scope="col">Observed living</th>
            <th scope="col">Observed casualties</th>
            <th scope="col">Observed on</th>
            <th scope="col">Total replacements</th>
            <th scope="col">Records</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.plotLabel}</th>
              <td>{row.sownAt || NOT_RECORDED}</td>
              <td>{row.plantedAt || NOT_RECORDED}</td>
              <td>{row.initialTransplanted.toLocaleString()}</td>
              <td>{show(row.latestLiving)}</td>
              <td>{show(row.latestCasualties)}</td>
              <td>{row.latestRecordedAt || NOT_RECORDED}</td>
              <td>{row.replacements.toLocaleString()}</td>
              <td>
                <Link
                  className="text-button"
                  to={`/planting-batches/${row.id}?plantation=${plantationId}`}
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
