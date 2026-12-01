import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, Plus, ArrowUpRight, Ban, RefreshCw } from "lucide-react";
import type { Enrollment, Eligibility, Page, RecordData } from "./types";
import { useApi } from "./query";
import { EnrollmentConditions } from "./EnrollmentConditions";
import {
  Button,
  PageTitle,
  Loading,
  ErrorNotice,
  Journey,
  Notice,
  Badge,
  Empty,
  Pagination,
  SectionIndex,
  TableRegion,
} from "./ui";
import { ActionForm, RecordForm } from "./forms";
import { enrollmentFields } from "./schema";
import { date, label, money, today } from "./format";
import { useAuth } from "./auth";
import { CancelEnrollment } from "./CancelEnrollment";
export function EnrollmentDetail() {
  const { id } = useParams();
  return <EnrollmentRecord key={id} id={id!} />;
}
function EnrollmentRecord({ id }: { id: string }) {
  const { user } = useAuth();
  const [chargePage, setChargePage] = useState(1);
  const enrollment = useApi<Enrollment>(`enrollments/${id}/`);
  const eligibility = useApi<Eligibility>(
    `enrollments/${id}/eligibility/?on=${today()}`,
  );
  const charges = useApi<Page<RecordData>>(
    `charges/?enrollment=${id}&page=${chargePage}&page_size=25`,
  );
  const suspensions = useApi<RecordData[]>(`enrollments/${id}/suspensions/`);
  const [suspending, setSuspending] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [notice, setNotice] = useState("");
  const [renewing, setRenewing] = useState(false);
  const [repairing, setRepairing] = useState(false);
  if (enrollment.isPending) return <Loading />;
  if (enrollment.error) return <>
    <Link className="back-link" to="/matriculas"><ChevronLeft size={16} />Todas as matrículas</Link>
    <ErrorNotice error={enrollment.error} />
    <Button variant="secondary" onClick={() => void enrollment.refetch()}>Tentar carregar matrícula novamente</Button>
  </>;
  if (!enrollment.data) return null;
  const value = enrollment.data;
  const state = eligibility.data ?? value.eligibility;
  return (
    <div className="record-page">
      <Link className="back-link" to="/matriculas">
        <ChevronLeft size={16} />
        Todas as matrículas
      </Link>
      <PageTitle
        eyebrow={`MATRÍCULA · #${id}`}
        title={value.student_name || `Aluno #${value.student}`}
        description={value.class_name || `Turma #${value.class_group}`}
        status={<Badge value={value.administrative_status} />}
        actions={
          <>
            <Link
              className="button button--secondary"
              to={`/alunos/${value.student}`}
            >
              Ver aluno <ArrowUpRight size={17} />
            </Link>
            {value.administrative_status !== "cancelled" && !value.cancelled_on && (
              <Button variant="secondary" onClick={() => setCancel(true)}>
                <Ban size={17} />
                Cancelar matrícula
              </Button>
            )}
            {value.administrative_status !== "cancelled" && user?.roles.includes("coordinator") && (
              <Button variant="secondary" onClick={() => setSuspending(true)}>Suspender matrícula</Button>
            )}
          </>
        }
      />
      {notice && <Notice tone="success">{notice}</Notice>}
      {!!value.cancelled_on && value.administrative_status !== "cancelled" && <Notice tone="warning">Cancelamento programado para {date(value.cancelled_on)}.</Notice>}
      {suspending && <ActionForm title="Suspender matrícula" endpoint={`enrollments/${id}/suspensions/`}
        description="A suspensão impede a participação no período autorizado e não altera cobranças nem prorroga o contrato."
        fields={[{ key: "starts_on", label: "Início", type: "date", required: true, default: today() },
          { key: "ends_on", label: "Fim", type: "date", required: true },
          { key: "reason", label: "Justificativa", type: "textarea", required: true, wide: true }]}
        button="Registrar suspensão" onClose={() => setSuspending(false)} onSaved={() => setNotice("Suspensão registrada.")} />}
      {repairing && <ActionForm title="Regularizar cobranças" description="Recria apenas obrigações ausentes do cronograma original, sem alterar datas ou duplicar parcelas."
        endpoint={`enrollments/${id}/repair_charges/`} fields={[]} onClose={() => setRepairing(false)} onSaved={() => setNotice('Cronograma conferido e cobranças ausentes geradas.')} />}
      {renewing && <RecordForm title="Renovar contrato" endpoint={`enrollments/${id}/renew/`}
        fields={enrollmentFields.filter(f => !['student', 'class_group'].includes(f.key))}
        initial={{ is_minor: value.is_minor, guardian: value.guardian, student: value.student }}
        onClose={() => setRenewing(false)} onSaved={row => setNotice(`Renovação registrada na matrícula #${row.id}.`)} />}
      <Journey step={!eligibility.isError && state?.eligible === true ? 3 : 2} />
      <div className="record-layout">
        <SectionIndex sections={[["participacao", "Participação"], ["contrato", "Contrato"], ["cobrancas", "Cobranças"], ["historico", "Histórico"]]} />
        <div className="record-content">
          <section className="record-section eligibility-sheet" id="participacao" tabIndex={-1}>
            <div className="section-heading">
              <h2>Participação nas aulas</h2>
              <Button variant="secondary" onClick={() => void eligibility.refetch()} disabled={eligibility.isFetching}>
                <RefreshCw size={17} /> {eligibility.isFetching ? "Consultando…" : "Reavaliar participação"}
              </Button>
            </div>
            <div className="eligibility-decision">
              {eligibility.isPending ? <Loading /> : eligibility.error ? <ErrorNotice error={eligibility.error} /> : (
                <>
                  <Badge value={state?.status || "pending"} />
                  <p className="eligibility-title">{state?.reason || "A matrícula inicia pendente de liberação."}</p>
                  {state?.decisions?.length > 0 && <p className="muted">Decisões necessárias: {state.decisions.join(", ")}</p>}
                  <p className="period-note">Avaliação em {date(today())}, horário de São Paulo. Cadastro e pagamento isolados não comprovam participação.</p>
                </>
              )}
            </div>
          </section>
          <section className="record-section" id="contrato" tabIndex={-1}>
            <div className="section-heading">
              <h2>Condições do vínculo</h2>
            </div>
            <dl className="details-list">
              {value.is_minor != null && <div><dt>Menor de idade</dt><dd>{value.is_minor ? 'Sim' : 'Não'}</dd></div>}
              {!!value.guardian && <div><dt>Responsável</dt><dd><Link to={`/pessoas/${value.guardian}`}>{String(value.guardian_name || `Pessoa #${value.guardian}`)}</Link></dd></div>}
              <div>
                <dt>Turma</dt>
                <dd>
                  <Link to={`/turmas/${value.class_group}`}>
                    {value.class_name}
                  </Link>
                </dd>
              </div>
              <div>
                <dt>Início</dt>
                <dd>{date(value.start_date)}</dd>
              </div>
              <div>
                <dt>Plano</dt>
                <dd>{value.plan_name || label(value.plan)}</dd>
              </div>
              <div>
                <dt>Valor contratado</dt>
                <dd>{money(value.amount)}</dd>
              </div>
              <div>
                <dt>Tipo</dt>
                <dd>{label(value.kind)}</dd>
              </div>
              {value.contract_version === 1 && <>
                <div><dt>Vigência</dt><dd>{date(value.start_date)} a {date(value.end_date)}</dd></div>
                <div><dt>Parcelas</dt><dd>{String(value.installments ?? "Não informado")}</dd></div>
                <div><dt>Taxa de matrícula</dt><dd>{money(value.fee_amount)}</dd></div>
              </>}
            </dl>
            <div className="section-pad">
              <Notice tone="warning">
                {value.contract_version === 1 ? 'Valores e cronograma originais preservados. Alterações contratuais exigem procedimento próprio.' : 'Matrícula legada: vigência e cronograma não foram inferidos. Requer revisão das condições originais.'}
              </Notice>
            </div>
            {value.contract_version === 1 && <div className="contract-actions">
              <Button variant="secondary" onClick={() => setRepairing(true)}>Regularizar cobranças ausentes</Button>
              <Button variant="secondary" onClick={() => setRenewing(true)}>Renovar contrato</Button>
            </div>}
          </section>
          <section
            className="record-section"
            id="cobrancas"
            tabIndex={-1}
            aria-label="Cobranças da matrícula"
          >
            <div className="section-heading">
              <h2>Cobranças da matrícula</h2>
              <Link className="text-link" to={`/financeiro?enrollment=${id}`}>
                <Plus size={16} />
                Gerir cobranças
              </Link>
            </div>
            {charges.isPending ? (
              <Loading />
            ) : charges.error ? (
              <div className="section-pad">
                <ErrorNotice error={charges.error} />
                <Button
                  variant="secondary"
                  onClick={() => void charges.refetch()}
                >
                  Tentar carregar cobranças novamente
                </Button>
                {chargePage > 1 && (
                  <Button variant="ghost" onClick={() => setChargePage(1)}>
                    Voltar à primeira página
                  </Button>
                )}
              </div>
            ) : !charges.data?.results.length ? (
              <Empty
                title="Nenhuma cobrança registrada"
                description="A geração automática depende das definições de plano e cobrança. Cobranças autorizadas podem ser registradas no financeiro."
                action={
                  <Link
                    className="button button--secondary"
                    to={`/financeiro?enrollment=${id}`}
                  >
                    Abrir financeiro <ArrowUpRight size={17} />
                  </Link>
                }
              />
            ) : (
              <TableRegion label="Parcelas e outras cobranças da matrícula">
                <table>
                  <thead>
                    <tr>
                      <th>Finalidade</th>
                      <th>Vencimento</th>
                      <th>Valor</th>
                      <th>Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {charges.data.results.map((charge) => (
                      <tr key={charge.id}>
                        <td>
                          <Link to={`/cobrancas/${charge.id}`}>
                            {label(charge.category)}
                          </Link>
                          <small>
                            {charge.competence ? date(charge.competence) : ""}
                          </small>
                        </td>
                        <td>{date(charge.due_date)}</td>
                        <td>{money(charge.amount)}</td>
                        <td>
                          <Badge value={charge.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableRegion>
            )}
            {!charges.isPending &&
              !charges.error &&
              charges.data &&
              (charges.data.count > 25 || chargePage > 1) && (
                <Pagination
                  page={chargePage}
                  count={charges.data.count}
                  onChange={setChargePage}
                />
              )}
          </section>
          <div className="record-section enrollment-history" id="historico" tabIndex={-1}>
            <EnrollmentConditions enrollmentId={id} />
            <section aria-labelledby="suspensions-title">
              <h2 id="suspensions-title">Suspensões</h2>
              {suspensions.isPending ? <Loading /> : suspensions.error ? (
                <><ErrorNotice error={suspensions.error} /><Button variant="secondary" onClick={() => void suspensions.refetch()}>Recarregar suspensões</Button></>
              ) : !suspensions.data?.length ? <p>Nenhuma suspensão registrada.</p> : (
                <ol className="history-timeline" role="list">
                  {suspensions.data.map((item) => <li key={item.id}>
                    <strong>{date(item.starts_on)} a {date(item.ends_on)}</strong>
                    <p>{String(item.reason)}</p>
                    <small>Conta #{String(item.actor)}</small>
                  </li>)}
                </ol>
              )}
            </section>
          </div>
        </div>
      </div>
      {cancel && (
        <CancelEnrollment id={id}
          onClose={() => setCancel(false)}
          onSaved={() => setNotice("Cancelamento registrado; histórico preservado.")}
        />
      )}
    </div>
  );
}
