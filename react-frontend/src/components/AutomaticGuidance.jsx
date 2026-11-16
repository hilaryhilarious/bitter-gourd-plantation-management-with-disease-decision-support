import { useApi } from "../hooks/useApi";
import { ErrorBox, Loading } from "./UI";

export default function AutomaticGuidance({
  plantationId,
  classificationId,
}) {
  const state = useApi(
    `plantations/${encodeURIComponent(
      plantationId,
    )}/classifications/${encodeURIComponent(
      classificationId,
    )}/guidance`,
  );

  const recommendations = state.data?.data || [];
  const context = state.data?.context;

  return (
    <section
      style={{
        marginTop: 20,
        paddingTop: 18,
        borderTop: "1px solid #dce7df",
      }}
    >
      <h3>Recommended actions</h3>

      {state.loading && <Loading />}

      <ErrorBox retry={state.reload}>
        {state.error}
      </ErrorBox>

      {!state.loading && !state.error && (
        <>
          <p className="muted">
            {context?.message ||
              "No recommendations are available for this result."}
          </p>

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
                    Source: {attributes.sourceReference}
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