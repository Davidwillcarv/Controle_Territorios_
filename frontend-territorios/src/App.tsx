import { Login } from "./Login";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { api, limparAutenticacao } from "./services/api";
import type { Usuario, Territorio, RegistroRetirada } from "./services/api";
import { Toaster, toast } from "sonner";
import { executarOperacao, notificarErro } from "./services/notificacoes";
import {
  UserPlus,
  MapPin,
  RefreshCw,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Trash2,
  Edit2,
  X,
  Settings,
  ClipboardList,
  LogOut,
  LayoutDashboard,
  Users,
  CalendarClock,
} from "lucide-react";

type Aba = "visao" | "operacoes" | "gerenciamento";

const campo = "w-full text-white border border-slate-600 rounded-lg";

const primario =
  "bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 font-medium";

const secundario = "ct-secondary";

function formatarData(data?: string | null): string {
  if (!data) return "-";

  const [ano, mes, dia] = data.split("T")[0].split("-");

  return `${dia}/${mes}/${ano}`;
}

function diasRestantes(data?: string | null): number {
  if (!data) return Infinity;

  const [ano, mes, dia] = data.split("T")[0].split("-").map(Number);
  const hoje = new Date();

  return (
    (Date.UTC(ano, mes - 1, dia) -
      Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) /
    86400000
  );
}

function situacaoPrazo(registro: RegistroRetirada): string {
  if (registro.dataDevolucao) return "";

  const entrega = diasRestantes(registro.entregaObrigatoria);
  const renovacao = diasRestantes(registro.previsaoRenovacao);

  if (entrega < 0) return "Entrega vencida";
  if (entrega === 0) return "Entrega hoje";
  if (entrega <= 7) return `Entrega em ${entrega} dias`;

  if (registro.dataRenovacao) return "";

  if (renovacao < 0) return "Renovação pendente";
  if (renovacao === 0) return "Renovação hoje";
  if (renovacao <= 7) return `Renovação em ${renovacao} dias`;

  return "";
}

