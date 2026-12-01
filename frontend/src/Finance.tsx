import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  Wallet,
  ArrowUpRight,
  ReceiptText,
  Check,
} from "lucide-react";
import { useApi } from "./query";
import type { RecordData, Page, Summary } from "./types";
import { chargeSpec, paymentSpec, paymentMethods } from "./schema";
import { ResourceList } from "./resources";
import { ActionForm } from "./forms";
import { CollectionMessages } from "./CollectionMessages";
import { PayoutReceiptBasis } from "./PayoutReceiptBasis";
import { useAuth } from "./auth";
import {
  PageTitle,
  Button,
  Notice,
  ErrorNotice,
  Loading,
  Badge,
  Empty,
} from "./ui";
import { date, money, label, today, monthStart, timestamp } from "./format";
export function ReceiveForm({
  charge,
  onClose,
  onSaved,
}: {
  charge: RecordData;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [requestKey] = useState(() => crypto.randomUUID());
  const balance = Math.max(0, Math.round(Number(charge.amount) * 100) - Math.round(Number(charge.received || 0) * 100)) / 100;
  return (
    <ActionForm
      title="Confirmar recebimento"
      endpoint={`charges/${charge.id}/receive/`}
      description={`Confira o recebimento de ${String(charge.student_name)}. Saldo: ${money(balance)}. Valores parciais são aceitos; o excedente é recusado.`}
      transform={(values) => ({ ...values, request_key: requestKey })}
      fields={[
        {
          key: "amount",
          label: "Valor efetivamente recebido (R$)",
          type: "decimal",
          required: true,
          default: balance.toFixed(2),
        },
        {
          key: "paid_on",
          label: "Data do recebimento",
          type: "date",
          required: true,
          default: today(),
        },
        {
          key: "method",
          label: "Forma de recebimento",
          type: "select",
          required: true,
          options: paymentMethods,
        },
        {
          key: "reference",
          label: "Referência / comprovante",
          hint: "Identificação do recebimento, quando houver.",
        },
      ]}
      button="Registrar recebimento"
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
export function Finance({ payments = false }: { payments?: boolean }) {
  const [urlParams] = useSearchParams();
  const summaryStart = urlParams.get("start") || monthStart();
  const summaryEnd = urlParams.get("end") || today();
  const periodQuery = new URLSearchParams(
    ["start", "end"]
      .filter((key) => urlParams.get(key))
      .map((key) => [key, urlParams.get(key)!]),
  ).toString();
  const [receiving, setReceiving] = useState<RecordData | null>(null);
  const [success, setSuccess] = useState("");
  const summary = useApi<Summary>(
    `reports/summary/?${new URLSearchParams({ start: summaryStart, end: summaryEnd })}`,
  );
  return (
    <>
      {success && <Notice tone="success">{success}</Notice>}
      <ResourceList
        key={payments ? "payments" : "charges"}
        spec={payments ? paymentSpec : { ...chargeSpec, title: "Financeiro" }}
        extraActions={
          payments
            ? undefined
            : (row) =>
                row.status !== "paid" && row.status !== "cancelled" && !row.cancelled_on && (
                  <Button
                    variant="ghost"
                    onClick={() => setReceiving(row)}
                    aria-label={`Receber cobrança de ${row.student_name}`}
                  >
                    <Wallet size={17} />
                    <span className="row-action-label">Receber</span>
                  </Button>
                )
        }
        beforeList={
          <>
            <nav className="section-tabs" aria-label="Rotinas financeiras">
              <Link
                to={`/financeiro${periodQuery ? `?${periodQuery}` : ""}`}
                aria-current={!payments ? "page" : undefined}
                className={
                  !payments ? "section-tab section-tab--active" : "section-tab"
                }
              >
                Cobranças
              </Link>
              <Link
                to={`/recebimentos${periodQuery ? `?${periodQuery}` : ""}`}
                aria-current={payments ? "page" : undefined}
                className={
                  payments ? "section-tab section-tab--active" : "section-tab"
                }
              >
                Recebimentos
              </Link>
            </nav>
            <section className="finance-ledger" aria-label="Visão financeira do período">
            <header>
              <h2>Movimento do período</h2>
              <p className="period-note">Indicadores gerais de {date(summaryStart)} a {date(summaryEnd)}. <Link to="/relatorios">Períodos e definições</Link></p>
            </header>
            {summary.isPending ? <Loading /> : summary.error ? (
              <><ErrorNotice error={summary.error} /><Button variant="secondary" onClick={() => void summary.refetch()}>Recarregar resumo financeiro</Button></>
            ) : summary.data && <dl className="finance-overview">
              <div>
                <dt>Recebido líquido no período</dt>
                <dd>{money(summary.data.received)}<small>Recebimentos menos devoluções do período</small></dd>
              </div>
              <div>
                <dt>Previsto no período</dt>
                <dd>{money(summary.data.expected)}<small>Data de vencimento</small></dd>
              </div>
              <div>
                <dt>Saldo a receber</dt>
                <dd>{money(summary.data.outstanding)}<small>Das cobranças do período</small></dd>
              </div>
              <div>
                <dt>Saldo vencido</dt>
                <dd className="text-warning">{money(summary.data.overdue)}<small>Das cobranças do período</small></dd>
              </div>
            </dl>}
            </section>
            {!payments && (
              <Notice tone="warning">
                Contratos parametrizados geram as parcelas e a taxa na matrícula. Para obrigações ausentes, use a regularização no detalhe da matrícula. Matrículas legadas exigem revisão das condições originais.
              </Notice>
            )}
          </>
        }
      />
      {receiving && (
        <ReceiveForm
          charge={receiving}
          onClose={() => setReceiving(null)}
          onSaved={() =>
            setSuccess(
              "Recebimento registrado. Consulte a elegibilidade da matrícula para verificar participação.",
            )
          }
        />
      )}
    </>
  );
}
export function ChargeDetail() {
  const { id } = useParams();
  const query = useApi<RecordData>(`charges/${id}/`);
  const payments = useApi<Page<RecordData>>(`payments/?charge=${id}`);
  const [receiving, setReceiving] = useState(false);
  const [success, setSuccess] = useState("");
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorNotice error={query.error} />;
  if (!query.data) return null;
  const row = query.data;
  return (
    <div className="transaction-page">
      <Link className="back-link" to="/financeiro">
        <ChevronLeft size={16} />
        Todas as cobranças
      </Link>
      <PageTitle
        eyebrow={`COBRANÇA · #${id}`}
        title={String(row.student_name)}
        description={`${label(row.category)} · ${String(row.class_name)}`}
        status={<Badge value={row.status} />}
        actions={
          row.status !== "paid" && row.status !== "cancelled" && !row.cancelled_on && (
            <Button onClick={() => setReceiving(true)}>
              <Wallet size={17} />
              Registrar recebimento
            </Button>
          )
        }
      />
      {!!row.cancelled_on && row.status !== "cancelled" && <Notice tone="warning">Cancelamento desta cobrança programado para {date(row.cancelled_on)}. Recebimentos estão indisponíveis.</Notice>}
      {success && <Notice tone="success">{success}</Notice>}
      <section className="charge-summary">
        <div>
          <span>Valor devido</span>
          <strong>{money(row.amount)}</strong>
        </div>
        <div>
          <span>Valor recebido</span>
          <strong>{money(row.received)}</strong>
        </div>
        <div>
          <span>Vencimento</span>
          <strong className="charge-date">{date(row.due_date)}</strong>
        </div>
      </section>
      <div className="transaction-grid">
        <section className="record-section">
          <div className="section-heading">
            <h2>Origem da obrigação</h2>
            <ReceiptText size={20} />
          </div>
          <dl className="details-list">
            <div>
              <dt>Matrícula</dt>
              <dd>
                <Link to={`/matriculas/${row.enrollment}`}>
                  Matrícula #{String(row.enrollment)} <ArrowUpRight size={14} />
                </Link>
              </dd>
            </div>
            <div>
              <dt>Finalidade</dt>
              <dd>{label(row.category)}</dd>
            </div>
            <div>
              <dt>Competência</dt>
              <dd>{date(row.competence)}</dd>
            </div>
            <div>
              <dt>Descrição</dt>
              <dd className="preserve-lines">
                {String(row.description || "Sem descrição.")}
              </dd>
            </div>
            <div>
              <dt>Registro</dt>
              <dd>{timestamp(row.created_at)}</dd>
            </div>
          </dl>
        </section>
        <div>
          <Notice tone="warning">
            A participação depende da situação da matrícula, da vigência e das
            obrigações exigidas pelo contrato.{" "}
            <Link to={`/matriculas/${row.enrollment}`}>
              Consultar elegibilidade da matrícula
            </Link>
          </Notice>
          <section className="record-section">
            <div className="section-heading">
              <h2>Recebimentos registrados</h2>
            </div>
            {payments.isPending ? (
              <Loading />
            ) : payments.error ? (
              <><ErrorNotice error={payments.error} /><Button variant="secondary" onClick={() => void payments.refetch()}>Recarregar recebimentos</Button></>
            ) : !payments.data?.results.length ? (
              <Empty
                title="Ainda sem recebimento"
                description="Registre somente um valor efetivamente recebido e confira a data e a forma de pagamento."
              />
            ) : (
              <div className="enrollment-list">
                {payments.data.results.map((payment) => (
                  <Link
                    key={payment.id}
                    className="enrollment-item"
                    to={`/recebimentos/${payment.id}`}
                  >
                    <div>
                      <h3>{money(payment.amount)}</h3>
                      <p>
                        {date(payment.paid_on)} ·{" "}
                        {paymentMethods.find(
                          (method) => method.value === payment.method,
                        )?.label || String(payment.method)}
                      </p>
                      <small>
                        {String(
                          payment.reference || "Sem referência informada",
                        )}
                        {payment.voided_at ? ' · Lançamento invalidado' : ''}
                      </small>
                    </div>
                    <Check size={20} />
                  </Link>
                ))}
              </div>
            )}
          </section>
          <p className="period-note">Consulte cada recebimento para revisar seu histórico de correções e devoluções.</p>
        </div>
      </div>
      <div className="record-section"><CollectionMessages chargeId={id!} /></div>
      {receiving && (
        <ReceiveForm
          charge={row}
          onClose={() => setReceiving(false)}
          onSaved={() =>
            setSuccess(
              "Recebimento registrado com sucesso. A situação administrativa da matrícula foi preservada.",
            )
          }
        />
      )}
    </div>
  );
}
export function PaymentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [voiding, setVoiding] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [refundKey, setRefundKey] = useState('');
  const [success, setSuccess] = useState('');
  const query = useApi<RecordData>(`payments/${id}/`);
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorNotice error={query.error} />;
  if (!query.data) return null;
  const row = query.data;
  const refunds = Array.isArray(row.refunds) ? row.refunds as RecordData[] : [];
  const refundableCents = Math.max(0, Math.round(Number(row.amount) * 100) - refunds.reduce((total, item) => total + Math.round(Number(item.amount) * 100), 0));
  return (
    <div className="transaction-page">
      <Link className="back-link" to="/recebimentos">
        <ChevronLeft size={16} />
        Todos os recebimentos
      </Link>
      <PageTitle
        eyebrow={`RECEBIMENTO · #${id}`}
        title={money(row.amount)}
        description={`Recebido de ${String(row.student_name)} em ${date(row.paid_on)}.`}
        status={<Badge value={row.voided_at ? 'cancelled' : 'paid'}>{row.voided_at ? 'Invalidado' : 'Registrado'}</Badge>}
        actions={user?.roles.includes('coordinator') && !row.voided_at && <>{refunds.length === 0 && <Button variant="secondary" onClick={() => setVoiding(true)}>Invalidar lançamento</Button>}{refundableCents > 0 && <Button variant="secondary" onClick={() => { setRefundKey(crypto.randomUUID()); setRefunding(true); }}>Registrar devolução</Button>}</>}
      />
      {success && <Notice tone="success">{success}</Notice>}
      <div className="transaction-grid">
        <section className="record-section">
          <div className="section-heading">
            <h2>Comprovante do registro</h2>
          </div>
          <dl className="details-list">
            <div>
              <dt>Cobrança de origem</dt>
              <dd>
                <Link to={`/cobrancas/${row.charge}`}>
                  Cobrança #{String(row.charge)} <ArrowUpRight size={14} />
                </Link>
              </dd>
            </div>
            <div>
              <dt>Categoria</dt>
              <dd>{label(row.category)}</dd>
            </div>
            <div>
              <dt>Forma</dt>
              <dd>
                {paymentMethods.find((method) => method.value === row.method)
                  ?.label || String(row.method)}
              </dd>
            </div>
            <div>
              <dt>Referência</dt>
              <dd>{String(row.reference || "Não informada")}</dd>
            </div>
            <div>
              <dt>Responsável pelo registro</dt>
              <dd>Conta #{String(row.actor)}</dd>
            </div>
            <div>
              <dt>Registrado em</dt>
              <dd>{timestamp(row.created_at)}</dd>
            </div>
          </dl>
        </section>
        <div>
          {!!row.voided_at && <Notice tone="warning">Lançamento invalidado em {timestamp(row.voided_at)}. Motivo: {String(row.void_reason)}.</Notice>}
          <section className="record-section">
            <div className="section-heading"><h2>Devoluções</h2></div>
            <p className="period-note">A devolução mantém o saldo da cobrança original.</p>
            {!refunds.length ? <p>Nenhuma devolução registrada.</p> : (
              <ol className="history-timeline" role="list">{refunds.map((refund) => <li key={refund.id}>
                <strong>{date(refund.refunded_on)} · {money(refund.amount)}</strong><p>{String(refund.reason)}</p>
              </li>)}</ol>
            )}
          </section>
        </div>
      </div>
      {id && row.category === 'tuition' && user?.roles.includes('coordinator') && <PayoutReceiptBasis key={id} paymentId={id} />}
      {voiding && <ActionForm title="Invalidar lançamento" endpoint={`payments/${id}/void/`} description="Use apenas para corrigir um lançamento incorreto. O saldo da cobrança será atualizado; nenhuma devolução de dinheiro é registrada."
        fields={[{ key: 'reason', label: 'Motivo da correção', type: 'textarea', required: true, wide: true }]} onClose={() => setVoiding(false)} onSaved={() => setSuccess("Lançamento invalidado com histórico preservado.")} />}
      {refunding && <ActionForm title="Registrar devolução" endpoint={`payments/${id}/refund/`} description={`A devolução não reabre a cobrança. Valor disponível: ${money(refundableCents / 100)}.`}
        fields={[{ key: 'amount', label: 'Valor devolvido (R$)', type: 'decimal', required: true, default: (refundableCents / 100).toFixed(2) },
          { key: 'refunded_on', label: 'Data da devolução', type: 'date', required: true, default: today() },
          { key: 'method', label: 'Forma da devolução', type: 'select', required: true, options: paymentMethods },
          { key: 'reference', label: 'Referência' }, { key: 'reason', label: 'Justificativa', type: 'textarea', required: true, wide: true }]}
        transform={(values) => ({ ...values, request_key: refundKey })} onClose={() => setRefunding(false)} onSaved={() => setSuccess("Devolução registrada.")} />}
    </div>
  );
}
