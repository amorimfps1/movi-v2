import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Pencil, ChevronLeft, ArrowUpRight, UserRoundPlus } from "lucide-react";
import { useQueries, useQueryClient, useQuery } from "@tanstack/react-query";
import { useApi } from "./query";
import type { ResourceSpec } from "./schema";
import type { RecordData, Page } from "./types";
import { optionsFor, post } from "./api";
import { RecordForm } from "./forms";
import {
  Button,
  PageTitle,
  Loading,
  ErrorNotice,
  Notice,
  Modal,
  Field,
  Journey,
  Badge,
  Empty,
  Pagination,
  SectionIndex,
} from "./ui";
import { date, money, label } from "./format";
import { useAuth, isAdmin } from "./auth";
import { EcoWorkActions } from "./EcoWorkActions";
import { PersonOverview } from "./PersonOverview";
import { WaitingList } from "./WaitingList";
import { ContactPreferences } from "./ContactPreferences";
export function RecordDetail({ spec }: { spec: ResourceSpec }) {
  const { id } = useParams();
  return <RecordDetails key={`${spec.endpoint}${id}`} spec={spec} id={id!} />;
}
function RecordDetails({ spec, id }: { spec: ResourceSpec; id: string }) {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const [lessonPage, setLessonPage] = useState(1);
  const query = useApi<RecordData>(`${spec.endpoint}${id}/`);
  const [editing, setEditing] = useState(false);
  const [converting, setConverting] = useState(false);
  const [success, setSuccess] = useState("");
  const paths = [
    ...new Set(
      spec.fields
        .map((field) => field.lookup)
        .filter((value): value is string => !!value),
    ),
  ];
  const lookups = useQueries({
    queries: (admin ? paths : []).map((path) => ({
      queryKey: ["options", path],
      queryFn: () => optionsFor(path),
      retry: false,
    })),
  });
  const classes = useApi<Page<RecordData>>(
    `lessons/?class_group=${id}&page=${lessonPage}&page_size=25`,
    spec.endpoint === "classes/",
  );
  if (query.isPending) return <Loading />;
  if (query.error) return <>
    <Link className="back-link" to={`/${spec.slug}`}><ChevronLeft size={16} />{spec.title}</Link>
    <ErrorNotice error={query.error} />
    <Button variant="secondary" onClick={() => void query.refetch()}>Tentar carregar ficha novamente</Button>
  </>;
  if (!query.data) return null;
  const row = query.data;
  const isClass = spec.endpoint === "classes/";
  const isLead = spec.endpoint === "leads/";
  const isPerson = spec.endpoint === "people/";
  const hasContacts = admin && (isPerson || isLead);
  const sections: [string, string][] = [["cadastro", "Cadastro"]];
  if (isClass) sections.unshift(["encontros", "Encontros"]);
  if (isPerson) sections.push(["vinculos", "Vínculos e financeiro"]);
  if (isLead && row.trial_info) sections.push(["experimental", "Experimental"]);
  if (isLead && admin) sections.push(["conversao", "Conversão"]);
  if (isClass && admin) sections.push(["espera", "Lista de espera"]);
  if (hasContacts) sections.push(["preferencias", "Preferências de contato"]);
  const show = (key: string) => {
    const field = spec.fields.find((item) => item.key === key)!;
    const value = row[key];
    if (key === "modality" && row.modality_name)
      return String(row.modality_name);
    if (key === "instructor" && row.instructor_name)
      return String(row.instructor_name);
    if (value === null || value === undefined || value === "")
      return "Não informado";
    if (field.type === "date") return date(value);
    if (field.type === "time") return String(value).slice(0, 5);
    if (field.type === "decimal") return money(value);
    if (field.type === "check") return value ? "Sim" : "Não";
    if (field.lookup || field.options) {
      const options =
        field.options ??
        (lookups[paths.indexOf(field.lookup ?? "")]?.data ?? []).map(
          (item) => ({
            value: Number(item.id),
            label: field.optionLabel?.(item) ?? String(item.name || item.email),
          }),
        );
      const values = Array.isArray(value) ? value : [value];
      return (
        values
          .map(
            (item) =>
              options.find((option) => String(option.value) === String(item))
                ?.label || `#${item}`,
          )
          .join(", ") || "Nenhuma seleção"
      );
    }
    return label(value);
  };
  const registration = (
        <section className="record-section" id="cadastro" tabIndex={-1}>
          <div className="section-heading">
            <h2>Informações do cadastro</h2>
          </div>
          <dl className="details-list">
            {spec.endpoint === "people/" && !!row.has_guardianships && <div><dt>Categoria</dt><dd>Responsável</dd></div>}
            {spec.fields.map((field) => (
              <div key={field.key}>
                <dt>{field.label.replace(" (R$)", "")}</dt>
                <dd
                  className={field.type === "textarea" ? "preserve-lines" : ""}
                >
                  {show(field.key)}
                </dd>
              </div>
            ))}
          </dl>
          {lookups.some((item) => item.error) && (
            <div className="section-pad">
              <ErrorNotice error={lookups.find((item) => item.error)?.error} />
            </div>
          )}
        </section>
  );
  return (
    <div className="record-page">
      <Link className="back-link" to={`/${spec.slug}`}>
        <ChevronLeft size={16} />
        {spec.title}
      </Link>
      <PageTitle
        eyebrow={`FICHA · #${id}`}
        title={String(row.name || row.student_name || spec.title)}
        description={isClass ? String(row.modality_name || "") : undefined}
        status={"active" in row
          ? <Badge value={row.active ? "regular" : "cancelled"}>{row.active ? "Ativo" : "Inativo"}</Badge>
          : isLead ? <Badge value={row.status} /> : undefined}
        actions={
          !spec.readOnly &&
          spec.editable !== false && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={17} />
              Editar {spec.singular}
            </Button>
          )
        }
      />
      {success && <Notice tone="success">{success}</Notice>}
      {isLead && admin && <Journey step={row.student ? 1 : 0} />}
      <div className="record-layout">
        {sections.length > 1 && <SectionIndex sections={sections} />}
        <div className="record-content">
          {!isClass && registration}
          {isPerson && <div id="vinculos" className="record-section" tabIndex={-1}><PersonOverview id={id} /></div>}
          <EcoWorkActions endpoint={spec.endpoint} row={row} />
          {isLead && !!row.trial_info && (() => {
            const trial = row.trial_info as { lesson: number; class_name: string; date: string; status: string };
            return <section className="record-section" id="experimental" tabIndex={-1}>
              <div className="section-heading"><h2>Aula experimental</h2></div>
              <dl className="details-list">
                <div><dt>Turma</dt><dd>{admin ? <Link to={`/aulas/${trial.lesson}`}>{trial.class_name}</Link> : trial.class_name}</dd></div>
                <div><dt>Data</dt><dd>{date(trial.date)}</dd></div>
                <div><dt>Situação</dt><dd>{{ scheduled: 'Agendada', completed: 'Realizada', cancelled: 'Cancelada' }[trial.status] || trial.status}</dd></div>
              </dl>
            </section>;
          })()}
          {isLead && admin && (
            <section className="record-section" id="conversao" tabIndex={-1}>
              <div className="section-heading">
                <h2>Conversão em aluno</h2>
              </div>
              {row.student ? (
                <div className="section-pad">
                  <Notice tone="success">
                    Lead vinculado a um aluno. A matrícula e a participação
                    continuam etapas distintas.
                  </Notice>
                  <Link
                    className="button button--primary"
                    to={`/alunos/${row.student}`}
                  >
                    Abrir cadastro do aluno <ArrowUpRight size={17} />
                  </Link>
                </div>
              ) : (
                <div className="section-pad">
                  <p>A conversão identifica um aluno existente ou cria seu cadastro. Matrícula e participação são etapas posteriores.</p>
                  <Button onClick={() => setConverting(true)}><UserRoundPlus size={18} />Converter em aluno</Button>
                </div>
              )}
            </section>
          )}
          {isClass && (
            <section className="record-section class-encounters" id="encontros" tabIndex={-1} aria-label="Encontros desta turma">
              <div className="section-heading">
                <h2>Encontros desta turma</h2>
                <Link className="text-link" to={`/aulas?class_group=${id}`}>
                  Consultar agenda <ArrowUpRight size={17} />
                </Link>
              </div>
              {classes.isPending ? (
                <Loading />
              ) : classes.error ? (
                <div className="section-pad">
                  <ErrorNotice error={classes.error} />
                  <Button
                    variant="secondary"
                    onClick={() => void classes.refetch()}
                  >
                    Tentar carregar aulas novamente
                  </Button>
                  {lessonPage > 1 && (
                    <Button variant="ghost" onClick={() => setLessonPage(1)}>
                      Voltar à primeira página
                    </Button>
                  )}
                </div>
              ) : !classes.data?.results.length ? (
                <Empty
                  title="O próximo encontro começa aqui"
                  description="Agende as aulas na rotina de aulas e chamada."
                />
              ) : (
                <div className="enrollment-list">
                  {classes.data.results.map((lesson) => (
                    <Link
                      className="enrollment-item"
                      key={lesson.id}
                      to={`/aulas/${lesson.id}`}
                    >
                      <div>
                        <h3>{date(lesson.date)}</h3>
                        <p>{String(lesson.instructor_name)}</p>
                      </div>
                      <Badge value={lesson.status} />
                    </Link>
                  ))}
                </div>
              )}
              {!classes.isPending &&
                !classes.error &&
                classes.data &&
                (classes.data.count > 25 || lessonPage > 1) && (
                  <Pagination
                    page={lessonPage}
                    count={classes.data.count}
                    onChange={setLessonPage}
                  />
                )}
              <div className="section-pad">
                <Notice tone="warning">
                  Capacidade, conflitos de sala e de instrutor seguem políticas
                  institucionais ainda pendentes. DN-012.
                </Notice>
              </div>
            </section>
          )}
          {isClass && registration}
          {spec.endpoint === "modalities/" && (
            <section className="operation-note">
              <p className="eyebrow">DA MODALIDADE AO ENCONTRO</p>
              <h2>Organize uma oferta</h2>
              <p className="muted">
                O valor padrão pode orientar novas matrículas. Contratos
                existentes preservam suas condições.
              </p>
              <Link className="button button--secondary" to="/turmas">
                Consultar turmas <ArrowUpRight size={17} />
              </Link>
            </section>
          )}
          {spec.endpoint === "instructors/" && (
            <section className="operation-note">
              <p className="eyebrow">VÍNCULO PROFISSIONAL</p>
              <h2>
                {row.user ? "Conta vinculada" : "Acesso ainda não vinculado"}
              </h2>
              <p className="muted">
                A função de instrutor exige vínculo inequívoco entre a conta e
                este cadastro profissional.
              </p>
              {user?.roles.includes("coordinator") && <Link className="button button--secondary" to="/acessos">
                Gerir contas e perfis <ArrowUpRight size={17} />
              </Link>}
            </section>
          )}
          {isClass && admin && <div id="espera" className="record-section" tabIndex={-1}><WaitingList groupId={id} /></div>}
          {hasContacts && <div id="preferencias" className="record-section" tabIndex={-1}><ContactPreferences kind={isPerson ? "person" : "lead"} id={id} /></div>}
        </div>
      </div>
      {editing && (
        <RecordForm
          title={`Editar ${spec.singular}`}
          endpoint={spec.endpoint}
          fields={spec.fields}
          record={row}
          onClose={() => setEditing(false)}
          onSaved={() => setSuccess("Cadastro atualizado com sucesso.")}
        />
      )}
      {converting && (
        <LeadConversion lead={row} onClose={() => setConverting(false)} />
      )}
    </div>
  );
}
function LeadConversion({
  lead,
  onClose,
}: {
  lead: RecordData;
  onClose: () => void;
}) {
  const [student, setStudent] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const options = useQuery({
    queryKey: ["options", "people/"],
    queryFn: () => optionsFor("people/"),
    retry: false,
  });
  const navigate = useNavigate();
  const client = useQueryClient();
  return (
    <Modal
      open
      title="Converter lead em aluno"
      onClose={() => !pending && onClose()}
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError(undefined);
          try {
            const result = await post<RecordData>(
              `leads/${lead.id}/convert/`,
              student ? { student_id: Number(student), reason } : {},
            );
            await client.invalidateQueries();
            onClose();
            if (result.student) navigate(`/pessoas/${result.student}`);
          } catch (err) {
            setError(err);
          } finally {
            setPending(false);
          }
        }}
      >
        <Notice>
          Confira a identidade de <strong>{String(lead.name)}</strong>. O
          sistema verifica CPF e e-mail antes de criar outro cadastro. Conflitos
          exigem resolução explícita.
        </Notice>
        {options.isPending ? (
          <Loading />
        ) : options.error ? (
          <ErrorNotice error={options.error} />
        ) : (
          <div className="form-grid">
            <Field label="Cadastro de pessoa" wide>
              <select
                value={student}
                onChange={(event) => setStudent(event.target.value)}
              >
                <option value="">
                  Verificar correspondência automaticamente
                </option>
                {options.data?.filter((row) => !row.archived).map((row) => (
                  <option key={Number(row.id)} value={Number(row.id)}>
                    {String(row.name)} ·{" "}
                    {String(row.cpf || row.email || `#${row.id}`)}
                  </option>
                ))}
              </select>
            </Field>
            {student && (
              <Field
                label="Justificativa da identidade selecionada"
                wide
                hint="Registre como a identidade foi conferida. A justificativa fica no histórico."
              >
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  required
                  rows={3}
                />
              </Field>
            )}
          </div>
        )}
        <p className="period-note">
          Esta confirmação cria ou vincula somente o aluno. Matrícula, cobrança
          e participação são etapas separadas.
        </p>
        <ErrorNotice error={error} />
        <div className="form-actions">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={pending}
          >
            Voltar
          </Button>
          <Button
            type="submit"
            disabled={pending || options.isPending || !!options.error}
          >
            {pending ? "Convertendo…" : "Confirmar conversão"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
