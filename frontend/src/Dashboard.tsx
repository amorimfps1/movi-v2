import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  UserRound,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useAuth, isAdmin } from "./auth";
import { useApi } from "./query";
import { api } from "./api";
import type { Summary, Page, RecordData } from "./types";
import { date, money, today, monthStart } from "./format";
import { PageTitle, Loading, ErrorNotice, Empty, Badge, Notice, Button } from "./ui";

export function Dashboard() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const instructor = !!user?.roles.includes("instructor");
  const communication = !!user?.roles.includes("communication");
  const canSeeAgenda = admin || instructor;
  const canSeeSummary = admin || communication;
  const day = today();
  const month = monthStart();
  const summary = useApi<Summary>(`reports/summary/?start=${month}&end=${day}`, canSeeSummary);
  const lessons = useApi<Page<RecordData>>(`lessons/?date=${day}&ordering=date`, canSeeAgenda);
  const fullDate = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const entries = lessons.data?.results ?? [];
  const groupIds = [...new Set(entries
    .filter((lesson) => lesson.class_group && !lesson.replacement_start && (admin || !lesson.assigned_instructor))
    .map((lesson) => lesson.class_group))];
  const schedules = useQueries({
    queries: groupIds.map((id) => ({
      queryKey: [`classes/${id}/`],
      queryFn: () => api<RecordData>(`classes/${id}/`),
      retry: false,
    })),
  });
  const agenda = entries.map((lesson) => {
    const schedule = schedules[groupIds.indexOf(lesson.class_group)];
    const start = String(lesson.replacement_start || schedule?.data?.start_time || "").slice(0, 5);
    return { lesson, start, pending: schedule?.isPending };
  }).sort((a, b) => (a.start || "99:99").localeCompare(b.start || "99:99"));

  return (
    <div className="dashboard">
      <PageTitle title="Visão geral" description={`Olá, ${user?.first_name || "equipe"}.`} />
      <div className="dashboard-grid">
        {canSeeAgenda ? (
          <section className="agenda" aria-labelledby="agenda-title">
            <header className="agenda-header">
              <div>
                <p className="agenda-date"><CalendarDays size={18} aria-hidden="true" /> <time dateTime={day}>{fullDate}</time></p>
                <h2 id="agenda-title">Agenda de hoje</h2>
              </div>
              <Link className="button button--secondary" to={`/aulas?date=${day}`}>
                Aulas de hoje <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </header>
            {lessons.isPending ? <Loading /> : lessons.error ? (
              <div className="agenda-state">
                <ErrorNotice error={lessons.error} />
                <Button variant="secondary" onClick={() => void lessons.refetch()}>Tentar novamente</Button>
              </div>
            ) : agenda.length ? (
              <>
                <ol className="daily-lessons" role="list">
                  {agenda.map(({ lesson, start, pending }) => (
                    <li key={lesson.id}>
                      <Link className="daily-lesson" to={`/aulas/${lesson.id}`}>
                        <span className="lesson-clock">
                          {start && <time dateTime={start}>{start}</time>}
                          <small>{start ? lesson.replacement_start ? "Reposição" : "Da turma" : pending ? "Consultando horário" : "Horário indisponível"}</small>
                        </span>
                        <div>
                          <h3>{String(lesson.class_name || `Turma #${lesson.class_group}`)}</h3>
                          <p>{String(lesson.instructor_name || "Responsável da turma")}</p>
                        </div>
                        <Badge value={lesson.status} />
                        <ArrowRight size={17} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ol>
                {lessons.data && lessons.data.count > agenda.length && (
                  <p className="agenda-state">Exibindo {agenda.length} de {lessons.data.count} aulas. <Link to={`/aulas?date=${day}`}>Consultar a lista completa</Link></p>
                )}
              </>
            ) : (
              <Empty title="Nenhuma aula hoje" description="Horários em São Paulo."
                action={<Link className="text-link" to="/aulas">{admin ? "Consultar todas as aulas" : "Consultar meu diário"} <ArrowRight size={17} aria-hidden="true" /></Link>}
              />
            )}
            {instructor && !admin && (
              <div className="agenda-state"><Notice>Seu diário mostra somente turmas e aulas autorizadas para o seu vínculo profissional.</Notice></div>
            )}
          </section>
        ) : (
          <section className="agenda commercial-desk" aria-labelledby="commercial-title">
            <header className="agenda-header">
              <div>
                <p className="agenda-date"><CalendarDays size={18} aria-hidden="true" /> <time dateTime={day}>{fullDate}</time></p>
                <h2 id="commercial-title">Acompanhamento de leads</h2>
              </div>
            </header>
            <p>Consulte os contatos autorizados e acompanhe as conversões em aluno e em matrícula.</p>
            <Link className="button button--primary" to="/interessados">Consultar leads <ArrowRight size={17} aria-hidden="true" /></Link>
          </section>
        )}
        <aside className="operational-column" aria-label="Ações do painel">
          {admin && (
            <section>
              <h2>Pendências</h2>
              {user?.roles.includes("coordinator") && (
                <Link to="/acessos?access_status=pending" className="pending-link">
                  <UsersRound size={19} aria-hidden="true" />
                  <div>
                    <strong>Solicitações de acesso</strong>
                    <p>{summary.data ? `${summary.data.pending_users} aguardando aprovação` : "Revisar solicitações"}</p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              <Link to={`/financeiro?status=overdue&start=${month}&end=${day}`} className="pending-link">
                <Wallet size={19} aria-hidden="true" />
                <div>
                  <strong>Cobranças vencidas</strong>
                  <p>{summary.data ? `${money(summary.data.overdue)} no período` : "Conferir saldo vencido"}</p>
                </div>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </section>
          )}
          <section className="dashboard-shortcuts">
            <h2>Acesso rápido</h2>
            {admin && <Link to="/pessoas"><UserRound size={18} aria-hidden="true" /> Pessoas e cadastros <ArrowRight size={16} aria-hidden="true" /></Link>}
            {canSeeAgenda && <Link to="/turmas"><ClipboardList size={18} aria-hidden="true" /> {admin ? "Consultar turmas" : "Minhas turmas"} <ArrowRight size={16} aria-hidden="true" /></Link>}
            {canSeeSummary && <Link to="/relatorios"><ClipboardList size={18} aria-hidden="true" /> Relatórios <ArrowRight size={16} aria-hidden="true" /></Link>}
            <Link to="/politicas"><ClipboardList size={18} aria-hidden="true" /> Regras e decisões <ArrowRight size={16} aria-hidden="true" /></Link>
          </section>
        </aside>
      </div>
      {canSeeSummary && (
        <section className="dashboard-summary" aria-labelledby="dashboard-summary-title">
          <header>
            <h2 id="dashboard-summary-title">Indicadores</h2>
            <p className="period-note">Período consultado de {date(month)} a {date(day)}. A base cadastral reflete a situação atual.</p>
          </header>
          {summary.isPending ? <Loading /> : summary.error ? (
            <><ErrorNotice error={summary.error} /><Button variant="secondary" onClick={() => void summary.refetch()}>Recarregar indicadores</Button></>
          ) : summary.data && (
            <>
              <dl className="dashboard-metrics">
                <div><dt>{admin ? "Alunos em acompanhamento" : "Leads no período"}</dt><dd>{admin ? summary.data.students : summary.data.leads}</dd></div>
                <div><dt>{admin ? "Matrículas regulares" : "Conversões em aluno"}</dt><dd>{admin ? summary.data.enrollments : summary.data.conversions}</dd></div>
                {admin ? (
                  <div><dt>Recebido líquido no período</dt><dd>{money(summary.data.received)}</dd></div>
                ) : (
                  <div><dt>Conversões em matrícula</dt><dd>{String(summary.data.converted_enrollments ?? "—")}</dd></div>
                )}
              </dl>
              {admin && typeof summary.data.financial_definition === "string" && <p className="period-note">{summary.data.financial_definition}</p>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
