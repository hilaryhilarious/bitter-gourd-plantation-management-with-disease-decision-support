import { useApi } from "../hooks/useApi";
import { ErrorBox, Loading } from "./UI";

export default function AutomaticGuidance({
  plantationId,
  classificationId,
  language = "en",
}) {
  const state = useApi(
    `plantations/${encodeURIComponent(
      plantationId,
    )}/classifications/${encodeURIComponent(
      classificationId,
  language = "en",
    )}/guidance?lang=${language}`,
  );

  const recommendations = state.data?.data || [];
  const context = state.data?.context;
  const t = (english, tagalog) => language === "fil" ? tagalog : english;

  return (
    <section
      style={{
        marginTop: 20,
        paddingTop: 18,
        borderTop: "1px solid #dce7df",
      }}
    >
      <h3>{t("Recommended actions", "Mga inirerekomendang hakbang")}</h3>

      {state.loading && <Loading />}

      <ErrorBox retry={state.reload}>
        {state.error}
      </ErrorBox>

      {!state.loading && !state.error && (
        <>
          <p className="muted">
            {context?.message ||
              t("No recommendations are available for this result.", "Walang rekomendasyon para sa resultang ito.")}
          </p>

          {context?.diseaseAlert?.message && (
            <p className="insight-note" role="status"><strong>{t("Disease alert", "Babala sa sakit")}</strong> {context.diseaseAlert.message}</p>
          )}

          {recommendations.map((item) => {
            const attributes = item.attributes || {};

            return (
              <article
                key={item.id}
                style={{
                  marginTop: 12,
                  padding: 16,
                  background: "#f5faf5",
                  border: "1px solid #dce7df",
                  borderRadius: 10,
                }}
              >
                <h4 style={{ margin: "0 0 8px" }}>
                  {attributes.title}
                </h4>

                <p
                  style={{
                    margin: 0,
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.7,
                  }}
                >
                  {attributes.guidanceText}
                </p>

                {attributes.sourceReference && (
                  <p
                    className="muted"
                    style={{ margin: "10px 0 0", fontSize: 12 }}
                  >
                    {t("Source", "Sanggunian")}: {attributes.sourceReference}
                  </p>
                )}
              </article>
            );
          })}

          {context?.notice && (
            <p className="muted" style={{ marginTop: 12 }}>
              {context.notice}
            </p>
          )}
        </>
      )}
    </section>
  );
}