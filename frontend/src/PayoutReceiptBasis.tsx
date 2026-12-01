import { useState } from "react";
import { Link } from "react-router-dom";
import { date, money } from "./format";
import { useApi } from "./query";
import { Button, ErrorNotice, Field, Loading, Notice, TableRegion } from "./ui";

type PayoutBasis = {
  enrollment: number;
  coverage_status: "linked" | "review" | "excluded";
  message: string | null;
  service_start: string | null;
  service_end: string | null;
  agreements: { id: number; instructor_name: string; allocation_method: "calendar_days" | "equal_months" }[];
  months: { month: string; received: string; refunded: string; net: string; paid_after_month: boolean }[];
};

export function PayoutReceiptBasis({ paymentId }: { paymentId: string }) {
  const endpoint = `payments/${paymentId}/payout-basis/`;
  const basis = useApi<PayoutBasis>(endpoint);
  const coverage = basis.isError ? undefined : basis.data;
  const [agreementId, setAgreementId] = useState("");
  const agreement = coverage?.coverage_status === "linked"
    ? coverage.agreements.find((item) => String(item.id) === agreementId)
    : undefined;
  const preview = useApi<PayoutBasis>(`${endpoint}?${new URLSearchParams({ agreement: agreementId })}`, !!agreement);

  return (
    <section className="record-section" aria-labelledby="payout-basis-heading">
      <div className="section-heading"><h2 id="payout-basis-heading">Base de repasse</h2></div>
      {basis.isPending && <Loading />}
      {basis.isError && <>
        <ErrorNotice error={basis.error} />
        <Button variant="secondary" onClick={() => void basis.refetch()}>Recarregar base de repasse</Button>
      </>}
      {coverage?.coverage_status === "review" && <Notice tone="warning">{coverage.message}</Notice>}
      {coverage?.coverage_status === "excluded" && <p>{coverage.message}</p>}
      {coverage?.coverage_status === "linked" && <>
        <dl className="details-list">
          <div><dt>Período de prestação no contrato</dt><dd>{date(coverage.service_start)} a {date(coverage.service_end)}</dd></div>
          <div><dt>Contrato de origem</dt><dd><Link to={`/matriculas/${coverage.enrollment}`}>Matrícula #{coverage.enrollment}</Link></dd></div>
        </dl>
        {coverage.agreements.length === 0 ? <Notice tone="warning">A simulação requer um acordo da modalidade com vigência para todo o período. <Link to="/acordos-repasse">Consultar acordos</Link></Notice> : <>
          <Field label="Acordo para simulação">
            <select value={agreement ? agreementId : ""} onChange={(event) => setAgreementId(event.target.value)}>
              <option value="">Selecione um acordo</option>
              {coverage.agreements.map((item) => <option key={item.id} value={item.id}>{item.instructor_name} · Acordo #{item.id}</option>)}
            </select>
          </Field>
          <p className="period-note">A simulação distribui o recebimento pela vigência do contrato. O fechamento fará a atribuição das aulas aos instrutores.</p>
        </>}
        {agreement && <>
          {preview.isPending && <Loading />}
          {preview.isError && <>
            <ErrorNotice error={preview.error} />
            <Button variant="secondary" onClick={() => void basis.refetch().then(() => preview.refetch())}>Recarregar simulação</Button>
          </>}
          {preview.data?.coverage_status === "review" && <Notice tone="warning">{preview.data.message}</Notice>}
          {preview.data?.coverage_status === "excluded" && <p>{preview.data.message}</p>}
          {!preview.isError && !!preview.data?.months.length && <>
            <p className="period-note">{agreement.allocation_method === "calendar_days" ? "Rateio por dias de serviço" : "Rateio por meses de contrato"}</p>
            <TableRegion label="Valores por mês de prestação">
              <table>
                <thead><tr><th scope="col">Mês de prestação</th><th scope="col">Recebido</th><th scope="col">Devolvido</th><th scope="col">Líquido</th></tr></thead>
                <tbody>{preview.data.months.map((row) => <tr key={row.month}>
                  <td><strong>{row.month.slice(5, 7)}/{row.month.slice(0, 4)}</strong>{row.paid_after_month && <><br /><small>Recebido após o mês</small></>}</td>
                  <td>{money(row.received)}</td><td>{money(row.refunded)}</td><td><strong>{money(row.net)}</strong></td>
                </tr>)}</tbody>
              </table>
            </TableRegion>
          </>}
        </>}
      </>}
    </section>
  );
}
