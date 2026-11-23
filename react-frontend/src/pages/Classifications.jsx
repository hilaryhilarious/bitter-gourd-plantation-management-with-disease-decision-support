import { usePlantationSearchParams } from "../context/PlantationScope";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Leaf, ShieldCheck, UploadCloud, } from "../components/Icons";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { api, attrs, entity, message, rows } from "../services/api";
import { Badge, DateText, Empty, ErrorBox, Field, Loading, Modal, Notice, PageTitle, Pagination, PlantationPicker, PrivateImage, } from "../components/UI";
import { useLanguage } from "../context/LanguageContext";
import AutomaticGuidance from "../components/AutomaticGuidance";

function ResultDialog({ record, plantation, close, updated, language }) {
  const { owner, can } = useAuth();
  const [current, setCurrent] = useState(record);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const a = attrs(current);
  const t = (english, tagalog) => language === "fil" ? tagalog : english;
  return (
    <Modal title={t("Leaf classification", "Pagsusuri ng dahon")} close={() => !busy && close()}>
      <div className="result-layout">
        <PrivateImage
          plantationId={plantation}
          classificationId={current.id}
          alt={`Submitted leaf. Prediction: ${a.displayName}`}
        />
        <div>
          <span className="eyebrow">{t("MODEL PREDICTION", "HULA NG MODELO")}</span>
          <h2>{a.displayName || a.modelLabel}</h2>
          <div className="confidence">
            {(Number(a.confidenceScore) * 100).toFixed(2)}
            <small>%</small>
          </div>
          <p className="muted">{t("Model confidence", "Kumpiyansa ng modelo")}</p>
          <Badge>
            {a.belowThreshold ? t("Below threshold", "Mas mababa sa pamantayan") : t("Above threshold", "Pasok sa pamantayan")}
          </Badge>
          <p className="muted">
            Guidance threshold: {(Number(a.reviewThreshold) * 100).toFixed(0)}%
          </p>
          <p>
            <DateText value={a.classifiedAt} time />
          </p>
          <Badge>{a.reviewStatus === "pending" ? t("Pending", "Naghihintay ng pagsusuri") : a.reviewStatus === "reviewed" ? t("Reviewed", "Nasuri na") : a.reviewStatus}</Badge>
        </div>
      </div>
      <div className="insight-note">
        <ShieldCheck size={20} />
        <p>
          {a.belowThreshold
            ? t("Uncertain result. Retake a clearer photo or request a field review.", "Hindi tiyak ang resulta. Kumuha ulit ng malinaw na larawan o magpasuri sa bukid.")
            : t("Inspect the plant and consult reviewed guidance before taking action.", "Suriin ang halaman at basahin ang nasuring gabay bago kumilos.")}
        </p>
      </div>
      {a.reviewStatus === "reviewed" ? (
        <div className="review-box">
          <h3>
            <CheckCircle2 size={17} />
            {t("Owner review recorded", "Naitala na ang pagsusuri ng may-ari")}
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
            <h3>{t("Record an owner review", "Itala ang pagsusuri ng may-ari")}</h3>
            <p className="muted">
              {t("Your notes are saved without changing the original label or\n              confidence. A recorded review cannot be replaced.", "Nai-save ang iyong mga tala habang nananatili ang orihinal na hula at kumpiyansa. Isang beses lang maaaring magtala ng pagsusuri.")}
            </p>
            <Field label={t("Review notes", "Mga tala ng pagsusuri")}>
              <textarea
                required
                maxLength={5000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <ErrorBox>{error}</ErrorBox>
            <button className="button" disabled={busy}>
              {busy ? t("Saving review...", "Sine-save ang pagsusuri…") : t("Record review", "I-save ang pagsusuri")}
            </button>
          </form>
        )
      )}
      <AutomaticGuidance
        plantationId={plantation}
        classificationId={current.id}
        language={language}
      />
    </Modal>
  );
}
export default function Classifications() {
  const [params, setParams, plantation] = usePlantationSearchParams();
  const recordParam = params.get("record");
  const { language, t } = useLanguage();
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
      setError(t("Choose a JPEG, PNG, or WebP image.", "Pumili ng larawang JPEG, PNG o WebP."));
      return;
    }
    if (candidate.size > 10 * 1024 * 1024) {
      setError(t("The image must not exceed 10 MB.", "Hindi dapat lumampas sa 10 MB ang larawan."));
      return;
    }
    setFile(candidate);
  };
  return (
    <>
      <PageTitle
        eyebrow={t("AI-ASSISTED PLANT CARE", "PANGANGALAGA NG HALAMAN GAMIT ANG AI")}
        title={t("Leaf analyses", "Mga pagsusuri ng dahon")}
        description={t("Upload a leaf image, receive a prediction and view matching guidance.", "Mag-upload ng larawan ng dahon upang makita ang hula at kaukulang gabay.")}
      />
      <PlantationPicker
        language={language}
        disabled={busy}
        value={plantation}
        onChange={(value) => setParams({ plantation: value })}
      />
      <Notice>{notice}</Notice>
      <ErrorBox>{error}</ErrorBox>
      {plantation ? (
        <>
          <section className="panel gd-leaf-upload">
            <div className="panel-heading"><div><h2>{t("Analyze a leaf image", "Suriin ang larawan ng dahon")}</h2><p>{t("Choose a clear bitter-gourd leaf photo. JPEG, PNG or WebP, up to 10 MB.", "Pumili ng malinaw na larawan ng dahon ng ampalaya. JPEG, PNG o WebP, hanggang 10 MB.")}</p></div></div>
            <form onSubmit={async event => {
              event.preventDefault();
              if (!file || busy) return;
              setBusy(true); setError(""); setNotice("");
              try {
                const form = new FormData(); form.append("image", file);
                const saved = entity(await api.post(`plantations/${plantation}/classifications?lang=${language}`, form));
                if (!saved?.id) throw new Error("The server did not return a saved classification.");
                setSelected(saved); setFile(null);
                if (fileRef.current) fileRef.current.value = "";
                setNotice(t("Analysis saved.", "Nai-save ang pagsusuri."));
                history.reload();
              } catch (err) { setError(message(err)); }
              finally { setBusy(false); }
            }}>
              <div className="gd-image-picker" onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();if(!busy)choose(event.dataTransfer.files?.[0]);}}>
                <input className="gd-file-hidden" id="leaf-image-input" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label={t("Choose leaf image", "Pumili ng larawan ng dahon")} onChange={event => choose(event.target.files?.[0])}/>
                {preview ? <img className="gd-leaf-preview" src={preview} alt={t("Selected leaf", "Napiling dahon")}/> : <ImagePlus size={36}/>}
                <strong>{file ? file.name : t("Choose a leaf photo", "Pumili ng larawan ng dahon")}</strong>
                <span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ${t("Ready to analyze", "Handa nang suriin")}` : t("Drag an image here or browse your files", "I-drag ang larawan dito o hanapin ito sa iyong mga file")}</span>
                <button type="button" className="gd-browse-image" disabled={busy} onClick={()=>fileRef.current?.click()}>{file ? t("Change image", "Palitan ang larawan") : t("Choose image", "Pumili ng larawan")}</button>
              </div>
              <button type="submit" className="button" disabled={!file || busy}><UploadCloud size={18}/>{busy ? t("Analyzing image...", "Sinusuri ang larawan…") : t("Analyze image", "Suriin ang larawan")}</button>
              {busy && <p role="status">{t("Processing the image. Please keep this page open.", "Sinusuri ang larawan. Panatilihing bukas ang pahinang ito.")}</p>}
            </form>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>{t("Classification history", "Kasaysayan ng pagsusuri")}</h2>
                <p>
                  {t("Original predictions are preserved. Owner reviews are recorded\n                  separately.", "Nananatili ang mga orihinal na hula. Hiwalay na itinatala ang pagsusuri ng may-ari.")}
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
                        <th>{t("Prediction", "Hula")}</th>
                        <th>{t("Confidence", "Kumpiyansa")}</th>
                        <th>{t("Guidance threshold", "Pamantayan para sa gabay")}</th>
                        <th>{t("Review", "Pagsusuri ng may-ari")}</th>
                        <th>{t("Classified", "Petsa ng pagsusuri")}</th>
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
                                  ? t("Below threshold", "Mas mababa sa pamantayan")
                                  : t("Above threshold", "Pasok sa pamantayan")}
                              </Badge>
                            </td>
                            <td>
                              <Badge>{a.reviewStatus === "pending" ? t("Pending", "Naghihintay ng pagsusuri") : a.reviewStatus === "reviewed" ? t("Reviewed", "Nasuri na") : a.reviewStatus}</Badge>
                            </td>
                            <td>
                              <DateText value={a.classifiedAt} time />
                            </td>
                            <td>
                              <button
                                className="text-button"
                                onClick={() => setSelected(r)}
                              >
                                {t("View result", "Tingnan ang resulta")}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty title={t("No leaf predictions yet", "Wala pang pagsusuri ng dahon")}>
                  {t("Your first saved prediction will appear here.", "Dito lalabas ang una mong na-save na resulta.")}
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
        <Empty title={t("Choose a plantation first", "Pumili muna ng taniman")}>
          {t("Every prediction belongs to a growing cycle.", "Ang bawat hula ay nakaugnay sa isang siklo ng pagtatanim.")}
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
          language={language}
        />
      )}
    </>
  );
}