export default function App() {
  const [autenticado, setAutenticado] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<Aba>("visao");

  // Dados principais

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [territorios, setTerritorios] = useState<Territorio[]>([]);
  const [retiradas, setRetiradas] = useState<RegistroRetirada[]>([]);
  const [todosRegistros, setTodosRegistros] = useState<RegistroRetirada[]>([]);
  const [carregando, setCarregando] = useState(false);

  // Formulários

  const [novoUsuario, setNovoUsuario] = useState({
    nome: "",
    email: "",
  });

  const [novoTerritorio, setNovoTerritorio] = useState({
    nomeOuNumero: "",
  });

  const [selectedUsuario, setSelectedUsuario] = useState("");
  const [selectedTerritorio, setSelectedTerritorio] = useState("");
  const [dataRetiradaCustom, setDataRetiradaCustom] = useState("");

  // Filtros

  const [filtroNome, setFiltroNome] = useState("");
  const [filtroTerritorio, setFiltroTerritorio] = useState("");
  const [filtroData, setFiltroData] = useState("");

  // Modais

  const [usuarioEditando, setUsuarioEditando] = useState<Usuario | null>(null);

  const [territorioEditando, setTerritorioEditando] =
    useState<Territorio | null>(null);

  const [registroEditando, setRegistroEditando] =
    useState<RegistroRetirada | null>(null);

  const [confirmacao, setConfirmacao] = useState<{
    tipo: "usuario" | "territorio";
    id: number;
    nome: string;
  } | null>(null);

  const [excluindo, setExcluindo] = useState(false);

  // Campos de edição

  const [editNomeUsuario, setEditNomeUsuario] = useState("");
  const [editEmailUsuario, setEditEmailUsuario] = useState("");
  const [editNomeTerritorio, setEditNomeTerritorio] = useState("");
  const [editUsuarioId, setEditUsuarioId] = useState("");
  const [editTerritorioId, setEditTerritorioId] = useState("");
  const [editDataRetirada, setEditDataRetirada] = useState("");
  const [editDataRenovacao, setEditDataRenovacao] = useState("");

  // Carregamento de dados

  const carregarDados = async () => {
    setCarregando(true);

    try {
      const [resUsers, resTerritorios, resRetiradas] = await Promise.all([
        api.get("/usuarios"),
        api.get("/territorios"),
        api.get("/retiradas/busca"),
      ]);

      setUsuarios(resUsers.data);
      setTerritorios(resTerritorios.data);
      setRetiradas(resRetiradas.data);
      setTodosRegistros(resRetiradas.data);

      setFiltroNome("");
      setFiltroTerritorio("");
      setFiltroData("");
    } catch (err) {
      notificarErro(err, "Não foi possível carregar os dados.");
    } finally {
      setCarregando(false);
    }
  };

  // Autenticação

  const handleSair = () => {
    limparAutenticacao();

    setUsuarios([]);
    setTerritorios([]);
    setRetiradas([]);
    setTodosRegistros([]);

    setUsuarioEditando(null);
    setTerritorioEditando(null);
    setRegistroEditando(null);
    setConfirmacao(null);

    setNovoUsuario({ nome: "", email: "" });
    setNovoTerritorio({ nomeOuNumero: "" });
    setSelectedUsuario("");
    setSelectedTerritorio("");
    setDataRetiradaCustom("");

    setFiltroNome("");
    setFiltroTerritorio("");
    setFiltroData("");

    setAbaAtiva("visao");
    setAutenticado(false);
  };

  // Filtros

  const handleFiltrar = async (e: SyntheticEvent) => {
    e.preventDefault();

    try {
      const response = await api.get("/retiradas/busca", {
        params: {
          nome: filtroNome || undefined,
          territorioId: filtroTerritorio || undefined,
          dataRetirada: filtroData || undefined,
        },
      });

      setRetiradas(response.data);
    } catch (err) {
      notificarErro(err, "Não foi possível buscar os registros.");
    }
  };

  const handleLimparFiltros = async () => {
    setFiltroNome("");
    setFiltroTerritorio("");
    setFiltroData("");

    try {
      const response = await api.get("/retiradas/busca");

      setRetiradas(response.data);
      setTodosRegistros(response.data);
    } catch (err) {
      notificarErro(err, "Não foi possível limpar os filtros.");
    }
  };

  // Cadastro de publicadores

  const handleCadastrarUsuario = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (!novoUsuario.nome.trim()) {
      toast.warning("Informe o nome do publicador.");
      return;
    }

    const sucesso = await executarOperacao(
      () => api.post("/usuarios", novoUsuario),
      "Publicador cadastrado com sucesso!",
      "Não foi possível cadastrar o publicador.",
    );

    if (sucesso) {
      setNovoUsuario({ nome: "", email: "" });
      await carregarDados();
    }
  };

  // Cadastro de territórios

  const handleCadastrarTerritorio = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (!novoTerritorio.nomeOuNumero.trim()) {
      toast.warning("Informe o nome ou número do território.");
      return;
    }

    const sucesso = await executarOperacao(
      () => api.post("/territorios", novoTerritorio),
      "Território cadastrado com sucesso!",
      "Não foi possível cadastrar o território.",
    );

    if (sucesso) {
      setNovoTerritorio({ nomeOuNumero: "" });
      await carregarDados();
    }
  };

  // Registro de retirada

  const handleRegistrarRetirada = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (!selectedUsuario || !selectedTerritorio) {
      toast.warning("Selecione o publicador e o território.");
      return;
    }

    const territorio = territorios.find(
      (t) => String(t.id) === selectedTerritorio,
    );

    if (territorio?.ocupado) {
      toast.warning("Território indisponível", {
        description: "Este território já está em utilização.",
      });

      return;
    }

    const params = new URLSearchParams({
      usuarioId: selectedUsuario,
      territorioId: selectedTerritorio,
    });

    if (dataRetiradaCustom) {
      params.append("dataRetirada", dataRetiradaCustom);
    }

    const sucesso = await executarOperacao(
      () => api.post(`/retiradas?${params.toString()}`),
      "Retirada registrada com sucesso!",
      "Não foi possível registrar a retirada.",
    );

    if (sucesso) {
      setSelectedUsuario("");
      setSelectedTerritorio("");
      setDataRetiradaCustom("");

      await carregarDados();
    }
  };

  // Exclusões

  const handleConfirmarExclusao = async () => {
    if (!confirmacao || excluindo) return;

    setExcluindo(true);

    const usuario = confirmacao.tipo === "usuario";

    try {
      await api.delete(
        `/${usuario ? "usuarios" : "territorios"}/${confirmacao.id}`,
      );

      toast.success(usuario ? "Publicador excluído!" : "Território excluído!");

      setConfirmacao(null);

      await carregarDados();
    } catch (err) {
      notificarErro(
        err,
        usuario ? "Erro ao excluir publicador." : "Erro ao excluir território.",
      );
    } finally {
      setExcluindo(false);
    }
  };

  // Edição de publicadores

  const handleAbrirEditUsuario = (u: Usuario) => {
    setUsuarioEditando(u);
    setEditNomeUsuario(u.nome);
    setEditEmailUsuario(u.email || "");
  };

  const handleSalvarEditUsuario = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (!usuarioEditando?.id) return;

    if (!editNomeUsuario.trim()) {
      toast.warning("Informe o nome do publicador.");
      return;
    }

    try {
      await api.put(`/usuarios/${usuarioEditando.id}`, {
        nome: editNomeUsuario,
        email: editEmailUsuario,
      });

      setUsuarioEditando(null);

      toast.success("Publicador atualizado!");

      await carregarDados();
    } catch (err) {
      notificarErro(err, "Erro ao atualizar publicador.");
    }
  };

  // Edição de territórios

  const handleAbrirEditTerritorio = (t: Territorio) => {
    setTerritorioEditando(t);
    setEditNomeTerritorio(t.nomeOuNumero);
  };

  const handleSalvarEditTerritorio = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (!territorioEditando?.id) return;

    if (!editNomeTerritorio.trim()) {
      toast.warning("Informe o nome ou número do território.");
      return;
    }

    try {
      await api.put(`/territorios/${territorioEditando.id}`, {
        nomeOuNumero: editNomeTerritorio,
      });

      setTerritorioEditando(null);

      toast.success("Território atualizado!");

      await carregarDados();
    } catch (err) {
      notificarErro(err, "Erro ao atualizar território.");
    }
  };

  // Edição de registros

  const handleAbrirEditRegistro = (registro: RegistroRetirada) => {
    setRegistroEditando(registro);
    setEditUsuarioId(String(registro.usuario.id));
    setEditTerritorioId(String(registro.territorio.id));
    setEditDataRetirada(registro.dataRetirada ?? "");
    setEditDataRenovacao(registro.dataRenovacao ?? "");
  };

  const handleSalvarEditRegistro = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (!registroEditando || !editUsuarioId || !editTerritorioId) {
      return;
    }

    const territorio = territorios.find(
      (t) => String(t.id) === editTerritorioId,
    );

    if (
      territorio?.ocupado &&
      editTerritorioId !== String(registroEditando.territorio.id)
    ) {
      toast.warning("Este território já está em utilização.");
      return;
    }

    try {
      await api.put(`/retiradas/${registroEditando.id}`, null, {
        params: {
          usuarioId: editUsuarioId,
          territorioId: editTerritorioId,
          dataRetirada: editDataRetirada,
          dataRenovacao: editDataRenovacao || undefined,
          limparRenovacao: !editDataRenovacao,
        },
      });

      setRegistroEditando(null);

      toast.success("Registro atualizado!");

      await carregarDados();
    } catch (err) {
      notificarErro(err, "Erro ao atualizar registro.");
    }
  };

  // Renovação e devolução

  const handleRenovar = async (id: number) => {
    const sucesso = await executarOperacao(
      () => api.put(`/retiradas/${id}/renovar`),
      "Território renovado com sucesso!",
      "Não foi possível renovar o território.",
    );

    if (sucesso) await carregarDados();
  };

  const handleDevolver = async (id: number) => {
    const sucesso = await executarOperacao(
      () => api.put(`/retiradas/${id}/devolver`),
      "Devolução registrada com sucesso!",
      "Não foi possível registrar a devolução.",
    );

    if (sucesso) await carregarDados();
  };

  // Indicadores

  const totalTerritorios = territorios.length;

  const ocupados = territorios.filter((t) => t.ocupado).length;

  const disponiveis = totalTerritorios - ocupados;

  const percentualOcupacao = totalTerritorios
    ? Math.round((ocupados / totalTerritorios) * 100)
    : 0;

  const prazosAtencao = todosRegistros.filter(
    (r) => !r.dataDevolucao && situacaoPrazo(r),
  );

  const registrosRecentes = [...todosRegistros]
    .sort((a, b) => {
      return b.dataRetirada.localeCompare(a.dataRetirada) || b.id - a.id;
    })
    .slice(0, 5);

  const indicadores = [
    {
      label: "Total de territórios",
      valor: totalTerritorios,
      Icon: MapPin,
      cor: "indigo",
    },
    {
      label: "Disponíveis",
      valor: disponiveis,
      Icon: CheckCircle,
      cor: "green",
    },
    {
      label: "Ocupados",
      valor: ocupados,
      Icon: Clock,
      cor: "amber",
    },
    {
      label: "Publicadores",
      valor: usuarios.length,
      Icon: Users,
      cor: "blue",
    },
  ];

  const menu = [
    {
      id: "visao" as const,
      label: "Visão geral",
      Icon: LayoutDashboard,
    },
    {
      id: "operacoes" as const,
      label: "Operações",
      Icon: ClipboardList,
    },
    {
      id: "gerenciamento" as const,
      label: "Gerenciamento",
      Icon: Settings,
    },
  ];

  if (!autenticado) {
    return (
      <Login
        onLoginSucesso={() => {
          setAutenticado(true);
          void carregarDados();
        }}
      />
    );
  }

  return (
    <div className="ct-shell">
      <Toaster
        position="top-right"
        theme="dark"
        richColors
        closeButton
        duration={4000}
        visibleToasts={4}
      />

      {/* MENU LATERAL */}

      <aside className="ct-sidebar">
        <div className="ct-brand">
          <span className="ct-logo">
            <MapPin size={24} />
          </span>

          <div>
            <strong>Territórios</strong>
            <small>Gestão de campo</small>
          </div>
        </div>

        <p className="ct-nav-label">MENU PRINCIPAL</p>

        <nav aria-label="Menu principal">
          {menu.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={abaAtiva === id ? "page" : undefined}
              onClick={() => setAbaAtiva(id)}
              className={`ct-nav ${abaAtiva === id ? "ct-active" : ""}`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className="ct-sidebar-bottom">
          <button
            type="button"
            onClick={handleSair}
            className="ct-nav hover:text-rose-400"
          >
            <LogOut size={19} />
            Sair do sistema
          </button>

          <small>Controle de Territórios</small>
        </div>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}

      <main className="ct-main">
        <header className="ct-header">
          <div>
            <p className="ct-eyebrow">PAINEL DE GESTÃO</p>

            <h1>
              {abaAtiva === "visao"
                ? "Visão geral"
                : abaAtiva === "operacoes"
                  ? "Operações"
                  : "Gerenciamento"}
            </h1>

            <p>
              {abaAtiva === "visao"
                ? "Acompanhe a situação dos territórios."
                : abaAtiva === "operacoes"
                  ? "Gerencie retiradas, renovações e devoluções."
                  : "Gerencie publicadores e territórios."}
            </p>
          </div>

          <button
            type="button"
            className={secundario}
            disabled={carregando}
            onClick={() => void carregarDados()}
          >
            <RefreshCw size={16} className={carregando ? "animate-spin" : ""} />

            {carregando ? "Atualizando" : "Atualizar"}
          </button>
        </header>

        {/* DASHBOARD */}

        {abaAtiva === "visao" && (
          <div className="space-y-6">
            <div className="ct-metrics">
              {indicadores.map(({ label, valor, Icon, cor }) => (
                <article className="ct-metric" key={label}>
                  <span className={`ct-metric-icon ${cor}`}>
                    <Icon size={21} />
                  </span>

                  <p>{label}</p>
                  <strong>{valor}</strong>
                </article>
              ))}
            </div>

            {/* OCUPAÇÃO */}

            <section className="ct-panel">
              <div className="ct-section-head">
                <h2>
                  <MapPin size={20} className="text-indigo-400" />
                  Ocupação dos territórios
                </h2>

                <span className="text-indigo-300 font-bold">
                  {percentualOcupacao}%
                </span>
              </div>

              <div className="h-3 bg-slate-700 rounded-full overflow-hidden mt-6">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${percentualOcupacao}%` }}
                />
              </div>

              <div className="flex justify-between text-sm text-slate-400 mt-3">
                <span>{ocupados} em utilização</span>
                <span>{disponiveis} disponíveis</span>
              </div>
            </section>

            {/* ALERTAS DE PRAZOS */}

            <section className="ct-panel">
              <div className="ct-section-head">
                <h2>
                  <CalendarClock size={20} className="text-amber-400" />
                  Prazos de atenção
                </h2>

                <span className="ct-pill ct-warning">
                  {prazosAtencao.length} pendências
                </span>
              </div>

              {prazosAtencao.length === 0 ? (
                <div className="ct-empty flex items-center gap-2">
                  <CheckCircle size={18} className="text-emerald-400" />
                  Nenhum prazo próximo ou vencido.
                </div>
              ) : (
                prazosAtencao.map((r) => (
                  <div className="ct-deadline" key={r.id}>
                    <div>
                      <strong>{r.territorio?.nomeOuNumero}</strong>

                      <small>{r.usuario?.nome}</small>
                    </div>

                    <span className="ct-pill ct-warning">
                      {situacaoPrazo(r)}
                    </span>
                  </div>
                ))
              )}

              <button
                type="button"
                className="ct-secondary mt-5"
                onClick={() => {
                  void handleLimparFiltros();
                  setAbaAtiva("operacoes");
                }}
              >
                <ClipboardList size={16} />
                Ver operações
              </button>
            </section>

            {/* REGISTROS RECENTES */}

            <section className="ct-panel">
              <div className="ct-section-head">
                <h2>
                  <ClipboardList size={20} className="text-indigo-400" />
                  Registros recentes
                </h2>

                <button
                  type="button"
                  className={secundario}
                  onClick={() => {
                    void handleLimparFiltros();
                    setAbaAtiva("operacoes");
                  }}
                >
                  Ver histórico
                </button>
              </div>

              {registrosRecentes.length === 0 ? (
                <p className="ct-empty">Nenhum registro encontrado.</p>
              ) : (
                <div className="overflow-x-auto mt-5">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-700">
                        <th className="p-3">Publicador</th>
                        <th className="p-3">Território</th>
                        <th className="p-3">Retirada</th>
                        <th className="p-3">Situação</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-700">
                      {registrosRecentes.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-700/20">
                          <td className="p-3">{r.usuario?.nome}</td>

                          <td className="p-3">{r.territorio?.nomeOuNumero}</td>

                          <td className="p-3 text-slate-400 whitespace-nowrap">
                            {formatarData(r.dataRetirada)}
                          </td>

                          <td className="p-3">
                            <span
                              className={`ct-pill ${
                                r.dataDevolucao ? "ct-ok" : "ct-warning"
                              }`}
                            >
                              {r.dataDevolucao
                                ? "Devolvido"
                                : situacaoPrazo(r) ||
                                  (r.dataRenovacao
                                    ? "Renovado"
                                    : "Em utilização")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* OPERAÇÕES */}

        {abaAtiva === "operacoes" && (
          <div className="space-y-6">
            {/* REGISTRAR RETIRADA */}

            <section className="ct-panel">
              <div className="ct-section-head mb-5">
                <h2>
                  <Clock size={20} className="text-indigo-400" />
                  Registrar retirada
                </h2>
              </div>

              <form onSubmit={handleRegistrarRetirada} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="selectedUsuario"
                      className="block text-sm text-slate-400 mb-2"
                    >
                      Publicador
                    </label>

                    <select
                      id="selectedUsuario"
                      className={campo}
                      value={selectedUsuario}
                      onChange={(e) => setSelectedUsuario(e.target.value)}
                    >
                      <option value="">Selecione o publicador</option>

                      {usuarios.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="selectedTerritorio"
                      className="block text-sm text-slate-400 mb-2"
                    >
                      Território
                    </label>

                    <select
                      id="selectedTerritorio"
                      className={campo}
                      value={selectedTerritorio}
                      onChange={(e) => setSelectedTerritorio(e.target.value)}
                    >
                      <option value="">Selecione o território</option>

                      {territorios.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nomeOuNumero}
                          {t.ocupado ? " — Ocupado" : " — Disponível"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="dataRetiradaCustom"
                      className="block text-sm text-slate-400 mb-2"
                    >
                      Data da retirada
                    </label>

                    <input
                      id="dataRetiradaCustom"
                      type="date"
                      className={campo}
                      value={dataRetiradaCustom}
                      onChange={(e) => setDataRetiradaCustom(e.target.value)}
                    />

                    <p className="text-xs text-slate-500 mt-1">
                      Em branco, utiliza a data de hoje.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 px-5 py-3 font-medium flex items-center justify-center gap-2 w-full md:w-auto"
                >
                  <CheckCircle size={18} />
                  Registrar retirada
                </button>
              </form>
            </section>

            {/* FILTROS */}

            <section className="ct-panel">
              <div className="ct-section-head mb-5">
                <h2>
                  <Filter size={20} className="text-indigo-400" />
                  Filtrar registros
                </h2>
              </div>

              <form
                onSubmit={handleFiltrar}
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
              >
                <div>
                  <label
                    htmlFor="filtroNome"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Publicador
                  </label>

                  <input
                    id="filtroNome"
                    type="text"
                    placeholder="Buscar por nome..."
                    className={campo}
                    value={filtroNome}
                    onChange={(e) => setFiltroNome(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="filtroTerritorio"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Território
                  </label>

                  <select
                    id="filtroTerritorio"
                    className={campo}
                    value={filtroTerritorio}
                    onChange={(e) => setFiltroTerritorio(e.target.value)}
                  >
                    <option value="">Todos</option>

                    {territorios.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nomeOuNumero}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="filtroData"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Data da retirada
                  </label>

                  <input
                    id="filtroData"
                    type="date"
                    className={campo}
                    value={filtroData}
                    onChange={(e) => setFiltroData(e.target.value)}
                  />
                </div>

                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    className={`${primario} flex-1 flex items-center justify-center gap-2`}
                  >
                    <Search size={16} />
                    Buscar
                  </button>

                  <button
                    type="button"
                    className={secundario}
                    onClick={() => void handleLimparFiltros()}
                  >
                    Limpar
                  </button>
                </div>
              </form>
            </section>

            {/* HISTÓRICO */}

            <section className="ct-surface overflow-hidden">
              <div className="ct-section-head p-6 border-b border-slate-700">
                <h2>
                  <ClipboardList size={20} className="text-indigo-400" />
                  Histórico de saídas
                </h2>

                <span className="text-sm text-slate-400">
                  {retiradas.length} registros
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/40 text-slate-400">
                      <th className="p-4">Publicador</th>
                      <th className="p-4">Território</th>
                      <th className="p-4">Retirada</th>
                      <th className="p-4">Renovação</th>
                      <th className="p-4">Entrega obrigatória</th>
                      <th className="p-4">Devolução</th>
                      <th className="p-4">Situação</th>
                      <th className="p-4">Ações</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-700">
                    {retiradas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="p-10 text-center text-slate-400"
                        >
                          Nenhum registro encontrado.
                        </td>
                      </tr>
                    ) : (
                      retiradas.map((r) => (
                        <tr
                          key={r.id}
                          className="hover:bg-slate-700/20 transition"
                        >
                          <td className="p-4 font-medium">{r.usuario?.nome}</td>

                          <td className="p-4">{r.territorio?.nomeOuNumero}</td>

                          <td className="p-4 whitespace-nowrap text-slate-300">
                            {formatarData(r.dataRetirada)}
                          </td>

                          <td className="p-4 whitespace-nowrap text-amber-300">
                            {formatarData(
                              r.dataRenovacao ?? r.previsaoRenovacao,
                            )}
                          </td>

                          <td className="p-4 whitespace-nowrap text-rose-300">
                            {formatarData(r.entregaObrigatoria)}
                          </td>

                          <td className="p-4 whitespace-nowrap text-emerald-300">
                            {formatarData(r.dataDevolucao)}
                          </td>

                          <td className="p-4">
                            <span
                              className={`ct-pill ${
                                r.dataDevolucao ? "ct-ok" : "ct-warning"
                              }`}
                            >
                              {r.dataDevolucao
                                ? "Devolvido"
                                : situacaoPrazo(r) ||
                                  (r.dataRenovacao
                                    ? "Renovado"
                                    : "Em utilização")}
                            </span>
                          </td>

                          <td className="p-4">
                            {!r.dataDevolucao ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  title="Editar registro"
                                  aria-label="Editar registro"
                                  onClick={() => handleAbrirEditRegistro(r)}
                                  className="bg-blue-500/15 text-blue-300 hover:bg-blue-500/30 p-2"
                                >
                                  <Edit2 size={16} />
                                </button>

                                <button
                                  type="button"
                                  title="Renovar território"
                                  onClick={() => void handleRenovar(r.id)}
                                  className="bg-amber-500/15 text-amber-300 hover:bg-amber-500/30 px-3 py-2 flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <RefreshCw size={15} />
                                  Renovar
                                </button>

                                <button
                                  type="button"
                                  title="Devolver território"
                                  onClick={() => void handleDevolver(r.id)}
                                  className="bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/30 px-3 py-2 flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <CheckCircle size={15} />
                                  Devolver
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-500">Concluído</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* GERENCIAMENTO */}

        {abaAtiva === "gerenciamento" && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* PUBLICADORES */}

            <section className="ct-panel space-y-6">
              <div className="ct-section-head">
                <h2>
                  <UserPlus size={21} className="text-indigo-400" />
                  Novo publicador
                </h2>
              </div>

              <form onSubmit={handleCadastrarUsuario} className="space-y-4">
                <div>
                  <label
                    htmlFor="novoNome"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Nome completo
                  </label>

                  <input
                    id="novoNome"
                    type="text"
                    className={campo}
                    placeholder="Nome do publicador"
                    value={novoUsuario.nome}
                    onChange={(e) =>
                      setNovoUsuario({
                        ...novoUsuario,
                        nome: e.target.value,
                      })
                    }
                  />
                </div>

                <div>
                  <label
                    htmlFor="novoEmail"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    E-mail
                  </label>

                  <input
                    id="novoEmail"
                    type="email"
                    className={campo}
                    placeholder="E-mail do publicador"
                    value={novoUsuario.email}
                    onChange={(e) =>
                      setNovoUsuario({
                        ...novoUsuario,
                        email: e.target.value,
                      })
                    }
                  />
                </div>

                <button
                  type="submit"
                  className={`${primario} w-full flex items-center justify-center gap-2`}
                >
                  <UserPlus size={17} />
                  Cadastrar publicador
                </button>
              </form>

              <div className="border-t border-slate-700 pt-5">
                <div className="ct-section-head mb-4">
                  <h2>Publicadores cadastrados</h2>

                  <span className="text-sm text-slate-400">
                    {usuarios.length}
                  </span>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {usuarios.length === 0 && (
                    <p className="ct-empty">Nenhum publicador cadastrado.</p>
                  )}

                  {usuarios.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-700"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 shrink-0 rounded-full bg-indigo-500/15 text-indigo-300 flex items-center justify-center font-bold">
                          {u.nome.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <p className="font-medium break-words">{u.nome}</p>

                          <p className="text-xs text-slate-400 break-all">
                            {u.email || "Sem e-mail"}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          title="Editar publicador"
                          aria-label="Editar publicador"
                          className="p-2 bg-blue-500/15 text-blue-300 hover:bg-blue-500/30"
                          onClick={() => handleAbrirEditUsuario(u)}
                        >
                          <Edit2 size={16} />
                        </button>

                        {u.id !== undefined && (
                          <button
                            type="button"
                            title="Excluir publicador"
                            aria-label="Excluir publicador"
                            className="p-2 bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                            onClick={() =>
                              setConfirmacao({
                                tipo: "usuario",
                                id: u.id as number,
                                nome: u.nome,
                              })
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* TERRITÓRIOS */}

            <section className="ct-panel space-y-6">
              <div className="ct-section-head">
                <h2>
                  <MapPin size={21} className="text-indigo-400" />
                  Novo território
                </h2>
              </div>

              <form onSubmit={handleCadastrarTerritorio} className="space-y-4">
                <div>
                  <label
                    htmlFor="novoNomeTerritorio"
                    className="block text-sm text-slate-400 mb-2"
                  >
                    Nome ou número
                  </label>

                  <input
                    id="novoNomeTerritorio"
                    type="text"
                    className={campo}
                    placeholder="Ex.: Território 01"
                    value={novoTerritorio.nomeOuNumero}
                    onChange={(e) =>
                      setNovoTerritorio({
                        nomeOuNumero: e.target.value,
                      })
                    }
                  />
                </div>

                <button
                  type="submit"
                  className={`${primario} w-full flex items-center justify-center gap-2`}
                >
                  <MapPin size={17} />
                  Cadastrar território
                </button>
              </form>

              <div className="border-t border-slate-700 pt-5">
                <div className="ct-section-head mb-4">
                  <h2>Territórios cadastrados</h2>

                  <span className="text-sm text-slate-400">
                    {territorios.length}
                  </span>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {territorios.length === 0 && (
                    <p className="ct-empty">Nenhum território cadastrado.</p>
                  )}

                  {territorios.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-700"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 shrink-0 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
                          <MapPin size={20} />
                        </div>

                        <div className="min-w-0">
                          <p className="font-medium break-words">
                            {t.nomeOuNumero}
                          </p>

                          <span
                            className={`ct-pill mt-1 ${
                              t.ocupado ? "ct-warning" : "ct-ok"
                            }`}
                          >
                            {t.ocupado ? "Ocupado" : "Disponível"}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          title="Editar território"
                          aria-label="Editar território"
                          className="p-2 bg-blue-500/15 text-blue-300 hover:bg-blue-500/30"
                          onClick={() => handleAbrirEditTerritorio(t)}
                        >
                          <Edit2 size={16} />
                        </button>

                        {t.id !== undefined && (
                          <button
                            type="button"
                            title="Excluir território"
                            aria-label="Excluir território"
                            className="p-2 bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                            onClick={() =>
                              setConfirmacao({
                                tipo: "territorio",
                                id: t.id as number,
                                nome: t.nomeOuNumero,
                              })
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* MODAL DE EXCLUSÃO */}

      {confirmacao && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="tituloExclusao"
            className="ct-panel w-full max-w-md space-y-5 shadow-2xl"
          >
            <div className="w-12 h-12 bg-rose-500/15 text-rose-400 rounded-xl flex items-center justify-center">
              <Trash2 size={24} />
            </div>

            <h2 id="tituloExclusao" className="text-xl font-bold">
              Confirmar exclusão
            </h2>

            <p className="text-slate-300 text-sm">
              Tem certeza de que deseja excluir{" "}
              <strong className="text-white">{confirmacao.nome}</strong>?
            </p>

            <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-sm text-rose-300">
              Todo o histórico associado também será removido. Esta ação não
              poderá ser desfeita.
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                className={secundario}
                disabled={excluindo}
                onClick={() => setConfirmacao(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="ct-danger"
                disabled={excluindo}
                onClick={() => void handleConfirmarExclusao()}
              >
                <Trash2 size={16} />

                {excluindo ? "Excluindo..." : "Confirmar exclusão"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* MODAL EDITAR PUBLICADOR */}

      {usuarioEditando && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tituloEditUsuario"
            className="ct-panel w-full max-w-md space-y-5 shadow-2xl"
          >
            <div className="ct-section-head border-b border-slate-700 pb-4">
              <h2 id="tituloEditUsuario">
                <Edit2 size={20} className="text-indigo-400" />
                Editar publicador
              </h2>

              <button
                type="button"
                aria-label="Fechar"
                className="text-slate-400 hover:text-white"
                onClick={() => setUsuarioEditando(null)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSalvarEditUsuario} className="space-y-4">
              <div>
                <label
                  htmlFor="editNomeUsuario"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Nome
                </label>

                <input
                  id="editNomeUsuario"
                  type="text"
                  className={campo}
                  value={editNomeUsuario}
                  onChange={(e) => setEditNomeUsuario(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="editEmailUsuario"
                  className="block text-sm text-slate-400 mb-2"
                >
                  E-mail
                </label>

                <input
                  id="editEmailUsuario"
                  type="email"
                  className={campo}
                  value={editEmailUsuario}
                  onChange={(e) => setEditEmailUsuario(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  className={secundario}
                  onClick={() => setUsuarioEditando(null)}
                >
                  Cancelar
                </button>

                <button type="submit" className={primario}>
                  Salvar alterações
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* MODAL EDITAR TERRITÓRIO */}

      {territorioEditando && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tituloEditTerritorio"
            className="ct-panel w-full max-w-md space-y-5 shadow-2xl"
          >
            <div className="ct-section-head border-b border-slate-700 pb-4">
              <h2 id="tituloEditTerritorio">
                <Edit2 size={20} className="text-indigo-400" />
                Editar território
              </h2>

              <button
                type="button"
                aria-label="Fechar"
                className="text-slate-400 hover:text-white"
                onClick={() => setTerritorioEditando(null)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSalvarEditTerritorio} className="space-y-4">
              <div>
                <label
                  htmlFor="editNomeTerritorio"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Nome ou número
                </label>

                <input
                  id="editNomeTerritorio"
                  type="text"
                  className={campo}
                  value={editNomeTerritorio}
                  onChange={(e) => setEditNomeTerritorio(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  className={secundario}
                  onClick={() => setTerritorioEditando(null)}
                >
                  Cancelar
                </button>

                <button type="submit" className={primario}>
                  Salvar alterações
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* MODAL EDITAR REGISTRO */}

      {registroEditando && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tituloEditRegistro"
            className="ct-panel w-full max-w-md space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="ct-section-head border-b border-slate-700 pb-4">
              <h2 id="tituloEditRegistro">
                <Edit2 size={20} className="text-indigo-400" />
                Corrigir registro
              </h2>

              <button
                type="button"
                aria-label="Fechar"
                className="text-slate-400 hover:text-white"
                onClick={() => setRegistroEditando(null)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSalvarEditRegistro} className="space-y-4">
              <div>
                <label
                  htmlFor="editUsuarioId"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Publicador
                </label>

                <select
                  id="editUsuarioId"
                  className={campo}
                  value={editUsuarioId}
                  onChange={(e) => setEditUsuarioId(e.target.value)}
                >
                  {usuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="editTerritorioId"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Território
                </label>

                <select
                  id="editTerritorioId"
                  className={campo}
                  value={editTerritorioId}
                  onChange={(e) => setEditTerritorioId(e.target.value)}
                >
                  {territorios.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nomeOuNumero}
                      {t.ocupado ? " — Ocupado" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="editDataRetirada"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Data de retirada
                </label>
                <input
                  id="editDataRetirada"
                  type="date"
                  className={campo}
                  value={editDataRetirada}
                  onChange={(e) => setEditDataRetirada(e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="editDataRenovacao"
                  className="block text-sm text-slate-400 mb-2"
                >
                  Data efetiva de renovação
                </label>
                <input
                  id="editDataRenovacao"
                  type="date"
                  className={campo}
                  value={editDataRenovacao}
                  min={editDataRetirada || undefined}
                  onChange={(e) => setEditDataRenovacao(e.target.value)}
                />
                <p className="text-xs text-slate-400 mt-2">
                  Deixe em branco caso ainda não tenha sido renovado.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  className={secundario}
                  onClick={() => setRegistroEditando(null)}
                >
                  Cancelar
                </button>

                <button type="submit" className={primario}>
                  Salvar alterações
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
