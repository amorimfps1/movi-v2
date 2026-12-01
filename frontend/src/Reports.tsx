import { useState } from "react";
import { Link } from "react-router-dom";
import { Download, ArrowUpRight, FileSpreadsheet } from "lucide-react";
import { useApi } from "./query";
import { useAuth, isAdmin } from "./auth";
import { downloadCsv } from "./api";
import { ActionForm } from "./forms";
import type { Summary, Policies } from "./types";
import {
  PageTitle,
  Loading,
  ErrorNotice,
  Notice,
  Button,
  Field,
  Badge,
  Empty,
  SectionIndex,
  TableRegion,
} from "./ui";
import { date, money, monthStart, today, label } from "./format";
export function Reports() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const [draft, setDraft] = useState({ start: monthStart(), end: today() });
  const [period, setPeriod] = useState(draft);
  const [resource, setResource] = useState("charges");
  const [exportError, setExportError] = useState<unknown>();
  const [success, setSuccess] = useState("");
  const [exporting, setExporting] = useState(false);
  const allowed = admin || user?.roles.includes("communication");
  const query = useApi<Summary>(
    `reports/summary/?start=${period.start}&end=${period.end}`,
    allowed,
  );
  if (!allowed)
    return (
      <Notice>
        Seu perfil não possui acesso aos relatórios institucionais. Consulte as
        turmas e aulas do diário autorizado.
      </Notice>
    );
  return (
    <div className="analysis-workspace">
      <PageTitle
        title="Relatórios"
        description="Consulte resultados por período e a posição atual das turmas."
      />
      <form
        className="report-period"
        onSubmit={(event) => {
          event.preventDefault();
          setPeriod({ ...draft });
          setSuccess("");
        }}
      >
        <Field label="Início do período">
          <input
            type="date"
            required
            value={draft.start}
            max={draft.end}
            onChange={(event) =>
              setDraft({ ...draft, start: event.target.value })
            }
          />
        </Field>
        <Field label="Fim do período">
          <input
            type="date"
            required
            value={draft.end}
            min={draft.start}
            onChange={(event) =>
              setDraft({ ...draft, end: event.target.value })
            }
          />
        </Field>
        <Button type="submit">Consultar período</Button>
      </form>
      <p className="report-caption" role="status">
        Período aplicado de <strong>{date(period.start)}</strong> a <strong>{date(period.end)}</strong>.
      </p>
      <SectionIndex label="Seções dos relatórios" sections={[
        ...(admin && query.data && !query.isError ? [["movimento", "Financeiro"]] as const : []),
        ["conversao", "Conversão"],
        ...(admin ? [["evasao", "Evasão"], ["ocupacao", "Ocupação"], ["frequencia", "Frequência"]] as const : []),
        ...(admin && query.data && !query.isError ? [["exportacao", "Exportação"]] as const : []),
      ]} />
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <><ErrorNotice error={query.error} /><Button variant="secondary" onClick={() => void query.refetch()}>Recarregar resumo do período</Button></>
      ) : (
        query.data && (
          <>
            {admin && (
              <div className="report-layout">
                <section className="analysis-section" id="movimento" tabIndex={-1} aria-labelledby="report-finance-title">
                  <div className="section-heading">
                    <div>
                      <h2 id="report-finance-title">Financeiro</h2>
                    </div>
                    <Link
                      className="text-link"
                      to={`/financeiro?${new URLSearchParams(period)}`}
                    >
                      Abrir cobranças <ArrowUpRight size={16} />
                    </Link>
                  </div>
                  <div className="report-financial-main">
                    <div>
                      <span>Recebido líquido no período</span>
                      <strong>{money(query.data.received)}</strong>
                      <small>Recebimentos menos devoluções no período.</small>
                      <Link
                        className="text-link"
                        to={`/recebimentos?${new URLSearchParams(period)}`}
                      >
                        Abrir recebimentos <ArrowUpRight size={16} />
                      </Link>
                    </div>
                    <dl>
                      <div><dt>Devolvido no período</dt><dd>{money(query.data.refunded ?? '0.00')}</dd></div>
                      <div>
                        <dt>Previsto</dt>
                        <dd>{money(query.data.expected)}</dd>
                      </div>
                      <div>
                        <dt>Saldo a receber</dt>
                        <dd>{money(query.data.outstanding)}</dd>
                      </div>
                      <div>
                        <dt>Saldo vencido</dt>
                        <dd className="text-warning">
                          {money(query.data.overdue)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <details className="report-definition"><summary>Como os valores são calculados</summary><p>
                    {String(
                      query.data.financial_definition ||
                        "Definição institucional pendente.",
                    )}
                  </p></details>
                  <div className="report-categories">
                    <h3>Recebido por finalidade</h3>
                    {Object.keys(query.data.categories ?? {}).length > 0 ? <TableRegion label="Recebimentos por finalidade"><table>
                      <thead>
                        <tr>
                          <th>Categoria</th>
                          <th>Valor recebido</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(
                          (query.data.categories ?? {}) as Record<
                            string,
                            string
                          >,
                        ).map(([category, value]) => (
                          <tr key={category}>
                            <td>{label(category)}</td>
                            <td>{money(value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table></TableRegion> : <p>Nenhum valor por finalidade retornado para o período.</p>}
                  </div>
                </section>
                <aside className="analysis-section current-register">
                  <div className="section-heading">
                    <h2>Base cadastral atual</h2>
                  </div>
                  <dl className="report-counts">
                    <div>
                      <dt>Alunos em acompanhamento</dt>
                      <dd>{query.data.students}</dd>
                    </div>
                    <div>
                      <dt>Matrículas regulares</dt>
                      <dd>{query.data.enrollments}</dd>
                    </div>
                    <div>
                      <dt>Turmas ativas</dt>
                      <dd>{query.data.classes}</dd>
                    </div>
                    <div>
                      <dt>Acessos pendentes</dt>
                      <dd>{query.data.pending_users}</dd>
                    </div>
                  </dl>
                  <p className="report-definition">
                    Dados atuais. Matrícula regular não garante liberação para a aula.
                  </p>
                </aside>
              </div>
            )}
            <section className="analysis-section commercial-report">
              <div className="section-heading">
                <div>
                  <h2>Leads e matrículas</h2>
                </div>
              </div>
              <div className="commercial-flow">
                <div>
                  <span>Leads no período</span>
                  <strong>{query.data.leads ?? "—"}</strong>
                </div>
                <ArrowUpRight size={24} aria-hidden="true" />
                <div>
                  <span>Convertidos em aluno</span>
                  <strong>{query.data.conversions ?? "—"}</strong>
                </div>
                <ArrowUpRight size={24} aria-hidden="true" />
                <div>
                  <span>Matrículas desses alunos</span>
                  <strong>
                    {String(query.data.converted_enrollments ?? "—")}
                  </strong>
                </div>
              </div>
              <details className="report-definition"><summary>Como os dados são calculados</summary><p>
                {String(
                  query.data.commercial_definition ||
                    "Leads criados no período; vínculo de conversão e matrículas apresentados separadamente. Não representa taxa de conversão.",
                )}
              </p></details>
            </section>
          </>
        )
      )}
      <ConversionReport start={period.start} end={period.end} />
      {admin && <AttritionReport start={period.start} end={period.end} />}
      {admin && <OccupancyReport />}
      {admin && <FrequencyReport />}
            {admin && query.data && !query.isError && (
              <section className="analysis-section export-section" id="exportacao" tabIndex={-1}>
                <div>
                  <FileSpreadsheet size={25} />
                  <div>
                    <h2>Exportar registros</h2>
                    <p>
                      CSV: cobranças por vencimento, recebimentos por pagamento e devoluções por data. Alunos são dados atuais.
                    </p>
                  </div>
                </div>
                <div className="export-controls">
                  <select
                    aria-label="Registros para exportar"
                    value={resource}
                    onChange={(event) => setResource(event.target.value)}
                  >
                    <option value="charges">Cobranças do período</option>
                    <option value="payments">Recebimentos do período</option>
                    <option value="refunds">Devoluções do período</option>
                    <option value="students">Todos os alunos</option>
                  </select>
                  <Button
                    variant="secondary"
                    disabled={exporting}
                    onClick={async () => {
                      setExporting(true);
                      setExportError(undefined);
                      try {
                        await downloadCsv(
                          resource,
                          new URLSearchParams(
                            resource === "students" ? {} : period,
                          ),
                        );
                        setSuccess(
                          "Arquivo CSV exportado com todos os registros filtrados.",
                        );
                      } catch (err) {
                        setExportError(err);
                      } finally {
                        setExporting(false);
                      }
                    }}
                  >
                    <Download size={17} />
                    {exporting ? "Exportando…" : "Exportar CSV"}
                  </Button>
                </div>
                <ErrorNotice error={exportError} />
                {success && <Notice tone="success">{success}</Notice>}
              </section>
            )}
    </div>
  );
}

function AttritionReport({ start, end }: { start: string; end: string }) {
  const query = useApi<{ start: string; end: string; active_at_start: number; early_cancellations: number; normal_completions: number; unknown_end: number; unknown_cancellation: number; percent: string | null; definition: string }>(`reports/attrition/?${new URLSearchParams({ start, end })}`);
  return <section className="analysis-section" id="evasao" tabIndex={-1}><h2>Evasão</h2>
    {query.isPending ? <Loading /> : query.error ? <><ErrorNotice error={query.error} /><Button variant="secondary" onClick={() => void query.refetch()}>Recarregar evasão</Button></> : typeof query.data?.active_at_start !== 'number' ? <Notice tone="error">Não foi possível interpretar a evasão recebida.</Notice> : query.data && <>
      <details className="report-method"><summary>Como é calculada</summary><p>{query.data.definition}</p></details>
      <dl className="report-metrics"><div><dt>Evasão</dt><dd>{query.data.percent === null ? 'Sem base definida' : `${Number(query.data.percent).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</dd></div><div><dt>Ativas no início</dt><dd>{query.data.active_at_start}</dd></div><div><dt>Cancelamentos antecipados</dt><dd>{query.data.early_cancellations}</dd></div><div><dt>Conclusões normais</dt><dd>{query.data.normal_completions}</dd></div><div><dt>Sem fim conhecido</dt><dd>{query.data.unknown_end}</dd></div><div><dt>Sem data de cancelamento</dt><dd>{query.data.unknown_cancellation}</dd></div></dl>
    </>}
  </section>;
}
function ConversionReport({ start, end }: { start: string; end: string }) {
  const query = useApi<{ start: string; end: string; leads: number; converted_people: number; converted_enrollments: number; person_percent: string | null; enrollment_percent: string | null; definition: string }>(`reports/conversion/?${new URLSearchParams({ start, end })}`);
  const percent = (value: string | null) => value === null ? 'Sem leads' : `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
  return <section className="analysis-section" id="conversao" tabIndex={-1}><h2>Conversão de leads</h2>
    {query.isPending ? <Loading /> : query.error ? <><ErrorNotice error={query.error} /><Button variant="secondary" onClick={() => void query.refetch()}>Recarregar conversão</Button></> : typeof query.data?.leads !== 'number' ? <Notice tone="error">Não foi possível interpretar a conversão recebida.</Notice> : query.data && <>
      <dl className="report-metrics"><div><dt>Leads no período</dt><dd>{query.data.leads}</dd></div><div><dt>Pessoas vinculadas</dt><dd>{query.data.converted_people} <small>{percent(query.data.person_percent)}</small></dd></div><div><dt>Leads com matrícula atribuída</dt><dd>{query.data.converted_enrollments} <small>{percent(query.data.enrollment_percent)}</small></dd></div></dl>
      <details className="report-method"><summary>Como é calculada</summary><p>{query.data.definition}</p></details>
    </>}
  </section>;
}
function FrequencyReport() {
  type Window = { present: number; absent: number; percent: string | null };
  const { user } = useAuth();
  const [configuring, setConfiguring] = useState(false);
  const query = useApi<{ on: string; definition: string; short_days: number; long_days: number; absence_threshold: number; enrollments: { enrollment: number; person: string; class_name: string; short_window: Window; long_window: Window; consecutive_absences: number; alert: boolean }[] }>('reports/frequency/');
  const percent = (value: string | null) => value === null ? 'Sem registros' : `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
  return <section className="analysis-section" id="frequencia" tabIndex={-1}><div className="report-frequency-heading"><h2>Frequência e faltas</h2>{user?.roles.includes('coordinator') && query.data && <Button variant="secondary" onClick={() => setConfiguring(true)}>Configurar indicador</Button>}</div>
    {query.isPending ? <Loading /> : query.error ? <><ErrorNotice error={query.error} /><Button variant="secondary" onClick={() => void query.refetch()}>Recarregar frequência</Button></> : !Array.isArray(query.data?.enrollments) ? <Notice tone="error">Não foi possível interpretar a frequência recebida.</Notice> : query.data && <>
      <p>Em {date(query.data.on)} · Alerta a partir de {query.data.absence_threshold} faltas consecutivas.</p>
      <details className="report-method"><summary>Como é calculada</summary><p>{query.data.definition}</p></details>
      {!query.data.enrollments.length ? <p>Nenhuma matrícula regular vigente.</p> : <TableRegion label="Frequência por matrícula"><table><thead><tr><th>Aluno</th><th>Turma</th><th>{query.data.short_days} dias</th><th>{query.data.long_days} dias</th><th>Faltas consecutivas</th></tr></thead><tbody>
        {query.data.enrollments.map((row) => <tr key={row.enrollment}><td><Link to={`/matriculas/${row.enrollment}`}>{row.person}</Link></td><td>{row.class_name}</td><td>{percent(row.short_window.percent)}</td><td>{percent(row.long_window.percent)}</td><td>{row.consecutive_absences}{row.alert ? ' · Atenção' : ''}</td></tr>)}
      </tbody></table></TableRegion>}
    </>}
    {configuring && query.data && <ActionForm title="Configurar frequência" endpoint="reports/frequency-policy/" fields={[
      { key: 'short_days', label: 'Janela menor em dias', type: 'number', min: 1, max: 3650, required: true, default: query.data.short_days },
      { key: 'long_days', label: 'Janela maior em dias', type: 'number', min: 1, max: 3650, required: true, default: query.data.long_days },
      { key: 'absence_threshold', label: 'Faltas consecutivas para alerta', type: 'number', min: 1, max: 100, required: true, default: query.data.absence_threshold },
      { key: 'reason', label: 'Motivo da alteração', type: 'textarea', required: true, wide: true },
    ]} transform={(values) => ({ ...values, short_days: Number(values.short_days), long_days: Number(values.long_days), absence_threshold: Number(values.absence_threshold) })} onClose={() => setConfiguring(false)} />}
  </section>;
}
function OccupancyReport() {
  const query = useApi<{ on: string; definition: string; classes: { class_group: number; name: string; capacity: number; regular: number; experimental: number; waiting: number; percent: string }[] }>('reports/occupancy/');
  return <section className="analysis-section" id="ocupacao" tabIndex={-1}>
    <h2>Ocupação das turmas</h2>
    {query.isPending ? <Loading /> : query.error ? <><ErrorNotice error={query.error} /><Button variant="secondary" onClick={() => void query.refetch()}>Recarregar ocupação</Button></> : !Array.isArray(query.data?.classes) ? <Notice tone="error">Não foi possível interpretar a ocupação recebida.</Notice> : query.data && <>
      <p>Posição em {date(query.data.on)}.</p>
      <details className="report-method"><summary>Como é calculada</summary><p>{query.data.definition}</p></details>
      {!query.data.classes.length ? <p>Nenhuma turma ativa.</p> : <TableRegion label="Ocupação por turma"><table><thead><tr><th>Turma</th><th>Matrículas</th><th>Capacidade</th><th>Ocupação</th><th>Experimentais</th><th>Espera</th></tr></thead><tbody>
        {query.data.classes.map((group) => {
          const percent = Number(group.percent);
          return <tr key={group.class_group}><td><Link to={`/turmas/${group.class_group}`}>{group.name}</Link></td><td>{group.regular}</td><td>{group.capacity}</td>
            <td>{group.percent != null && Number.isFinite(percent) ? <span className="occupancy-value">
              <meter aria-hidden="true" max={100} value={percent} />
              <span>{percent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>
            </span> : "Sem base definida"}</td>
            <td>{group.experimental}</td><td>{group.waiting}</td></tr>;
        })}
      </tbody></table></TableRegion>}
    </>}
  </section>;
}
export function PoliciesPage() {
  const query = useApi<Policies>("policies/");
  const [search, setSearch] = useState("");
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorNotice error={query.error} />;
  if (!query.data) return null;
  const data = query.data;
  const filtered = data.pending.filter((policy) =>
    `${policy.id} ${policy.title} ${policy.impact}`
      .toLocaleLowerCase("pt-BR")
      .includes(search.toLocaleLowerCase("pt-BR")),
  );
  return (
    <>
      <PageTitle
        eyebrow="REGRAS INSTITUCIONAIS"
        title="Decisões que orientam o MOVI+"
        description="Acompanhe as regras aprovadas e o andamento de sua implementação."
      />
      <Notice tone="warning">
        As propostas DN-001 a DN-022 foram aprovadas. Algumas funcionalidades ainda precisam ser implementadas ou homologadas.
      </Notice>
      <section className="sheet">
        <div className="policy-toolbar">
          <Field label="Pesquisar decisão">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Código, assunto ou impacto…"
            />
          </Field>
          <div>
            <strong>{data.pending.length}</strong>
            <small>decisões registradas</small>
          </div>
        </div>
        {!filtered.length ? (
          <Empty
            title="Nenhuma decisão encontrada"
            description="Ajuste o termo de pesquisa."
          />
        ) : (
          <div className="policy-list">
            {filtered.map((policy) => (
              <article key={policy.id}>
                <Badge value="neutral">
                  {policy.id}
                </Badge>
                <div>
                  <h3>{policy.title}</h3>
                  <p>{policy.impact}</p>
                </div>
                <span className="policy-status">
                  Em acompanhamento
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="period-note">
        Fuso operacional: {data.timezone}.{" "}
        {data.demo ? "Ambiente de demonstração isolado." : ""}
      </p>
    </>
  );
}
