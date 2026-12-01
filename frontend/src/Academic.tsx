import { useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  RefreshCw,
  Pencil,
  ClipboardCheck,
  CalendarDays,
} from "lucide-react";
import type { RecordData } from "./types";
import { useAuth, isAdmin } from "./auth";
import { Trials } from "./Trials";
import { useApi } from "./query";
import { post } from "./api";
import { ResourceList } from "./resources";
import { lessonSpec, classSpec } from "./schema";
import { RecordForm, ActionForm } from "./forms";
import {
  PageTitle,
  Loading,
  ErrorNotice,
  Button,
  Notice,
  Badge,
  Empty,
  Confirm,
  TableRegion,
} from "./ui";
import { date, today, timestamp } from "./format";
import { RecordDetail } from "./RecordDetail";
type Roster = {
  lesson: number;
  version: string;
  participants: { enrollment: number; student_name: string }[];
  excluded: { enrollment: number; student_name?: string; reason: string; decisions: string[] }[];
  decisions: string[];
};
type RecordedAttendance = {
  lesson: number;
  status: string;
  marks: {
    enrollment: number;
    student_name: string;
    present: boolean;
    created_at: string;
  }[];
  definition: string;
};
export function AcademicList({ classes = false }: { classes?: boolean }) {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const [params] = useSearchParams();
  const day = today();
  const selectedDay = params.get("date");
  const todayParams = new URLSearchParams(params);
  todayParams.delete("page");
  todayParams.set("date", day);
  const allDays = new URLSearchParams(todayParams);
  allDays.delete("date");
  return (
    <ResourceList
      key={classes ? "classes" : "lessons"}
      eyebrow={admin ? undefined : "SEU DIÁRIO"}
      spec={{
        ...(classes ? classSpec : lessonSpec),
        description: classes ? classSpec.description : "Consulte os encontros por data e acesse a chamada de cada aula.",
        readOnly: !admin,
        ...(!admin
          ? {
              description: classes
                ? "Consulte as turmas e os encontros sob sua responsabilidade."
                : "Consulte as aulas e a chamada no seu diário autorizado.",
            }
          : {}),
      }}
      beforeList={
        <>
        {!classes && (
          <nav className="section-tabs" aria-label="Recortes da agenda">
            <Link to={`/aulas?${todayParams}`} className={`section-tab${selectedDay === day ? " section-tab--active" : ""}`} aria-current={selectedDay === day ? "page" : undefined}>Aulas de hoje</Link>
            <Link to={`/aulas?${allDays}`} className={`section-tab${!selectedDay ? " section-tab--active" : ""}`} aria-current={!selectedDay ? "page" : undefined}>Todas as datas</Link>
          </nav>
        )}
        {!admin && (
          <Notice>
            Este diário contém somente turmas e aulas autorizadas para o seu
            vínculo profissional. Alterações de oferta e substituição cabem à
            equipe administrativa.
          </Notice>
        )}
        </>
      }
    />
  );
}
export function ClassDetail() {
  const { user } = useAuth();
  return <RecordDetail spec={{ ...classSpec, readOnly: !isAdmin(user) }} />;
}
export function LessonDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const admin = isAdmin(user);
  const query = useApi<RecordData>(`lessons/${id}/`);
  const group = useApi<RecordData>(`classes/${query.data?.class_group}/`,
    !!query.data?.class_group && !query.data.replacement_start && (admin || !query.data.assigned_instructor));
  const roster = useApi<Roster>(
    `lessons/${id}/roster/`,
    query.data?.status === "scheduled",
  );
  const attendance = useApi<RecordedAttendance>(
    `lessons/${id}/attendance/`,
    query.data?.status === "completed",
  );
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const [editing, setEditing] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState("");
  const [correction, setCorrection] = useState<{enrollment: number; present: boolean} | null>(null);
  const client = useQueryClient();
  if (query.isPending) return <Loading />;
  if (query.error) return <>
    <Link className="back-link" to="/aulas"><ChevronLeft size={16} />Aulas e chamada</Link>
    <ErrorNotice error={query.error} />
    <Button variant="secondary" onClick={() => void query.refetch()}>Tentar carregar aula novamente</Button>
  </>;
  if (!query.data) return null;
  const lesson = query.data;
  const start = lesson.replacement_start || group.data?.start_time;
  const end = lesson.replacement_end || group.data?.end_time;
  const blocked = !!roster.data?.decisions.includes('DN-014');
  const complete =
    !!roster.data &&
    roster.data.participants.every(
      (participant) => typeof marks[participant.enrollment] === "boolean",
    );
  const canSubmit =
    lesson.status === "scheduled" &&
    !blocked &&
    lesson.date === today() &&
    complete;
  async function refresh() {
    setMarks({});
    setSuccess("");
    if (lesson.status === "scheduled") await roster.refetch();
    if (lesson.status === "completed") await attendance.refetch();
    await query.refetch();
  }
  return (
    <div className="lesson-workspace">
      <Link className="back-link" to="/aulas">
        <ChevronLeft size={16} />
        Aulas e chamada
      </Link>
      <PageTitle
        eyebrow={`DIÁRIO · AULA #${id}`}
        title={String(lesson.class_name)}
        status={<Badge value={lesson.status} />}
        actions={admin && <>
          {lesson.status !== "completed" && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={17} />
              Editar aula / substituição
            </Button>
          )}
          <Button variant="secondary" onClick={() => setReplacing(true)}>Agendar reposição</Button>
        </>}
      />
      {success && <Notice tone="success">{success}</Notice>}
      {replacing && <RecordForm title="Agendar reposição" endpoint={`lessons/${id}/replacement/`} fields={[
        { key: 'date', label: 'Data da reposição', type: 'date', required: true, default: today() },
        { key: 'start_time', label: 'Início', type: 'time', required: true },
        { key: 'end_time', label: 'Fim', type: 'time', required: true },
        { key: 'instructor', label: 'Instrutor', type: 'select', lookup: 'instructors/', required: true },
        { key: 'reason', label: 'Justificativa', type: 'textarea', required: true, wide: true },
      ]} onClose={() => setReplacing(false)} onSaved={(row) => setSuccess(`Reposição agendada como aula #${row.id}.`)} />}
      {!!lesson.replacement_for && <Notice>Reposição da <Link to={`/aulas/${lesson.replacement_for}`}>aula #{String(lesson.replacement_for)}</Link> · {String(lesson.replacement_start)}–{String(lesson.replacement_end)}. Motivo: {String(lesson.replacement_reason)}</Notice>}
      <section className="lesson-heading" aria-label="Dados do encontro">
        <div>
          <CalendarDays size={22} />
          <span>
            <small>Data do encontro</small>
            <strong>{date(lesson.date)}</strong>
          </span>
        </div>
        <div>
          <small>Responsável</small>
          <strong>{String(lesson.instructor_name)}</strong>
        </div>
        {!!start && <div><small>{lesson.replacement_start ? "Horário da reposição" : "Horário da turma"}</small><strong>{String(start).slice(0, 5)}{end ? `–${String(end).slice(0, 5)}` : ""}</strong></div>}
      </section>
      {lesson.status === "completed" && (
        <Notice tone="success">
          Aula realizada. Correções preservam as marcações originais na auditoria.
        </Notice>
      )}
      {lesson.status === "cancelled" && (
        <Notice tone="warning">
          Aula cancelada. A chamada está indisponível e a reabertura depende de
          DN-015.
        </Notice>
      )}
      <section className="roster-sheet" aria-labelledby="roster-title">
        <div className="section-heading">
          <div>
            <h2 id="roster-title">
              {lesson.status === "completed"
                ? "Frequência registrada"
                : lesson.status === "scheduled" ? "Alunos elegíveis para a chamada" : "Chamada"}
            </h2>
          </div>
          <Button
            variant="secondary"
            onClick={() => void refresh()}
            disabled={roster.isFetching || attendance.isFetching}
          >
            <RefreshCw size={17} />
            Atualizar diário
          </Button>
        </div>
        {lesson.status === "completed" ? (
          attendance.isPending ? (
            <Loading />
          ) : attendance.error ? (
            <div className="section-pad">
              <ErrorNotice error={attendance.error} />
            </div>
          ) : (
            attendance.data && (
              <>
                <div className="section-pad">
                  <Notice>{attendance.data.definition}</Notice>
                </div>
                {attendance.data.marks.length ? (
                  <TableRegion label="Frequência registrada nesta aula">
                    <table>
                      <thead>
                        <tr>
                          <th>Aluno</th>
                          <th>Frequência</th>
                          <th>Registrada em</th>
                          <th>Correção</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendance.data.marks.map((mark) => (
                          <tr key={mark.enrollment}>
                            <td>
                              <strong>{mark.student_name}</strong>
                              <small>Matrícula #{mark.enrollment}</small>
                            </td>
                            <td>
                              <Badge
                                value={mark.present ? "regular" : "neutral"}
                              >
                                {mark.present ? "Presente" : "Ausente"}
                              </Badge>
                            </td>
                            <td>{timestamp(mark.created_at)}</td>
                            <td><Button variant="secondary" onClick={() => setCorrection({enrollment: mark.enrollment, present: !mark.present})}>Corrigir para {mark.present ? 'ausente' : 'presente'}</Button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableRegion>
                ) : (
                  <Empty
                    title="Sem marcações disponíveis"
                    description="Consulte a equipe responsável para conferir o histórico desta aula."
                  />
                )}
                <p className="report-definition">
                  Registros preservados da conclusão da aula. Indicadores
                  agregados de frequência e alertas aguardam DN-018. Correções ficam na auditoria.
                </p>
              </>
            )
          )
        ) : lesson.status !== "scheduled" ? (
          <Empty
            title="Chamada indisponível"
          />
        ) : roster.isPending ? (
          <Loading />
        ) : roster.error ? (
          <div className="section-pad">
            <ErrorNotice error={roster.error} />
          </div>
        ) : (
          roster.data && (
            <>
              <div className="section-pad">
                {blocked && (
                  <Notice tone="warning">
                    <strong>
                      Chamada indisponível: decisões institucionais pendentes.
                    </strong>
                    <br />A lista e a elegibilidade dependem de definições
                    aprovadas. Decisões: {roster.data.decisions.join(", ")}. Não
                    há confirmação de participação enquanto essas condições não
                    forem resolvidas.
                  </Notice>
                )}
                {lesson.date !== today() && lesson.status === "scheduled" && (
                  <Notice tone="warning">
                    Chamada fora da data atual depende de política institucional
                    específica. DN-014.
                  </Notice>
                )}
                {!!lesson.notes && (
                  <p className="lesson-notes">{String(lesson.notes)}</p>
                )}
              </div>
              {!roster.data.participants.length ? (
                <><Empty
                  title="Nenhum aluno elegível nesta lista"
                  description="Confira os vínculos bloqueados antes de concluir sem presenças."
                /><Button disabled={!canSubmit} onClick={() => setConfirming(true)}>Concluir sem presenças</Button></>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (canSubmit) setConfirming(true);
                  }}
                >
                  <TableRegion label="Alunos aptos a participar e marcação de frequência">
                    <table>
                      <thead>
                        <tr>
                          <th>Aluno</th>
                          <th>Marcação de frequência</th>
                        </tr>
                      </thead>
                      <tbody>
                        {roster.data.participants.map((participant) => (
                          <tr key={participant.enrollment}>
                            <td>
                              <strong>{participant.student_name}</strong>
                              <small>Matrícula #{participant.enrollment}</small>
                            </td>
                            <td>
                              <fieldset
                                className="attendance-options"
                                disabled={
                                  blocked || lesson.status !== "scheduled"
                                }
                              >
                                <legend className="sr-only">
                                  Frequência de {participant.student_name}
                                </legend>
                                <label>
                                  <input
                                    type="radio"
                                    name={`presence-${participant.enrollment}`}
                                    value="present"
                                    required
                                    checked={
                                      marks[participant.enrollment] === true
                                    }
                                    onChange={() =>
                                      setMarks({
                                        ...marks,
                                        [participant.enrollment]: true,
                                      })
                                    }
                                  />
                                  Presente
                                </label>
                                <label>
                                  <input
                                    type="radio"
                                    name={`presence-${participant.enrollment}`}
                                    value="absent"
                                    required
                                    checked={
                                      marks[participant.enrollment] === false
                                    }
                                    onChange={() =>
                                      setMarks({
                                        ...marks,
                                        [participant.enrollment]: false,
                                      })
                                    }
                                  />
                                  Ausente
                                </label>
                              </fieldset>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableRegion>
                  <div className="roster-submit">
                    <p>
                      Uma marcação por matrícula.
                      <br />
                      <small>
                        A autorização e a lista são verificadas novamente na
                        confirmação.
                      </small>
                    </p>
                    <Button type="submit" disabled={!canSubmit}>
                      <ClipboardCheck size={18} />
                      Concluir chamada e aula
                    </Button>
                  </div>
                </form>
              )}
              {roster.data.excluded.length > 0 && (
                <details className="excluded-list">
                  <summary>
                    {roster.data.excluded.length} vínculo
                    {roster.data.excluded.length === 1 ? "" : "s"} fora da
                    chamada
                  </summary>
                  <ul>
                    {roster.data.excluded.map((item, index) => (
                      <li key={item.enrollment}>
                        <strong>
                          {item.student_name || (admin
                            ? `Matrícula #${item.enrollment}`
                            : `Vínculo indisponível ${index + 1}`)}
                        </strong>
                        <p>{item.reason}</p>
                        {item.decisions.length > 0 && (
                          <small>{item.decisions.join(", ")}</small>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          )
        )}
      </section>
      <Trials lessonId={id!} lessonStatus={String(lesson.status)} admin={admin} />
      {editing && (
        <RecordForm
          title="Editar aula e atribuição"
          endpoint="lessons/"
          fields={lessonSpec.fields}
          record={lesson}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setMarks({});
            setSuccess(
              "Aula atualizada. Confira a lista antes de registrar frequência.",
            );
          }}
        />
      )}
      {correction && <ActionForm title="Corrigir frequência" endpoint={`lessons/${id}/correct_attendance/`}
        fields={[{key: 'reason', label: 'Motivo da correção', type: 'textarea', required: true}]}
        transform={values => ({...values, marks: [correction]})}
        onClose={() => setCorrection(null)} onSaved={() => setSuccess('Correção registrada com auditoria.')} />}
      {confirming && roster.data && (
        <Confirm
          title="Concluir chamada e aula?"
          description={`Serão registradas ${roster.data.participants.length} marcações. ${Object.values(marks).filter(Boolean).length} presenças e ${Object.values(marks).filter((value) => !value).length} ausências. A aula será concluída junto com a chamada.`}
          confirm="Confirmar chamada"
          onClose={() => setConfirming(false)}
          action={async () => {
            await post(`lessons/${id}/attendance/`, {
              version: roster.data!.version,
              marks: roster.data!.participants.map((participant) => ({
                enrollment: participant.enrollment,
                present: marks[participant.enrollment],
              })),
            });
            await client.invalidateQueries();
            setSuccess("Chamada e aula concluídas juntas com sucesso.");
          }}
        />
      )}
    </div>
  );
}
