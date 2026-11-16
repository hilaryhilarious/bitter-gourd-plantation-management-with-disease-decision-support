import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ImagePlus, Leaf, ShieldCheck, UploadCloud, } from "../components/Icons";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { api, attrs, entity, message, rows } from "../services/api";
import { Badge, DateText, Empty, ErrorBox, Field, Loading, Modal, Notice, PageTitle, Pagination, PlantationPicker, PrivateImage, } from "../components/UI";
import AutomaticGuidance from "../components/AutomaticGuidance";

function ResultDialog({ record, plantation, close, updated }) {
  const { owner, can } = useAuth();
  const [current, setCurrent] = useState(record);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const a = attrs(current);
  return (
    <Modal title="Leaf classification" close={() => !busy && close()}>
      <div className="result-layout">
        <PrivateImage
          plantationId={plantation}
          classificationId={current.id}
          alt={`Submitted leaf. Prediction: ${a.displayName}`}
        />
        <div>
          <span className="eyebrow">MODEL PREDICTION</span>
          <h2>{a.displayName || a.modelLabel}</h2>
          <div className="confidence">
            {(Number(a.confidenceScore) * 100).toFixed(2)}
            <small>%</small>
          </div>
          <p className="muted">Model confidence · not diagnostic certainty</p>
          <Badge>
            {a.belowThreshold ? "Below threshold" : "Above threshold"}
          </Badge>
          <p className="muted">
            Guidance threshold: {(Number(a.reviewThreshold) * 100).toFixed(0)}%
          </p>
          <p>
            <DateText value={a.classifiedAt} time />
          </p>
          <Badge>{a.reviewStatus}</Badge>
        </div>
      </div>
      <div className="insight-note">
        <ShieldCheck size={20} />
        <p>
          {a.belowThreshold
            ? "This result is below the guidance threshold. Disease-specific guidance is withheld; continue field observation."
            : "This prediction supports farm decisions. Inspect the plant and use reviewed guidance before taking action."}
        </p>
      </div>
      {a.reviewStatus === "reviewed" ? (
        <div className="review-box">
          <h3>
            <CheckCircle2 size={17} />
            Owner review recorded
          </h3>
          <p>{a.reviewNotes}</p>
          <small>
            Reviewed <DateText value={a.reviewedAt} time /> · Account{" "}
            {a.reviewedBy}
          </small>
        </div>
      ) : (
        owner &&
        can("classification:review") && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const saved = entity(
                  await api.post(
                    `plantations/${plantation}/classifications/${current.id}/review`,
                    {
                      data: {
                        type: "classification",
                        attributes: { reviewNotes: notes },
                      },
                    },
                  ),
                );
                setCurrent(saved);
                updated();
              } catch (err) {
                setError(message(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <h3>Record an owner review</h3>
            <p className="muted">
              Your notes are saved without changing the original label or
              confidence. A recorded review cannot be replaced.
            </p>
            <Field label="Review notes">
              <textarea
                required
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <ErrorBox>{error}</ErrorBox>
            <button className="button" disabled={busy}>
              {busy ? "Saving review..." : "Record review"}
            </button>
          </form>
        )
      )}
      <AutomaticGuidance
        plantationId={plantation}
        classificationId={current.id}
      />
    </Modal>
  );
}
export default function Classifications() {
  const [params, setParams] = useSearchParams();
  const plantation = params.get("plantation") || "";
  const recordParam = params.get("record");
  const [page, setPage] = useState(1);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(null);
  const fileRef = useRef(null);
  const history = useApi(
    plantation
      ? `plantations/${plantation}/classifications?page=${page}`
      : null,
  );
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    setPage(1);
    setSelected(null);
    setError("");
    setNotice("");
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }, [plantation]);
  useEffect(() => {
    if (!recordParam || !plantation) return;
    let live = true;
    api
      .get(`plantations/${plantation}/classifications/${recordParam}`)
      .then((r) => {
        if (live) setSelected(entity(r));
      })
      .catch((e) => {
        if (live) setError(message(e));
      });
    return () => {
      live = false;
    };
  }, [recordParam, plantation]);
  const choose = (candidate) => {
    setError("");
    if (!candidate) return;
    setNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(candidate.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (candidate.size > 5 * 1024 * 1024) {
      setError("The image must not exceed 5 MB.");
      return;
    }
    setFile(candidate);
  };
  return (
    <>
      <PageTitle
        eyebrow="AI-ASSISTED PLANT CARE"
        title="Leaf analyses"
        description="Upload a leaf image, receive a prediction and view matching guidance."
      />
      <PlantationPicker
        disabled={busy}
        value={plantation}
        onChange={(value) => setParams(value ? { plantation: value } : {})}
      />
      <Notice>{notice}</Notice>
      <ErrorBox>{error}</ErrorBox>
      {plantation ? (
        <>
          <section className="panel gd-leaf-upload">
            <div className="panel-heading"><div><h2>Analyze a leaf image</h2><p>Choose a clear bitter-gourd leaf photo. JPEG, PNG or WebP, up to 5 MB.</p></div></div>
            <form onSubmit={async event => {
              event.preventDefault();
              if (!file || busy) return;
              setBusy(true); setError(""); setNotice("");
              try {
                const form = new FormData(); form.append("image", file);
                const saved = entity(await api.post(`plantations/${plantation}/classifications`, form));
                if (!saved?.id) throw new Error("The server did not return a saved classification.");
                setSelected(saved); setFile(null);
                if (fileRef.current) fileRef.current.value = "";
                setNotice("Analysis saved. Open the result to view automatically selected guidance.");
                history.reload();
              } catch (err) { setError(message(err)); }
              finally { setBusy(false); }
            }}>
              <div className="gd-image-picker" onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();if(!busy)choose(event.dataTransfer.files?.[0]);}}>
                <input className="gd-file-hidden" id="leaf-image-input" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label="Choose leaf image" onChange={event => choose(event.target.files?.[0])}/>
                {preview ? <img className="gd-leaf-preview" src={preview} alt="Selected leaf"/> : <ImagePlus size={36}/>}
                <strong>{file ? file.name : "Choose a leaf photo"}</strong>
                <span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · Ready to analyze` : "Drag an image here or browse your files"}</span>
                <button type="button" className="gd-browse-image" disabled={busy} onClick={()=>fileRef.current?.click()}>{file ? "Change image" : "Choose image"}</button>
              </div>
              <button type="submit" className="button" disabled={!file || busy}><UploadCloud size={18}/>{busy ? "Analyzing image..." : "Analyze image"}</button>
              {busy && <p role="status">Processing the image. Please keep this page open.</p>}
            </form>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Classification history</h2>
                <p>
                  Original predictions are preserved. Owner reviews are recorded
                  separately.
                </p>
              </div>
            </div>
            <ErrorBox retry={history.reload}>{history.error}</ErrorBox>
            {history.loading ? (
              <Loading />
            ) : (
              !history.error &&
              (rows(history.data).length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Prediction</th>
                        <th>Confidence</th>
                        <th>Guidance threshold</th>
                        <th>Review</th>
                        <th>Classified</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {rows(history.data).map((r) => {
                        const a = attrs(r);
                        return (
                          <tr key={r.id}>
                            <td>
                              <strong>{a.displayName || a.modelLabel}</strong>
                            </td>
                            <td>
                              {(Number(a.confidenceScore) * 100).toFixed(2)}%
                            </td>
                            <td>
                              <Badge>
                                {a.belowThreshold
                                  ? "Below threshold"
                                  : "Above threshold"}
                              </Badge>
                            </td>
                            <td>
                              <Badge>{a.reviewStatus}</Badge>
                            </td>
                            <td>
                              <DateText value={a.classifiedAt} time />
                            </td>
                            <td>
                              <button
                                className="text-button"
                                onClick={() => setSelected(r)}
                              >
                                View result
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty title="No leaf predictions yet">
                  Your first saved prediction will appear here.
                </Empty>
              ))
            )}
            <Pagination
              meta={history.data?.meta}
              page={page}
              setPage={setPage}
            />
          </section>
        </>
      ) : (
        <Empty title="Choose a plantation first">
          Every prediction belongs to a growing cycle.
        </Empty>
      )}
      {selected && (
        <ResultDialog
          record={selected}
          plantation={plantation}
          close={() => {
            setSelected(null);
            if (recordParam) setParams({ plantation }, { replace: true });
          }}
          updated={history.reload}
        />
      )}
    </>
  );
}