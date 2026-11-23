import { usePlantationSearchParams } from "../context/PlantationScope";
import { useLanguage } from "../context/LanguageContext";
import { guidanceCategory } from "../services/guidanceLanguage";
import { useState } from "react";
import { BookOpen, Leaf } from "../components/Icons";
import { useApi } from "../hooks/useApi";
import { attrs, rows } from "../services/api";
import {
  Badge,
  Empty,
  ErrorBox,
  Loading,
  PageTitle,
  Pagination,
  PlantationPicker,
} from "../components/UI";

export default function Advisor() {
  const [, setParams, plantation] = usePlantationSearchParams();
  const [page, setPage] = useState(1);
  const state = useApi(
    plantation ? `plantations/${plantation}/advisor?page=${page}` : null,
  );
  const context = state.data?.context;
  return (
    <>
      <PageTitle
        title="A little guidance for the next step."
        description="Reviewed guidance matched to leaf predictions, manual observations, and planned activities."
      />
      <PlantationPicker
        value={plantation}
        onChange={(value) => {
          setPage(1);
          setParams({ plantation: value });
        }}
      />
      {plantation ? (
        <>
          <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
          {state.loading ? (
            <Loading />
          ) : (
            !state.error && (
              <>
                {context && (
                  <div className="advisor-context">
                    <span className="context-icon">
                      <Leaf size={25} />
                    </span>
                    <div>
                      <strong>
                        {context.classificationId
                          ? `Latest classification #${context.classificationId}`
                          : "No leaf classification recorded yet"}
                      </strong>
                      <p>
                        {context.classificationId
                          ? `${(Number(context.confidenceScore) * 100).toFixed(1)}% confidence · ${(Number(context.reviewThreshold) * 100).toFixed(0)}% guidance threshold`
                          : "Manual observations, planned work, and general guidance can still contribute."}
                      </p>
                    </div>
                    <Badge>
                      {context.diseaseGuidanceWithheld
                        ? "Disease guidance withheld"
                        : "Guidance available"}
                    </Badge>
                  </div>
                )}
                {context?.diseaseGuidanceWithheld && (
                  <div className="alert warning">
                    Disease-linked matching is withheld for this prediction.
                    Guidance may still match manual observations or planned
                    activities.
                  </div>
                )}
                <div className="guidance-grid">
                  {rows(state.data).map((record) => (
                    <GuidanceCard key={record.id} record={record} />
                  ))}
                </div>
                {!rows(state.data).length && (
                  <Empty title="No matching published guidance">
                    Ask the owner to add, link, review, and publish relevant
                    guidance.
                  </Empty>
                )}
                <Pagination
                  meta={state.data?.meta}
                  page={page}
                  setPage={setPage}
                />
                <p className="disclaimer">
                  {context?.notice ||
                    "Guidance supports farm decisions. A model prediction is not a confirmed diagnosis."}
                </p>
              </>
            )
          )}
        </>
      ) : (
        <Empty title="Choose a plantation">
          Your advisor uses records from the selected growing cycle.
        </Empty>
      )}
    </>
  );
}
export function GuidanceCard({ record, actions }) {
  const { t } = useLanguage();
  const a = attrs(record);
  return (
    <article className="panel guidance-card">
      <div className="guidance-card-top">
        <BookOpen size={21} />
        <Badge>{guidanceCategory(a.category, t)}</Badge>
      </div>
      <h2>{a.title}</h2>
      <p className="guidance-text">{a.guidanceText}</p>
      <div className="source">
        <span>{t("Reference", "Sanggunian")}</span>
        <p>{a.sourceReference}</p>
      </div>
      {actions && <div className="card-actions">{actions}</div>}
    </article>
  );
}
